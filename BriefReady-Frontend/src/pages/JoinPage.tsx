import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {KeyRound,LockKeyhole,ArrowRight} from 'lucide-react';
import {apiFetch,ApiError} from '../api/client';
import type {SessionRoom} from '../store/roomStore';
import {useRoomStore} from '../store/roomStore';

export function JoinPage(){
 const navigate=useNavigate();const getRoom=useRoomStore(state=>state.getRoom);const hydrateRoom=useRoomStore(state=>state.hydrateRoom);
 const[id,setId]=useState('');const[code,setCode]=useState('');const[error,setError]=useState('');const[loading,setLoading]=useState(false);
 const submit=async(event:React.FormEvent)=>{event.preventDefault();setError('');setLoading(true);const roomId=id.trim().toUpperCase();const accessCode=code.trim().toUpperCase();
  try{let room=getRoom(roomId,accessCode);if(!room){const response=await apiFetch<{room:SessionRoom}>('/client/access',{method:'POST',body:JSON.stringify({briefId:roomId,code:accessCode})});room=response.room;hydrateRoom(room)}sessionStorage.setItem('briefready.clientRoomId',room.id);navigate(`/client/brief/${encodeURIComponent(room.id)}`)}catch(caught){setError(caught instanceof ApiError&&caught.code==='ACCESS_DENIED'?'The room ID or access key is incorrect.':'We could not open that project. Check the details or try again when the workspace is online.')}finally{setLoading(false)}
 };
 return <main className="grid min-h-screen place-items-center bg-surfaceLight p-6"><form onSubmit={event=>void submit(event)} className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 shadow-card"><span className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-teal/10 text-teal"><LockKeyhole size={19}/></span><p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal">CLIENT PROJECT ACCESS</p><h1 className="mt-2 font-heading text-2xl font-semibold text-text">Open my project room</h1><p className="mt-2 text-sm leading-6 text-muted">Enter the room ID and six-character access key shared by your freelancer.</p>
  <label className="mt-6 block text-xs font-semibold text-text">Room ID<input required autoComplete="off" value={id} onChange={event=>setId(event.target.value.toUpperCase())} placeholder="BR-1234" aria-invalid={Boolean(error)} className="mt-1 w-full rounded-lg border border-border bg-surfaceLight px-3 py-3 font-mono text-sm text-text placeholder:font-sans placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></label>
  <label className="mt-4 block text-xs font-semibold text-text">Access key<span className="relative mt-1 block"><KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/><input required autoComplete="off" maxLength={6} minLength={6} value={code} onChange={event=>setCode(event.target.value.toUpperCase())} placeholder="ABC123" aria-invalid={Boolean(error)} className="w-full rounded-lg border border-border bg-surfaceLight py-3 pl-9 pr-3 font-mono text-sm tracking-[.2em] text-text placeholder:font-sans placeholder:tracking-normal placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></span></label>
  {error&&<p role="alert" className="mt-3 text-xs text-red-600">{error}</p>}<button disabled={loading||!id.trim()||code.trim().length!==6} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal px-4 py-3 text-sm font-bold text-navy transition hover:bg-gold disabled:cursor-not-allowed disabled:opacity-60">{loading?'Opening project…':<>Open project room <ArrowRight size={15}/></>}</button>
 </form></main>;
}
