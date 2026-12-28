import {normalizeModelAnalysis, type ModelEmailResult} from './emailAnalysis.js';
import {askGoogleAIStudio} from './googleAiParser.js';
import {parseFallbackEmail} from './fallbackEmailParser.js';

export async function parseEmailWithFallback(content:string,fileName?:string,apiKey?:string):Promise<{analysis:ModelEmailResult;parserSource:'google-ai-studio'|'fallback'}>{
  const model=await askGoogleAIStudio(content,apiKey);
  if(model)return{analysis:normalizeModelAnalysis(model,content,fileName),parserSource:'google-ai-studio'};
  return{analysis:parseFallbackEmail(content,fileName),parserSource:'fallback'};
}
