import {parseModelResult, type ModelEmailResult} from './emailAnalysis.js';

const systemPrompt = `You are a precise JSON parser for client project emails. Output only one raw JSON object.

Required root keys: clientName, clientEmail, company, projectName, category, objective, targetAudience, budget, timeline, deliverables, requirements, extractedData, missingInformation, confidence, questions, projects.
Use strings for text fields, string arrays for deliverables, requirements and missingInformation, an object of string values for extractedData, a number from 0 to 100 for confidence, and question objects with priority P0, P1 or P2, question and reason.
When the email clearly describes two or more distinct projects, put each project in the projects array as a separate object with projectName, category, objective, targetAudience, budget, timeline, deliverables, requirements, extractedData, missingInformation, confidence and questions. Keep each project's tasks and details only in that project's object. Do not combine deliverables across projects. Keep root project fields as a copy of the first project for backward compatibility. When the email is one project with several tasks, return an empty projects array and keep those tasks together in deliverables or requirements. Never invent facts. Use empty strings, arrays or objects when the email does not provide a value. Return clientEmail only when a valid email address appears verbatim in the email. Questions must ask only about details that are actually missing. Return valid JSON only.`;

export async function askGoogleAIStudio(content: string, configuredApiKey?:string): Promise<ModelEmailResult | null> {
  const apiKey = configuredApiKey||process.env.GOOGLE_AI_STUDIO_API_KEY;
  if (!apiKey) return null;

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    let response:Response|undefined;
    for(let attempt=0;attempt<3;attempt++){
      response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          systemInstruction:{parts:[{text:systemPrompt}]},
          contents:[{role:'user',parts:[{text:`Parse this client email:\n\n${content}`}]}],
          generationConfig:{temperature:0,maxOutputTokens:2500,responseMimeType:'application/json'}
        })
      });
      if(response.ok)break;
      if(response.status===429){console.warn('Google AI Studio quota is unavailable; using fallback parser.');return null}
      if(![500,502,503,504].includes(response.status)||attempt===2){console.warn(`Google AI Studio request unavailable (${response.status}); using fallback parser.`);return null}
      await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));
    }

    if(!response?.ok)return null;
    const data = await response.json() as {candidates?: Array<{content?: {parts?: Array<{text?: string}>}}>};
    const text = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
    if (!text) return null;
    return parseModelResult(JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')));
  } catch (error) {
    console.warn('Google AI Studio call failed; using fallback parser.', error);
    return null;
  }
}
