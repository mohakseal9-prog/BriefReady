import {useState} from 'react';
import {Link} from 'react-router-dom';
import {CalendarDays,Check,Plus,Search,Trash2} from 'lucide-react';
import {BriefModal} from '../components/BriefModal';
import {Button} from '../components/ui/Button';
import {Card} from '../components/ui/Card';
import {apiFetch} from '../api/client';
import type {Brief} from '../api/types';
import {useAuth} from '../auth/AuthContext';
import {useRoomStore} from '../store/roomStore';
import {useUIStore} from '../store/uiStore';

export function BriefPage(){
 const allItems=useUIStore(state=>state.briefs);
 const{user}=useAuth();
 const items=allItems.filter(brief=>brief.ownerUid===user?.uid);
 const addBrief=useUIStore(state=>state.addBrief);
 const[modalOpen,setModalOpen]=useState(false);
 const[search,setSearch]=useState('');
 const visible=items.filter(brief=>`${brief.title} ${brief.clientName} ${brief.category}`.toLowerCase().includes(search.toLowerCase()));
 return <main className="mx-auto max-w-6xl">
  <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
   <div><p className="mb-2 text-[9px] font-bold uppercase tracking-[.16em] text-tealink">YOUR CREATIVE WORKSPACE / 01</p><h1 className="font-heading text-4xl font-semibold tracking-tight text-text">Your Briefs<span className="text-tealink">.</span></h1><p className="mt-2 max-w-lg text-sm leading-6 text-muted">Every good project begins with a little clarity. Keep yours close.</p></div>
   <div className="flex flex-wrap gap-2"><Link to="/email" className="inline-flex min-h-10 items-center rounded-full border border-teal/40 px-4 text-xs font-semibold text-tealink transition hover:bg-teal/10">Create from email</Link><Button onClick={()=>setModalOpen(true)} icon={<Plus size={16}/>}>Add New Brief</Button></div>
  </div>
  <div className="mb-5 flex items-center justify-between gap-4 border-b border-border pb-4">
   <div><p className="text-[9px] font-semibold uppercase tracking-[.14em] text-muted">YOUR BRIEFS</p><p className="mt-1 text-xs text-text">{items.length} briefs you created</p></div>
   <label className="relative block w-full max-w-[250px]"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/><input aria-label="Search briefs" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Find a brief" className="h-10 w-full rounded-lg border border-border bg-surface px-3 pl-9 text-xs text-text placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></label>
  </div>
  {visible.length?<div className="grid gap-4 md:grid-cols-2">{visible.map((brief,index)=><BriefCard key={brief.id} brief={brief} index={index}/>)}</div>:<Card className="px-5 py-14 text-center"><p className="font-heading text-lg font-semibold text-text">No briefs found.</p><p className="mt-2 text-xs text-muted">Try another search or start a new brief.</p></Card>}
  <BriefModal open={modalOpen} onOpenChange={setModalOpen} onCreate={addBrief}/>
 </main>
}

function BriefCard({brief,index}:{brief:Brief;index:number}){
 const{user}=useAuth();
 const updateBrief=useUIStore(state=>state.updateBrief);
 const removeBrief=useUIStore(state=>state.removeBrief);
 const isRemoteSaved=useRoomStore(state=>state.rooms.some(room=>room.id===brief.id&&room.remoteSaved));
 const removeRoom=useRoomStore(state=>state.removeRoom);
 const[busy,setBusy]=useState(false);
 const[error,setError]=useState('');
 const tone=brief.status==='Complete'?'text-tealink bg-teal/10':brief.status==='Review'?'text-gold bg-gold/10':'text-text bg-blue/25';

 const markComplete=async()=>{
  setBusy(true);setError('');
  try{
   if(isRemoteSaved){
    if(!user)throw new Error('Sign in again to update this brief.');
    await apiFetch(`/rooms/${encodeURIComponent(brief.id)}`,{method:'PATCH',body:JSON.stringify({briefStatus:'Complete'})},await user.getIdToken());
   }
   updateBrief({...brief,status:'Complete'});
  }catch(cause){setError(cause instanceof Error?cause.message:'Unable to update this brief.')}
  finally{setBusy(false)}
 };

 const deleteBrief=async()=>{
  if(!window.confirm(`Delete “${brief.title}”? This can’t be undone.`))return;
  setBusy(true);setError('');
  try{
   if(isRemoteSaved){
    if(!user)throw new Error('Sign in again to delete this brief.');
    await apiFetch(`/rooms/${encodeURIComponent(brief.id)}`,{method:'DELETE'},await user.getIdToken());
   }
   removeBrief(brief.id);removeRoom(brief.id);
  }catch(cause){setError(cause instanceof Error?cause.message:'Unable to delete this brief.')}
  finally{setBusy(false)}
 };

 return <Card className="group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:border-teal/30">
  <div className={`absolute left-0 top-0 h-full w-[2px] ${index%2===0?'bg-teal':'bg-gold'}`}/>
  <div className="flex items-start justify-between gap-3"><span className="rounded-full border border-border bg-navy px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[.08em] text-muted">{brief.category}</span><span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${tone}`}>{brief.status}</span></div>
  <h2 className="mt-5 font-heading text-lg font-semibold text-text">{brief.title}</h2><p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-muted">{brief.description}</p>
  <div className="mt-5 flex items-center justify-between border-t border-border pt-3"><div><p className="text-[9px] uppercase tracking-[.1em] text-muted">CLIENT</p><p className="mt-1 text-xs font-medium text-text">{brief.clientName}</p></div><div className="text-right"><p className="text-[9px] uppercase tracking-[.1em] text-muted">DEADLINE</p><p className="mt-1 flex items-center justify-end gap-1 text-xs font-medium text-text"><CalendarDays size={12} className="text-tealink"/>{brief.deadline||'To be confirmed'}</p></div></div>
  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
   {brief.status==='Complete'?<span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-teal/10 px-3 text-xs font-semibold text-tealink"><Check size={14}/>Completed</span>:<Button type="button" variant="secondary" disabled={busy} onClick={()=>void markComplete()} icon={<Check size={14}/>} className="min-h-9 px-3 text-xs">Mark complete</Button>}
   <Button type="button" variant="secondary" disabled={busy} onClick={()=>void deleteBrief()} icon={<Trash2 size={14}/>} className="min-h-9 border-rose-400/40 px-3 text-xs text-rose-600 hover:bg-rose-50">Delete</Button>
  </div>
  {error&&<p role="alert" className="mt-2 text-right text-xs text-rose-600">{error}</p>}
 </Card>
}
