import type {Brief,Notification,Request} from './types';

export const briefs:Brief[]=[
 {id:'BR-2048',title:'Northstar product launch',description:'A launch identity and digital campaign for Northstar’s next product release.',clientName:'Northstar Labs',deadline:'2026-07-18',budget:'$12,000–$15,000',category:'Brand & campaign',status:'In progress',createdAt:'2026-06-18'},
 {id:'BR-2047',title:'Atelier website refresh',description:'A refined portfolio experience with an editorial visual system and a simpler CMS.',clientName:'Atelier Studio',deadline:'2026-08-02',budget:'$8,500',category:'Digital experience',status:'Review',createdAt:'2026-06-17'},
 {id:'BR-2046',title:'Evergreen annual report',description:'A confident, accessible report that brings the year’s impact to life.',clientName:'Evergreen Foundation',deadline:'2026-07-30',budget:'$6,000–$8,000',category:'Editorial design',status:'Complete',createdAt:'2026-06-15'},
 {id:'BR-2045',title:'Kinetic onboarding flow',description:'An intuitive first-run experience for the Kinetic mobile product.',clientName:'Kinetic',deadline:'2026-08-12',budget:'$10,000',category:'Product design',status:'Draft',createdAt:'2026-06-12'},
];

export const notifications:Notification[]=[
 {id:'n1',title:'Brief moved to review',description:'Atelier website refresh is ready for your feedback.',time:'12 min ago',kind:'brief'},
 {id:'n2',title:'New brief created',description:'Northstar product launch was added to your workspace.',time:'2 hours ago',kind:'brief'},
 {id:'n3',title:'Milestone approved',description:'The discovery phase for Kinetic onboarding is complete.',time:'Yesterday',kind:'payment'},
 {id:'n4',title:'A note from your team',description:'Alex shared a new direction for the launch identity.',time:'Yesterday',kind:'message'},
];

export const sampleCsvContent='id,title,client,deadline,budget,category,status\nBR-2048,Northstar product launch,Northstar Labs,2026-07-18,"$12,000–$15,000",Brand & campaign,In progress';
export const requests:Request[]=briefs.map(brief=>({id:brief.id,clientName:brief.clientName,clientEmail:'client@example.com',company:brief.clientName,projectName:brief.title,category:brief.category,status:brief.status==='Complete'?'Complete':brief.status==='Review'?'Unclear':'Pending',createdAt:brief.createdAt,budget:brief.budget,timeline:'6 weeks',objective:brief.description,deliverables:[],requirements:[],originalEmail:`Hello, we’re looking for help with ${brief.title}. ${brief.description}`}));
