import {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {GoogleAuthProvider,createUserWithEmailAndPassword,deleteUser,getAuth,onAuthStateChanged,signInWithEmailAndPassword,signInWithPopup,signOut,updateProfile,type User} from 'firebase/auth';
import {initializeApp} from 'firebase/app';
import {useUIStore} from '../store/uiStore';
import {useRoomStore} from '../store/roomStore';

type AuthValue={user:User|null;loading:boolean;signIn:(email:string,password:string)=>Promise<void>;signUp:(name:string,email:string,password:string,role:string)=>Promise<void>;google():Promise<void>;signOut():Promise<void>;deleteAccount():Promise<void>};
const AuthContext=createContext<AuthValue|null>(null);
const config={apiKey:import.meta.env.VITE_FIREBASE_API_KEY,authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID};
const enabled=Boolean(config.apiKey&&config.projectId);
const auth=enabled?getAuth(initializeApp(config)):null;

const adoptGuestData=(uid:string)=>{useUIStore.getState().adoptGuestBriefs(uid);useRoomStore.getState().adoptGuestRooms(uid)};
export function AuthProvider({children}:{children:React.ReactNode}){const[user,setUser]=useState<User|null>(null);const[loading,setLoading]=useState(true);useEffect(()=>{if(!auth){setLoading(false);return}return onAuthStateChanged(auth,current=>{setUser(current);setLoading(false)})},[]);const value=useMemo<AuthValue>(()=>({user,loading,signIn:async(email,password)=>{if(!auth)throw new Error('Firebase is not configured');const credential=await signInWithEmailAndPassword(auth,email,password);adoptGuestData(credential.user.uid)},signUp:async(name,email,password,role)=>{if(!auth)throw new Error('Firebase is not configured');const credential=await createUserWithEmailAndPassword(auth,email,password);await updateProfile(credential.user,{displayName:name});adoptGuestData(credential.user.uid);await fetch('/api/account/bootstrap',{method:'POST',headers:{Authorization:`Bearer ${await credential.user.getIdToken()}`,'Content-Type':'application/json'},body:JSON.stringify({role})})},google:async()=>{if(!auth)throw new Error('Firebase is not configured');const credential=await signInWithPopup(auth,new GoogleAuthProvider());adoptGuestData(credential.user.uid)},signOut:async()=>{if(auth)await signOut(auth)},deleteAccount:async()=>{if(!auth?.currentUser)throw new Error('No signed-in account was found.');await deleteUser(auth.currentUser)}}),[user,loading]);return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used inside AuthProvider');return value}
