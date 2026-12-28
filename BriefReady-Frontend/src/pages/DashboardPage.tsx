import {useEffect,useMemo,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ArrowDown,ArrowUpRight,BriefcaseBusiness,CheckCircle2,Clock3,LayoutGrid,List,Search,TrendingUp} from 'lucide-react';
import type {Brief} from '../api/types';
import type {RoomData} from '../api/roomTypes';
import {useAuth} from '../auth/AuthContext';
import {NotificationSection} from '../components/NotificationSection';
import {CSVExport} from '../components/CSVExport';
import {Card} from '../components/ui/Card';
import {Input} from '../components/ui/Input';
import {useOwnerRooms} from '../hooks/useRoom';

function localContext(){
 const timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
 return{timeZone,area:timeZone.split('/').pop()?.replace(/_/g,' ')||timeZone};
}

function greeting(timeZone:string){
 const hour=Number(new Intl.DateTimeFormat('en-US',{hour:'numeric',hourCycle:'h23',timeZone}).formatToParts(new Date()).find(part=>part.type==='hour')?.value||0);
 if(hour<12)return 'Good morning';
 if(hour<17)return 'Good afternoon';
 if(hour<21)return 'Good evening';
 return 'Good night';
}

function briefStatus(status:string):Brief['status']{
 if(status==='review')return 'Review';
 if(status==='complete')return 'Complete';
 if(status==='in-progress'||status==='active')return 'In progress';
 return 'Draft';
}

function roomBrief(room:RoomData):Brief{
 return{
  id:room.id,title:room.freelancer.projectName||'Untitled project',
  description:room.freelancer.objective||'Project brief',
  clientName:room.client.name||'Client',deadline:room.freelancer.timeline||'To be confirmed',
  budget:room.freelancer.quote||'To be confirmed',category:room.request.category||'General',
  status:briefStatus(room.status),createdAt:room.updatedAt?.toDate?.().toISOString().slice(0,10)||new Date().toISOString().slice(0,10),
  ownerUid:room.ownerUid,role:'Freelancer',originalEmail:room.request.originalEmail,
  clientEmail:room.request.clientEmail,missingInformation:room.missingInformation,
  requirements:room.freelancer.requirements
 };
}

export function DashboardPage(){
 const navigate=useNavigate();
 const{user}=useAuth();
 const{rooms,loading,error}=useOwnerRooms(user?.uid);
 const[view,setView]=useState<'cards'|'list'>('cards');
 const[search,setSearch]=useState('');
 const[roleFilter,setRoleFilter]=useState<'All'|'Freelancer'|'Client'>('All');
 const[now,setNow]=useState(()=>new Date());
 const context=useMemo(localContext,[]);
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),30000);return()=>window.clearInterval(timer)},[]);
 const items=useMemo(()=>rooms.map(roomBrief),[rooms]);
 const visible=useMemo(()=>items.filter(brief=>(roleFilter==='All'||brief.role===roleFilter)&&`${brief.title} ${brief.clientName} ${brief.category}`.toLowerCase().includes(search.toLowerCase())),[items,roleFilter,search]);
 const name=user?.displayName?.trim()||user?.email?.split('@')[0]||'there';
 const openProject=(brief:Brief)=>navigate(`/brief/editor/${encodeURIComponent(brief.id)}`);
 const freelancerCount=items.length;
 const freelancerCompleted=items.filter(item=>item.status==='Complete').length;
 const localTime=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit',timeZone:context.timeZone}).format(now);
 const stats=[
  {label:'TOTAL BRIEFS',value:items.length,detail:`${freelancerCount} Freelancer · 0 Client`,icon:BriefcaseBusiness},
  {label:'IN MOTION',value:items.filter(item=>item.status==='In progress').length,detail:'Moving toward the next milestone',icon:TrendingUp},
  {label:'READY FOR REVIEW',value:items.filter(item=>item.status==='Review').length,detail:'Waiting for your perspective',icon:Clock3},
  {label:'COMPLETE',value:items.filter(item=>item.status==='Complete').length,detail:'Good work, delivered',icon:CheckCircle2}
 ];

 if(loading)return <main className="grid min-h-[60vh] place-items-center"><p className="text-sm text-muted">Loading project rooms…</p></main>;
 if(error)return <main className="grid min-h-[60vh] place-items-center p-6 text-center"><div><h1 className="font-heading text-xl font-semibold text-navy">Unable to load your dashboard</h1><p className="mt-2 text-sm text-muted">{error}</p></div></main>;

 return <main className="mx-auto max-w-6xl">
  <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
   <div><p className="mb-2 text-[9px] font-bold uppercase tracking-[.16em] text-teal">YOUR STUDIO / DASHBOARD</p><h1 className="font-heading text-3xl font-semibold tracking-tight text-text">{greeting(context.timeZone)}, {name}<span className="text-teal">.</span></h1><p className="mt-2 text-sm text-muted">A considered view of the work taking shape.</p><p className="mt-2 text-[10px] font-medium uppercase tracking-[.12em] text-teal">{context.area} · {localTime}</p></div>
   <div className="flex flex-col items-end gap-2"><NotificationSection ownerUid={user?.uid}/></div>
  </div>
  <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">{stats.map(({label,value,detail,icon:Icon},index)=><Card key={label} className="relative overflow-hidden p-4 sm:p-5"><div className={`absolute right-0 top-0 h-16 w-16 rounded-bl-full ${index%2===0?'bg-teal/5':'bg-blue/20'}`}/><div className="relative flex items-center justify-between gap-2"><span className="text-[9px] font-bold tracking-[.1em] text-muted">{label}</span><span className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-navy text-teal"><Icon size={15}/></span></div><p className="relative mt-4 font-heading text-3xl font-semibold text-text">{String(value).padStart(2,'0')}</p><p className="relative mt-1 text-[9px] leading-4 text-muted">{detail}</p></Card>)}</div>
  <Card className="mb-6 p-4 sm:p-5"><div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.14em] text-muted">REQUESTED BY ROLE</p><h2 className="mt-1 font-heading text-base font-semibold text-text">Freelancer activity</h2></div><p className="text-[10px] text-muted">Live rooms owned by this account.</p></div><RoleSummary label="Freelancer" requested={freelancerCount} completed={freelancerCompleted} active={roleFilter==='Freelancer'} onClick={()=>setRoleFilter(roleFilter==='Freelancer'?'All':'Freelancer')}/></Card>
  <Card className="overflow-hidden">
