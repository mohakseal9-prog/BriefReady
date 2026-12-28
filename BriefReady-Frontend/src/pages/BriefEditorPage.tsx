import {useMemo,useState} from 'react';
import {useNavigate,useParams} from 'react-router-dom';
<<<<<<< HEAD
import {doc,serverTimestamp,updateDoc} from 'firebase/firestore';
import {ArrowLeft,Download,Sparkles} from 'lucide-react';
=======
import {ArrowLeft,Check,Download,FileText,KeyRound,MessageCircle,Save,Sparkles} from 'lucide-react';
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
import {Button} from '../components/ui/Button';
import {BriefSections} from '../components/BriefSections';
import {RoomAccessPanel} from '../components/RoomAccessPanel';
import {briefFill,type BriefFillResult} from '../ai/briefFill';
import type {Highlight as BriefFillHighlight} from '../ai/verify';
import {auth,db} from '../firebase';
import {useAuth} from '../auth/AuthContext';
<<<<<<< HEAD
import {useRoom} from '../hooks/useRoom';
=======
import {apiFetch} from '../api/client';

interface BriefFields{client:string;company:string;project:string;objective:string;audience:string;deliverables:string;timeline:string;budget:string;requirements:string}
type FieldKey=keyof BriefFields;
const fieldMap:Partial<Record<FieldKey,keyof BriefFillResult['fields']>>={client:'client',company:'company',project:'project',objective:'objective',timeline:'timeline',budget:'budget',deliverables:'deliverables',requirements:'requirements'};
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e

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
<<<<<<< HEAD
 const{room,loading,error,notFound,forbidden}=useRoom(id);
 const[aiLoading,setAiLoading]=useState(false);
 const[aiStatus,setAiStatus]=useState('');
 const[aiError,setAiError]=useState('');
=======
 const addBrief=useUIStore(state=>state.addBrief);
 const addClientNotification=useRoomStore(state=>state.addClientNotification);
 const editorRoomId=id||(typeof window!=='undefined'?sessionStorage.getItem('briefready.roomId')||undefined:undefined);
 const selectedBrief=useUIStore(state=>editorRoomId?state.briefs.find(brief=>brief.id===editorRoomId):undefined);
 const room=useRoomStore(state=>editorRoomId?state.rooms.find(item=>item.id===editorRoomId):undefined);
 const base=selectedBrief?{
  id:selectedBrief.id,clientName:selectedBrief.clientName,clientEmail:selectedBrief.clientEmail??'',company:'',
  projectName:selectedBrief.title,category:selectedBrief.category,status:'Complete' as const,
  createdAt:selectedBrief.createdAt,budget:selectedBrief.budget,timeline:selectedBrief.deadline,
  objective:selectedBrief.description,targetAudience:selectedBrief.targetAudience,deliverables:selectedBrief.deliverables,originalEmail:selectedBrief.originalEmail,
  missingInformation:selectedBrief.missingInformation,requirements:selectedBrief.requirements
 }:(()=>{
  try{return(JSON.parse(sessionStorage.getItem('briefready.result')||'null') as ParsedResult|null)?.request??requests[0]}
  catch{return requests[0]}
 })();
 const email=base.originalEmail||'';
 const[brief,setBrief]=useState<BriefFields>({
  client:base.clientName,company:base.company,project:base.projectName,objective:base.objective??'',audience:base.targetAudience??'',
  deliverables:(base.deliverables??[]).join('\n'),timeline:base.timeline??'',budget:base.budget??'',
  requirements:(base.requirements??[]).join('\n')
 });
 const briefRef=useRef(brief);
 const[notice,setNotice]=useState(false);
 const[aiLoading,setAiLoading]=useState(false);
 const[aiStatus,setAiStatus]=useState('');
 const[aiError,setAiError]=useState('');
 const[saveBusy,setSaveBusy]=useState(false);
 const[saveError,setSaveError]=useState('');
 const[clientMessage,setClientMessage]=useState('');
 const[messageBusy,setMessageBusy]=useState(false);
 const[messageStatus,setMessageStatus]=useState('');
 const[followUpQuestion,setFollowUpQuestion]=useState('');
 const[questionBusy,setQuestionBusy]=useState(false);
 const[questionStatus,setQuestionStatus]=useState('');
 const[aiFilled,setAiFilled]=useState<Set<FieldKey>>(new Set());
 const[aiEvidence,setAiEvidence]=useState<Partial<Record<FieldKey,string>>>({});
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
 const[aiResult,setAiResult]=useState<BriefFillResult|null>(null);
 const highlights=useMemo(()=>aiResult?.highlights??[],[aiResult]);

