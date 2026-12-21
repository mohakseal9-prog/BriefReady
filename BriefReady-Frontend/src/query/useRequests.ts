import {useMemo} from 'react';
import {useUIStore} from '../store/uiStore';
import type {Request} from '../api/types';

export function useRequests(){const briefs=useUIStore(state=>state.briefs);const data=useMemo<Request[]>(()=>briefs.map(brief=>({
  id:brief.id,clientName:brief.clientName,clientEmail:brief.clientEmail??'client@example.com',company:brief.clientName,
  projectName:brief.title,category:brief.category,status:brief.status==='Complete'?'Complete':brief.status==='Review'?'Unclear':brief.status==='Draft'?'Pending':'Confirmed',
  createdAt:brief.createdAt,budget:brief.budget,timeline:brief.deadline,objective:brief.description,deliverables:[],requirements:[],
  originalEmail:brief.originalEmail??`Hello, we’re looking for help with ${brief.title}. ${brief.description}`,
  missingInformation:brief.missingInformation??[]
 })),[briefs]);return{data,isLoading:false,isError:false}}
