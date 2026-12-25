import {useState} from 'react';
import {useParams} from 'react-router-dom';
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

 if(loading)return <main className="grid min-h-screen place-items-center"><p className="text-sm text-muted">Loading project room…</p></main>;
 if(error||forbidden)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project room unavailable</h1><p className="mt-2 text-sm text-muted">{error||'You do not have access to this room.'}</p></div></main>;
 if(notFound||!room)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="font-heading text-2xl font-semibold text-navy">Project room not found</h1><p className="mt-2 text-sm text-muted">Return to Join as Client and enter the Room ID and access key again.</p></div></main>;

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
    <p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">PROJECT BRIEF</p>
    <h1 className="mt-2 font-heading text-3xl font-semibold text-navy">{room.freelancer.projectName||'Untitled project'}</h1>
    <p className="mt-3 text-sm leading-6 text-muted">{room.freelancer.objective||'No objective has been added yet.'}</p>
   </section>
   <BriefSections room={room} viewer="client"/>
   <section className="mt-5 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
    <div className="flex items-start gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-gold/10 text-gold"><MessageSquarePlus size={18}/></span><div><h2 className="font-heading text-lg font-semibold text-navy">Request a further change</h2><p className="mt-1 text-xs text-muted">Describe any update or correction for your freelancer.</p></div></div>
    <form onSubmit={event=>void sendRequest(event)} className="mt-4">
     <textarea required rows={4} value={changeRequest} onChange={event=>{setChangeRequest(event.target.value);setRequestSent(false)}} placeholder="Example: Please add the mobile homepage to the deliverables…" className="w-full resize-y rounded-xl border border-border bg-surfaceLight px-4 py-3 text-sm leading-6 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/>
     {requestError&&<p role="alert" className="mt-2 text-xs text-red-600">{requestError}</p>}
     <div className="mt-3 flex items-center gap-3"><button disabled={changeRequest.trim().length<3} className="rounded-lg bg-navy px-5 py-3 text-xs font-bold text-white disabled:opacity-50">Make request</button>{requestSent&&<span role="status" className="text-xs text-teal">Request sent to your freelancer.</span>}</div>
    </form>
   </section>
  </div>
 </main>;
}