<<<<<<< HEAD
 if(loading)return <main className="grid min-h-screen place-items-center"><p className="text-sm text-muted">Loading project brief…</p></main>;
 if(error||forbidden)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project brief unavailable</h1><p className="mt-2 text-sm text-muted">{error||'You do not have access to this room.'}</p></div></main>;
 if(notFound||!room)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project brief not found</h1><p className="mt-2 text-sm text-muted">Return to the dashboard and choose another room.</p></div></main>;
=======
 useEffect(()=>{
  if(!room)return;
  const request=room.parsed.request;
  const next:BriefFields={client:request.clientName||'',company:request.company||'',project:request.projectName||'',objective:request.objective||'',audience:request.targetAudience||'',deliverables:(request.deliverables||[]).join('\n'),timeline:request.timeline||'',budget:request.budget||'',requirements:(request.requirements||[]).join('\n')};
  briefRef.current=next;setBrief(next);
 },[room?.updatedAt]);

 useEffect(()=>{
  if(id)return;
  try{
   const edited=JSON.parse(sessionStorage.getItem('briefready.edited')||'null') as Record<string,string>|null;
   if(edited)setBrief(current=>{
    const next={...current,
     client:edited['Client name']??edited.Client??current.client,
     company:edited.Company??current.company,
     project:edited.Project??current.project,
     objective:edited.Objective??current.objective,
     audience:edited['Target audience']??current.audience,
     budget:edited.Budget??current.budget,
     timeline:edited.Timeline??current.timeline
    };
    briefRef.current=next;
    return next;
   });
  }catch{}
 },[id]);

 const update=(key:FieldKey,value:string)=>{
  const next={...briefRef.current,[key]:value};
  briefRef.current=next;
  setBrief(next);
  setNotice(false);
  setAiFilled(current=>{const next=new Set(current);next.delete(key);return next});
 };
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e

 const email=room.request.originalEmail||'';
 const fillWithAI=async()=>{
  if(!email||!user||!db||!auth?.currentUser)return;
  setAiLoading(true);setAiError('');setAiStatus('Filling empty freelancer fields…');
  try{
   const cacheKey=`briefready.ai-fill:${hashEmail(email)}`;
   let result:BriefFillResult;
   const cached=sessionStorage.getItem(cacheKey);
   if(cached)result=JSON.parse(cached) as BriefFillResult;
<<<<<<< HEAD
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
=======
   else{
    result=await briefFill(email);
    sessionStorage.setItem(cacheKey,JSON.stringify(result));
   }
   const evidence:Partial<Record<FieldKey,string>>={};
   const filled=new Set<FieldKey>();
    const current=briefRef.current;
    const next={...current};
    for(const key of Object.keys(fieldMap) as FieldKey[]){
     if(current[key].trim())continue;
     const resultKey=fieldMap[key];
     if(!resultKey)continue;
     const value=result.fields[resultKey];
     const text=Array.isArray(value)?value.join('\n'):value;
     if(!text.trim())continue;
     next[key]=text;
     filled.add(key);
     const quote=result.evidence[resultKey];
     if(quote)evidence[key]=quote;
    }
    briefRef.current=next;
    setBrief(next);
   setAiFilled(filled);
   setAiEvidence(evidence);
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
   setAiResult(result);
   setAiStatus(result.source==='rules'?'Basic rules used (AI unavailable).':'AI fill complete.');
  }catch{
   setAiError('AI fill is unavailable. You can continue editing the brief.');
   setAiStatus('');
  }finally{
   setAiLoading(false);
  }
 };
