import {useState} from 'react';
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
 };
 return <main className="grid min-h-screen place-items-center bg-surfaceLight p-6">
  <form onSubmit={event=>void submit(event)} className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 shadow-card">
   <h1 className="font-heading text-2xl font-semibold">Open my project room</h1>
   <p className="mt-2 text-sm text-muted">Enter the Room ID and access key shared by your freelancer.</p>
   <label className="mt-6 block text-xs font-semibold">Room ID<input required value={id} onChange={e=>setId(e.target.value.toUpperCase())} placeholder="BR-1234" className="mt-1 w-full rounded-lg border border-border px-3 py-3"/></label>
   <label className="mt-4 block text-xs font-semibold">Access key<input required maxLength={6} minLength={6} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="ABC123" className="mt-1 w-full rounded-lg border border-border px-3 py-3 uppercase tracking-widest"/></label>
   <div role="alert" className="mt-3 text-xs text-red-600">{error}</div>
   <button disabled={loading||code.trim().length!==6} className="mt-5 w-full rounded-lg bg-teal px-4 py-3 font-bold text-navy">{loading?'Opening…':'Open project room'}</button>
  </form>
 </main>;
}
