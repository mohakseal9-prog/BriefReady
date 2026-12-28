import {describe,expect,it} from 'vitest';
import {parseFallbackEmail} from './fallbackEmailParser.js';

describe('fallback email parser',()=>{
 it('returns useful core fields and one delivery-timeline question when no date was stated',()=>{
  const result=parseFallbackEmail('Hello, I need a website for our small shop. Please include a home page and contact page. We have a $5,000 budget.');
  expect(result.projectName).toBeTruthy();
  expect(result.deliverables.length).toBeGreaterThan(0);
  expect(result.questions.filter(item=>/deliver|timeline|deadline/i.test(item.question))).toHaveLength(1);
  expect(result.questions.filter(item=>/budget/i.test(item.question))).toHaveLength(0);
  expect(result.questions.length).toBeLessThanOrEqual(4);
 });

 it('does not request delivery timing already stated in the email',()=>{
  const result=parseFallbackEmail('We need a website delivered in 6 weeks with a home page and contact page.');
  expect(result.timeline).toMatch(/6 weeks/i);
  expect(result.questions.some(item=>/deliver|timeline|deadline/i.test(item.question))).toBe(false);
 });

 it('keeps explicitly separated project sections and their deliverables separate',()=>{
  const result=parseFallbackEmail('Project 1: Website refresh\nDeliverables: home page, contact page.\n\nProject 2: Brand identity\nDeliverables: logo, brand guide.');
  expect(result.projects?.map(project=>project.projectName)).toEqual(['Website refresh','Brand identity']);
  expect(result.projects?.[0].deliverables).toEqual(['home page','contact page']);
  expect(result.projects?.[1].deliverables).toEqual(['logo','brand guide']);
 });
});
