import {useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {Settings,Trash2} from 'lucide-react';
import {useAuth} from '../auth/AuthContext';
import {useUIStore} from '../store/uiStore';
import {useRoomStore} from '../store/roomStore';

export function AccountPage(){
 const navigate=useNavigate();
 const{user,deleteAccount}=useAuth();
 const[profile,setProfile]=useState({name:user?.displayName||'',email:user?.email||'',role:'Freelancer',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'});
 const[notice,setNotice]=useState('');
 const[deleteError,setDeleteError]=useState('');
 useEffect(()=>{const saved=localStorage.getItem('briefready-account');if(saved){try{setProfile(JSON.parse(saved))}catch{}}},[]);
 const save=()=>{localStorage.setItem('briefready-account',JSON.stringify(profile));setNotice('Changes saved.')};
 const removeAccount=async()=>{
  if(!window.confirm('Delete this account permanently? This cannot be undone.'))return;
  setDeleteError('');
  try{
   const uid=user?.uid;
   await deleteAccount();
   if(uid){useUIStore.getState().removeOwnerBriefs(uid);useRoomStore.getState().removeOwnerRooms(uid)}
   localStorage.removeItem('briefready-account');
   navigate('/',{replace:true});
  }catch(error){
   setDeleteError(error instanceof Error?error.message:'Unable to delete this account. Please sign in again and retry.');
  }
 };
 return <main className="min-h-screen bg-surfaceLight px-5 py-10 sm:px-8">
  <div className="mx-auto max-w-3xl">
   <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.14em] text-teal">ACCOUNT</p><h1 className="font-heading text-3xl font-semibold text-navy">Account settings</h1><p className="mt-2 text-sm text-muted">Manage the details used by your workspace.</p></div>
   </div>
   <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-7">
    <div className="mb-6 flex items-center gap-3 border-b border-border pb-4"><span className="grid h-9 w-9 place-items-center rounded-lg bg-teal/10 text-teal"><Settings size={17}/></span><div><h2 className="font-heading text-lg font-semibold text-navy">Profile and preferences</h2><p className="mt-1 text-[11px] text-muted">These settings are saved on this device.</p></div></div>
    <div className="grid gap-4 sm:grid-cols-2">
     <label className="block text-xs font-semibold text-navy">Name<input value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})} className="mt-1 w-full rounded-lg border border-border bg-surfaceLight px-3 py-3 text-sm"/></label>
     <label className="block text-xs font-semibold text-navy">Email<input value={profile.email} disabled className="mt-1 w-full rounded-lg border border-border bg-surfaceLight px-3 py-3 text-sm opacity-70"/></label>
     <label className="block text-xs font-semibold text-navy">Role<select value={profile.role} onChange={e=>setProfile({...profile,role:e.target.value})} className="mt-1 w-full rounded-lg border border-border bg-surfaceLight px-3 py-3 text-sm"><option>Freelancer</option><option>Agency</option></select></label>
     <label className="block text-xs font-semibold text-navy">Timezone<input value={profile.timezone} onChange={e=>setProfile({...profile,timezone:e.target.value})} className="mt-1 w-full rounded-lg border border-border bg-surfaceLight px-3 py-3 text-sm"/></label>
    </div>
    <div className="mt-6 flex items-center gap-3 border-t border-border pt-5"><button onClick={save} className="rounded-lg bg-teal px-5 py-3 text-xs font-bold text-navy">Save changes</button>{notice&&<span role="status" className="text-xs text-teal">{notice}</span>}</div>
   </section>
   <section className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-7">
    <div className="flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-100 text-red-600"><Trash2 size={17}/></span><div><h2 className="font-heading text-lg font-semibold text-red-700">Delete account</h2><p className="mt-1 text-xs leading-5 text-red-700/75">Permanently delete your account and account-owned local workspace data.</p></div></div>
    <button type="button" onClick={()=>void removeAccount()} className="mt-5 rounded-lg border border-red-300 bg-white px-5 py-3 text-xs font-bold text-red-600 hover:bg-red-100">Delete account</button>
    {deleteError&&<p role="alert" className="mt-3 text-xs text-red-600">{deleteError}</p>}
   </section>
  </div>
 </main>;
}
