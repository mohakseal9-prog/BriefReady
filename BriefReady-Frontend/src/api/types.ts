export interface User{id:string;name:string;email:string;avatarInitials:string}
export interface ChatMessage{id:string;userId:string;content:string;createdAt:string;role:'user'|'assistant'}
export interface DataItem{id:string;title:string;description:string;tags:string[];createdAt:string}
export type RequestStatus='Confirmed'|'Unclear'|'Missing'|'Complete'|'Pending';
export interface Request{id:string;clientName:string;clientEmail:string;company:string;projectName:string;category:string;status:RequestStatus;createdAt:string;budget?:string;timeline?:string;objective?:string;deliverables?:string[];requirements?:string[];originalEmail?:string;missingInformation?:string[]}
export interface ParsedResult{request:Request;extractedData:Record<string,string>;missingInformation:string[];confidence:number}
export interface Clarification{id:string;requestId:string;question:string;answer?:string;required:boolean}
