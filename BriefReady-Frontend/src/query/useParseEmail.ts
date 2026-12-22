import {useMutation} from '@tanstack/react-query';
import type {ParsedResult} from '../api/types';
import {useRoomStore} from '../store/roomStore';
import {useAuth} from '../auth/AuthContext';
import {useUIStore} from '../store/uiStore';
import {apiFetch} from '../api/client';
export interface ParseEmailInput{content:string;fileName?:string}
interface ParseResponse{parsed:ParsedResult;questions:import('../api/types').Question[];key:string;id:string}
async function parseEmail(input:ParseEmailInput,ownerUid:string,token:string):Promise<ParsedResult>{
 const result=await apiFetch<ParseResponse>('/parseEmail',{method:'POST',body:JSON.stringify(input)},token);
 const roomPayload={id:result.id,key:result.key,parsed:result.parsed,questions:result.questions};
 await apiFetch('/rooms',{method:'POST',body:JSON.stringify(roomPayload)},token);
 const room=useRoomStore.getState().createRoom(result.parsed,result.questions,ownerUid,result.parsed.request.clientEmail,result.parsed.request.projectName);
 useRoomStore.setState(state=>({rooms:state.rooms.map(item=>item.id===room.id?{...item,key:result.key,remoteSaved:true}:item)}));
 useUIStore.getState().addBrief({
  id:result.parsed.request.id,
  title:result.parsed.request.projectName,
  description:result.parsed.request.objective||'Parsed from a client email',
  clientName:result.parsed.request.clientName,
  deadline:result.parsed.request.timeline||'To be confirmed',
  budget:result.parsed.request.budget||'To be confirmed',
  category:result.parsed.request.category,
  status:'Draft',
  createdAt:result.parsed.request.createdAt,
  ownerUid,
  role:'Freelancer',
  originalEmail:result.parsed.request.originalEmail,
  clientEmail:result.parsed.request.clientEmail,
  missingInformation:result.parsed.missingInformation
 });
 sessionStorage.setItem('briefready.roomId',room.id);
 sessionStorage.setItem('briefready.roomKey',result.key);
 return result.parsed;
}
export function useParseEmail(){const{user}=useAuth();return useMutation({mutationFn:async(input:ParseEmailInput)=>{if(!user)throw new Error('Sign in to create a project brief.');return parseEmail(input,user.uid,await user.getIdToken())}})}
