import {describe,expect,it} from 'vitest';
import {normalizeModelAnalysis,type ModelEmailResult} from './emailAnalysis.js';
import {applyClientAnswers} from './applyClientAnswers.js';

const model=(overrides:Partial<ModelEmailResult>={}):ModelEmailResult=>({
 clientName:'Maya Chen',clientEmail:'maya@example.test',company:'Northstar',projectName:'Website refresh',category:'Web design',objective:'Launch a new website',targetAudience:'Customers',budget:'',timeline:'',deliverables:['Website'],requirements:[],extractedData:{},missingInformation:[],confidence:90,
 questions:[{priority:'P0',question:'What is the target budget?',reason:'model question'},{priority:'P0',question:'What budget range do you have?',reason:'duplicate model question'}],...overrides
});

describe('important project follow-up questions',()=>{
 it('asks for delivery timing when the email and model do not include it, without duplicate budget questions',()=>{
  const result=normalizeModelAnalysis(model(), 'Maya Chen at Northstar needs a new website for customers. Budget has not been set.');
  expect(result.questions.map(item=>item.question)).toEqual(['When do you need the project delivered?','What budget range should we plan around?']);
  expect(result.questions.filter(item=>/budget/i.test(item.question))).toHaveLength(1);
 });

 it('does not ask timeline when a delivery timeframe is found in the email',()=>{
  const result=normalizeModelAnalysis(model(), 'Maya Chen at Northstar needs a website delivered in 6 weeks.');
  expect(result.timeline).toMatch(/6 weeks/i);
  expect(result.questions.some(item=>/timeline|delivered|deadline/i.test(item.question))).toBe(false);
 });

 it('saves the client delivery answer into the brief timeline field',()=>{
  const result=normalizeModelAnalysis(model(), 'Maya Chen at Northstar needs a website.');
  const updated=applyClientAnswers({request:{timeline:result.timeline,projectName:result.projectName},extractedData:result.extractedData,missingInformation:['Timeline']},result.questions.map((question,index)=>({id:`Q-${index+1}`,question:question.question})),{'Q-1':'The project should be delivered by September 15.'});
  expect((updated.parsed.request as {timeline:string}).timeline).toBe('The project should be delivered by September 15.');
  expect((updated.parsed.extractedData as Record<string,string>).Timeline).toBe('The project should be delivered by September 15.');
  expect(updated.updatedFields).toContain('timeline');
 });
});
