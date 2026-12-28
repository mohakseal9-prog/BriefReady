export interface User{id:string;name:string;email:string;initials:string;avatarInitials:string;role:'Client'|'Freelancer'}
export interface Brief{id:string;title:string;description:string;clientName:string;deadline:string;budget:string;category:string;status:'Draft'|'In progress'|'Review'|'Complete';createdAt:string;ownerUid?:string;role?:'Freelancer'|'Client';originalEmail?:string;clientEmail?:string;missingInformation?:string[];requirements?:string[];targetAudience?:string;deliverables?:string[]}
export interface Notification{id:string;title:string;description:string;time:string;kind:'brief'|'payment'|'message'}
export interface CsvExportRequest{briefs:Brief[];filename?:string}
export type RequestStatus='Confirmed'|'Unclear'|'Missing'|'Complete'|'Pending';
export interface Request{id:string;clientName:string;clientEmail:string;company:string;projectName:string;category:string;status:RequestStatus;createdAt:string;budget?:string;timeline?:string;objective?:string;targetAudience?:string;deliverables?:string[];requirements?:string[];originalEmail?:string;missingInformation?:string[]}
export interface ParsedResult{request:Request;extractedData:Record<string,string>;missingInformation:string[];confidence:number;parserSource?:'google-ai-studio'|'fallback'}
export interface Question{id:string;priority:'P0'|'P1'|'P2';question:string;reason:string;category?:string;options?:string[];askedByFreelancer?:boolean}
export interface Clarification{id:string;requestId:string;question:string;answer?:string;required:boolean}
export interface ChatMessage{id:string;userId:string;content:string;createdAt:string;role:'user'|'assistant'}
export interface DataItem{id:string;title:string;description:string;tags:string[];createdAt:string}
