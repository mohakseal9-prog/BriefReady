import type {ModelEmailResult} from './emailAnalysis.js';

const emailPattern=/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const cleanup=(value:string)=>value.replace(/\s+/g,' ').replace(/^[\s:,-]+|[\s,;.!?-]+$/g,'').trim();
const dateMonths='January|February|March|April|May|June|July|August|September|October|November|December';

function getClientName(content:string):string{
 const explicit=content.match(/\b(?:my name is|i am|i'm|this is)\s+([A-Z][a-zA-Z'’-]+(?:\s+[A-Z][a-zA-Z'’-]+){0,2})/i)?.[1];
 const signature=content.match(/(?:^|\n)\s*(?:thanks|thank you|regards|best|sincerely)[,!\s]+([A-Z][a-zA-Z'’-]+(?:\s+[A-Z][a-zA-Z'’-]+){0,2})\s*$/im)?.[1];
 const greeting=content.match(/(?:^|\n)\s*(?:hi|hello|dear)\s+([A-Z][a-zA-Z'’-]+(?:\s+[A-Z][a-zA-Z'’-]+){0,2})/im)?.[1];
 const name=explicit||signature||greeting||'';
 return /^(team|there|all|everyone|designer|briefready)$/i.test(name)?'':cleanup(name);
}

function getBudget(content:string):string{
 const labeled=content.match(/\b(?:budget|investment|spend|price range)\b\s*(?:is|of|:|around|approximately)?\s*((?:USD|US\$|\$|€|£)\s?[\d,.]+(?:\s*(?:-|–|to)\s*(?:(?:USD|US\$|\$|€|£)\s*)?[\d,.]+)?(?:\s*[kK])?)/i)?.[1];
 const amount=content.match(/(?:USD|US\$|\$|€|£)\s?[\d,.]+(?:\s*(?:-|–|to)\s*(?:(?:USD|US\$|\$|€|£)\s*)?[\d,.]+)?(?:\s*[kK])?/i)?.[0];
 return cleanup(labeled||amount||'');
}

function getTimeline(content:string):string{
 const duration=content.match(/\b(?:within|in|over|by|due in|timeline(?: is)?|deadline(?: is)?|launch(?: by)?|deliver(?: by)?)\s+((?:\d+\s*(?:business\s+)?(?:days?|weeks?|months?)|(?:Q[1-4]\s+)?(?:19|20)\d{2}|(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,?\s+(?:19|20)\d{2})?))/i)?.[1];
 const date=content.match(new RegExp(`\\b(?:${dateMonths})\\s+\\d{1,2}(?:,?\\s+(?:19|20)\\d{2})?\\b`,'i'))?.[0];
 return cleanup(duration||date||'');
}

function getDeliverables(content:string):string[]{
 const clause=content.match(/\b(?:deliverables?(?: include|:)|include|includes|including|with)\s+([^\n.!?;]+)/i)?.[1];
 if(!clause)return [];
 return [...new Set(clause.split(/,|\s+and\s+/i).map(item=>cleanup(item.replace(/^(?:a|an|the|our)\s+/i,''))).filter(item=>item.length>2&&item.length<100))].slice(0,10);
}

function getRequirements(content:string):string[]{
 const requirements:string[]=[];
 const clause=content.match(/\b(?:requirements?|constraints?|must(?: have)?|should(?: have)?|needs to|need to support)\s*(?:include|are|is|:)?\s*([^\n.!?]+)/i)?.[1];
 if(clause)requirements.push(cleanup(clause));
 for(const term of ['responsive','mobile-friendly','accessible','accessibility','CMS','multilingual','SEO','secure'])if(new RegExp(`\\b${term.replace('-','\\-')}\\b`,'i').test(content)&&!requirements.some(value=>value.toLowerCase().includes(term.toLowerCase())))requirements.push(term);
 return requirements.slice(0,8);
}

function parseFallbackEmailSingle(content:string,fileName?:string):ModelEmailResult{
 const clientName=getClientName(content);
 const clientEmail=content.match(emailPattern)?.[0]||'';
 const company=cleanup(content.match(/\b(?:we are|we're|i work at|i'm with|from|at)\s+([A-Z][\w&'.-]*(?:\s+[A-Z][\w&'.-]*){0,3})/i)?.[1]||'');
 const subject=cleanup(content.match(/^subject\s*:\s*(.+)$/im)?.[1]||'');
 const statedProject=cleanup(content.match(/\bproject(?: name)?\s*(?:is|:|called)\s*([^\n.!?;]+)/i)?.[1]||'');
 const objective=cleanup(content.match(/\b(?:need|looking for|want|seeking|would like|hope to|plan to|project is to)\s+(?:(?:a|an|the|to)\s+)?([^\n.!?;]+)/i)?.[1]||'');
 const category=/(?:website|web site|landing page|web app|e-?commerce)/i.test(content)?'Web design':/(?:brand identity|branding|logo)/i.test(content)?'Branding':/(?:campaign|marketing)/i.test(content)?'Marketing':/(?:mobile app|application)/i.test(content)?'Product design':'';
 const projectName=statedProject||subject||([company,category].filter(Boolean).join(' ')||fileName?.replace(/\.eml$/i,'')||'Project brief');
 const targetAudience=cleanup(content.match(/\b(?:target audience|audience|for)\s*(?:is|are|:)?\s*((?:independent|small business|enterprise|design|marketing|creative|local|online)[^\n.!?;]{0,70})/i)?.[1]||'');
 const budget=getBudget(content);const timeline=getTimeline(content);const deliverables=getDeliverables(content);const requirements=getRequirements(content);
 const missingInformation=[
  ...(!clientName?['Client name']:[]),...(!clientEmail?['Client email']:[]),...(!company?['Company']:[]),...(!category?['Category']:[]),
  ...(!objective?['Project objective']:[]),...(!targetAudience?['Target audience']:[]),...(!budget?['Budget']:[]),...(!timeline?['Timeline']:[]),...(!deliverables.length?['Deliverables']:[]),...(!requirements.length?['Requirements']:[])
 ];
 const questionByField:Array<[string,'P0'|'P1',string,string]>=[
  ['Project objective','P0','What is the main goal of this project?','The email does not clearly state the outcome the project should achieve.'],
  ['Timeline','P0','When do you need the project delivered?','A delivery date or project timeframe was not found in the email.'],
  ['Deliverables','P0','What should be included in the final delivery?','The email does not clearly list what needs to be delivered.'],
  ['Budget','P1','What budget range should we plan around?','A budget was not specified, and it helps set a realistic project scope.']
 ];
 const questions=questionByField.filter(([field])=>missingInformation.includes(field)).map(([,priority,question,reason])=>({priority,question,reason}));
 const extractedData:Record<string,string>={};
 if(clientName)extractedData['Client name']=clientName;
 if(clientEmail)extractedData['Client email']=clientEmail;
 if(company)extractedData.Company=company;
 if(projectName)extractedData.Project=projectName;
 if(category)extractedData.Category=category;
 if(objective)extractedData.Objective=objective;
 if(targetAudience)extractedData['Target audience']=targetAudience;
 if(budget)extractedData.Budget=budget;
 if(timeline)extractedData.Timeline=timeline;
 if(deliverables.length)extractedData.Deliverables=deliverables.join(', ');
 if(requirements.length)extractedData.Requirements=requirements.join(', ');
 const filled=Object.keys(extractedData).length;
 return{clientName,clientEmail,company,projectName,category,objective,targetAudience,budget,timeline,deliverables,requirements,extractedData,missingInformation,confidence:Math.min(90,Math.round(filled/11*100)),questions};
}

