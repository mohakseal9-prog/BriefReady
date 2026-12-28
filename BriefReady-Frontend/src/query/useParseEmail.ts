import {useMutation} from '@tanstack/react-query';
import type {ParsedResult} from '../api/types';
import {useRoomStore} from '../store/roomStore';
import {useAuth} from '../auth/AuthContext';
import {useUIStore} from '../store/uiStore';
import {apiFetch} from '../api/client';
export interface ParseEmailInput{content:string;fileName?:string}
interface ParseProjectResponse{parsed:ParsedResult;questions:import('../api/types').Question[];key:string;id:string}
interface ParseResponse extends ParseProjectResponse{projects?:ParseProjectResponse[]}
async function parseEmail(input:ParseEmailInput,ownerUid:string,token:string):Promise<ParsedResult>{
 const result=await apiFetch<ParseResponse>('/parseEmail',{method:'POST',body:JSON.stringify(input)},token);
 const projects=result.projects?.length?result.projects:[result];
 for(const project of projects){
  const roomPayload={id:project.id,key:project.key,parsed:project.parsed,questions:project.questions};
  await apiFetch('/rooms',{method:'POST',body:JSON.stringify(roomPayload)},token);
  const room=useRoomStore.getState().createRoom(project.parsed,project.questions,ownerUid,project.parsed.request.clientEmail,project.parsed.request.projectName);
  useRoomStore.setState(state=>({rooms:state.rooms.map(item=>item.id===room.id?{...item,key:project.key,remoteSaved:true}:item)}));
  useUIStore.getState().addBrief({
   id:project.parsed.request.id,
   title:project.parsed.request.projectName,
   description:project.parsed.request.objective||'Parsed from a client email',
   clientName:project.parsed.request.clientName,
   deadline:project.parsed.request.timeline||'To be confirmed',
   budget:project.parsed.request.budget||'To be confirmed',
   category:project.parsed.request.category,
   status:'Draft',
   createdAt:project.parsed.request.createdAt,
   ownerUid,
   role:'Freelancer',
   originalEmail:project.parsed.request.originalEmail,
   clientEmail:project.parsed.request.clientEmail,
   missingInformation:project.parsed.missingInformation,
   requirements:project.parsed.request.requirements,
   targetAudience:project.parsed.request.targetAudience,
   deliverables:project.parsed.request.deliverables
  });
 }
 const first=projects[0];
 sessionStorage.setItem('briefready.roomId',first.id);
 sessionStorage.setItem('briefready.roomKey',first.key);
 sessionStorage.setItem('briefready.parsedProjects',JSON.stringify(projects.map(project=>({id:project.id,title:project.parsed.request.projectName}))));
 return first.parsed;
}
export function useParseEmail(){const{user}=useAuth();return useMutation({mutationFn:async(input:ParseEmailInput)=>{if(!user)throw new Error('Sign in to create a project brief.');return parseEmail(input,user.uid,await user.getIdToken())}})}
