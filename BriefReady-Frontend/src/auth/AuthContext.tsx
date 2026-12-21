import {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {GoogleAuthProvider,createUserWithEmailAndPassword,deleteUser,getAuth,onAuthStateChanged,signInWithEmailAndPassword,signInWithPopup,signOut,updateProfile,type User} from 'firebase/auth';
import {initializeApp} from 'firebase/app';
import {useUIStore} from '../store/uiStore';
import {useRoomStore} from '../store/roomStore';
import {apiFetch} from '../api/client';

export type UserRole='Client'|'Freelancer'|'Agency'|'Admin';
type AuthValue={user:User|null;loading:boolean;role:UserRole|null;signIn:(email:string,password:string,preferredRole?:UserRole)=>Promise<UserRole|null>;signUp:(name:string,email:string,password:string,role:UserRole)=>Promise<UserRole|null>;google:(preferredRole?:UserRole)=>Promise<UserRole|null>;signOut:()=>Promise<void>;deleteAccount:()=>Promise<void>};
const AuthContext=createContext<AuthValue|null>(null);
const config={apiKey:import.meta.env.VITE_FIREBASE_API_KEY,authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID};
const enabled=Boolean(config.apiKey&&config.projectId);
const auth=enabled?getAuth(initializeApp(config)):null;
const adoptGuestData=(uid:string)=>{useUIStore.getState().adoptGuestBriefs(uid);useRoomStore.getState().adoptGuestRooms(uid)};
const isUserRole=(value:unknown):value is UserRole=>value==='Client'||value==='Freelancer'||value==='Agency'||value==='Admin';
async function loadRole(user:User,preferredRole?:UserRole):Promise<UserRole|null>{
 try{
  const token=await user.getIdToken();
  const account=await apiFetch<{role?:unknown}>('/account',{},token);
  if(isUserRole(account.role))return account.role;
  if(!preferredRole)return null;
  const role=preferredRole;
  await apiFetch('/account/bootstrap',{method:'POST',body:JSON.stringify({role})},token);
  return role;
 }catch{return null}
}
export function AuthProvider({children}:{children:React.ReactNode}){
 const[user,setUser]=useState<User|null>(null);const[loading,setLoading]=useState(true);const[role,setRole]=useState<UserRole|null>(null);
 useEffect(()=>{if(!auth){setLoading(false);return}return onAuthStateChanged(auth,current=>{setUser(current);if(!current){setRole(null);setLoading(false);return}setLoading(true);const pending=sessionStorage.getItem('briefready.pendingRole');const preferred=isUserRole(pending)?pending:undefined;void loadRole(current,preferred).then(actual=>{setRole(actual);if(preferred)sessionStorage.removeItem('briefready.pendingRole')}).finally(()=>setLoading(false))})},[]);
 const value=useMemo<AuthValue>(()=>({user,loading,role,
  signIn:async(email,password,preferredRole)=>{if(!auth)throw new Error('Firebase is not configured.');if(preferredRole)sessionStorage.setItem('briefready.pendingRole',preferredRole);const credential=await signInWithEmailAndPassword(auth,email,password);adoptGuestData(credential.user.uid);const actualRole=await loadRole(credential.user,preferredRole);setRole(actualRole);sessionStorage.removeItem('briefready.pendingRole');return actualRole},
  signUp:async(name,email,password,newRole)=>{if(!auth)throw new Error('Firebase is not configured.');sessionStorage.setItem('briefready.pendingRole',newRole);const credential=await createUserWithEmailAndPassword(auth,email,password);await updateProfile(credential.user,{displayName:name});adoptGuestData(credential.user.uid);const actualRole=await loadRole(credential.user,newRole);setRole(actualRole);sessionStorage.removeItem('briefready.pendingRole');return actualRole},
  google:async(preferredRole)=>{if(!auth)throw new Error('Firebase is not configured.');if(preferredRole)sessionStorage.setItem('briefready.pendingRole',preferredRole);const credential=await signInWithPopup(auth,new GoogleAuthProvider());adoptGuestData(credential.user.uid);const actualRole=await loadRole(credential.user,preferredRole);setRole(actualRole);sessionStorage.removeItem('briefready.pendingRole');return actualRole},
  signOut:async()=>{if(auth)await signOut(auth)},deleteAccount:async()=>{if(!auth?.currentUser)throw new Error('No signed-in account was found.');await deleteUser(auth.currentUser)}
 }),[user,loading,role]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used inside AuthProvider');return value}
