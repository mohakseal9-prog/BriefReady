import {useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {Eye,EyeOff} from 'lucide-react';
import {sendPasswordResetEmail} from 'firebase/auth';
import {auth} from '../firebase';
import {useAuth,type AccountRole} from '../auth/AuthContext';
import {AuthLayout} from '../auth/AuthLayout';

function authErrorMessage(error:unknown){
 const code=(error as {code?:string})?.code;
 if(code==='auth/unauthorized-domain')return 'Google sign-in is not enabled for this domain. Add the exact site hostname (including your forwarded hostname) under Firebase Authentication → Settings → Authorized domains, then reload the page.';
 if(code==='auth/operation-not-allowed')return 'Google sign-in is not enabled for this Firebase project. Enable Google under Firebase Authentication → Sign-in method.';
 if(code==='auth/popup-blocked')return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
 if(code==='auth/popup-closed-by-user')return 'The Google sign-in window was closed before sign-in finished.';
 if(code==='auth/account-exists-with-different-credential')return 'An account with this email already uses another sign-in method. Sign in with that method first.';
 if(code==='auth/network-request-failed')return 'Google sign-in could not reach Firebase. Check your connection and try again.';
 return error instanceof Error?error.message:'Unable to continue.';
}

function PasswordField({value,onChange,label='Password'}:{value:string;onChange:(value:string)=>void;label?:string}){
 const[show,setShow]=useState(false);
 return <label className="block text-sm font-semibold text-text">{label}<span className="relative mt-1 block"><input type={show?'text':'password'} value={value} onChange={event=>onChange(event.target.value)} className="w-full rounded-lg border border-border bg-surface px-3 py-3 pr-10 text-sm"/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(current=>!current)} className="absolute right-3 top-3 text-muted">{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>;
}

function AuthForm({signup=false}:{signup?:boolean}){
 const{signIn,signUp,google}=useAuth();const navigate=useNavigate();const[params]=useSearchParams();
 const[name,setName]=useState('');const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[confirm,setConfirm]=useState('');const requestedRole=params.get('next')?.includes('/client/dashboard')||params.get('next')?.includes('/join')?'Client':'Freelancer';const[role,setRole]=useState<AccountRole>(requestedRole);const[terms,setTerms]=useState(false);const[error,setError]=useState('');const[loading,setLoading]=useState(false);
 const destination=(accountRole:AccountRole)=>accountRole==='Client'?'/client/dashboard':params.get('next')||'/dashboard';
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault();setError('');
  if(signup&&password!==confirm){setError('Passwords do not match.');return}
  if(signup&&!terms){setError('Please accept the terms.');return}
  setLoading(true);
  try{const accountRole=signup?await signUp(name,email,password,role):await signIn(email,password,role);navigate(destination(accountRole))}
  catch(err){setError(authErrorMessage(err))}
  finally{setLoading(false)}
 };
 const continueWithGoogle=async()=>{setLoading(true);setError('');try{navigate(destination(await google(role)))}catch(err){setError(authErrorMessage(err))}finally{setLoading(false)}};
 return <form onSubmit={event=>void submit(event)} className="mt-8 space-y-4" noValidate>
  {signup&&<label className="block text-sm font-semibold text-text">Name<input value={name} onChange={event=>setName(event.target.value)} required autoComplete="name" className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-3 text-sm"/></label>}
  <label className="block text-sm font-semibold text-text">Email<input type="email" value={email} onChange={event=>setEmail(event.target.value)} required autoComplete="email" className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-3 text-sm"/></label>
  <PasswordField value={password} onChange={setPassword}/>
  {signup&&<PasswordField label="Confirm password" value={confirm} onChange={setConfirm}/>}
  <label className="block text-sm font-semibold text-text">I’m joining as<select value={role} onChange={event=>setRole(event.target.value as AccountRole)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-3 text-sm"><option value="Freelancer">Freelancer</option><option value="Client">Client</option></select></label>
  {signup&&<label className="flex items-center gap-2 text-sm text-text"><input type="checkbox" checked={terms} onChange={event=>setTerms(event.target.checked)}/>I agree to the terms.</label>}
  {error&&<p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
  <button disabled={loading} className="w-full rounded-lg bg-teal px-4 py-3 text-sm font-bold text-navy disabled:opacity-60">{loading?'Please wait…':signup?'Create account':'Sign in'}</button>
  <button type="button" disabled={loading} onClick={()=>void continueWithGoogle()} className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm font-semibold text-text disabled:opacity-60">Continue with Google</button>
 </form>;
}

export function SignInPage(){const[params]=useSearchParams();const next=params.get('next');return <AuthLayout title="Welcome back" subtitle="Sign in to your workspace"><AuthForm/><p className="mt-5 text-sm text-muted"><Link to="/forgot-password" className="font-semibold text-tealink">Forgot password?</Link> · <Link to={next?`/signup?next=${encodeURIComponent(next)}`:'/signup'} className="font-semibold text-tealink">Create account</Link></p></AuthLayout>}
export function SignUpPage(){const[params]=useSearchParams();const next=params.get('next');return <AuthLayout title="Create your account" subtitle="Start a clearer workspace"><AuthForm signup/><p className="mt-5 text-sm text-muted">Already have an account? <Link to={next?`/signin?next=${encodeURIComponent(next)}`:'/signin'} className="font-semibold text-tealink">Sign in</Link></p></AuthLayout>}
export function ForgotPasswordPage(){
 const[email,setEmail]=useState('');const[done,setDone]=useState(false);const[loading,setLoading]=useState(false);const[error,setError]=useState('');
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault();setDone(false);setError('');setLoading(true);
  try{
   if(!auth)throw new Error('Firebase is not configured.');
   await sendPasswordResetEmail(auth,email.trim());
   setDone(true);
  }catch(err){
   const code=(err as {code?:string})?.code;
   if(code==='auth/user-not-found'||code==='auth/invalid-email')setDone(true);
   else if(code==='auth/too-many-requests')setError('Too many attempts. Wait a few minutes and try again.');
   else if(code==='auth/network-request-failed')setError('Could not reach Firebase. Check your connection and try again.');
   else if(code==='auth/operation-not-allowed')setError('Email and password sign-in is disabled in this Firebase project. Enable it under Firebase Authentication → Sign-in method.');
   else if(code==='auth/invalid-api-key'||code==='auth/app-not-authorized')setError('This app is not authorized to send password resets for its configured Firebase project. Check the Firebase web app configuration and authorized domains.');
   else setError(err instanceof Error?err.message:'Could not send the reset email. Try again.');
  }finally{setLoading(false)}
 };
 return <AuthLayout title="Reset password" subtitle="We will email you a reset link"><form onSubmit={event=>void submit(event)} className="mt-8 space-y-4"><label className="block text-sm font-semibold text-text">Email<input type="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-3 text-sm"/></label>{error&&<p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}<button disabled={loading} className="w-full rounded-lg bg-teal px-4 py-3 font-bold text-navy disabled:opacity-60">{loading?'Sending…':'Send reset link'}</button>{done&&<p role="status" className="text-sm text-tealink">If an account uses that email, Firebase has sent a password reset link. Check your inbox and spam folder. Password reset is for accounts using email and password; if you signed up with Google, use Continue with Google.</p>}</form></AuthLayout>
}
