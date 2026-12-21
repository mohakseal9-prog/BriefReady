import {describe,expect,it} from 'vitest';
import {analyzeEmailFallback} from './emailAnalysis';
import {applyClientAnswers} from './roomAnswers';

describe('client brief answers',()=>{
 it('updates previously unspecified brief fields and clears answered follow-up questions',()=>{
  const parsed=analyzeEmailFallback('From: Casey Client <casey@example.com>\nSubject: Website redesign\n\nWe need a website redesign.');
  const questions=[
   {id:'Q-1',priority:'P0' as const,question:'Who is the primary audience for this project?',reason:'Audience is missing.'},
   {id:'Q-2',priority:'P0' as const,question:'What target launch date or timeframe should we plan around?',reason:'Timeline is missing.'},
   {id:'Q-3',priority:'P1' as const,question:'Which pages or deliverables should be included?',reason:'Scope is missing.'},
   {id:'Q-4',priority:'P1' as const,question:'What is the main project objective?',reason:'Objective is missing.'},
   {id:'Q-5',priority:'P0' as const,question:'What budget should we plan around?',reason:'Budget is missing.'},
  ];
  const result=applyClientAnswers(parsed,questions,{}, {'Q-1':'Small business owners','Q-2':'September 30','Q-3':'Home page, services page','Q-4':'Increase qualified leads','Q-5':'$4,000'});
  expect(result.parsed.request.targetAudience).toBe('Small business owners');
  expect(result.parsed.request.timeline).toBe('September 30');
  expect(result.parsed.request.deliverables).toEqual(['Home page','services page']);
  expect(result.parsed.extractedData['Target audience']).toBe('Small business owners');
  expect(result.parsed.missingInformation).toEqual([]);
  expect(result.questions).toEqual([]);
 });

 it('keeps unanswered questions and only changes supplied answers',()=>{
  const parsed=analyzeEmailFallback('Subject: Project brief\n\nWe need a brand refresh.');
  const questions=[
   {id:'Q-1',priority:'P0' as const,question:'What budget should we plan around?',reason:'Budget is missing.'},
   {id:'Q-2',priority:'P0' as const,question:'Who is the primary audience?',reason:'Audience is missing.'},
  ];
  const result=applyClientAnswers(parsed,questions,{}, {'Q-1':'$4,000'});
  expect(result.parsed.request.budget).toBe('$4,000');
  expect(result.questions.map(question=>question.id)).toEqual(['Q-2']);
  expect(result.parsed.missingInformation).toContain('Target audience');
 });
});
