import type {Timestamp} from 'firebase/firestore';
import type {Question} from './types';

export interface FreelancerSection{
 projectName:string;
 objective:string;
 deliverables:string[];
 requirements:string[];
 timeline:string;
 quote:string;
 notes:string;
}

export interface ClientSection{
 name:string;
 company:string;
 contactEmail:string;
 audience:string;
 brandAssets:string;
 references:string;
 approver:string;
 notes:string;
 answers:Record<string,string>;
}

export interface RoomRequest{
 originalEmail:string;
 category:string;
 clientEmail:string;
}

export interface RoomNotification{
 id:string;
 text:string;
 createdAt:string;
}

export interface ChangeRequest{
 id:string;
 text:string;
 createdAt:string;
}

export interface RoomData{
 id:string;
 ownerUid:string;
 clientUids:string[];
 status:string;
 updatedAt:Timestamp;
 lastEditedBy:string;
 request:RoomRequest;
 questions:Question[];
 missingInformation:string[];
 freelancer:FreelancerSection;
 client:ClientSection;
 changeRequests:ChangeRequest[];
 clientNotifications:RoomNotification[];
 ownerDismissed:string[];
 clientDismissed:string[];
}

export type RoomViewer='freelancer'|'client';
