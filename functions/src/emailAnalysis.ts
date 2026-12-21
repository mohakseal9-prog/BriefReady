import {randomInt} from 'node:crypto';
import {z} from 'zod';

export interface EmailQuestion{id:string;priority:'P0'|'P1'|'P2';question:string;reason:string}
export interface EmailAnalysisRequest{id:string;clientName:string;clientEmail:string;company:string;projectName:string;category:string;status:'Unclear';createdAt:string;objective:string;targetAudience:string;budget:string;timeline:string;deliverables:string[];requirements:string[];missingInformation:string[];originalEmail:string}
export interface EmailAnalysis{request:EmailAnalysisRequest;extractedData:Record<string,string>;missingInformation:string[];confidence:number;questions:EmailQuestion[];parserSource:'huggingface'|'fallback'}

const modelResultSchema=z.object({
 clientName:z.string().nullable().optional(),clientEmail:z.string().nullable().optional(),company:z.string().nullable().optional(),projectName:z.string().nullable().optional(),category:z.string().nullable().optional(),objective:z.string().nullable().optional(),targetAudience:z.string().nullable().optional(),budget:z.string().nullable().optional(),timeline:z.string().nullable().optional(),deliverables:z.array(z.string()).nullable().optional(),requirements:z.array(z.string()).nullable().optional(),missingInformation:z.array(z.string()).nullable().optional(),extractedData:z.record(z.string()).nullable().optional(),confidence:z.number().min(0).max(100).nullable().optional(),questions:z.array(z.object({priority:z.enum(['P0','P1','P2']),question:z.string().min(5),reason:z.string().min(3)})).max(10).nullable().optional(),
});
export type ModelEmailResult=z.infer<typeof modelResultSchema>;

