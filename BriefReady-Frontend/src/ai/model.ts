import {z} from 'zod';
import {getAI,getGenerativeModel,GoogleAIBackend,Schema,type TypedSchema} from 'firebase/ai';
import {app} from '../firebase';

export interface AIModelLike{
 generateContent(request:string):Promise<{response:{text():string}}>
}

export async function callAI<T>(
 system:string,
 user:string,
 responseSchema:TypedSchema,
 zodSchema:z.ZodType<T>,
 modelOverride?:AIModelLike
):Promise<T|null>{
 if(!modelOverride&&!app)return null;
 if(!modelOverride&&!import.meta.env.VITE_AI_MODEL)return null;
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const model=modelOverride??getGenerativeModel(getAI(app!,{backend:new GoogleAIBackend()}),{
   model:import.meta.env.VITE_AI_MODEL,
   systemInstruction:system,
   generationConfig:{
    responseMimeType:'application/json',
    responseSchema,
    temperature:0,
    maxOutputTokens:900
   }
  });
  const result=await Promise.race([
   model.generateContent(user),
   new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('AI timeout')),20000)})
  ]);
  const text=result.response.text();
  return zodSchema.parse(JSON.parse(text));
 }catch{
  return null;
 }finally{
  if(timer)clearTimeout(timer);
 }
}

export const briefFillResponseSchema=Schema.object({
 properties:{
  fields:Schema.object({properties:{
   client:Schema.string(),company:Schema.string(),project:Schema.string(),
   objective:Schema.string(),timeline:Schema.string(),budget:Schema.string(),
   deliverables:Schema.array({items:Schema.string()}),
   requirements:Schema.array({items:Schema.string()})
  }}),
  evidence:Schema.object({
   properties:{
    client:Schema.string(),company:Schema.string(),project:Schema.string(),
    objective:Schema.string(),timeline:Schema.string(),budget:Schema.string(),
    deliverables:Schema.string(),requirements:Schema.string()
   },
   optionalProperties:['client','company','project','objective','timeline','budget','deliverables','requirements']
  }),
  highlights:Schema.array({items:Schema.object({
   properties:{
    text:Schema.string(),
    kind:Schema.enumString({enum:['budget','deadline','deliverable','requirement','vague','contact']}),
    note:Schema.string()
   }
  })})
 }
});

export const questionsResponseSchema=Schema.object({
 properties:{
  missing:Schema.array({items:Schema.object({properties:{field:Schema.string(),reason:Schema.string()}})}),
  questions:Schema.array({items:Schema.object({
   properties:{
    id:Schema.string(),
    priority:Schema.enumString({enum:['P0','P1','P2']}),
    question:Schema.string(),
    reason:Schema.string(),
    category:Schema.string(),
    options:Schema.array({items:Schema.string()})
   },
   optionalProperties:['options']
  })})
 }
});
