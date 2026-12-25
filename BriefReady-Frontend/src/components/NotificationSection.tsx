import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import * as Popover from '@radix-ui/react-popover';
import {arrayUnion,doc,serverTimestamp,updateDoc} from 'firebase/firestore';
import {Bell,MessageSquarePlus} from 'lucide-react';
import {auth,db} from '../firebase';
import {useOwnerRooms} from '../hooks/useRoom';

export function NotificationSection({ownerUid}:{ownerUid?:string}){
 const navigate=useNavigate();
 const[dismissError,setDismissError]=useState('');
 const{rooms,loading,error}=useOwnerRooms(ownerUid);
 const requests=rooms.flatMap(room=>room.changeRequests.filter(request=>!room.ownerDismissed.includes(request.id)).map(request=>({...request,roomId:room.id,projectName:room.freelancer.projectName}))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const count=requests.length;
 const openRequest=async(roomId:string,requestId:string)=>{
  setDismissError('');
  try{
   if(db&&auth?.currentUser){
    await updateDoc(doc(db,'rooms',roomId),{
     ownerDismissed:arrayUnion(requestId),
     updatedAt:serverTimestamp(),
     lastEditedBy:auth.currentUser.uid
    });
   }
  }catch{
   setDismissError('Unable to dismiss this update. Please try again.');
   return;
  }
  navigate(`/brief/editor/${encodeURIComponent(roomId)}`);
 };
 return <Popover.Root><Popover.Trigger asChild><button type="button" aria-label={`Notifications, ${count} updates`} className="relative grid h-9 w-9 place-items-center rounded-full border border-border bg-surface text-text transition hover:border-teal/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"><Bell size={16}/>{count>0&&<span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-teal ring-2 ring-surface"/>}</button></Popover.Trigger><Popover.Portal><Popover.Content side="bottom" align="end" sideOffset={12} className="z-50 w-[min(360px,calc(100vw-32px))] rounded-xl border border-border bg-surface p-0 shadow-2xl"><div className="flex items-center justify-between border-b border-border px-4 py-3"><div><p className="font-heading text-sm font-semibold text-text">Recent brief activity</p><p className="mt-1 text-[10px] text-muted">Live updates from your project rooms.</p></div><span className="rounded-full bg-teal/10 px-2 py-1 text-[9px] font-semibold text-teal">{count} LIVE</span></div><div className="max-h-[340px] overflow-y-auto">{loading&&<p className="px-4 py-8 text-center text-xs text-muted">Loading notifications…</p>}{error&&<p role="alert" className="px-4 py-8 text-center text-xs text-red-600">{error}</p>}{dismissError&&<p role="alert" className="px-4 py-3 text-xs text-red-600">{dismissError}</p>}{requests.map(request=><button key={request.id} type="button" onClick={()=>void openRequest(request.roomId,request.id)} className="flex w-full gap-3 border-b border-border/70 px-4 py-3 text-left transition hover:bg-surfaceLight"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gold/10 text-gold"><MessageSquarePlus size={15}/></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-text">Client update · {request.roomId}</p><p className="mt-1 text-[10px] leading-4 text-muted">{request.text}</p><time className="mt-1 block text-[9px] text-muted">{new Date(request.createdAt).toLocaleString()}</time></div></button>)}{!loading&&!error&&count===0&&<p className="px-4 py-8 text-center text-xs text-muted">New brief activity will appear here.</p>}</div><Popover.Arrow className="fill-surface"/></Popover.Content></Popover.Portal></Popover.Root>}
