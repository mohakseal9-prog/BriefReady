import {normalizeModelAnalysis, type ModelEmailResult, type ModelProjectResult} from './emailAnalysis.js';
import {askGoogleAIStudio} from './googleAiParser.js';
import {parseFallbackEmail} from './fallbackEmailParser.js';

type NormalizedAnalysis=ReturnType<typeof normalizeModelAnalysis>;
type SingleParse={analysis:NormalizedAnalysis;projects?:NormalizedAnalysis[];parserSource:'google-ai-studio'|'fallback'};

const forwardedMarker=/^\s*(?:-{2,}\s*(?:forwarded|original)\s+message\s*-{2,}|begin forwarded message\s*:?)\s*$/i;
const cleanHeaderLine=(line:string)=>line.replace(/^\s*(?:>\s*)+/,'').trim();

export function splitEmailMessages(content:string):string[]{
  const lines=content.split(/\r?\n/);
  const starts=new Set<number>();
  lines.forEach((line,index)=>{
    if(index>0&&forwardedMarker.test(line))starts.add(index);
    if(index===0||!/^from\s*:/i.test(cleanHeaderLine(line)))return;
    const headerLines:string[]=[];
    for(let cursor=index;cursor<Math.min(lines.length,index+12);cursor++){
      const candidate=cleanHeaderLine(lines[cursor]);
      if(!candidate&&headerLines.length)break;
      headerLines.push(candidate);
    }
    const hasSubject=headerLines.some(item=>/^subject\s*:/i.test(item));
    const hasOtherHeader=headerLines.some(item=>/^(?:to|date|sent)\s*:/i.test(item));
    if(index>0&&hasSubject&&hasOtherHeader)starts.add(index);
  });
  const boundaries=[0,...[...starts].sort((a,b)=>a-b)];
  if(boundaries.length===1)return[content.trim()].filter(Boolean);
  return boundaries.map((start,index)=>lines.slice(start,boundaries[index+1]??lines.length).join('\n')
    .replace(/^\s*(?:-{2,}\s*(?:forwarded|original)\s+message\s*-{2,}|begin forwarded message\s*:?)\s*\n/i,'')
    .trim()).filter(Boolean);
}

function withProject(root:ModelEmailResult,project:ModelProjectResult):ModelEmailResult{
  return{
    clientName:root.clientName,clientEmail:root.clientEmail,company:root.company,
    ...project
  };
}

async function parseSingleEmail(content:string,fileName?:string,apiKey?:string):Promise<SingleParse>{
  const model=await askGoogleAIStudio(content,apiKey);
  const fallback=parseFallbackEmail(content,fileName);
  if(model){
    const source='google-ai-studio' as const;
    const projectModels=model.projects&&model.projects.length>1?model.projects:fallback.projects&&fallback.projects.length>1?fallback.projects:undefined;
    const projects=projectModels?.map(project=>normalizeModelAnalysis(withProject(model,project),content,fileName,{projectScoped:true,parserSource:source}));
    return{analysis:projects?.[0]||normalizeModelAnalysis(model,content,fileName,{parserSource:source}),projects,parserSource:source};
  }
  const source='fallback' as const;
  const projects=fallback.projects&&fallback.projects.length>1
    ?fallback.projects.map(project=>normalizeModelAnalysis(withProject(fallback,project),content,fileName,{projectScoped:true,parserSource:source}))
    :undefined;
  return{analysis:projects?.[0]||normalizeModelAnalysis(fallback,content,fileName,{parserSource:source}),projects,parserSource:source};
}

export async function parseEmailWithFallback(content:string,fileName?:string,apiKey?:string):Promise<{analysis:NormalizedAnalysis;projects?:NormalizedAnalysis[];projectSources?:string[];parserSource:'google-ai-studio'|'fallback'}>{
  const messages=splitEmailMessages(content);
  const parsedMessages=await Promise.all(messages.map(message=>parseSingleEmail(message,fileName,apiKey)));
  const entries=parsedMessages.flatMap((parsed,index)=>(parsed.projects?.length?parsed.projects:[parsed.analysis]).map(analysis=>({analysis,sourceText:messages[index],parserSource:parsed.parserSource})));
  const projects=entries.length>1?entries.map(entry=>entry.analysis):undefined;
  return{
    analysis:entries[0].analysis,
    projects,
    projectSources:projects?entries.map(entry=>entry.sourceText):undefined,
    parserSource:entries[0].parserSource
  };
}
