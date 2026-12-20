import {useMutation} from '@tanstack/react-query';
import type {ParsedResult} from '../api/types';
export interface ParseEmailInput{content:string;fileName?:string}
async function parseEmail(input:ParseEmailInput):Promise<ParsedResult>{
 // Local mock parser keeps this frontend usable until a backend endpoint is connected.
 await new Promise(resolve=>window.setTimeout(resolve,600));
 const name=input.content.match(/(?:regards|thanks|from)[,: ]+([A-Z][a-z]+)/i)?.[1]??'New client';
 const budget=input.content.match(/\$[\d,]+(?:\s*[-–]\s*\$?[\d,]+)?/)?.[0]??'Not specified';
 const timeline=input.content.match(/\b\d+\s*(?:days?|weeks?|months?)\b/i)?.[0]??'Not specified';
 const missingInformation=['Target audience','Target launch date'];
 const request={id:`BR-${Date.now().toString().slice(-4)}`,clientName:name,clientEmail:'client@example.com',company:'New client',projectName:input.fileName?.replace(/\.eml$/i,'')||'New project brief',category:'General',status:'Unclear' as const,createdAt:new Date().toISOString().slice(0,10),objective:'Clarify the client’s goals and desired outcomes.',budget,timeline,deliverables:[],requirements:[],missingInformation,originalEmail:input.content};
 return{request,extractedData:{'Client name':name,'Company':'New client','Project':request.projectName,'Objective':request.objective,'Budget':budget,'Timeline':timeline},missingInformation,confidence:82};
}
export function useParseEmail(){return useMutation({mutationFn:parseEmail})}