<<<<<<< HEAD
=======

 const field=(key:FieldKey,label:string,multiline=false)=>{
  const badge=aiFilled.has(key)?<span title={aiEvidence[key]||'Filled from the original email'} className="ml-2 rounded-full bg-teal/10 px-2 py-0.5 text-[9px] font-bold text-teal">AI</span>:null;
  return <label key={key} className="block">
   <span className="mb-2 block text-xs font-semibold text-text">{label}{badge}</span>
   {multiline?<textarea rows={3} value={brief[key]} onChange={event=>update(key,event.target.value)} className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2.5 text-sm leading-6 text-text focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/>:<Input value={brief[key]} onChange={event=>update(key,event.target.value)}/>}
  </label>;
 };

 const save=async()=>{
  setSaveBusy(true);setSaveError('');
  const requirements=brief.requirements.split('\n').map(value=>value.trim()).filter(Boolean);
  const previousRequirements=(selectedBrief?.requirements??base.requirements??[]).map(value=>value.trim()).filter(Boolean);
  const changed=JSON.stringify(requirements)!==JSON.stringify(previousRequirements);
  if(room&&user){
   try{await apiFetch(`/rooms/${encodeURIComponent(room.id)}`,{method:'PATCH',body:JSON.stringify({clientName:brief.client,company:brief.company,projectName:brief.project,objective:brief.objective,targetAudience:brief.audience,timeline:brief.timeline,budget:brief.budget,deliverables:brief.deliverables.split('\n').map(value=>value.trim()).filter(Boolean),requirements})},await user.getIdToken());if(changed){const message='Your freelancer updated the project requirements.';await apiFetch(`/rooms/${encodeURIComponent(room.id)}/notify-client`,{method:'POST',body:JSON.stringify({message})},await user.getIdToken());addClientNotification(room.id,message)}}
   catch(err){setSaveError(err instanceof Error?err.message:'Your brief could not be saved. Please try again.');setSaveBusy(false);return}
  }
  addBrief({
   id:base.id,title:brief.project||'Untitled project',description:brief.objective,
   clientName:brief.client||'Client',deadline:brief.timeline||'',budget:brief.budget||'To confirm',
   category:base.category||'General',status:selectedBrief?.status??'Draft',
   createdAt:selectedBrief?.createdAt??new Date().toISOString().slice(0,10),
   ownerUid:selectedBrief?.ownerUid??user?.uid??'guest',role:selectedBrief?.role??'Freelancer',
   originalEmail:base.originalEmail,clientEmail:base.clientEmail,
   missingInformation:base.missingInformation,requirements,targetAudience:brief.audience,deliverables:brief.deliverables.split('\n').map(value=>value.trim()).filter(Boolean)
  });
  setSaveBusy(false);
  navigate('/dashboard');
 };

 const sendClientMessage=async()=>{if(!room||!user||clientMessage.trim().length<2)return;setMessageBusy(true);setMessageStatus('');try{const message=clientMessage.trim();await apiFetch(`/rooms/${encodeURIComponent(room.id)}/notify-client`,{method:'POST',body:JSON.stringify({message})},await user.getIdToken());addClientNotification(room.id,message);setClientMessage('');setMessageStatus('Message sent to the client workspace.')}catch(err){setMessageStatus(err instanceof Error?err.message:'Message could not be sent.')}finally{setMessageBusy(false)}};
 const askClientQuestion=async()=>{if(!room||!user||followUpQuestion.trim().length<5)return;setQuestionBusy(true);setQuestionStatus('');try{await apiFetch(`/rooms/${encodeURIComponent(room.id)}/questions`,{method:'POST',body:JSON.stringify({question:followUpQuestion.trim()})},await user.getIdToken());setFollowUpQuestion('');setQuestionStatus('Question sent. The client will see a notification.')}catch(err){setQuestionStatus(err instanceof Error?err.message:'Question could not be sent.')}finally{setQuestionBusy(false)}};

 const highlights=useMemo(()=>aiResult?.highlights??[],[aiResult]);
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
 return <div className="mx-auto max-w-6xl">
  <button type="button" onClick={()=>navigate('/dashboard')} className="no-print mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-navy"><ArrowLeft size={14}/> Back to dashboard</button>
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
<<<<<<< HEAD
   <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.15em] text-teal">FINALIZE YOUR PROJECT</p><h1 className="font-heading text-3xl font-semibold text-navy">Project brief</h1><p className="mt-2 text-sm text-muted">Edit your side and see client updates live.</p></div>
   <div className="flex flex-wrap gap-2"><Button className="no-print" variant="secondary" onClick={()=>void fillWithAI()} disabled={aiLoading||!email||!user} icon={<Sparkles size={15}/>}>{aiLoading?'Filling…':'AI fill'}</Button><Button className="no-print" variant="secondary" onClick={()=>window.print()} icon={<Download size={15}/>}>Generate PDF</Button></div>
  </div>
  <p aria-live="polite" className="mb-4 text-xs text-muted">{aiStatus}</p>
  {aiError&&<p role="alert" className="mb-4 text-xs text-red-600">{aiError}</p>}
  <RoomAccessPanel roomId={room.id}/>
  {email&&<OriginalEmailCard email={email} highlights={highlights}/>}
  <div className="mt-5"><BriefSections room={room} viewer="freelancer"/></div>
