import {useState} from 'react';
<<<<<<< HEAD
import {useNavigate} from 'react-router-dom';
import {signInAnonymously} from 'firebase/auth';
import {auth} from '../firebase';
import {apiFetch,ApiError} from '../api/client';

export function JoinPage(){
 const navigate=useNavigate();
 const[id,setId]=useState('');
 const[code,setCode]=useState('');
 const[error,setError]=useState('');
 const[loading,setLoading]=useState(false);
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault();setError('');setLoading(true);
  try{
   if(!auth)throw new Error('Firebase is not configured.');
   if(!auth.currentUser?.isAnonymous)await signInAnonymously(auth);
   const token=await auth.currentUser!.getIdToken();
   const response=await apiFetch<{id:string}>('/client/access',{
    method:'POST',
    body:JSON.stringify({id:id.trim().toUpperCase(),key:code.trim().toUpperCase()})
   },token);
   navigate(`/client/brief/${encodeURIComponent(response.id)}`);
  }catch(caught){
   setError(caught instanceof ApiError&&caught.code==='ACCESS_DENIED'?'The room ID or access key is incorrect.':'Unable to open this room. Please try again.');
  }finally{
   setLoading(false);
  }
=======
import {useNavigate, useSearchParams} from 'react-router-dom';
import {Link} from 'react-router-dom';
import {useRoomStore} from '../store/roomStore';
import {apiFetch} from '../api/client';
import type {SessionRoom} from '../store/roomStore';

export function JoinPage(){
 const navigate=useNavigate();
 const [params]=useSearchParams();
 const role=params.get('role') || 'client';
 const upsertRoom=useRoomStore(state=>state.upsertRoom);
 const [id,setId]=useState('');
 const [code,setCode]=useState('');
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(false);
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault();
  setError('');
  setLoading(true);
  try{
   const result=await apiFetch<{room:SessionRoom}>('/client/access',{method:'POST',body:JSON.stringify({briefId:id.trim().toUpperCase(),code:code.trim().toUpperCase()})});
   upsertRoom(result.room);
   sessionStorage.setItem('briefready.clientRoomId',result.room.id);
   navigate(`/client/brief/${result.room.id}`);
  }catch(err){setError(err instanceof Error?err.message:'Unable to open this project room.');setLoading(false)}
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
 };

 const isClient = role === 'client';

 return <main className="grid min-h-screen place-items-center bg-surfaceLight p-6">
<<<<<<< HEAD
  <form onSubmit={event=>void submit(event)} className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 shadow-card">
   <h1 className="font-heading text-2xl font-semibold">Open my project room</h1>
   <p className="mt-2 text-sm text-muted">Enter the Room ID and access key shared by your freelancer.</p>
   <label className="mt-6 block text-xs font-semibold">Room ID<input required value={id} onChange={e=>setId(e.target.value.toUpperCase())} placeholder="BR-1234" className="mt-1 w-full rounded-lg border border-border px-3 py-3"/></label>
   <label className="mt-4 block text-xs font-semibold">Access key<input required maxLength={6} minLength={6} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="ABC123" className="mt-1 w-full rounded-lg border border-border px-3 py-3 uppercase tracking-widest"/></label>
   <div role="alert" className="mt-3 text-xs text-red-600">{error}</div>
   <button disabled={loading||code.trim().length!==6} className="mt-5 w-full rounded-lg bg-teal px-4 py-3 font-bold text-navy">{loading?'Opening…':'Open project room'}</button>
  </form>
=======
  <div className="w-full max-w-md">
   {isClient ? (
    <form onSubmit={submit} className="rounded-2xl border border-border bg-surface p-7 shadow-card">
     <h1 className="font-heading text-2xl font-semibold">Open my project room</h1>
     <p className="mt-2 text-sm text-muted">Enter the project access code and password shared by your freelancer.</p>
     <label className="mt-6 block text-sm font-semibold text-text">Project access code<input required value={id} onChange={e=>setId(e.target.value.toUpperCase())} placeholder="BR-1234" className="mt-1 w-full rounded-lg border border-border px-3 py-3 text-base"/></label>
     <label className="mt-4 block text-sm font-semibold text-text">Access password<input required maxLength={6} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="ABC123" className="mt-1 w-full rounded-lg border border-border px-3 py-3 text-base uppercase tracking-widest"/></label>
     <div role="alert" className="mt-3 text-xs text-red-600">{error}</div>
     <button disabled={loading} className="mt-5 w-full rounded-lg bg-teal px-4 py-3 font-bold text-navy">{loading?'Opening…':'Open project room'}</button>
    </form>
   ) : (
    <div className="rounded-2xl border border-border bg-surface p-7 shadow-card text-center">
     <h1 className="font-heading text-2xl font-semibold">Join as Freelancer</h1>
     <p className="mt-2 text-sm text-muted">Freelancers start by parsing a client email to create a project room.</p>
     <div className="mt-6">
      <Link to="/email" className="inline-flex items-center justify-center w-full rounded-lg bg-teal px-4 py-3 font-bold text-navy">Parse client email</Link>
     </div>
     <p className="mt-4 text-xs text-muted">Or <Link to="/signin?next=/email" className="text-teal">sign in</Link> to access your dashboard.</p>
    </div>
   )}
  </div>
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
 </main>;
}
