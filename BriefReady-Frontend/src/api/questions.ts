import type {Question} from './types';

export async function generateQuestions(content:string,extractedData:Record<string,string>,missingInformation:string[]):Promise<Question[]>{
 try{
  const response=await fetch('/api/ai/questions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content,extractedData,missingInformation})});
  if(!response.ok)throw new Error('Question API unavailable');
  const body=await response.json() as {questions?:Question[]};
  if(Array.isArray(body.questions)&&body.questions.length)return body.questions;
 }catch(error){
  console.warn('AI question API unavailable; using local question rules.',error);
 }
 const lower=content.toLowerCase();
 const questions:Question[]=[];
 const add=(priority:Question['priority'],question:string,reason:string)=>questions.push({id:`Q-${questions.length+1}`,priority,question,reason});
 if(!extractedData.Budget||extractedData.Budget==='Not specified'||lower.includes('dont know the price'))add('P0','What budget range or fixed amount are you comfortable with?','Budget is missing or uncertain.');
 if(!extractedData.Timeline||extractedData.Timeline==='Not specified'||lower.includes('asap'))add('P0','What target launch date or timeframe should we plan around?','The deadline is missing or vague.');
 if(missingInformation.includes('Target audience'))add('P0','Who is the primary audience for this project?','The intended audience is not stated.');
 if(!lower.match(/\b(pages?|screens?|features?|deliverables?)\b/))add('P1','Which pages, screens, or deliverables do you expect?','The required outputs are not clearly listed.');
 if(!lower.match(/\b(brand|design|website|app|landing|mobile|dashboard|api)\b/))add('P1','What type of product or service should we create?','The project category is not clear.');
 if(!lower.match(/\b(logo|copy|content|images?|assets?|hosting|domain)\b/))add('P2','Who will provide the copy, images, and other project assets?','Content ownership is not stated.');
 if(!questions.length)add('P1','Is there any additional context or a final approval contact we should know?','The request already contains the core details.');
 return questions;
}