function clean(value:string|undefined|null,fallback=''):string{return value?.replace(/\s+/g,' ').trim()||fallback}
function field(content:string,labels:string[]):string|undefined{
 const pattern=new RegExp(`^\\s*(?:${labels.join('|')})\\s*:\\s*(.+?)\\s*$`,'im');
 return content.match(pattern)?.[1]?.trim();
}
function sender(content:string):{name:string;email:string}{
 const header=content.match(/^\s*From\s*:\s*(.*?)\s*$/im)?.[1]||'';
 const email=header.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]||content.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]||'';
 const display=header.replace(/<[^>]+>/,'').replace(/^["']|["']$/g,'').trim();
 return{name:display||email.split('@')[0]?.replace(/[._-]/g,' ')||'',email};
}
function bullets(content:string):string[]{
 const section=content.match(/(?:deliverables?|scope|outputs?)\s*:\s*([\s\S]*?)(?=\n\s*\n|\n\s*[A-Z][\w /-]{1,30}\s*:|\n\s*(?:Thanks|Regards|Best),?\b|$)/i)?.[1];
 if(!section)return[];
 return section.split(/\r?\n/).flatMap(line=>line.replace(/^\s*[-*•]\s*/,'').trim().split(/,\s*(?:and\s+)?/i)).map(line=>line.replace(/\.\s+[A-Z][\s\S]*$/,'').replace(/[.;]+$/,'').trim()).filter(Boolean).slice(0,12);
}
function questionFor(label:string):Omit<EmailQuestion,'id'>|null{
 const value=label.toLowerCase();
 if(value.includes('budget'))return{priority:'P0',question:'What budget range should we plan around for this project?',reason:'The email does not state a project budget.'};
 if(value.includes('launch')||value.includes('timeline')||value.includes('deadline'))return{priority:'P0',question:'What target launch date or timeframe should we plan around?',reason:'The project timing is not specified.'};
 if(value.includes('audience'))return{priority:'P0',question:'Who is the primary audience for this project?',reason:'The intended audience is not specified.'};
 if(value.includes('deliverable')||value.includes('scope'))return{priority:'P1',question:'Which specific pages, screens, or deliverables should be included?',reason:'The project outputs are not clearly listed.'};
 if(value.includes('objective')||value.includes('goal'))return{priority:'P1',question:'What is the main outcome you want this project to achieve?',reason:'The project objective is unclear.'};
 if(value.includes('asset')||value.includes('content'))return{priority:'P2',question:'Who will provide the copy, images, and other project assets?',reason:'Ownership of project assets is not mentioned.'};
 return{priority:'P1',question:`Could you share more detail about ${label.toLowerCase()}?`,reason:`The email leaves ${label.toLowerCase()} unclear.`};
}
export function fallbackQuestions(missingInformation:string[]):EmailQuestion[]{
 const questions=missingInformation.map(questionFor).filter((value):value is EmailQuestion=>Boolean(value));
 return questions.map((question,index)=>({...question,id:`Q-${index+1}`})).slice(0,8);
}
export function analyzeEmailFallback(content:string,fileName?:string,now=new Date()):EmailAnalysis{
 const from=sender(content);
 const subject=field(content,['Subject'])||fileName?.replace(/\.eml$/i,'').replace(/[-_]+/g,' ')||'';
 const company=field(content,['Company','Organization','Organisation'])||'';
 const objective=field(content,['Objective','Goal','Project goal'])||content.match(/(?:we are looking for|we need|we would like|we want|our goal is to)\s+([^\n.!?]+)/i)?.[1]?.trim()||'';
 const audience=field(content,['Target audience','Audience','Users'])||content.match(/\b(?:for|targeting|designed for)\s+((?:small|local|enterprise|startup|independent|online|retail|healthcare|education|creative)\s+(?:business owners|businesses|shop owners|store owners|customers|clients|users|teams|companies|students|parents))\b/i)?.[1]||'';
 const budget=field(content,['Budget','Budget range'])||content.match(/(?:US\$|\$)\s?[\d,]+(?:\s*[-–]\s*(?:US\$|\$)?\s?[\d,]+)?/)?.[0]||'';
 const timeline=field(content,['Timeline','Deadline','Target launch','Launch date'])||content.match(/\b(?:within|in)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|a|an)\s*(?:business\s+)?(?:days?|weeks?|months?)\b/i)?.[0]||'';
 const deliverables=bullets(content);
 const explicitName=field(content,['Client','Client name','Name']);
 const clientName=explicitName||from.name.replace(/\s+/g,' ').replace(/\b\w/g,char=>char.toUpperCase())||'New client';
 const projectName=field(content,['Project','Project name'])||subject||'New project brief';
 const missingInformation:string[]=[];
 if(!objective)missingInformation.push('Project objective');
 if(!audience)missingInformation.push('Target audience');
 if(!budget)missingInformation.push('Budget');
 if(!timeline)missingInformation.push('Target launch date');
 if(!deliverables.length)missingInformation.push('Deliverables');
 const extractedData:Record<string,string>={'Client name':clientName,'Company':company||'Not specified','Project':projectName,'Objective':objective||'Not specified','Target audience':audience||'Not specified','Budget':budget||'Not specified','Timeline':timeline||'Not specified','Deliverables':deliverables.join(', ')||'Not specified'};
 const category=field(content,['Category','Project type'])||(/website|web page|landing page/i.test(content)?'Website':/brand|logo|identity/i.test(content)?'Branding':'General');
 const request:EmailAnalysisRequest={id:`BR-${String(randomInt(1000,10000))}`,clientName,clientEmail:from.email,company:company||'Not specified',projectName,category,status:'Unclear',createdAt:now.toISOString().slice(0,10),objective,targetAudience:audience,budget:budget||'Not specified',timeline:timeline||'Not specified',deliverables,requirements:[],missingInformation,originalEmail:content};
 return{request,extractedData,missingInformation,confidence:65,questions:fallbackQuestions(missingInformation),parserSource:'fallback'};
}
export function normalizeModelAnalysis(model:ModelEmailResult,content:string,fileName?:string):EmailAnalysis{
 const fallback=analyzeEmailFallback(content,fileName);
 const clientName=clean(model.clientName,fallback.request.clientName);
 const modelEmail=clean(model.clientEmail);const emailsInSource=[...content.matchAll(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)].map(match=>match[0].toLowerCase());const clientEmail=modelEmail&&emailsInSource.includes(modelEmail.toLowerCase())?modelEmail:fallback.request.clientEmail;
 const company=clean(model.company,fallback.request.company);
 const projectName=clean(model.projectName,fallback.request.projectName);
 const objective=clean(model.objective,fallback.request.objective);
 const targetAudience=clean(model.targetAudience,fallback.extractedData['Target audience']!=='Not specified'?fallback.extractedData['Target audience']:undefined);
 const budget=clean(model.budget,fallback.request.budget);
 const timeline=clean(model.timeline,fallback.request.timeline);
 const deliverables=(model.deliverables?.length?model.deliverables:fallback.request.deliverables).map(item=>item.trim()).filter(Boolean).slice(0,12);
 const requirements=(model.requirements?.length?model.requirements:[]).map(item=>item.trim()).filter(Boolean).slice(0,20);
 const explicitlyMissing=(model.missingInformation||[]).map(value=>value.trim()).filter(Boolean).filter(value=>{const label=value.toLowerCase();if(label.includes('budget'))return!budget||budget==='Not specified';if(label.includes('timeline')||label.includes('launch')||label.includes('deadline'))return!timeline||timeline==='Not specified';if(label.includes('audience'))return!targetAudience;if(label.includes('deliverable')||label.includes('scope'))return!deliverables.length;if(label.includes('objective')||label.includes('goal'))return!objective;return true});
 const absent=[...(!objective?['Project objective']:[]),...(!targetAudience?['Target audience']:[]),...(!budget||budget==='Not specified'?['Budget']:[]),...(!timeline||timeline==='Not specified'?['Target launch date']:[]),...(!deliverables.length?['Deliverables']:[])];
 const missingInformation=[...new Set([...explicitlyMissing,...absent])].slice(0,10);
 const modelQuestions=(model.questions||[]).map((question,index)=>({...question,id:`Q-${index+1}`}));
 const fallbackQuestionList=fallbackQuestions(missingInformation);
 const topic=(question:string)=>{const text=question.toLowerCase();return['budget','timeline','audience','deliverable','objective','asset'].find(key=>text.includes(key))||text.replace(/[^a-z0-9]+/g,' ').trim()};
 const availableTopics=new Set<string>([...(objective?['objective']:[]),...(targetAudience?['audience']:[]),...(budget&&budget!=='Not specified'?['budget']:[]),...(timeline&&timeline!=='Not specified'?['timeline']:[]),...(deliverables.length?['deliverable','scope']:[])]);
 const relevantModelQuestions=modelQuestions.filter(question=>{const key=topic(question.question);return!availableTopics.has(key)});
 const seenTopics=new Set<string>();
 const questions=[...relevantModelQuestions,...fallbackQuestionList].filter(item=>{const key=topic(item.question);if(seenTopics.has(key))return false;seenTopics.add(key);return true}).slice(0,8).map((question,index)=>({...question,id:`Q-${index+1}`}));
 const extractedData={...fallback.extractedData,...(model.extractedData||{}),'Client name':clientName,'Company':company,'Project':projectName,'Objective':objective||'Not specified','Target audience':targetAudience||'Not specified','Budget':budget||'Not specified','Timeline':timeline||'Not specified','Deliverables':deliverables.join(', ')||'Not specified'};
 const request:EmailAnalysisRequest={...fallback.request,clientName,clientEmail,company,projectName,category:clean(model.category,fallback.request.category),objective,targetAudience,budget:budget||'Not specified',timeline:timeline||'Not specified',deliverables,requirements,missingInformation};
 return{request,extractedData,missingInformation,confidence:model.confidence??82,questions,parserSource:'huggingface'};
}
export function parseModelResult(value:unknown):ModelEmailResult|null{
 try{
  const candidate=typeof value==='string'?JSON.parse(value) as unknown:value;
  return modelResultSchema.parse(candidate);
 }catch(error){
  console.warn('Hugging Face returned malformed or invalid email analysis JSON.',error instanceof Error?error.message:'invalid response');
  return null;
 }
}
