import {useMutation} from '@tanstack/react-query';
import type {ParsedResult} from '../api/types';
import {parseEmailFallback} from '../api/emailParser';
import {useRoomStore} from '../store/roomStore';
import {useAuth} from '../auth/AuthContext';
import {useUIStore} from '../store/uiStore';
import {apiFetch} from '../api/client';
import {getAuth,onAuthStateChanged,type User} from 'firebase/auth';

export interface ParseEmailInput{content:string;fileName?:string}
interface ParseEmailResponse extends ParsedResult{questions:ParsedResult['questions'];parserSource:'huggingface'|'fallback'}

async function parseEmail(input:ParseEmailInput,ownerUid:string,user:User|null):Promise<ParsedResult>{
 let parsed:ParsedResult;
 try{
  parsed=await apiFetch<ParseEmailResponse>('/parseEmail',{method:'POST',body:JSON.stringify(input)});
  if(!parsed.request?.id||!Array.isArray(parsed.questions)||!Array.isArray(parsed.missingInformation))throw new Error('Invalid parser response');
 }catch{
  parsed=parseEmailFallback(input.content,input.fileName);
 }
 const room=useRoomStore.getState().createRoom(parsed,parsed.questions,ownerUid);
 if(user){
  try{
   const token=await user.getIdToken();
   const result=await apiFetch<{ok:boolean;clientNotified?:boolean;nestedPath?:string}>('/rooms',{method:'POST',body:JSON.stringify({id:room.id,key:room.key,parsed,questions:parsed.questions})},token);
   useRoomStore.getState().markRoomRemoteSaved(room.id,result.clientNotified===true,result.nestedPath);
  }catch{
   // The brief remains available locally; the review page shows that the room is not shareable yet.
  }
 }
 useUIStore.getState().addBrief({id:parsed.request.id,title:parsed.request.projectName,description:parsed.request.objective||'Parsed from a client email',clientName:parsed.request.clientName,deadline:parsed.request.timeline||'To be confirmed',budget:parsed.request.budget||'To be confirmed',category:parsed.request.category,status:'Draft',createdAt:parsed.request.createdAt,ownerUid,role:'Freelancer',originalEmail:parsed.request.originalEmail,clientEmail:parsed.request.clientEmail,targetAudience:parsed.request.targetAudience,missingInformation:parsed.missingInformation});
 sessionStorage.setItem('briefready.roomId',room.id);
 sessionStorage.setItem('briefready.roomKey',room.key);
 return parsed;
}

export function useParseEmail(){
 const{user,loading}=useAuth();
 return useMutation({mutationFn:async(input:ParseEmailInput)=>{
  let currentUser=user;
  if(loading)currentUser=await new Promise<User|null>(resolve=>{
   const unsubscribe=onAuthStateChanged(getAuth(),value=>{unsubscribe();resolve(value)});
  });
  return parseEmail(input,currentUser?.uid||'guest',currentUser);
 }});
}
