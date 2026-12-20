import {useQuery} from '@tanstack/react-query';
import {useUIStore} from '../store/uiStore';
import type {Request} from '../api/types';

async function fetchRequests():Promise<Request[]>{
 // Frontend demo adapter: the request list is derived from saved local briefs.
 await new Promise(resolve=>window.setTimeout(resolve,120));
 return useUIStore.getState().briefs.map(brief=>({
  id:brief.id,clientName:brief.clientName,clientEmail:brief.clientEmail??'client@example.com',company:brief.clientName,
  projectName:brief.title,category:brief.category,status:brief.status==='Complete'?'Complete':brief.status==='Review'?'Unclear':brief.status==='Draft'?'Pending':'Confirmed',
  createdAt:brief.createdAt,budget:brief.budget,timeline:brief.deadline,objective:brief.description,deliverables:[],requirements:[],
  originalEmail:brief.originalEmail??`Hello, we’re looking for help with ${brief.title}. ${brief.description}`,
  missingInformation:brief.missingInformation??[]
 }));
}
export function useRequests(){return useQuery({queryKey:['requests'],queryFn:fetchRequests})}
