import {useState} from 'react';import {Link,useNavigate} from 'react-router-dom';import {Check,LockKeyhole,Mail,ShieldCheck,Sparkles} from 'lucide-react';import {Button} from '../components/ui/Button';import {Card} from '../components/ui/Card';import {Input} from '../components/ui/Input';import {useAuth} from '../auth/AuthContext';

export function LoginPage(){
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [error,setError]=useState('');
 const [role,setRole]=useState<'Client'|'Freelancer'>('Freelancer');
 const [loading,setLoading]=useState(false);
 const navigate=useNavigate();
 const {signIn}=useAuth();

 const submit=async(event:React.FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  setError('');
  if(!email.trim()||!/^\S+@\S+\.\S+$/.test(email)){
   setError('Enter a valid email address to continue.');
   return
  }
  if(password.length<6){
   setError('Your password must be at least 6 characters.');
   return
  }
  setLoading(true);
  try{
   const activeRole=await signIn(email,password,role);
   navigate(activeRole==='Freelancer'?'/dashboard':'/join?role=client');
  }catch(err){
   setError(err instanceof Error?err.message:'Unable to sign in.');
  }finally{
   setLoading(false);
  }
 };

 return <div className="flex min-h-screen bg-surfaceLight"><aside className="relative hidden w-[43%] overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between"><div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10"/><div className="absolute -right-12 -top-12 h-56 w-56 rounded-full border border-white/10"/><Link to="/login" className="relative flex items-center gap-2.5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal"><Sparkles size={20}/></span><span className="font-heading text-xl font-bold">BriefReady</span></Link><div className="relative max-w-md"><div className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-teal"><span className="h-px w-7 bg-teal"/> YOUR WORK, MADE CLEAR</div><h1 className="font-heading text-5xl font-semibold leading-[1.12] tracking-tight">Make room for the work that matters.</h1><p className="mt-5 max-w-sm text-sm leading-7 text-white/65">Bring ideas, decisions, and project details together in one calm, clear workspace.</p><div className="mt-9 grid gap-3 text-sm text-white/80">{['Keep project context close by','Turn scattered notes into next steps','Share a clearer starting point'].map(item=><p key={item} className="flex items-center gap-3"><span className="grid h-5 w-5 place-items-center rounded-full bg-teal/20 text-teal"><Check size={13}/></span>{item}</p>)}</div></div><p className="relative text-xs text-white/45">© 2026 BriefReady · Thoughtful work starts here.</p></aside><main className="flex flex-1 items-center justify-center px-5 py-12 sm:px-10"><div className="w-full max-w-[420px]"><Link to="/login" className="mb-9 flex items-center justify-center gap-2.5 lg:hidden"><span className="grid h-9 w-9 place-items-center rounded-xl bg-navy text-white"><Sparkles size={18}/></span><span className="font-heading text-xl font-bold text-navy">Brief<span className="text-teal">Ready</span></span></Link><div className="mb-7"><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal/20 bg-teal/5 px-3 py-1.5 text-[11px] font-semibold text-blue"><span className="h-1.5 w-1.5 rounded-full bg-teal"/> WORKSPACE ACCESS</div><h2 className="font-heading text-3xl font-semibold text-navy">Welcome back.</h2><p className="mt-2 text-sm text-muted">Sign in to pick up where your team left off.</p></div><Card className="p-6 sm:p-7"><form onSubmit={submit} noValidate className="space-y-5"><div><label className="flex items-center gap-2 text-sm font-semibold text-text"><span className="rounded-lg border border-teal/30 bg-teal/5 px-2 py-1 text-[10px] font-semibold text-teal">{role==='Freelancer'?'Freelancer':'Client'}</span><select value={role} onChange={e=>setRole(e.target.value as 'Client'|'Freelancer')} className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm bg-transparent appearance-none"><option value="Freelancer">I am a Freelancer</option><option value="Client">I am a Client</option></select></label></div><div><label htmlFor="email" className="mb-2 block text-sm font-semibold text-text">Work email</label><div className="relative"><Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17}/><Input id="email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={e=>{setEmail(e.target.value);setError('')}} aria-invalid={Boolean(error)} className="pl-10"/></div></div><div><div className="mb-2 flex items-center justify-between"><label htmlFor="password" className="text-sm font-semibold text-text">Password</label><span className="text-xs text-muted">Need help? Ask your workspace admin.</span></div><div className="relative"><LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17}/><Input id="password" type="password" autoComplete="current-password" placeholder="At least 6 characters" value={password} onChange={e=>{setPassword(e.target.value);setError('')}} aria-invalid={Boolean(error)} className="pl-10"/></div></div>{error&&<p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">{error}</p>}<Button type="submit" className="w-full" disabled={loading}>{loading?'Signing in…':'Sign in <ArrowRight size={16}/>'}</Button></form><div className="my-5 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[.1em] text-muted/70"><span className="h-px flex-1 bg-border"/> SECURE WORKSPACE <span className="h-px flex-1 bg-border"/></div><p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted"><ShieldCheck size={14} className="text-teal"/>Your project details stay in your workspace.</p></Card><p className="mt-6 text-center text-xs text-muted">New to BriefReady? <span className="font-semibold text-blue">Ask your team for an invite</span></p></div></main></div>}