=======
   <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.15em] text-teal">FINALIZE YOUR PROJECT</p><h1 className="font-heading text-3xl font-semibold text-navy">Project brief</h1><p className="mt-2 text-sm text-muted">Polish the details and prepare a client-ready summary.</p></div>
   <div className="flex flex-wrap gap-2">
    <Button className="no-print" variant="secondary" onClick={fillWithAI} disabled={aiLoading||!email||!user} icon={<Sparkles size={15}/>}>{aiLoading?'Filling…':'✨ AI fill'}</Button>
    <Button className="no-print" variant="secondary" onClick={()=>{window.print();setNotice(true)}} icon={<Download size={15}/>}>Generate PDF</Button>
    <Button className="no-print" onClick={()=>void save()} disabled={saveBusy} icon={<Save size={15}/>}>{saveBusy?'Saving…':'Save to workspace'}</Button>
   </div>
  </div>
  <p aria-live="polite" className="mb-4 text-xs text-muted">{aiStatus}</p>
  {aiError&&<p role="alert" className="mb-4 text-xs text-red-600">{aiError}</p>}
  {saveError&&<p role="alert" className="mb-4 text-xs text-red-600">{saveError}</p>}
  {room&&<Card className="mb-5 p-4 sm:p-5"><div className="mb-3 flex items-center gap-2 text-teal"><KeyRound size={16}/><p className="text-sm font-bold">Client access details</p></div><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg border border-border bg-surfaceLight p-3"><p className="text-xs font-semibold text-muted">Project access code</p><p className="mt-1 font-mono text-base font-bold text-navy">{room.id}</p></div><div className="rounded-lg border border-border bg-surfaceLight p-3"><p className="text-xs font-semibold text-muted">Access password</p><p className="mt-1 font-mono text-base font-bold text-navy">{room.key}</p></div></div></Card>}
  {room&&<Card className="mb-5 p-4 sm:p-5"><p className="mb-3 flex items-center gap-2 text-sm font-bold text-navy"><MessageCircle size={16} className="text-teal"/>Message your client</p><textarea value={clientMessage} onChange={event=>setClientMessage(event.target.value)} rows={3} placeholder="Share an update, question, or next step…" className="w-full rounded-lg border border-border bg-surfaceLight px-3 py-3 text-sm leading-6 text-text focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/><div className="mt-3 flex flex-wrap items-center gap-3"><Button variant="secondary" onClick={()=>void sendClientMessage()} disabled={messageBusy||clientMessage.trim().length<2}>{messageBusy?'Sending…':'Send message'}</Button>{messageStatus&&<span role="status" className="text-sm text-teal">{messageStatus}</span>}</div></Card>}
  {room&&<Card className="mb-5 p-4 sm:p-5"><p className="mb-3 text-sm font-bold text-navy">Ask the client a follow-up question</p><textarea value={followUpQuestion} onChange={event=>setFollowUpQuestion(event.target.value)} rows={2} placeholder="For example: When do you need the project delivered?" className="w-full rounded-lg border border-border bg-surfaceLight px-3 py-3 text-sm leading-6 text-text focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/><div className="mt-3 flex flex-wrap items-center gap-3"><Button variant="secondary" onClick={()=>void askClientQuestion()} disabled={questionBusy||followUpQuestion.trim().length<5}>{questionBusy?'Sending…':'Ask question'}</Button>{questionStatus&&<span role="status" className="text-sm text-teal">{questionStatus}</span>}</div></Card>}
  {room&&Object.keys(room.answers).length>0&&<Card className="mb-5 p-4 sm:p-5"><p className="mb-3 text-sm font-bold text-teal">Client follow-up details · saved</p><div className="space-y-3">{Object.entries(room.answers).map(([questionId,answer])=><div key={questionId} className="border-t border-border pt-3 first:border-0 first:pt-0"><p className="text-sm font-semibold text-navy">{room.questions.find(question=>question.id===questionId)?.question||'Client response'}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-text">{answer}</p></div>)}</div></Card>}
  {email&&<OriginalEmailCard email={email} highlights={highlights}/>}
  <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
   <Card className="p-5 sm:p-6">
    <div className="mb-5 flex items-center justify-between border-b border-border pb-4"><div><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">PROJECT OVERVIEW</p><h2 className="mt-1 font-heading text-base font-semibold text-navy">Make it yours.</h2></div><span className="rounded-full bg-gold/10 px-2.5 py-1 text-[9px] font-semibold text-amber-700">DRAFT</span></div>
    <div className="grid gap-4 sm:grid-cols-2">{field('client','Client name')}{field('company','Company')}{field('project','Project name')}{field('timeline','Timeline')}{field('budget','Budget')}{field('audience','Target audience')}{field('objective','Project objectives',true)}{field('deliverables','Deliverables — one per line',true)}<div className="sm:col-span-2">{field('requirements','Requirements and notes',true)}</div></div>
    {notice&&<p className="mt-4 flex items-center gap-2 text-xs font-medium text-teal"><Check size={15}/>In the print dialog, choose “Save as PDF”.</p>}
   </Card>
   <Card className="overflow-hidden"><div className="flex items-center gap-2 border-b border-border bg-surfaceLight/60 px-5 py-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-teal/10 text-teal"><FileText size={15}/></span><span className="text-[10px] font-bold uppercase tracking-[.1em] text-muted">LIVE PREVIEW</span></div><div className="p-5 sm:p-6"><p className="font-heading text-sm font-bold text-navy">Brief<span className="text-teal">Ready</span></p><div className="my-4 h-px bg-border"/><p className="text-[9px] font-bold uppercase tracking-[.14em] text-teal">PROJECT BRIEF</p><h2 className="mt-2 font-heading text-xl font-semibold text-navy">{brief.project||'Untitled project'}</h2><p className="mt-1 text-[10px] text-muted">Prepared for {brief.client||'Client'} · {brief.company||'Company'}</p><div className="mt-6 space-y-5"><PreviewSection title="THE OBJECTIVE" text={brief.objective||'Project objectives will appear here.'}/><PreviewSection title="DELIVERABLES" text={brief.deliverables||'Deliverables will appear here.'}/><PreviewSection title="REQUIREMENTS" text={brief.requirements||'Additional notes will appear here.'}/></div><div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-4"><div><p className="text-[9px] font-bold text-muted">TIMELINE</p><p className="mt-1 text-xs font-medium text-text">{brief.timeline||'To confirm'}</p></div><div><p className="text-[9px] font-bold text-muted">BUDGET</p><p className="mt-1 text-xs font-medium text-text">{brief.budget||'To confirm'}</p></div></div></div></Card>
  </div>
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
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
