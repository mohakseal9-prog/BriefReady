import {useEffect,useMemo,useRef,useState} from 'react';
import {arrayUnion,doc,serverTimestamp,updateDoc} from 'firebase/firestore';
import {Check,LockKeyhole,Save} from 'lucide-react';
import {auth,db} from '../firebase';
import type {RoomData,RoomViewer} from '../api/roomTypes';
import {Card} from './ui/Card';

interface FreelancerDraft{
 projectName:string;
 objective:string;
 deliverables:string;
 requirements:string;
 timeline:string;
 quote:string;
 notes:string;
}

interface ClientDraft{
 name:string;
 company:string;
 contactEmail:string;
 audience:string;
 brandAssets:string;
 references:string;
 approver:string;
 notes:string;
 answers:Record<string,string>;
}

function freelancerDraft(room:RoomData):FreelancerDraft{
 return{
  projectName:room.freelancer.projectName||'',objective:room.freelancer.objective||'',
  deliverables:(room.freelancer.deliverables||[]).join('\n'),
  requirements:(room.freelancer.requirements||[]).join('\n'),
  timeline:room.freelancer.timeline||'',quote:room.freelancer.quote||'',notes:room.freelancer.notes||''
 };
}

function clientDraft(room:RoomData):ClientDraft{
 return{
  name:room.client.name||'',company:room.client.company||'',contactEmail:room.client.contactEmail||'',
  audience:room.client.audience||'',brandAssets:room.client.brandAssets||'',references:room.client.references||'',
  approver:room.client.approver||'',notes:room.client.notes||'',answers:{...(room.client.answers||{})}
 };
}

function splitLines(value:string){return value.split('\n').map(item=>item.trim()).filter(Boolean)}

function relativeTime(date:Date|null){
 if(!date)return 'just now';
 const seconds=Math.max(0,Math.floor((Date.now()-date.getTime())/1000));
 if(seconds<5)return 'just now';
 if(seconds<60)return `${seconds}s ago`;
 if(seconds<3600)return `${Math.floor(seconds/60)}m ago`;
 return `${Math.floor(seconds/3600)}h ago`;
}

