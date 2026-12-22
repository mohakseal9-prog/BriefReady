import {useMutation} from '@tanstack/react-query';
import type {ParsedResult} from '../api/types';
import {generateQuestions} from '../ai/questions';
import {useRoomStore} from '../store/roomStore';
import {useAuth} from '../auth/AuthContext';
import {useUIStore} from '../store/uiStore';

export interface ParseEmailInput{content:string;fileName?:string}

async function parseEmail(input:ParseEmailInput,ownerUid:string):Promise<ParsedResult>{
 // Local mock parser keeps this frontend usable until a backend endpoint is connected.
 await new Promise(resolve=>window.setTimeout(resolve,600));
 const name=input.content.match(/(?:regards|thanks|from)[,: ]+([A-Z][a-z]+)/i)?.[1]??'New client';
 const budget=input.content.match(/\$[\d,]+(?:\s*[-–]\s*\$?[\d,]+)?/)?.[0]??'Not specified';
 const timeline=input.content.match(/\b\d+\s*(?:days?|weeks?|months?)\b/i)?.[0]??'Not specified';
 const missingInformation=['Target audience','Target launch date'];
 const request={id:`BR-${Date.now().toString().slice(-4)}`,clientName:name,clientEmail:'client@example.com',company:'New client',projectName:input.fileName?.replace(/\.eml$/i,'')||'New project brief',category:'General',status:'Unclear' as const,createdAt:new Date().toISOString().slice(0,10),objective:'Clarify the client’s goals and desired outcomes.',budget,timeline,deliverables:[],requirements:[],missingInformation,originalEmail:input.content};
 const pageTerms=input.content.match(/\b(?:home|about|contact|landing|dashboard|pricing|blog|checkout|account|portfolio)\b/gi)?.map(term=>term.toLowerCase());
 const techTerms=input.content.match(/\b(?:react|node|wordpress|shopify|figma|firebase|api|stripe|typescript|javascript)\b/gi)?.map(term=>term.toLowerCase());
 const vagueTerms=input.content.match(/\b(?:asap|soon|modern|simple|professional|nice|quick|clean)\b/gi)?.map(term=>term.toLowerCase());
 const extractedData={'Client name':name,'Company':'New client','Project':request.projectName,'Objective':request.objective,'Budget':budget,'Timeline':timeline,...(pageTerms?.length?{'Pages / deliverables':[...new Set(pageTerms)].join(', ')}:{}),...(techTerms?.length?{'Technology':[...new Set(techTerms)].join(', ')}:{}),...(vagueTerms?.length?{'Vague terms':[...new Set(vagueTerms)].join(', ')}:{})};
 const questionResult=await generateQuestions(input.content,extractedData,missingInformation);
 const missingInformationFromApi=questionResult.missing.map(item=>item.field);
 const parsed={request:{...request,missingInformation:missingInformationFromApi},extractedData,missingInformation:missingInformationFromApi,confidence:82,questions:questionResult.questions,parserSource:'fallback' as const};
 const room=useRoomStore.getState().createRoom(parsed,parsed.questions,ownerUid);
 useUIStore.getState().addBrief({
  id:request.id,
  title:request.projectName,
  description:request.objective||'Parsed from a client email',
  clientName:request.clientName,
  deadline:request.timeline||'To be confirmed',
  budget:request.budget||'To be confirmed',
  category:request.category,
  status:'Draft',
  createdAt:request.createdAt,
  ownerUid,
  role:'Freelancer',
  originalEmail:request.originalEmail,
  clientEmail:request.clientEmail,
  missingInformation:missingInformationFromApi
 });
 sessionStorage.setItem('briefready.roomId',room.id);
 sessionStorage.setItem('briefready.roomKey',room.key);
 return parsed;
}
export function useParseEmail(){const{user}=useAuth();return useMutation({mutationFn:(input:ParseEmailInput)=>parseEmail(input,user?.uid||'guest')})}