export function parseFallbackEmail(content:string,fileName?:string):ModelEmailResult{
 const base=parseFallbackEmailSingle(content,fileName);
 const heading=/^\s*(?:project|initiative|workstream)\s*(?:(?:#?\d+|one|two|three|[A-Z])\s*)?[:–—-]\s*(.+?)\s*$/gim;
 const matches=[...content.matchAll(heading)];
 if(matches.length<2)return base;
 const projects=matches.map((match,index)=>{
  const start=(match.index??0)+match[0].length;
  const end=index+1<matches.length?matches[index+1].index??content.length:content.length;
  const section=content.slice(start,end).trim();
  const name=cleanup(match[1]||'');
  const parsed=parseFallbackEmailSingle(`${match[0]}\n${section}`,fileName);
  const projectName=name||parsed.projectName;
  return{
   projectName,
   category:parsed.category,
   objective:parsed.objective,
   targetAudience:parsed.targetAudience,
   budget:parsed.budget,
   timeline:parsed.timeline,
   deliverables:parsed.deliverables,
   requirements:parsed.requirements,
   extractedData:{...parsed.extractedData,Project:projectName},
   missingInformation:parsed.missingInformation,
   confidence:parsed.confidence,
   questions:parsed.questions
  };
 });
 return{...base,projects};
}
