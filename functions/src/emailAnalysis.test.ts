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

 it('keeps the response schema strict and attaches a question for missing fields',()=>{
  const model=parseModelResult({clientName:'Jordan Lee',projectName:'Northstar website redesign',objective:'Increase demo requests',targetAudience:'Not specified',budget:null,timeline:null,deliverables:['Responsive home page'],requirements:[],missingInformation:['Target audience','Budget'],extractedData:{},confidence:88,questions:[]});
  const result=normalizeModelAnalysis(model,sample);
  expect(result.parserSource).toBe('huggingface');
  expect(result.questions.length).toBeGreaterThan(0);
  expect(result.missingInformation).toContain('Budget');
 });
});
