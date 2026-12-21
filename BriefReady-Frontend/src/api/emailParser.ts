import type {ParsedResult,Question} from './types';

function readField(content:string,labels:string[]):string{
 const match=content.match(new RegExp(`^\\s*(?:${labels.join('|')})\\s*:\\s*(.+?)\\s*$`,'im'));
 return match?.[1]?.trim()||'';
}
function questionsFor(missing:string[]):Question[]{
 const mappings:Array<[string,Question['priority'],string,string]>=[
  ['budget','P0','What budget range should we plan around for this project?','The email does not state a project budget.'],
  ['launch','P0','What target launch date or timeframe should we plan around?','The project timing is not specified.'],
  ['timeline','P0','What target launch date or timeframe should we plan around?','The project timing is not specified.'],
  ['audience','P0','Who is the primary audience for this project?','The intended audience is not specified.'],
  ['deliverable','P1','Which specific pages, screens, or deliverables should be included?','The project outputs are not clearly listed.'],
  ['objective','P1','What is the main outcome you want this project to achieve?','The project objective is unclear.'],
 ];
 const result:Question[]=[];
 for(const field of missing){const match=mappings.find(([key])=>field.toLowerCase().includes(key));if(match&&!result.some(item=>item.question===match[2]))result.push({id:`Q-${result.length+1}`,priority:match[1],question:match[2],reason:match[3]});}
 return result;
}
export function parseEmailFallback(content:string,fileName?:string):ParsedResult{
 const header=content.match(/^\s*From\s*:\s*(.*?)\s*$/im)?.[1]||'';
 const email=header.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]||content.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]||'';
 const client=readField(content,['Client','Client name'])||header.replace(/<[^>]+>/,'').replace(/^["']|["']$/g,'').trim()||email.split('@')[0]?.replace(/[._-]/g,' ')||'New client';
 const company=readField(content,['Company','Organization','Organisation'])||'Not specified';
 const objective=readField(content,['Objective','Goal','Project goal'])||content.match(/(?:we are looking for|we need|we would like|we want|our goal is to)\s+([^\n.!?]+)/i)?.[1]?.trim()||'';
 const audience=readField(content,['Target audience','Audience','Users']);
 const subject=readField(content,['Subject']);
 const project=readField(content,['Project','Project name'])||subject||fileName?.replace(/\.eml$/i,'').replace(/[-_]+/g,' ')||'New project brief';
 const budget=readField(content,['Budget','Budget range'])||content.match(/(?:US\$|\$)\s?[\d,]+(?:\s*[-–]\s*(?:US\$|\$)?\s?[\d,]+)?/)?.[0]||'';
 const timeline=readField(content,['Timeline','Deadline','Target launch','Launch date'])||content.match(/\b(?:within|in)\s+\d+\s*(?:business\s+)?(?:days?|weeks?|months?)\b/i)?.[0]||'';
 const deliverablesSection=content.match(/(?:deliverables?|scope|outputs?)\s*:\s*([\s\S]*?)(?=\n\s*\n|\n\s*[A-Z][\w /-]{1,30}\s*:|\n\s*(?:Thanks|Regards|Best),?\b|$)/i)?.[1]||'';
 const deliverables=deliverablesSection.split(/\r?\n/).map(line=>line.replace(/^\s*[-*•]\s*/,'').trim()).filter(Boolean);
 const missingInformation:string[]=[];if(!objective)missingInformation.push('Project objective');if(!audience)missingInformation.push('Target audience');if(!budget)missingInformation.push('Budget');if(!timeline)missingInformation.push('Target launch date');if(!deliverables.length)missingInformation.push('Deliverables');
 const category=readField(content,['Category','Project type'])||(/website|web page|landing page/i.test(content)?'Website':'General');
 const extractedData:Record<string,string>={'Client name':client,'Company':company,'Project':project,'Objective':objective||'Not specified','Target audience':audience||'Not specified','Budget':budget||'Not specified','Timeline':timeline||'Not specified','Deliverables':deliverables.join(', ')||'Not specified'};
 const bytes=new Uint8Array(2);crypto.getRandomValues(bytes);const id=`BR-${String(1000+((bytes[0]*256+bytes[1])%9000))}`;
 const request:ParsedResult['request']={id,clientName:client.replace(/\b\w/g,char=>char.toUpperCase()),clientEmail:email,company,projectName:project,category,status:'Unclear',createdAt:new Date().toISOString().slice(0,10),objective,budget:budget||'Not specified',timeline:timeline||'Not specified',deliverables,requirements:[],missingInformation,originalEmail:content};
 return{request,extractedData,missingInformation,confidence:60,questions:questionsFor(missingInformation),parserSource:'fallback'};
}
