import {useNavigate} from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {ChevronDown,LogOut} from 'lucide-react';
import {useAuth} from '../auth/AuthContext';

export function UserMenuDropdown(){
 const navigate=useNavigate();
 const{user,workspaceRole,signOut}=useAuth();
 const name=user?.displayName||user?.email||'Account';
 const initials=name.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase();
 return <div className="flex items-center gap-1">
  {workspaceRole==='Client'?<span className="hidden text-sm font-medium text-text sm:block">{name}</span>:<button type="button" onClick={()=>navigate('/account')} aria-label="Open account settings" className="flex items-center gap-2 rounded-full border border-border bg-surface px-2 py-1.5 text-text"><span className="grid h-7 w-7 place-items-center rounded-full bg-blue text-[10px] font-bold">{initials}</span><span className="hidden text-sm font-medium sm:block">{name}</span></button>}
  <DropdownMenu.Root>
   <DropdownMenu.Trigger asChild><button type="button" aria-label="Open account menu" className="grid h-9 w-9 place-items-center rounded-full border border-border bg-surface text-text"><ChevronDown size={13}/></button></DropdownMenu.Trigger>
   <DropdownMenu.Portal><DropdownMenu.Content align="end" sideOffset={8} className="z-50 min-w-44 rounded-xl border border-border bg-surface p-1.5 shadow-2xl">
    <DropdownMenu.Item onSelect={()=>signOut().then(()=>navigate('/'))} className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-text"><LogOut size={14}/>Sign out</DropdownMenu.Item>
   </DropdownMenu.Content></DropdownMenu.Portal>
  </DropdownMenu.Root>
 </div>;
}
