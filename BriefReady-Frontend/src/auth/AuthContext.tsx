import {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {GoogleAuthProvider,createUserWithEmailAndPassword,deleteUser,onAuthStateChanged,signInWithEmailAndPassword,signInWithPopup,signOut,updateProfile,type User} from 'firebase/auth';
<<<<<<< HEAD
import {auth} from '../firebase';
=======
import {collection,onSnapshot,query,where} from 'firebase/firestore';
import {auth,db} from '../firebase';
import {apiFetch} from '../api/client';
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
import {useUIStore} from '../store/uiStore';

export type AccountRole='Client'|'Freelancer';
type AuthValue={user:User|null;role:AccountRole|null;workspaceRole:AccountRole|null;setWorkspaceRole:(role:AccountRole)=>void;loading:boolean;signIn:(email:string,password:string,workspaceRole?:AccountRole)=>Promise<AccountRole>;signUp:(name:string,email:string,password:string,role:AccountRole)=>Promise<AccountRole>;google:(workspaceRole?:AccountRole)=>Promise<AccountRole>;signOut:()=>Promise<void>;deleteAccount:()=>Promise<void>};
const AuthContext=createContext<AuthValue|null>(null);
<<<<<<< HEAD
const adoptGuestData=(uid:string)=>{useUIStore.getState().adoptGuestBriefs(uid)};
export function AuthProvider({children}:{children:React.ReactNode}){const[user,setUser]=useState<User|null>(null);const[loading,setLoading]=useState(true);useEffect(()=>{if(!auth){setLoading(false);return}return onAuthStateChanged(auth,current=>{setUser(current);setLoading(false)})},[]);const value=useMemo<AuthValue>(()=>({user,loading,signIn:async(email,password)=>{if(!auth)throw new Error('Firebase is not configured');const credential=await signInWithEmailAndPassword(auth,email,password);adoptGuestData(credential.user.uid)},signUp:async(name,email,password,role)=>{if(!auth)throw new Error('Firebase is not configured');const credential=await createUserWithEmailAndPassword(auth,email,password);await updateProfile(credential.user,{displayName:name});adoptGuestData(credential.user.uid);await fetch('/api/account/bootstrap',{method:'POST',headers:{Authorization:`Bearer ${await credential.user.getIdToken()}`,'Content-Type':'application/json'},body:JSON.stringify({role})})},google:async()=>{if(!auth)throw new Error('Firebase is not configured');const credential=await signInWithPopup(auth,new GoogleAuthProvider());adoptGuestData(credential.user.uid)},signOut:async()=>{if(auth)await signOut(auth)},deleteAccount:async()=>{if(!auth?.currentUser)throw new Error('No signed-in account was found.');await deleteUser(auth.currentUser)}}),[user,loading]);return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>}
=======

async function readRole(user:User):Promise<AccountRole>{
 const account=await apiFetch<{role?:string}>('/account',{},await user.getIdToken());
 return account.role==='Client'?'Client':'Freelancer';
}
const storedWorkspaceRole=():AccountRole|null=>{
 const saved=sessionStorage.getItem('briefready.workspaceRole');
 return saved==='Client'||saved==='Freelancer'?saved:null;
};
const saveWorkspaceRole=(role:AccountRole)=>sessionStorage.setItem('briefready.workspaceRole',role);
async function readRoleOrFallback(user:User,fallback:AccountRole):Promise<AccountRole>{
 try{return await readRole(user)}catch{return fallback}
}
const adoptGuestData=(uid:string)=>{useUIStore.getState().adoptGuestBriefs(uid);useRoomStore.getState().adoptGuestRooms(uid)};

export function AuthProvider({children}:{children:React.ReactNode}){
 const[user,setUser]=useState<User|null>(null);
 const[role,setRole]=useState<AccountRole|null>(null);
 const[workspaceRole,setWorkspaceRoleState]=useState<AccountRole|null>(null);
 const[loading,setLoading]=useState(true);
 useEffect(()=>{
  if(!auth){setLoading(false);return}
  return onAuthStateChanged(auth,async current=>{
   setUser(current);setLoading(true);
   if(!current){setRole(null);setWorkspaceRoleState(null);sessionStorage.removeItem('briefready.workspaceRole');setLoading(false);return}
   try{
    const saved=storedWorkspaceRole();
    const accountRole=saved||await readRoleOrFallback(current,'Freelancer');
    setRole(accountRole);
    setWorkspaceRoleState(saved||accountRole);
   }finally{setLoading(false)}
  });
 },[]);
 useEffect(()=>{
  if(!user||workspaceRole!=='Freelancer'||!db)return;
  return onSnapshot(query(collection(db,'rooms'),where('ownerUid','==',user.uid)),snapshot=>{
   const remote=snapshot.docs.map(document=>{
    const data=document.data();const updatedAt=data.updatedAt?.toDate?.()?.toISOString?.()||new Date().toISOString();const request=data.parsed?.request;
    useUIStore.getState().addBrief({id:document.id,title:request?.projectName||'New project',description:request?.objective||'',clientName:request?.clientName||'Client',deadline:request?.timeline||'To be confirmed',budget:request?.budget||'To be confirmed',category:request?.category||'General',status:data.briefStatus||'Draft',createdAt:request?.createdAt||updatedAt,ownerUid:user.uid,role:'Freelancer',originalEmail:request?.originalEmail,clientEmail:request?.clientEmail,missingInformation:data.parsed?.missingInformation||[],requirements:request?.requirements||[],targetAudience:request?.targetAudience,deliverables:request?.deliverables||[]});
    return{id:document.id,key:String(data.key||''),ownerUid:String(data.ownerUid||user.uid),parsed:data.parsed,questions:data.questions||[],answers:data.answers||{},changeRequests:data.changeRequests||[],clientNotifications:data.clientNotifications||[],freelancerNotifications:data.freelancerNotifications||[],updatedAt,remoteSaved:true,clientEmail:request?.clientEmail,projectName:request?.projectName} as import('../store/roomStore').SessionRoom;
   });
   useRoomStore.getState().syncRemoteRooms(remote);
  });
 },[user,workspaceRole]);
 const value=useMemo<AuthValue>(()=>({user,role,workspaceRole,loading,
  setWorkspaceRole:next=>{setWorkspaceRoleState(next);saveWorkspaceRole(next)},
  signIn:async(email,password,chosenRole)=>{if(!auth)throw new Error('Firebase is not configured');const preferred=chosenRole||storedWorkspaceRole()||'Freelancer';saveWorkspaceRole(preferred);const credential=await signInWithEmailAndPassword(auth,email,password);adoptGuestData(credential.user.uid);const accountRole=chosenRole||await readRoleOrFallback(credential.user,preferred);setRole(accountRole);setWorkspaceRoleState(preferred);saveWorkspaceRole(preferred);return preferred},
  signUp:async(name,email,password,accountRole)=>{if(!auth)throw new Error('Firebase is not configured');saveWorkspaceRole(accountRole);const credential=await createUserWithEmailAndPassword(auth,email,password);await updateProfile(credential.user,{displayName:name});adoptGuestData(credential.user.uid);await apiFetch('/account/bootstrap',{method:'POST',body:JSON.stringify({role:accountRole})},await credential.user.getIdToken());setRole(accountRole);setWorkspaceRoleState(accountRole);saveWorkspaceRole(accountRole);return accountRole},
  google:async(chosenRole)=>{if(!auth)throw new Error('Firebase is not configured');const preferred=chosenRole||storedWorkspaceRole()||'Freelancer';saveWorkspaceRole(preferred);const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});const credential=await signInWithPopup(auth,provider);const usingRealAuthWithLocalEmulators=import.meta.env.DEV&&import.meta.env.VITE_USE_FIREBASE_EMULATORS==='true'&&import.meta.env.VITE_USE_FIREBASE_AUTH_EMULATOR==='false';if(!usingRealAuthWithLocalEmulators)await apiFetch('/account/bootstrap',{method:'POST',body:JSON.stringify({role:preferred})},await credential.user.getIdToken());adoptGuestData(credential.user.uid);const accountRole=chosenRole||await readRoleOrFallback(credential.user,preferred);setRole(accountRole);setWorkspaceRoleState(preferred);saveWorkspaceRole(preferred);return preferred},
  signOut:async()=>{if(auth)await signOut(auth)},
  deleteAccount:async()=>{if(!auth?.currentUser)throw new Error('No signed-in account was found.');await deleteUser(auth.currentUser)}
 }),[user,role,workspaceRole,loading]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used inside AuthProvider');return value}
