import {describe,expect,it} from 'vitest';
import {analyzeEmailFallback,normalizeModelAnalysis,parseModelResult} from './emailAnalysis';

const sample=`From: Jordan Lee <jordan.lee@northstar.example>
To: Alex Rivera <alex@briefready.studio>
Subject: Northstar website redesign
Company: Northstar Labs

We are looking for a redesign of our marketing website so visitors can understand our product more quickly and request a demo.

Deliverables:
- A responsive home page
- Product and pricing pages
- A contact form connected to our CRM

Thanks,
Jordan`;

describe('email analysis fallback',()=>{
 it('extracts the sender, project, objective, and deliverables from the example email',()=>{
  const result=analyzeEmailFallback(sample,'sample-project-email.eml');
  expect(result.request.clientName).toBe('Jordan Lee');
  expect(result.request.clientEmail).toBe('jordan.lee@northstar.example');
  expect(result.request.projectName).toBe('Northstar website redesign');
  expect(result.request.deliverables).toHaveLength(3);
  expect(result.missingInformation).toContain('Budget');
  expect(result.missingInformation).toContain('Target launch date');
  expect(result.missingInformation).toContain('Target audience');
  expect(result.questions.some(question=>question.question.toLowerCase().includes('budget'))).toBe(true);
 });

 it('handles inline deliverables and prose audience/timeline details in a fallback parse',()=>{
  const result=analyzeEmailFallback('From: Casey Client <casey@example.com>\nSubject: Northstar website redesign\n\nWe need a responsive marketing website for small business owners. Budget is $8,000. The launch should be in six weeks. Deliverables: home page, services page, and contact form. Please focus on increasing demo requests.');
  expect(result.request.deliverables).toEqual(['home page','services page','contact form']);
  expect(result.extractedData['Target audience']).toBe('small business owners');
  expect(result.request.timeline).toBe('in six weeks');
  expect(result.missingInformation).not.toContain('Target audience');
  expect(result.missingInformation).not.toContain('Target launch date');
 });

 it('keeps the response schema strict and attaches a question for missing fields',()=>{
  const model=parseModelResult({clientName:'Jordan Lee',projectName:'Northstar website redesign',objective:'Increase demo requests',targetAudience:'Not specified',budget:null,timeline:null,deliverables:['Responsive home page'],requirements:[],missingInformation:['Target audience','Budget'],extractedData:{},confidence:88,questions:[]});
  const result=normalizeModelAnalysis(model,sample);
  expect(result.parserSource).toBe('huggingface');
  expect(result.questions.length).toBeGreaterThan(0);
  expect(result.missingInformation).toContain('Budget');
 });

 it('returns null for malformed model output instead of throwing',()=>{
  expect(parseModelResult('Here is the JSON you requested: {broken')).toBeNull();
  expect(parseModelResult({questions:[{priority:'P9',question:'bad',reason:'bad'}]})).toBeNull();
 });

 it('fills omitted model fields from the source parser and removes stale questions',()=>{
  const model=parseModelResult({clientName:null,clientEmail:null,company:null,projectName:null,category:null,objective:null,targetAudience:null,budget:null,timeline:null,deliverables:null,requirements:null,extractedData:null,missingInformation:['Budget','Project objective'],confidence:91,questions:[{priority:'P0',question:'What budget range is needed?',reason:'Budget missing.'}]});
  expect(model).not.toBeNull();
  const result=normalizeModelAnalysis(model!,`${sample}\nBudget: $8,000`);
  expect(result.request.projectName).toBe('Northstar website redesign');
  expect(result.request.deliverables).toHaveLength(3);
  expect(result.questions.some(question=>question.question.toLowerCase().includes('budget'))).toBe(false);
  expect(result.missingInformation).not.toContain('Budget');
  expect(result.missingInformation).not.toContain('Project objective');
  expect(result.missingInformation).toContain('Target audience');
 });
});
