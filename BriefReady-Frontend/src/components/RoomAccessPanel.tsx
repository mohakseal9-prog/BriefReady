import {useState} from 'react';
import {Check,ChevronDown,ChevronUp,Copy,KeyRound,Users,X} from 'lucide-react';
import {useRoomSecret} from '../hooks/useRoom';

export function RoomAccessPanel({roomId}:{roomId:string}){
 const{key,loading,error}=useRoomSecret(roomId);
 const[copied,setCopied]=useState(false);
 const[collapsed,setCollapsed]=useState(false);
 const[dismissed,setDismissed]=useState(false);
 if(dismissed)return null;
 const copy=async()=>{
  if(!key)return;
  await navigator.clipboard.writeText(`Room ID: ${roomId}\nAccess key: ${key}`);
  setCopied(true);window.setTimeout(()=>setCopied(false),1800);
 };
 return <aside className="relative mb-5 w-full rounded-2xl border border-teal/30 bg-navy p-4 text-onNavy shadow-card md:fixed md:bottom-5 md:right-5 md:z-30 md:mb-0 md:w-[min(360px,calc(100vw-40px))] md:p-5">
  <div className="flex items-start justify-between gap-3">
   <div><p className="text-[9px] font-bold uppercase tracking-[.14em] text-teal">CLIENT SESSION CREATED</p><h2 className="mt-1 font-heading text-base font-semibold">Share this room with your client</h2></div>
   <div className="flex gap-1"><button type="button" aria-label={collapsed?'Expand room access':'Collapse room access'} onClick={()=>setCollapsed(value=>!value)} className="grid h-8 w-8 place-items-center rounded-lg border border-border/70 text-text">{collapsed?<ChevronDown size={15}/>:<ChevronUp size={15}/>}</button><button type="button" aria-label="Dismiss room access" onClick={()=>setDismissed(true)} className="grid h-8 w-8 place-items-center rounded-lg border border-border/70 text-text"><X size={15}/></button></div>
  </div>
  {!collapsed&&<>
   <div className="mt-4 grid grid-cols-2 gap-2">
    <div className="rounded-lg border border-border/70 bg-surface/10 p-3"><p className="text-[9px] text-muted">ROOM ID</p><p className="mt-1 font-mono text-sm font-bold text-text">{roomId}</p></div>
    <div className="rounded-lg border border-border/70 bg-surface/10 p-3"><p className="text-[9px] text-muted">ACCESS KEY</p><p className="mt-1 font-mono text-sm font-bold text-text">{loading?'Loading…':key||'Unavailable'}</p></div>
   </div>
   {error&&<p role="alert" className="mt-2 text-xs text-red-300">{error}</p>}
   <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted"><KeyRound size={13}/>The client enters both values at Join as Client.</p>
   <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3"><span className="flex items-center gap-1.5 text-[10px] text-muted"><Users size={13}/>Live client access</span><button type="button" disabled={!key} onClick={()=>void copy()} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-[10px] font-semibold text-text hover:border-teal disabled:opacity-50">{copied?<><Check size={13}/>Copied</>:<><Copy size={13}/>Copy details</>}</button></div>
  </>}
 </aside>;
}
