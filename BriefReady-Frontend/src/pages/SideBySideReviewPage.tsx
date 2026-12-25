import {useMemo,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {AlertCircle,ArrowRight,Check,Copy,Edit3,KeyRound,MessageCircle} from 'lucide-react';
import {Button} from '../components/ui/Button';
import {Card} from '../components/ui/Card';
import {StatusChip} from '../components/ui/StatusChip';
import {requests} from '../api/mocks';
import type {ParsedResult} from '../api/types';
import {useRoom,useRoomSecret} from '../hooks/useRoom';

export function SideBySideReviewPage(){
 const navigate=useNavigate();
 const parsed=useMemo(()=>{try{return JSON.parse(sessionStorage.getItem('briefready.result')||'null') as ParsedResult|null}catch{return null}},[]);
 const roomId=sessionStorage.getItem('briefready.roomId')||parsed?.request.id||'';
 const{room,loading,error}=useRoom(roomId);
 const{key}=useRoomSecret(roomId);
 const[copied,setCopied]=useState(false);
 const request=parsed?.request??requests[0];
 const[fields,setFields]=useState<Record<string,string>>(parsed?.extractedData??{'Client':request.clientName,'Company':request.company,'Project':request.projectName,'Objective':request.objective??'','Budget':request.budget??'Not specified','Timeline':request.timeline??'Not specified'});
 const[saved,setSaved]=useState(false);
 const missing=parsed?.missingInformation??request.missingInformation??['Final launch date','Target audience'];
 const copyCredentials=async()=>{if(!key)return;await navigator.clipboard.writeText(`Room ID: ${roomId}\nAccess key: ${key}`);setCopied(true);window.setTimeout(()=>setCopied(false),1800)};
 if(loading)return <main className="grid min-h-[60vh] place-items-center"><p className="text-sm text-muted">Loading project room…</p></main>;
 if(error)return <main className="grid min-h-[60vh] place-items-center p-6 text-center"><p role="alert" className="text-sm text-red-600">{error}</p></main>;
 return <div className="mx-auto max-w-6xl">
  <button type="button" onClick={()=>navigate('/')} className="mb-5 text-xs font-semibold text-muted hover:text-navy">← All requests</button>
  <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.15em] text-teal">EMAIL REVIEW / {request.id}</p><h1 className="font-heading text-3xl font-semibold text-navy">Does this look right?</h1><p className="mt-2 text-sm text-muted">Review the details and fill in anything BriefReady couldn’t find.</p></div><div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={()=>navigate('/clarify/demo')} icon={<MessageCircle size={15}/>}>Request clarification</Button><Button onClick={()=>navigate(`/brief/editor/${encodeURIComponent(roomId)}`)} icon={<ArrowRight size={15}/>}>Continue to brief</Button></div></div>
  <div className="grid gap-5 lg:grid-cols-2">
   <Card className="p-5 sm:p-6"><div className="mb-4 flex items-center justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">SOURCE</p><h2 className="mt-1 font-heading text-base font-semibold text-navy">Original email</h2></div><span className="rounded-full bg-surfaceLight px-2.5 py-1 text-[9px] font-semibold text-muted">EMAIL</span></div><div className="flex items-center gap-3 border-y border-border py-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-teal/15 text-xs font-bold text-navy">{request.clientName.slice(0,1)}</span><div><p className="text-xs font-semibold text-text">{request.clientName}</p><p className="mt-0.5 text-[10px] text-muted">{request.clientEmail}</p></div><time className="ml-auto text-[10px] text-muted">{request.createdAt}</time></div><p className="whitespace-pre-wrap py-5 text-sm leading-7 text-muted">{request.originalEmail}</p><div className="flex items-center gap-2 border-t border-border pt-3 text-[10px] font-medium text-teal"><Check size={14}/> Email processed</div></Card>
   <Card className="p-5 sm:p-6"><div className="mb-4 flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.12em] text-muted">EXTRACTED DETAILS</p><h2 className="mt-1 font-heading text-base font-semibold text-navy">Project information</h2></div><span className="rounded-full bg-teal/10 px-2.5 py-1 text-[10px] font-semibold text-teal">{parsed?.confidence??96}% confidence</span></div>
    {room&&<div className="mb-5 rounded-xl border border-teal/30 bg-teal/5 p-4"><div className="mb-3 flex items-center justify-between"><p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-teal"><KeyRound size={13}/>Client room access</p><button type="button" disabled={!key} onClick={()=>void copyCredentials()} className="inline-flex items-center gap-1 rounded-lg border border-teal/30 px-2.5 py-1.5 text-[9px] font-semibold text-teal hover:bg-teal/10">{copied?<><Check size={11}/>Copied</>:<><Copy size={11}/>Copy</>}</button></div><div className="grid grid-cols-2 gap-2"><div className="rounded-lg border border-border bg-surface p-3"><p className="text-[9px] text-muted">ROOM ID</p><p className="mt-1 font-mono text-sm font-bold text-navy">{room.id}</p></div><div className="rounded-lg border border-border bg-surface p-3"><p className="text-[9px] text-muted">ACCESS KEY</p><p className="mt-1 font-mono text-sm font-bold text-navy">{key||'Loading…'}</p></div></div><p className="mt-2 text-[10px] text-muted">{room.questions.length} AI follow-up questions are ready for the client.</p></div>}
    <p className="mb-3 flex items-center gap-1.5 text-[10px] text-muted"><Edit3 size={12}/>Select a field to edit it.</p><div className="space-y-1">{Object.entries(fields).map(([key,value],index)=><label key={key} className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-2 border-b border-border/70 py-2"><span className="text-[10px] font-medium text-muted">{key}</span><input aria-label={key} value={value} onChange={event=>{setSaved(false);setFields(current=>({...current,[key]:event.target.value}))}} className="min-w-0 rounded-md border border-transparent bg-transparent px-2 py-1.5 text-xs text-text hover:border-border focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/><StatusChip status={index<4?'Confirmed':'Unclear'}/></label>)}</div>
    <div className="mt-4 rounded-xl border border-gold/30 bg-gold/5 p-3"><p className="flex items-center gap-2 text-xs font-semibold text-navy"><AlertCircle size={15} className="text-gold"/>Still to confirm</p><p className="mt-1.5 text-[11px] text-muted">{missing.join(' · ')}</p></div><div className="mt-4 flex items-center justify-between"><span className="text-[10px] font-medium text-teal">{saved?'Changes saved':''}</span><Button variant="secondary" onClick={()=>{sessionStorage.setItem('briefready.edited',JSON.stringify(fields));setSaved(true)}}>Save changes</Button></div>
   </Card>
  </div>
 </div>;
}
