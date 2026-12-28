import {useState} from 'react';
import {useParams} from 'react-router-dom';
<<<<<<< HEAD
import {arrayUnion,doc,serverTimestamp,updateDoc} from 'firebase/firestore';
import {Bell,MessageSquarePlus,Sparkles} from 'lucide-react';
import {auth,db} from '../firebase';
import {useRoom} from '../hooks/useRoom';
import {BriefSections} from '../components/BriefSections';

export function ClientBriefPage(){
 const{id=''}=useParams();
 const{room,loading,error,notFound,forbidden}=useRoom(id);
 const[changeRequest,setChangeRequest]=useState('');
 const[requestSent,setRequestSent]=useState(false);
 const[requestError,setRequestError]=useState('');
 const[notificationDismissed,setNotificationDismissed]=useState(false);
 const[notificationError,setNotificationError]=useState('');
=======
import {ArrowLeft,Bell,CheckCircle2,MessageCircle,MessageSquarePlus,Sparkles} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useRoomStore} from '../store/roomStore';
import {useUIStore} from '../store/uiStore';
import {apiFetch} from '../api/client';

export function ClientBriefPage(){
 const {id=''}=useParams();
 const room=useRoomStore(state=>state.rooms.find(item=>item.id===id));
 const addBrief=useUIStore(state=>state.addBrief);
 const submitAnswers=useRoomStore(state=>state.submitAnswers);
 const addChangeRequest=useRoomStore(state=>state.addChangeRequest);
 const [answers,setAnswers]=useState<Record<string,string>>({});
 const [changeRequest,setChangeRequest]=useState('');
 const [saved,setSaved]=useState(false);
 const [requestSent,setRequestSent]=useState(false);
 const [submitError,setSubmitError]=useState('');
 const [sending,setSending]=useState(false);
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e

 if(loading)return <main className="grid min-h-screen place-items-center"><p className="text-sm text-muted">Loading project room…</p></main>;
 if(error||forbidden)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project room unavailable</h1><p className="mt-2 text-sm text-muted">{error||'You do not have access to this room.'}</p></div></main>;
 if(notFound||!room)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project room not found</h1><p className="mt-2 text-sm text-muted">Return to Join as Client and enter the Room ID and access key again.</p></div></main>;

<<<<<<< HEAD
 const notification=room.clientNotifications.find(item=>!room.clientDismissed.includes(item.id)&&!notificationDismissed);
 const dismissNotification=async()=>{
  if(!notification||!db||!auth?.currentUser)return;
  setNotificationError('');
  try{
   await updateDoc(doc(db,'rooms',room.id),{
    clientDismissed:arrayUnion(notification.id),
    updatedAt:serverTimestamp(),
    lastEditedBy:auth.currentUser.uid
   });
   setNotificationDismissed(true);
  }catch{
   setNotificationError('Unable to dismiss this update. Please try again.');
  }
 };
 const sendRequest=async(event:React.FormEvent)=>{
  event.preventDefault();
  if(changeRequest.trim().length<3||!db||!auth?.currentUser)return;
  setRequestError('');
  try{
   await updateDoc(doc(db,'rooms',room.id),{
    changeRequests:arrayUnion({id:`REQ-${Date.now()}`,text:`Client requested: ${changeRequest.trim()}`,createdAt:new Date().toISOString()}),
    updatedAt:serverTimestamp(),
    lastEditedBy:auth.currentUser.uid
   });
   setChangeRequest('');setRequestSent(true);
  }catch{
   setRequestError('Unable to send this request. Please try again.');
  }
 };

 return <main className="min-h-screen bg-surfaceLight px-5 py-8 sm:py-12">
  <div className="mx-auto max-w-6xl">
   <header className="mb-7 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-teal"><Sparkles size={19}/></span><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">CLIENT PROJECT ROOM</p><p className="mt-1 text-xs text-muted">{room.id} · live session</p></div></header>
   {notification&&<div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-teal/30 bg-teal/10 p-4"><Bell size={17} className="mt-0.5 shrink-0 text-teal"/><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-text">Freelancer update</p><p className="mt-1 text-[11px] leading-5 text-muted">{notification.text}</p>{notificationError&&<p role="alert" className="mt-2 text-xs text-red-600">{notificationError}</p>}</div><button type="button" onClick={()=>void dismissNotification()} className="text-[10px] font-semibold text-teal">Dismiss</button></div>}
   <section className="mb-5 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
=======
 if(!room)return <main className="grid min-h-screen place-items-center bg-surfaceLight p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project room not found</h1><p className="mt-2 text-sm text-muted">Return to Join as Client and enter the Room ID and access key again.</p></div></main>;
 const request=room.parsed.request;
 const unanswered=room.questions.filter(question=>!room.answers[question.id]?.trim());
 const freelancerQuestions=unanswered.filter(question=>question.askedByFreelancer);
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault();
  setSending(true);setSaved(false);setSubmitError('');
  try{await apiFetch(`/client/rooms/${encodeURIComponent(room.id)}/answers`,{method:'POST',body:JSON.stringify({key:room.key,answers})});submitAnswers(room.id,answers);setSaved(true)}
  catch(err){setSubmitError(err instanceof Error?err.message:'Your answers could not be sent. Please try again.')}
  finally{setSending(false)}
 };
 const sendRequest=async(event:React.FormEvent)=>{
  event.preventDefault();
  if(changeRequest.trim().length<3)return;
  setSending(true);setSubmitError('');
  try{await apiFetch(`/client/rooms/${encodeURIComponent(room.id)}/changes`,{method:'POST',body:JSON.stringify({key:room.key,text:changeRequest})});addChangeRequest(room.id,changeRequest);setChangeRequest('');setRequestSent(true)}
  catch(err){setSubmitError(err instanceof Error?err.message:'Your change request could not be sent. Please try again.')}
  finally{setSending(false)}
 };

 return <main className="min-h-screen bg-surfaceLight px-5 py-8 sm:py-12">
  <div className="mx-auto max-w-4xl">
   <header className="mb-7 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-teal"><Sparkles size={19}/></span><div><p className="text-xs font-bold uppercase tracking-[.14em] text-teal">CLIENT PROJECT ROOM</p><p className="mt-1 text-sm text-muted">{room.id} · secured session</p></div></div><Link to="/client/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-teal"><ArrowLeft size={15}/> Client dashboard</Link></header>
   {freelancerQuestions.length>0&&<div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-gold/40 bg-gold/10 p-4 text-navy"><Bell size={18} className="mt-0.5 shrink-0 text-gold"/><div><p className="text-sm font-bold">Your freelancer has a question</p><p className="mt-1 text-sm leading-5">Please answer the highlighted follow-up below so your freelancer can continue.</p></div></div>}
   <section className="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
    <p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">PROJECT BRIEF</p>
    <h1 className="mt-2 font-heading text-3xl font-semibold text-navy">{room.freelancer.projectName||'Untitled project'}</h1>
    <p className="mt-3 text-sm leading-6 text-muted">{room.freelancer.objective||'No objective has been added yet.'}</p>
   </section>
<<<<<<< HEAD
   <BriefSections room={room} viewer="client"/>
   <section className="mt-5 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
    <div className="flex items-start gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-gold/10 text-gold"><MessageSquarePlus size={18}/></span><div><h2 className="font-heading text-lg font-semibold text-navy">Request a further change</h2><p className="mt-1 text-xs text-muted">Describe any update or correction for your freelancer.</p></div></div>
    <form onSubmit={event=>void sendRequest(event)} className="mt-4">
     <textarea required rows={4} value={changeRequest} onChange={event=>{setChangeRequest(event.target.value);setRequestSent(false)}} placeholder="Example: Please add the mobile homepage to the deliverables…" className="w-full resize-y rounded-xl border border-border bg-surfaceLight px-4 py-3 text-sm leading-6 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/>
     {requestError&&<p role="alert" className="mt-2 text-xs text-red-600">{requestError}</p>}
     <div className="mt-3 flex items-center gap-3"><button disabled={changeRequest.trim().length<3} className="rounded-lg bg-navy px-5 py-3 text-xs font-bold text-white disabled:opacity-50">Make request</button>{requestSent&&<span role="status" className="text-xs text-teal">Request sent to your freelancer.</span>}</div>
    </form>
=======
   <section aria-label="Messages from your freelancer" className="mt-5 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-teal/10 text-teal"><MessageCircle size={17}/></span><div><h2 className="font-heading text-lg font-semibold text-navy">Messages from your freelancer</h2><p className="text-sm text-muted">Project updates and notes shared with you.</p></div></div>{room.clientNotifications.length?<div className="mt-4 space-y-3">{[...room.clientNotifications].reverse().map(message=><div key={message.id} className="rounded-xl border border-border bg-surfaceLight p-4"><p className="whitespace-pre-wrap text-sm leading-6 text-text">{message.text}</p><time className="mt-2 block text-xs text-muted">{new Date(message.createdAt).toLocaleString()}</time></div>)}</div>:<p className="mt-4 rounded-lg bg-surfaceLight p-4 text-sm text-muted">No messages yet. Updates from your freelancer will show here.</p>}</section>
   {room.parsed.missingInformation.length>0&&<section aria-label="Missing information" className="mt-5 rounded-2xl border border-border bg-surface p-5 shadow-card"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">Missing information</p><div className="mt-3 flex flex-wrap gap-2">{room.parsed.missingInformation.map(field=><span key={field} className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-[10px] font-semibold text-navy">{field}</span>)}</div></section>}
   <section className="mt-5 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
    <div className="mb-5"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">AI-GENERATED FOLLOW-UP</p><h2 className="mt-2 font-heading text-xl font-semibold text-navy">Help us make the brief clearer</h2><p className="mt-1 text-xs text-muted">Answer only what you know. Your freelancer will see these responses in the room.</p></div>
    {unanswered.length===0?<p className="rounded-xl bg-teal/5 p-4 text-sm font-medium text-teal">You’ve answered all follow-up questions. Your freelancer can see your responses.</p>:<form onSubmit={submit} className="space-y-5">{unanswered.map(question=><label key={question.id} className={`block rounded-xl border p-4 ${question.askedByFreelancer?'border-gold/60 bg-gold/5':'border-border'}`}><span className="flex items-start gap-3"><span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${question.askedByFreelancer?'bg-gold/15 text-amber-700':'bg-teal/10 text-teal'}`}>{question.askedByFreelancer?<Bell size={14}/>:question.priority}</span><span><span className="block text-sm font-semibold leading-5 text-text">{question.question}</span><span className="mt-1 block text-xs leading-5 text-muted">{question.reason}</span></span></span>{question.options&&<span className="mt-3 flex flex-wrap gap-2">{question.options.map(option=><button key={option} type="button" onClick={()=>setAnswers(current=>({...current,[question.id]:option}))} className="rounded-full border border-teal/30 bg-teal/5 px-3 py-2 text-xs font-semibold text-teal transition hover:bg-teal/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">{option}</button>)}</span>}<textarea required rows={3} value={answers[question.id]||''} onChange={event=>{setSaved(false);setAnswers(current=>({...current,[question.id]:event.target.value}))}} placeholder="Type your answer…" className="mt-3 w-full resize-y rounded-lg border border-border bg-surfaceLight px-3 py-3 text-sm leading-6 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></label>)}{submitError&&<p role="alert" className="text-sm text-red-600">{submitError}</p>}<div className="flex items-center gap-3"><button disabled={sending} className="rounded-lg bg-teal px-5 py-3 text-sm font-bold text-navy disabled:opacity-60">{sending?'Sending…':'Send answers'}</button>{saved&&<span role="status" className="flex items-center gap-1.5 text-sm text-teal"><CheckCircle2 size={15}/>Your answers were sent to your freelancer.</span>}</div></form>}
   </section>
   <section className="mt-5 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
    <div className="flex items-start gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-gold/10 text-gold"><MessageSquarePlus size={18}/></span><div><h2 className="font-heading text-lg font-semibold text-navy">Request a further change</h2><p className="mt-1 text-xs text-muted">Describe any update or correction. It will notify your freelancer immediately.</p></div></div>
    <form onSubmit={sendRequest} className="mt-4"><textarea required rows={4} value={changeRequest} onChange={event=>{setChangeRequest(event.target.value);setRequestSent(false)}} placeholder="Example: Please add the mobile homepage to the deliverables…" className="w-full resize-y rounded-xl border border-border bg-surfaceLight px-4 py-3 text-sm leading-6 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/>{submitError&&<p role="alert" className="mt-2 text-xs text-red-600">{submitError}</p>}<div className="mt-3 flex items-center gap-3"><button disabled={sending||changeRequest.trim().length<3} className="rounded-lg bg-navy px-5 py-3 text-xs font-bold text-white disabled:opacity-50">{sending?'Sending…':'Make request'}</button>{requestSent&&<span role="status" className="text-xs text-teal">Request sent to your freelancer.</span>}</div></form>
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
   </section>
  </div>
 </main>;
}
