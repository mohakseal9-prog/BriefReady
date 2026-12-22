export interface AnswerQuestion{id:string;question:string}
export interface ClientAnswerResult{parsed:Record<string,unknown>;updatedFields:string[]}

function fieldForQuestion(question:string):string|null{
 const text=question.toLowerCase();
 if(/e-?mail address|email.*(?:contact|use|send)|contact.*email/.test(text))return'clientEmail';
 if(/company|organization|organisation/.test(text))return'company';
 if(/client.?s name|client name|your name|contact name/.test(text))return'clientName';
 if(/project name|name.*project/.test(text))return'projectName';
 if(/category|type of project/.test(text))return'category';
 if(/objective|main goal|project goal|what should.*achieve/.test(text))return'objective';
 if(/target audience|audience|who.*reach|who.*project.*for/.test(text))return'targetAudience';
 if(/budget|cost|spend/.test(text))return'budget';
 if(/timeline|deadline|launch date|timeframe|due date|by when|completion date|when.*(?:launch|deliver|finish|complete)|delivery.*(?:date|time)/.test(text))return'timeline';
 if(/deliverable|scope|final delivery|what should be included/.test(text))return'deliverables';
 if(/requirement|constraint|technical|accessibility/.test(text))return'requirements';
 return null;
}

function asList(value:string):string[]{
 const items=value.split(/\n|,|\s+and\s+/i).map(item=>item.trim().replace(/^(?:and|or|a|an|the)\s+/i,'')).filter(Boolean);
 return [...new Set(items)];
}

export function applyClientAnswers(parsedInput:unknown,questions:AnswerQuestion[],answers:Record<string,string>):ClientAnswerResult{
 const parsed=(parsedInput&&typeof parsedInput==='object'?parsedInput:{}) as Record<string,unknown>;
 const request={...((parsed.request&&typeof parsed.request==='object'?parsed.request:{}) as Record<string,unknown>)};
 const extractedData={...((parsed.extractedData&&typeof parsed.extractedData==='object'?parsed.extractedData:{}) as Record<string,string>)};
 const missing=Array.isArray(parsed.missingInformation)?parsed.missingInformation.filter((item):item is string=>typeof item==='string'):[];
 const updatedFields:string[]=[];
 const missingLabels:Record<string,string[]>={
  clientName:['client name','name'],clientEmail:['client email','email'],company:['company','organization','organisation'],projectName:['project name'],
  category:['category','project type'],objective:['objective','project objective','goal'],targetAudience:['target audience','audience'],
  budget:['budget'],timeline:['timeline','deadline','launch date'],deliverables:['deliverables','scope'],requirements:['requirements','constraints']
 };
 for(const question of questions){
  const answer=answers[question.id]?.trim();if(!answer)continue;
  const field=fieldForQuestion(question.question);if(!field)continue;
  if(field==='deliverables'||field==='requirements'){
   const existing=Array.isArray(request[field])?request[field] as string[]:[];
   request[field]=[...new Set([...existing,...asList(answer)])];
   extractedData[field==='deliverables'?'Deliverables':'Requirements']=(request[field] as string[]).join(', ');
  }else{
   request[field]=answer;
   const labels:Record<string,string>={clientName:'Client name',clientEmail:'Client email',company:'Company',projectName:'Project',category:'Category',objective:'Objective',targetAudience:'Target audience',budget:'Budget',timeline:'Timeline'};
   extractedData[labels[field]||field]=answer;
  }
  for(const label of missingLabels[field]||[])for(let i=missing.length-1;i>=0;i--)if(missing[i].toLowerCase().includes(label))missing.splice(i,1);
  updatedFields.push(field);
 }
 request.missingInformation=missing;
 return{parsed:{...parsed,request,extractedData,missingInformation:missing},updatedFields:[...new Set(updatedFields)]};
}
