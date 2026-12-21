import {CheckCircle2,Trash2} from 'lucide-react';
import type {Brief} from '../api/types';

export function ProjectActions({status,onComplete,onDelete}:{status:Brief['status'];onComplete:()=>void;onDelete:()=>void}){
 const complete=status==='Complete';
 return <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-3">
  {complete?<span className="inline-flex items-center gap-1.5 rounded-full bg-teal/10 px-3 py-1.5 text-[10px] font-semibold text-teal"><CheckCircle2 size={13}/>Project complete</span>:<button type="button" onClick={onComplete} className="inline-flex items-center gap-1.5 rounded-full border border-teal/30 px-3 py-1.5 text-[10px] font-semibold text-teal transition hover:bg-teal/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"><CheckCircle2 size={13}/>Mark project complete</button>}
  <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[10px] font-semibold text-muted transition hover:border-red-300 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"><Trash2 size={13}/>Delete project</button>
 </div>;
}