<<<<<<< HEAD
   <div className="flex flex-col gap-4 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div><h2 className="font-heading text-base font-semibold text-text">Your project pipeline</h2><p className="mt-1 text-[10px] text-muted">Live rooms from Firestore.</p></div><div className="flex flex-wrap items-center gap-2"><div className="flex rounded-lg border border-border bg-navy p-1">{(['All','Freelancer'] as const).map(role=><button key={role} type="button" aria-pressed={roleFilter===role||role==='All'&&roleFilter==='Client'} onClick={()=>setRoleFilter(role==='All'?'All':'Freelancer')} className={`rounded-md px-2.5 py-1.5 text-[9px] font-semibold ${roleFilter===role?'bg-blue text-text':'text-muted'}`}>{role}</button>)}</div><label className="relative min-w-0 flex-1 sm:w-48"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/><Input aria-label="Search briefs" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search briefs" className="h-9 pl-8 text-[10px]"/></label><div className="flex rounded-lg border border-border bg-navy p-1"><button type="button" aria-label="Show brief cards" aria-pressed={view==='cards'} onClick={()=>setView('cards')} className={`grid h-7 w-7 place-items-center rounded-md ${view==='cards'?'bg-blue text-text':'text-muted'}`}><LayoutGrid size={14}/></button><button type="button" aria-label="Show brief list" aria-pressed={view==='list'} onClick={()=>setView('list')} className={`grid h-7 w-7 place-items-center rounded-md ${view==='list'?'bg-blue text-text':'text-muted'}`}><List size={14}/></button></div><CSVExport briefs={visible}/></div></div>
   {view==='cards'?<div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">{visible.map(brief=><MiniBriefCard key={brief.id} brief={brief} onClick={()=>openProject(brief)}/>)}</div>:<div className="divide-y divide-border">{visible.map(brief=><button key={brief.id} type="button" onClick={()=>openProject(brief)} className="flex w-full flex-wrap items-center gap-3 px-4 py-4 text-left transition hover:bg-surfaceLight sm:px-5"><span className="grid h-9 w-9 place-items-center rounded-lg bg-blue/25 text-teal"><BriefcaseBusiness size={15}/></span><div className="min-w-40 flex-1"><p className="text-xs font-semibold text-text">{brief.title}</p><p className="mt-1 text-[10px] text-muted">{brief.clientName} · {brief.category}</p></div><span className="text-[10px] text-muted">{brief.deadline}</span><span className="rounded-full bg-teal/10 px-2.5 py-1 text-[9px] font-semibold text-teal">{brief.status}</span></button>)}</div>}
   {visible.length===0&&<p className="px-5 py-10 text-center text-xs text-muted">No project rooms match this view.</p>}
   <div className="flex items-center justify-between border-t border-border bg-surfaceLight px-5 py-3"><span className="text-[9px] uppercase tracking-[.1em] text-muted">Showing {visible.length} of {items.length}</span><button type="button" onClick={()=>navigate('/email')} className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal hover:text-text">Create a room <ArrowUpRight size={13}/></button></div>
=======
   <div className="flex flex-col gap-4 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
    <div><h2 className="font-heading text-base font-semibold text-text">Your project pipeline</h2><p className="mt-1 text-[10px] text-muted">{roleFilter==='All'?'Showing requests from both roles':`Showing ${roleFilter} requests`}. Keep the important things moving forward.</p></div>
    <div className="flex flex-wrap items-center gap-2">
     <div className="flex rounded-lg border border-border bg-navy p-1">{(['All','Freelancer','Client'] as const).map(role=><button key={role} type="button" aria-pressed={roleFilter===role} onClick={()=>setRoleFilter(role)} className={`rounded-md px-2.5 py-1.5 text-[9px] font-semibold ${roleFilter===role?'bg-blue text-text':'text-muted'}`}>{role}</button>)}</div>
     <label className="relative min-w-0 flex-1 sm:w-48"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/><Input aria-label="Search briefs" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search briefs" className="h-9 pl-8 text-[10px]"/></label>
     <div className="flex rounded-lg border border-border bg-navy p-1"><button type="button" aria-label="Show brief cards" aria-pressed={view==='cards'} onClick={()=>setView('cards')} className={`grid h-7 w-7 place-items-center rounded-md ${view==='cards'?'bg-blue text-text':'text-muted'}`}><LayoutGrid size={14}/></button><button type="button" aria-label="Show brief list" aria-pressed={view==='list'} onClick={()=>setView('list')} className={`grid h-7 w-7 place-items-center rounded-md ${view==='list'?'bg-blue text-text':'text-muted'}`}><List size={14}/></button></div>
     <CSVExport briefs={visible}/>
    </div>
   </div>
   {view==='cards'?<div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">{visible.map(brief=><MiniBriefCard key={brief.id} brief={brief} onClick={()=>openProject(brief)}/>)}</div>:<div className="divide-y divide-border">{visible.map(brief=><button key={brief.id} type="button" onClick={()=>openProject(brief)} className="flex w-full flex-wrap items-center gap-3 px-4 py-4 text-left transition hover:bg-surfaceLight sm:px-5"><span className="grid h-9 w-9 place-items-center rounded-lg bg-blue/25 text-teal"><BriefcaseBusiness size={15}/></span><div className="min-w-40 flex-1"><p className="text-xs font-semibold text-text">{brief.title}</p><p className="mt-1 text-[10px] text-muted">{brief.clientName} · {brief.category}</p></div><span className="text-[10px] text-muted">{brief.deadline}</span><span className="rounded-full bg-blue/30 px-2.5 py-1 text-[9px] font-semibold text-text">{brief.role||'Freelancer'}</span><span className="rounded-full bg-teal/10 px-2.5 py-1 text-[9px] font-semibold text-teal">{brief.status}</span></button>)}</div>}
   {visible.length===0&&<p className="px-5 py-10 text-center text-xs text-muted">{roleFilter==='All'?'No briefs are in this account yet.':`No ${roleFilter} requests match this view.`}</p>}
   <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surfaceLight px-5 py-3"><span className="text-[9px] uppercase tracking-[.1em] text-muted">Showing {visible.length} of {items.length}</span><button type="button" onClick={()=>navigate('/brief')} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-teal px-4 text-xs font-bold text-navy shadow-sm transition hover:bg-teal/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"><span>View all briefs</span><ArrowUpRight size={15}/></button></div>
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
  </Card>
 </main>;
}

function MiniBriefCard({brief,onClick}:{brief:Brief;onClick():void}){
 return <button type="button" onClick={onClick} className="group w-full rounded-xl border border-border bg-surfaceLight p-4 text-left transition hover:border-teal/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal"><div className="flex items-center justify-between gap-3"><span className="text-[9px] font-semibold uppercase tracking-[.1em] text-muted">{brief.category}</span><span className="rounded-full bg-blue/40 px-2 py-1 text-[9px] text-text">{brief.status}</span></div><h3 className="mt-3 font-heading text-sm font-semibold text-text">{brief.title}</h3><p className="mt-1 text-[10px] text-muted">{brief.clientName}</p><div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-[9px] text-muted"><span className="flex items-center gap-1"><Clock3 size={11}/>Due {brief.deadline}</span><ArrowDown size={12} className="rotate-[-45deg] text-teal transition group-hover:text-gold"/></div></button>;
}

function RoleSummary({label,requested,completed,active,onClick}:{label:'Freelancer';requested:number;completed:number;active:boolean;onClick():void}){
 return <button type="button" onClick={onClick} aria-pressed={active} className={`rounded-xl border p-4 text-left transition ${active?'border-teal bg-teal/10':'border-border bg-surfaceLight hover:border-teal/40'}`}><div className="flex items-center justify-between"><span className="text-xs font-semibold text-text">{label}</span><span className="text-[9px] font-bold uppercase tracking-[.1em] text-teal">{active?'Filtering':'View requests'}</span></div><div className="mt-4 grid grid-cols-2 gap-3"><div><p className="font-heading text-2xl font-semibold text-text">{requested}</p><p className="mt-1 text-[9px] uppercase tracking-[.1em] text-muted">Requested</p></div><div><p className="font-heading text-2xl font-semibold text-teal">{completed}</p><p className="mt-1 text-[9px] uppercase tracking-[.1em] text-muted">Completed</p></div></div></button>;
}
