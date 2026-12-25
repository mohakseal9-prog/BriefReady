import {useMemo,useState} from 'react';
import {useNavigate,useParams} from 'react-router-dom';
import {doc,serverTimestamp,updateDoc} from 'firebase/firestore';
import {ArrowLeft,Download,Sparkles} from 'lucide-react';
import {Button} from '../components/ui/Button';
import {BriefSections} from '../components/BriefSections';
import {RoomAccessPanel} from '../components/RoomAccessPanel';
import {briefFill,type BriefFillResult} from '../ai/briefFill';
import type {Highlight as BriefFillHighlight} from '../ai/verify';
import {auth,db} from '../firebase';
import {useAuth} from '../auth/AuthContext';
import {useRoom} from '../hooks/useRoom';

function hashEmail(email:string){
 let hash=2166136261;
 for(let i=0;i<email.length;i++){hash^=email.charCodeAt(i);hash=Math.imul(hash,16777619)}
 return (hash>>>0).toString(16);
}

function highlightSegments(email:string,highlights:BriefFillHighlight[]){
 const sorted=[...highlights].sort((a,b)=>a.start-b.start);
 const segments:Array<{text:string;highlight?:BriefFillHighlight}>=[];
 let cursor=0;
 for(const highlight of sorted){
  if(highlight.start<cursor||highlight.end<=highlight.start)continue;
  if(highlight.start>cursor)segments.push({text:email.slice(cursor,highlight.start)});
  segments.push({text:email.slice(highlight.start,highlight.end),highlight});
  cursor=highlight.end;
 }
 if(cursor<email.length)segments.push({text:email.slice(cursor)});
 return segments;
}

export function BriefEditorPage(){
 const navigate=useNavigate();
 const{id=''}=useParams();
 const{user}=useAuth();
 const{room,loading,error,notFound,forbidden}=useRoom(id);
 const[aiLoading,setAiLoading]=useState(false);
 const[aiStatus,setAiStatus]=useState('');
 const[aiError,setAiError]=useState('');
 const[aiResult,setAiResult]=useState<BriefFillResult|null>(null);
 const highlights=useMemo(()=>aiResult?.highlights??[],[aiResult]);

 if(loading)return <main className="grid min-h-screen place-items-center"><p className="text-sm text-muted">Loading project brief…</p></main>;
 if(error||forbidden)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project brief unavailable</h1><p className="mt-2 text-sm text-muted">{error||'You do not have access to this room.'}</p></div></main>;
 if(notFound||!room)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project brief not found</h1><p className="mt-2 text-sm text-muted">Return to the dashboard and choose another room.</p></div></main>;

 const email=room.request.originalEmail||'';
 const fillWithAI=async()=>{
  if(!email||!user||!db||!auth?.currentUser)return;
  setAiLoading(true);setAiError('');setAiStatus('Filling empty freelancer fields…');
  try{
   const cacheKey=`briefready.ai-fill:${hashEmail(email)}`;
   let result:BriefFillResult;
   const cached=sessionStorage.getItem(cacheKey);
   if(cached)result=JSON.parse(cached) as BriefFillResult;
   else{result=await briefFill(email);sessionStorage.setItem(cacheKey,JSON.stringify(result))}
   const update:Record<string,unknown>={
    updatedAt:serverTimestamp(),
    lastEditedBy:auth.currentUser.uid
   };
   const fields=result.fields;
   if(!room.freelancer.projectName&&fields.project.trim())update['freelancer.projectName']=fields.project;
   if(!room.freelancer.objective&&fields.objective.trim())update['freelancer.objective']=fields.objective;
   if(!room.freelancer.deliverables.length&&fields.deliverables.length)update['freelancer.deliverables']=fields.deliverables;
   if(!room.freelancer.requirements.length&&fields.requirements.length)update['freelancer.requirements']=fields.requirements;
   if(!room.freelancer.timeline&&fields.timeline.trim())update['freelancer.timeline']=fields.timeline;
   if(!room.freelancer.quote&&fields.budget.trim())update['freelancer.quote']=fields.budget;
   await updateDoc(doc(db,'rooms',room.id),update);
   setAiResult(result);
   setAiStatus(result.source==='rules'?'Basic rules used (AI unavailable).':'AI fill complete.');
  }catch{
   setAiError('AI fill is unavailable. You can continue editing the brief.');
   setAiStatus('');
  }finally{
   setAiLoading(false);
  }
 };
 return <div className="mx-auto max-w-6xl">
  <button type="button" onClick={()=>navigate('/dashboard')} className="no-print mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-navy"><ArrowLeft size={14}/> Back to dashboard</button>
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
   <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.15em] text-teal">FINALIZE YOUR PROJECT</p><h1 className="font-heading text-3xl font-semibold text-navy">Project brief</h1><p className="mt-2 text-sm text-muted">Edit your side and see client updates live.</p></div>
   <div className="flex flex-wrap gap-2"><Button className="no-print" variant="secondary" onClick={()=>void fillWithAI()} disabled={aiLoading||!email||!user} icon={<Sparkles size={15}/>}>{aiLoading?'Filling…':'AI fill'}</Button><Button className="no-print" variant="secondary" onClick={()=>window.print()} icon={<Download size={15}/>}>Generate PDF</Button></div>
  </div>
  <p aria-live="polite" className="mb-4 text-xs text-muted">{aiStatus}</p>
  {aiError&&<p role="alert" className="mb-4 text-xs text-red-600">{aiError}</p>}
  <RoomAccessPanel roomId={room.id}/>
  {email&&<OriginalEmailCard email={email} highlights={highlights}/>}
  <div className="mt-5"><BriefSections room={room} viewer="freelancer"/></div>
 </div>;
}

function OriginalEmailCard({email,highlights}:{email:string;highlights:BriefFillHighlight[]}){
 const kinds=['budget','deadline','deliverable','requirement','vague','contact'] as const;
 const labels={budget:'Budget',deadline:'Deadline',deliverable:'Deliverable',requirement:'Requirement',vague:'Vague',contact:'Contact'};
 const segments=highlightSegments(email,highlights);
 return <details className="rounded-xl border border-border bg-surface">
  <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">Original email</summary>
  <div className="border-t border-border px-5 py-4">
   <div className="mb-3 flex flex-wrap gap-2">{kinds.map(kind=><span key={kind} className="rounded-full border border-border px-2 py-1 text-[9px] font-semibold text-muted">{labels[kind]}</span>)}</div>
   <p className="whitespace-pre-wrap text-sm leading-7 text-text">{segments.map((segment,index)=>segment.highlight?<mark key={index} title={segment.highlight.note} className="rounded bg-gold/20 px-0.5 text-text">{segment.text}</mark>:segment.text)}</p>
  </div>
 </details>;
}
