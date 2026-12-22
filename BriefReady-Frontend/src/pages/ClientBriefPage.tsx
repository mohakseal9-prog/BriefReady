import {useEffect,useState} from 'react';
import {useParams} from 'react-router-dom';
import {CheckCircle2,MessageSquarePlus,Sparkles} from 'lucide-react';
import {useRoomStore} from '../store/roomStore';
import {useUIStore} from '../store/uiStore';

export function ClientBriefPage(){
 const{id=''}=useParams();
 const room=useRoomStore(state=>state.rooms.find(item=>item.id===id));
 const addBrief=useUIStore(state=>state.addBrief);
 const submitAnswers=useRoomStore(state=>state.submitAnswers);
 const addChangeRequest=useRoomStore(state=>state.addChangeRequest);
 const[answers,setAnswers]=useState<Record<string,string>>({});
 const[changeRequest,setChangeRequest]=useState('');
 const[saved,setSaved]=useState(false);
 const[requestSent,setRequestSent]=useState(false);

 useEffect(()=>{
  if(!room)return;
  setAnswers(room.answers);
  const request=room.parsed.request;
  addBrief({
   id:`${room.id}-CLIENT`,title:request.projectName,
   description:request.objective||'Client project brief',clientName:request.clientName,
   deadline:request.timeline||'To be confirmed',budget:request.budget||'To be confirmed',
   category:request.category,status:'Draft',createdAt:request.createdAt,
   ownerUid:room.ownerUid,role:'Client',originalEmail:request.originalEmail,
   clientEmail:request.clientEmail,missingInformation:room.parsed.missingInformation
  });
 },[room,addBrief]);

 if(!room)return <main className="grid min-h-screen place-items-center bg-surfaceLight p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project room not found</h1><p className="mt-2 text-sm text-muted">Return to Join as Client and enter the Room ID and access key again.</p></div></main>;
 const request=room.parsed.request;
 const submit=(event:React.FormEvent)=>{
  event.preventDefault();
  submitAnswers(room.id,answers);
  setSaved(true);
 };
 const sendRequest=(event:React.FormEvent)=>{
  event.preventDefault();
  if(changeRequest.trim().length<3)return;
  addChangeRequest(room.id,changeRequest);
  setChangeRequest('');
  setRequestSent(true);
 };

 return <main className="min-h-screen bg-surfaceLight px-5 py-8 sm:py-12">
  <div className="mx-auto max-w-4xl">
   <header className="mb-7 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-teal"><Sparkles size={19}/></span><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">CLIENT PROJECT ROOM</p><p className="mt-1 text-xs text-muted">{room.id} · secured session</p></div></header>
   <section className="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
    <p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">PROJECT BRIEF</p>
    <h1 className="mt-2 font-heading text-3xl font-semibold text-navy">{request.projectName}</h1>
    <p className="mt-3 text-sm leading-6 text-muted">{request.objective}</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-2">{Object.entries(room.parsed.extractedData).map(([label,value])=><div key={label} className="rounded-xl border border-border bg-surfaceLight p-4"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">{label}</p><p className="mt-1 text-xs font-semibold text-text">{value}</p></div>)}</div>
   </section>
   {room.parsed.missingInformation.length>0&&<section aria-label="Missing information" className="mt-5 rounded-2xl border border-border bg-surface p-5 shadow-card"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">Missing information</p><div className="mt-3 flex flex-wrap gap-2">{room.parsed.missingInformation.map(field=><span key={field} className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-[10px] font-semibold text-navy">{field}</span>)}</div></section>}
   <section className="mt-5 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
    <div className="mb-5"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">AI-GENERATED FOLLOW-UP</p><h2 className="mt-2 font-heading text-xl font-semibold text-navy">Help us make the brief clearer</h2><p className="mt-1 text-xs text-muted">Answer only what you know. Your freelancer will see these responses in the room.</p></div>
    <form onSubmit={submit} className="space-y-5">{room.questions.map(question=><label key={question.id} className="block rounded-xl border border-border p-4"><span className="flex items-start gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-teal/10 text-[9px] font-bold text-teal">{question.priority}</span><span><span className="block text-xs font-semibold leading-5 text-text">{question.question}</span><span className="mt-1 block text-[10px] leading-4 text-muted">{question.reason}</span></span></span>{question.options&&<span className="mt-3 flex flex-wrap gap-2">{question.options.map(option=><button key={option} type="button" onClick={()=>setAnswers(current=>({...current,[question.id]:option}))} className="rounded-full border border-teal/30 bg-teal/5 px-3 py-1.5 text-[10px] font-semibold text-teal transition hover:bg-teal/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">{option}</button>)}</span>}<textarea required rows={3} value={answers[question.id]||''} onChange={event=>setAnswers(current=>({...current,[question.id]:event.target.value}))} placeholder="Type your answer…" className="mt-3 w-full resize-y rounded-lg border border-border bg-surfaceLight px-3 py-2.5 text-xs leading-5 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></label>)}<div className="flex items-center gap-3"><button className="rounded-lg bg-teal px-5 py-3 text-xs font-bold text-navy">Send answers</button>{saved&&<span role="status" className="flex items-center gap-1.5 text-xs text-teal"><CheckCircle2 size={14}/>Answers saved</span>}</div></form>
   </section>
   <section className="mt-5 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
    <div className="flex items-start gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-gold/10 text-gold"><MessageSquarePlus size={18}/></span><div><h2 className="font-heading text-lg font-semibold text-navy">Request a further change</h2><p className="mt-1 text-xs text-muted">Describe any update or correction. It will notify your freelancer immediately.</p></div></div>
    <form onSubmit={sendRequest} className="mt-4"><textarea required rows={4} value={changeRequest} onChange={event=>{setChangeRequest(event.target.value);setRequestSent(false)}} placeholder="Example: Please add the mobile homepage to the deliverables…" className="w-full resize-y rounded-xl border border-border bg-surfaceLight px-4 py-3 text-sm leading-6 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/><div className="mt-3 flex items-center gap-3"><button disabled={changeRequest.trim().length<3} className="rounded-lg bg-navy px-5 py-3 text-xs font-bold text-white disabled:opacity-50">Make request</button>{requestSent&&<span role="status" className="text-xs text-teal">Request sent to your freelancer.</span>}</div></form>
   </section>
  </div>
 </main>;
}
