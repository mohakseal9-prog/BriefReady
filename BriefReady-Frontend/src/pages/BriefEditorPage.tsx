import {useEffect,useMemo,useRef,useState} from 'react';
import {useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,Check,Download,FileText,KeyRound,Save,Sparkles} from 'lucide-react';
import {Button} from '../components/ui/Button';
import {Card} from '../components/ui/Card';
import {Input} from '../components/ui/Input';
import {requests} from '../api/mocks';
import {briefFill,type BriefFillResult} from '../ai/briefFill';
import type {Highlight as BriefFillHighlight} from '../ai/verify';
import {useUIStore} from '../store/uiStore';
import {useRoomStore} from '../store/roomStore';
import type {ParsedResult} from '../api/types';
import {useAuth} from '../auth/AuthContext';

interface BriefFields{client:string;company:string;project:string;objective:string;deliverables:string;timeline:string;budget:string;requirements:string}
type FieldKey=keyof BriefFields;
const fieldMap={client:'client',company:'company',project:'project',objective:'objective',timeline:'timeline',budget:'budget',deliverables:'deliverables',requirements:'requirements'} as const;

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
 const{id}=useParams();
 const{user}=useAuth();
 const addBrief=useUIStore(state=>state.addBrief);
 const addClientNotification=useRoomStore(state=>state.addClientNotification);
 const selectedBrief=useUIStore(state=>id?state.briefs.find(brief=>brief.id===id):undefined);
 const room=useRoomStore(state=>id?state.rooms.find(item=>item.id===id):undefined);
 const base=selectedBrief?{
  id:selectedBrief.id,clientName:selectedBrief.clientName,clientEmail:selectedBrief.clientEmail??'',company:'',
  projectName:selectedBrief.title,category:selectedBrief.category,status:'Complete' as const,
  createdAt:selectedBrief.createdAt,budget:selectedBrief.budget,timeline:selectedBrief.deadline,
  objective:selectedBrief.description,originalEmail:selectedBrief.originalEmail,
  missingInformation:selectedBrief.missingInformation,requirements:selectedBrief.requirements
 }:(()=>{
  try{return(JSON.parse(sessionStorage.getItem('briefready.result')||'null') as ParsedResult|null)?.request??requests[0]}
  catch{return requests[0]}
 })();
 const email=base.originalEmail||'';
 const[brief,setBrief]=useState<BriefFields>({
  client:base.clientName,company:base.company,project:base.projectName,objective:base.objective??'',
  deliverables:(base.deliverables??[]).join('\n'),timeline:base.timeline??'',budget:base.budget??'',
  requirements:(base.requirements??[]).join('\n')
 });
 const briefRef=useRef(brief);
 const[notice,setNotice]=useState(false);
 const[aiLoading,setAiLoading]=useState(false);
 const[aiStatus,setAiStatus]=useState('');
 const[aiError,setAiError]=useState('');
 const[aiFilled,setAiFilled]=useState<Set<FieldKey>>(new Set());
 const[aiEvidence,setAiEvidence]=useState<Partial<Record<FieldKey,string>>>({});
 const[aiResult,setAiResult]=useState<BriefFillResult|null>(null);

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

 const fillWithAI=async()=>{
  if(!email||!user)return;
  setAiLoading(true);
  setAiError('');
  setAiStatus('Filling empty fields…');
  try{
   const cacheKey=`briefready.ai-fill:${hashEmail(email)}`;
   let result:BriefFillResult;
   const cached=sessionStorage.getItem(cacheKey);
   if(cached)result=JSON.parse(cached) as BriefFillResult;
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
   setAiResult(result);
   setAiStatus(result.source==='rules'?'Basic rules (AI unavailable)':'AI fill complete.');
  }catch{
   setAiError('AI fill is unavailable. You can continue editing the brief.');
   setAiStatus('');
  }finally{
   setAiLoading(false);
  }
 };

 const field=(key:FieldKey,label:string,multiline=false)=>{
  const badge=aiFilled.has(key)?<span title={aiEvidence[key]||'Filled from the original email'} className="ml-2 rounded-full bg-teal/10 px-2 py-0.5 text-[9px] font-bold text-teal">AI</span>:null;
  return <label key={key} className="block">
   <span className="mb-2 block text-xs font-semibold text-text">{label}{badge}</span>
   {multiline?<textarea rows={3} value={brief[key]} onChange={event=>update(key,event.target.value)} className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2.5 text-sm leading-6 text-text focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/>:<Input value={brief[key]} onChange={event=>update(key,event.target.value)}/>}
  </label>;
 };

 const save=()=>{
  const requirements=brief.requirements.split('\n').map(value=>value.trim()).filter(Boolean);
  const previousRequirements=(selectedBrief?.requirements??base.requirements??[]).map(value=>value.trim()).filter(Boolean);
  const changed=JSON.stringify(requirements)!==JSON.stringify(previousRequirements);
  addBrief({
   id:base.id,title:brief.project||'Untitled project',description:brief.objective,
   clientName:brief.client||'Client',deadline:brief.timeline||'',budget:brief.budget||'To confirm',
   category:base.category||'General',status:selectedBrief?.status??'Draft',
   createdAt:selectedBrief?.createdAt??new Date().toISOString().slice(0,10),
   ownerUid:selectedBrief?.ownerUid??user?.uid??'guest',role:selectedBrief?.role??'Freelancer',
   originalEmail:base.originalEmail,clientEmail:base.clientEmail,
   missingInformation:base.missingInformation,requirements
  });
  if(room&&changed)addClientNotification(room.id,'Your freelancer updated the project requirements.');
  navigate('/dashboard');
 };

 const highlights=useMemo(()=>aiResult?.highlights??[],[aiResult]);
 return <div className="mx-auto max-w-6xl">
  <button type="button" onClick={()=>navigate(id?'/dashboard':'/review')} className="no-print mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-navy"><ArrowLeft size={14}/> {id?'Back to dashboard':'Back to review'}</button>
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
   <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.15em] text-teal">FINALIZE YOUR PROJECT</p><h1 className="font-heading text-3xl font-semibold text-navy">Project brief</h1><p className="mt-2 text-sm text-muted">Polish the details and prepare a client-ready summary.</p></div>
   <div className="flex flex-wrap gap-2">
    <Button className="no-print" variant="secondary" onClick={fillWithAI} disabled={aiLoading||!email||!user} icon={<Sparkles size={15}/>}>{aiLoading?'Filling…':'✨ AI fill'}</Button>
    <Button className="no-print" variant="secondary" onClick={()=>{window.print();setNotice(true)}} icon={<Download size={15}/>}>Generate PDF</Button>
    <Button className="no-print" onClick={save} icon={<Save size={15}/>}>Save to workspace</Button>
   </div>
  </div>
  <p aria-live="polite" className="mb-4 text-xs text-muted">{aiStatus}</p>
  {aiError&&<p role="alert" className="mb-4 text-xs text-red-600">{aiError}</p>}
  {room&&<Card className="mb-5 p-4 sm:p-5"><div className="mb-3 flex items-center gap-2 text-teal"><KeyRound size={15}/><p className="text-[10px] font-bold uppercase tracking-[.12em]">Client room access</p></div><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg border border-border bg-surfaceLight p-3"><p className="text-[9px] font-semibold uppercase tracking-[.1em] text-muted">Room ID</p><p className="mt-1 font-mono text-sm font-bold text-navy">{room.id}</p></div><div className="rounded-lg border border-border bg-surfaceLight p-3"><p className="text-[9px] font-semibold uppercase tracking-[.1em] text-muted">Access key</p><p className="mt-1 font-mono text-sm font-bold text-navy">{room.key}</p></div></div></Card>}
  {email&&<OriginalEmailCard email={email} highlights={highlights}/>}
  <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
   <Card className="p-5 sm:p-6">
    <div className="mb-5 flex items-center justify-between border-b border-border pb-4"><div><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">PROJECT OVERVIEW</p><h2 className="mt-1 font-heading text-base font-semibold text-navy">Make it yours.</h2></div><span className="rounded-full bg-gold/10 px-2.5 py-1 text-[9px] font-semibold text-amber-700">DRAFT</span></div>
    <div className="grid gap-4 sm:grid-cols-2">{field('client','Client name')}{field('company','Company')}{field('project','Project name')}{field('timeline','Timeline')}{field('budget','Budget')}{field('objective','Project objectives',true)}{field('deliverables','Deliverables — one per line',true)}<div className="sm:col-span-2">{field('requirements','Requirements and notes',true)}</div></div>
    {notice&&<p className="mt-4 flex items-center gap-2 text-xs font-medium text-teal"><Check size={15}/>In the print dialog, choose “Save as PDF”.</p>}
   </Card>
   <Card className="overflow-hidden"><div className="flex items-center gap-2 border-b border-border bg-surfaceLight/60 px-5 py-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-teal/10 text-teal"><FileText size={15}/></span><span className="text-[10px] font-bold uppercase tracking-[.1em] text-muted">LIVE PREVIEW</span></div><div className="p-5 sm:p-6"><p className="font-heading text-sm font-bold text-navy">Brief<span className="text-teal">Ready</span></p><div className="my-4 h-px bg-border"/><p className="text-[9px] font-bold uppercase tracking-[.14em] text-teal">PROJECT BRIEF</p><h2 className="mt-2 font-heading text-xl font-semibold text-navy">{brief.project||'Untitled project'}</h2><p className="mt-1 text-[10px] text-muted">Prepared for {brief.client||'Client'} · {brief.company||'Company'}</p><div className="mt-6 space-y-5"><PreviewSection title="THE OBJECTIVE" text={brief.objective||'Project objectives will appear here.'}/><PreviewSection title="DELIVERABLES" text={brief.deliverables||'Deliverables will appear here.'}/><PreviewSection title="REQUIREMENTS" text={brief.requirements||'Additional notes will appear here.'}/></div><div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-4"><div><p className="text-[9px] font-bold text-muted">TIMELINE</p><p className="mt-1 text-xs font-medium text-text">{brief.timeline||'To confirm'}</p></div><div><p className="text-[9px] font-bold text-muted">BUDGET</p><p className="mt-1 text-xs font-medium text-text">{brief.budget||'To confirm'}</p></div></div></div></Card>
  </div>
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

function PreviewSection({title,text}:{title:string;text:string}){return <section><h3 className="text-[9px] font-bold tracking-[.12em] text-muted">{title}</h3><p className="mt-1.5 whitespace-pre-wrap text-xs leading-5 text-text">{text}</p></section>}