export function BriefSections({room,viewer}:{room:RoomData;viewer:RoomViewer}){
 const ownFreelancer=viewer==='freelancer';
 const[freelancer,setFreelancer]=useState(()=>freelancerDraft(room));
 const[client,setClient]=useState(()=>clientDraft(room));
 const[dirty,setDirty]=useState(false);
 const dirtyRef=useRef(false);
 const lastEditedRef=useRef(room.lastEditedBy);
 const[toast,setToast]=useState('');
 const[saving,setSaving]=useState(false);
 const[saveError,setSaveError]=useState('');
 const[saved,setSaved]=useState(false);
 const[now,setNow]=useState(()=>Date.now());

 useEffect(()=>{
  if(!dirtyRef.current)setFreelancer(freelancerDraft(room));
 },[room.freelancer]);
 useEffect(()=>{
  if(!dirtyRef.current)setClient(clientDraft(room));
 },[room.client]);
 useEffect(()=>{
  const timer=window.setInterval(()=>setNow(Date.now()),5000);
  return()=>window.clearInterval(timer);
 },[]);
 useEffect(()=>{
  if(lastEditedRef.current&&lastEditedRef.current!==room.lastEditedBy&&room.lastEditedBy!==auth?.currentUser?.uid){
   setToast(`${ownFreelancer?'Client':'Freelancer'} updated this room.`);
   window.setTimeout(()=>setToast(''),3500);
  }
  lastEditedRef.current=room.lastEditedBy;
 },[room.lastEditedBy,room.updatedAt,ownFreelancer]);

 const markDirty=()=>{dirtyRef.current=true;setDirty(true);setSaved(false);setSaveError('')};
 const updateFreelancer=(key:keyof FreelancerDraft,value:string)=>{setFreelancer(current=>({...current,[key]:value}));markDirty()};
 const updateClient=(key:keyof ClientDraft,value:string)=>{setClient(current=>({...current,[key]:value}));markDirty()};
 const updateAnswer=(qid:string,value:string)=>{setClient(current=>({...current,answers:{...current.answers,[qid]:value}}));markDirty()};

 const save=async()=>{
  if(!db||!auth?.currentUser){setSaveError('Sign in again to save this room.');return}
  setSaving(true);setSaveError('');
  try{
   const uid=auth.currentUser.uid;
   const ref=doc(db,'rooms',room.id);
   if(ownFreelancer){
    const current=freelancerDraft(room);
    const changedFields=(Object.keys(current) as Array<keyof FreelancerDraft>).filter(key=>{
     if(key==='deliverables'||key==='requirements')return JSON.stringify(splitLines(freelancer[key]))!==JSON.stringify(splitLines(current[key]));
     return freelancer[key]!==current[key];
    });
    if(changedFields.length===0){dirtyRef.current=false;setDirty(false);setSaved(true);return}
    const update:Record<string,unknown>={
     'freelancer.projectName':freelancer.projectName,
     'freelancer.objective':freelancer.objective,
     'freelancer.deliverables':splitLines(freelancer.deliverables),
     'freelancer.requirements':splitLines(freelancer.requirements),
     'freelancer.timeline':freelancer.timeline,
     'freelancer.quote':freelancer.quote,
     'freelancer.notes':freelancer.notes,
     updatedAt:serverTimestamp(),
     lastEditedBy:uid,
     clientNotifications:arrayUnion({id:`NOTICE-${Date.now()}`,text:'Your freelancer updated the project requirements.',createdAt:new Date().toISOString()})
    };
    await updateDoc(ref,update);
   }else{
    const current=clientDraft(room);
    const changedFields=(Object.keys(current) as Array<keyof ClientDraft>).filter(key=>{
     if(key==='answers')return JSON.stringify(client.answers)!==JSON.stringify(current.answers);
     return client[key]!==current[key];
    });
    if(changedFields.length===0){dirtyRef.current=false;setDirty(false);setSaved(true);return}
    const update:Record<string,unknown>={
     'client.name':client.name,'client.company':client.company,'client.contactEmail':client.contactEmail,
     'client.audience':client.audience,'client.brandAssets':client.brandAssets,'client.references':client.references,
     'client.approver':client.approver,'client.notes':client.notes,'client.answers':client.answers,
     updatedAt:serverTimestamp(),lastEditedBy:uid,
     changeRequests:arrayUnion({id:`REQ-${Date.now()}`,text:`Client updated: ${changedFields.join(', ')}`,createdAt:new Date().toISOString()})
    };
    await updateDoc(ref,update);
   }
   dirtyRef.current=false;setDirty(false);setSaved(true);
  }catch{
   setSaveError('Unable to save this room. Please try again.');
  }finally{
   setSaving(false);
  }
 };

 const updatedDate=useMemo(()=>room.updatedAt?.toDate?.()||null,[room.updatedAt,now]);
 const editor=room.lastEditedBy===room.ownerUid?'freelancer':'client';
 const liveLabel=`Live · updated ${relativeTime(updatedDate)} by ${editor}`;

 return <>
  <div aria-live="polite" role="status" className="mb-4 text-[10px] font-semibold text-teal">{liveLabel}</div>
  <div className="grid gap-5 md:grid-cols-2">
   <Section title="Freelancer brief" caption="Managed by your freelancer" viewer={ownFreelancer} room={room} freelancer={freelancer} client={client} onFreelancer={updateFreelancer} onClient={updateClient} onAnswer={updateAnswer} onSave={save} saving={saving} saved={saved} error={saveError} dirty={dirty}/>
   <Section title="Client details" caption="Managed by your client" viewer={!ownFreelancer} room={room} freelancer={freelancer} client={client} onFreelancer={updateFreelancer} onClient={updateClient} onAnswer={updateAnswer} onSave={save} saving={saving} saved={saved} error={saveError} dirty={dirty}/>
  </div>
  {toast&&<div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-navy px-4 py-3 text-xs font-semibold text-onNavy shadow-2xl">{toast}</div>}
 </>;
}

interface SectionProps{
 title:string;
 caption:string;
 viewer:boolean;
 room:RoomData;
 freelancer:FreelancerDraft;
 client:ClientDraft;
 onFreelancer:(key:keyof FreelancerDraft,value:string)=>void;
 onClient:(key:keyof ClientDraft,value:string)=>void;
 onAnswer:(qid:string,value:string)=>void;
 onSave():Promise<void>;
 saving:boolean;
 saved:boolean;
 error:string;
 dirty:boolean;
}

function Section({title,caption,viewer,room,freelancer,client,onFreelancer,onClient,onAnswer,onSave,saving,saved,error,dirty}:SectionProps){
 const isFreelancer=title==='Freelancer brief';
 const fields=isFreelancer?[
  ['projectName','Project name'],['objective','Objective'],['deliverables','Deliverables — one per line'],
  ['requirements','Requirements — one per line'],['timeline','Timeline'],['quote','Quote'],['notes','Notes']
 ] as const:[
  ['name','Client name'],['company','Company'],['contactEmail','Contact email'],['audience','Audience'],
  ['brandAssets','Brand assets'],['references','References'],['approver','Approver'],['notes','Notes']
 ] as const;
 return <Card className="p-5 sm:p-6" aria-readonly={!viewer}>
  <div className="mb-5 flex items-start justify-between gap-3 border-b border-border pb-4">
   <div><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">{title}</p><h2 className="mt-1 font-heading text-base font-semibold text-navy">{viewer?'Your section':'Read-only section'}</h2></div>
   {!viewer&&<span className="inline-flex items-center gap-1 rounded-full bg-surfaceLight px-2.5 py-1 text-[9px] font-semibold text-muted"><LockKeyhole size={11}/>Locked</span>}
  </div>
  {!viewer&&<p className="mb-4 text-[10px] text-muted">{caption}</p>}
  <div className="space-y-4">
   {fields.map(([key,label])=>{
    const value=isFreelancer?freelancer[key as keyof FreelancerDraft]:client[key as keyof ClientDraft];
    const text=typeof value==='string'?value:'';
    return <label key={key} className="block"><span className="mb-1.5 block text-xs font-semibold text-text">{label}</span>
     {viewer?<textarea rows={key==='objective'||key==='notes'||key==='deliverables'||key==='requirements'?3:1} value={text} onChange={event=>isFreelancer?onFreelancer(key as keyof FreelancerDraft,event.target.value):onClient(key as keyof ClientDraft,event.target.value)} className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2.5 text-sm leading-6 text-text focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/>:<p className="whitespace-pre-wrap rounded-lg bg-surfaceLight px-3 py-2.5 text-sm leading-6 text-text">{text||'Not provided'}</p>}
    </label>;
   })}
   {!isFreelancer&&room.questions.map(question=><label key={question.id} className="block"><span className="mb-1.5 block text-xs font-semibold text-text">{question.question}</span>{viewer?<textarea rows={2} value={client.answers[question.id]||''} onChange={event=>onAnswer(question.id,event.target.value)} className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2.5 text-sm leading-6 text-text focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/>:<p className="whitespace-pre-wrap rounded-lg bg-surfaceLight px-3 py-2.5 text-sm leading-6 text-text">{room.client.answers[question.id]||'Not answered'}</p>}</label>)}
  </div>
  {viewer&&<div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4"><button type="button" disabled={saving||!dirty} onClick={()=>void onSave()} className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2.5 text-xs font-bold text-navy disabled:cursor-not-allowed disabled:opacity-50"><Save size={14}/>{saving?'Saving…':'Save changes'}</button>{saved&&<span role="status" className="inline-flex items-center gap-1 text-xs text-teal"><Check size={14}/>Saved</span>}{error&&<p role="alert" className="text-xs text-red-600">{error}</p>}</div>}
 </Card>;
}
