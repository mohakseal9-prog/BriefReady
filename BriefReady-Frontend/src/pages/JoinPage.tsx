import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useRoomStore} from '../store/roomStore';

export function JoinPage(){
 const navigate=useNavigate();
 const getRoom=useRoomStore(state=>state.getRoom);
 const[id,setId]=useState('');
 const[code,setCode]=useState('');
 const[error,setError]=useState('');
 const[loading,setLoading]=useState(false);
 const submit=(event:React.FormEvent)=>{
  event.preventDefault();
  setError('');
  setLoading(true);
  const room=getRoom(id.trim().toUpperCase(),code.trim());
  if(!room){
   setError('The room ID or access key is incorrect.');
   setLoading(false);
   return;
  }
  sessionStorage.setItem('briefready.clientRoomId',room.id);
  navigate(`/client/brief/${room.id}`);
 };
 return <main className="grid min-h-screen place-items-center bg-surfaceLight p-6">
  <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 shadow-card">
   <h1 className="font-heading text-2xl font-semibold">Open my project room</h1>
   <p className="mt-2 text-sm text-muted">Enter the Room ID and access key shared by your freelancer.</p>
   <label className="mt-6 block text-xs font-semibold">Room ID<input required value={id} onChange={e=>setId(e.target.value.toUpperCase())} placeholder="BR-1234" className="mt-1 w-full rounded-lg border border-border px-3 py-3"/></label>
   <label className="mt-4 block text-xs font-semibold">Access key<input required maxLength={6} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="ABC123" className="mt-1 w-full rounded-lg border border-border px-3 py-3 uppercase tracking-widest"/></label>
   <div role="alert" className="mt-3 text-xs text-red-600">{error}</div>
   <button disabled={loading} className="mt-5 w-full rounded-lg bg-teal px-4 py-3 font-bold text-navy">{loading?'Opening…':'Open project room'}</button>
  </form>
 </main>;
}
