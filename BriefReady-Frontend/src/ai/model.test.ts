import {describe,it,expect} from 'vitest';
import {z} from 'zod';
import {Schema} from 'firebase/ai';
import {callAI} from './model';
import {briefFill} from './briefFill';

describe('Firebase AI Logic fallback',()=>{
 it('zod rejects bad model output',async()=>{
  const result=await callAI(
   'system','user',
   Schema.object({properties:{value:Schema.string()}}),
   z.object({value:z.string()}),
   {generateContent:async()=>({response:{text:()=>'{\"wrong\":true}'}})}
  );
  expect(result).toBeNull();
 });
 it('falls back to rules when model call throws',async()=>{
  const result=await briefFill('Hello Maya, budget $5,000.',async()=>{throw new Error('offline')});
  expect(result.source).toBe('rules');
  expect(result.fields.budget).toBe('$5,000');
 });
});
