export interface RoomRequest {
 id:string;clientName:string;clientEmail:string;company:string;projectName:string;category:string;status:string;createdAt:string;
 objective?:string;targetAudience?:string;budget?:string;timeline?:string;deliverables?:string[];requirements?:string[];originalEmail?:string;missingInformation?:string[];
}
export interface RoomQuestion {id:string;priority:'P0'|'P1'|'P2';question:string;reason:string}
export interface RoomParsed {request:RoomRequest;extractedData:Record<string,string>;missingInformation:string[];confidence:number}
export type AnswerTopic='objective'|'audience'|'budget'|'timeline'|'deliverables'|'company'|'requirements'|'other';

export function answerTopic(text:string):AnswerTopic{
 const value=text.toLowerCase();
 if(/objective|goal|outcome|purpose|achiev/.test(value))return'objective';
 if(/audience|users|customers|clients|target market|who is this for|who will use/.test(value))return'audience';
 if(/budget|cost|price|spend/.test(value))return'budget';
 if(/timeline|deadline|launch|delivery date|timeframe|target date|due date|schedule|when/.test(value))return'timeline';
 if(/deliverable|scope|page|screen|output|include/.test(value))return'deliverables';
 if(/company|organization|organisation|business name/.test(value))return'company';
 if(/asset|content|copy|image|requirement|technical|platform/.test(value))return'requirements';
 return'other';
}
function splitAnswer(value:string):string[]{return value.split(/\r?\n|[,;]/).map(item=>item.trim().replace(/^[•*-]\s*/,'')).filter(Boolean).slice(0,20)}
export function applyClientAnswers(parsedValue:RoomParsed,questions:RoomQuestion[],oldAnswers:Record<string,string>,newAnswers:Record<string,string>):{parsed:RoomParsed;questions:RoomQuestion[];answers:Record<string,string>}{
 const parsed:RoomParsed={...parsedValue,request:{...parsedValue.request},extractedData:{...parsedValue.extractedData},missingInformation:[...parsedValue.missingInformation]};
 const answers={...oldAnswers,...newAnswers};const answeredTopics=new Set<AnswerTopic>();const answeredQuestionText:string[]=[];
 for(const question of questions){const answer=answers[question.id]?.trim();if(!answer)continue;const topic=answerTopic(question.question);answeredTopics.add(topic);answeredQuestionText.push(question.question.toLowerCase());switch(topic){
  case'objective':parsed.request.objective=answer;parsed.extractedData.Objective=answer;break;
  case'audience':parsed.request.targetAudience=answer;parsed.extractedData['Target audience']=answer;break;
  case'budget':parsed.request.budget=answer;parsed.extractedData.Budget=answer;break;
  case'timeline':parsed.request.timeline=answer;parsed.extractedData.Timeline=answer;break;
  case'deliverables':parsed.request.deliverables=splitAnswer(answer);parsed.extractedData.Deliverables=parsed.request.deliverables.join(', ');break;
  case'company':parsed.request.company=answer;parsed.extractedData.Company=answer;break;
  case'requirements':case'other':parsed.request.requirements=[...(parsed.request.requirements||[]),`${question.question} ${answer}`];parsed.extractedData.Requirements=parsed.request.requirements.join('; ');break;
 }}
 parsed.missingInformation=parsed.missingInformation.filter(item=>{const topic=answerTopic(item);if(topic!=='other')return!answeredTopics.has(topic);const normalized=item.toLowerCase();return!answeredQuestionText.some(question=>question.includes(normalized))});
 parsed.request.missingInformation=parsed.missingInformation;
 return{parsed,questions:questions.filter(question=>!answers[question.id]?.trim()),answers};
}
