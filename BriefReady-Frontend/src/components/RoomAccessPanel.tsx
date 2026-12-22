import {useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Check,Copy,KeyRound,Users} from 'lucide-react';
import {useRoomStore} from '../store/roomStore';

export function RoomAccessPanel(){
 const location=useLocation();
 const roomId=sessionStorage.getItem('briefready.roomId');
 const room=useRoomStore(state=>state.rooms.find(item=>item.id===roomId));
 const[copied,setCopied]=useState(false);
 if(!room||!['/analysis','/review','/brief/editor'].includes(location.pathname))return null;
 const copy=async()=>{await navigator.clipboard.writeText(`Room ID: ${room.id}\nAccess key: ${room.key}`);setCopied(true);window.setTimeout(()=>setCopied(false),1800)};
 return <aside className="fixed bottom-5 right-5 z-30 w-[min(360px,calc(100vw-40px))] rounded-2xl border border-teal/30 bg-navy p-5 text-onNavy shadow-2xl">
  <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-bold uppercase tracking-[.14em] text-teal">CLIENT SESSION CREATED</p><h2 className="mt-1 font-heading text-base font-semibold">Share this room with your client</h2></div><span className="grid h-9 w-9 place-items-center rounded-lg bg-teal/10 text-teal"><Users size={17}/></span></div>
  <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-lg border border-border/70 bg-surface/10 p-3"><p className="text-[9px] text-muted">ROOM ID</p><p className="mt-1 font-mono text-sm font-bold text-text">{room.id}</p></div><div className="rounded-lg border border-border/70 bg-surface/10 p-3"><p className="text-[9px] text-muted">ACCESS KEY</p><p className="mt-1 font-mono text-sm font-bold text-text">{room.key}</p></div></div>
  <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted"><KeyRound size={13}/>The client enters both values at Join as Client.</p>
  <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3"><span className="text-[10px] text-muted">{room.questions.length} AI follow-up questions ready</span><button type="button" onClick={()=>void copy()} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-[10px] font-semibold text-text hover:border-teal">{copied?<><Check size={13}/>Copied</>:<><Copy size={13}/>Copy details</>}</button></div>
 </aside>;
}
