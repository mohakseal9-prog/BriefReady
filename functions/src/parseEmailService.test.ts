import {afterEach,describe,expect,it,vi} from 'vitest';
import {parseEmailWithFallback,splitEmailMessages} from './parseEmailService.js';

const originalKey=process.env.GOOGLE_AI_STUDIO_API_KEY;

afterEach(()=>{
  vi.unstubAllGlobals();
  if(originalKey===undefined)delete process.env.GOOGLE_AI_STUDIO_API_KEY;else process.env.GOOGLE_AI_STUDIO_API_KEY=originalKey;
});

describe('email parsing fallback',()=>{
  it('returns a fallback analysis when no AI key is configured',async()=>{
    delete process.env.GOOGLE_AI_STUDIO_API_KEY;
    const result=await parseEmailWithFallback('Hello, I need a website for Bright Studio. Please include a home page.','request.eml');
    expect(result.parserSource).toBe('fallback');
    expect(result.analysis.projectName).toBeTruthy();
    expect(result.analysis.deliverables).toContain('home page');
  });

  it('returns a fallback analysis when the AI provider is unavailable',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{}',{status:429})));
    const result=await parseEmailWithFallback('We need a website delivered in 6 weeks.','request.eml','test-key');
    expect(result.parserSource).toBe('fallback');
    expect(result.analysis.timeline).toMatch(/6 weeks/i);
  });

  it('returns distinct project analyses instead of merging separate project sections',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{}',{status:429})));
    const result=await parseEmailWithFallback('Project 1: Website refresh\nDeliverables: home page, contact page.\n\nProject 2: Brand identity\nDeliverables: logo, brand guide.','request.eml','test-key');
    expect(result.projects?.map(project=>project.projectName)).toEqual(['Website refresh','Brand identity']);
    expect(result.projects?.[0].deliverables).toEqual(['home page','contact page']);
    expect(result.projects?.[1].deliverables).toEqual(['logo','brand guide']);
  });

  it('keeps separate AI project deliverables in separate analyses',async()=>{
    const model={
      clientName:'Riley',clientEmail:'riley@example.test',company:'Clay Coast',projectName:'Website refresh',
      category:'Web design',objective:'Refresh the website',targetAudience:'Customers',budget:'',timeline:'',
      deliverables:['Home page'],requirements:[],extractedData:{},missingInformation:[],confidence:90,questions:[],
      projects:[
        {projectName:'Website refresh',category:'Web design',objective:'Refresh the website',targetAudience:'Customers',budget:'',timeline:'',deliverables:['Home page'],requirements:[],extractedData:{},missingInformation:[],confidence:90,questions:[]},
        {projectName:'Workshop booking system',category:'Web app',objective:'Add workshop reservations',targetAudience:'Workshop attendees',budget:'',timeline:'',deliverables:['Booking form','Confirmation emails'],requirements:[],extractedData:{},missingInformation:[],confidence:90,questions:[]}
      ]
    };
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(model)}]}}]}),{status:200})));
    const result=await parseEmailWithFallback('Project 1: Website refresh. Project 2: Workshop booking system.','request.eml','test-key');
    expect(result.projects?.map(project=>project.projectName)).toEqual(['Website refresh','Workshop booking system']);
    expect(result.projects?.[0].deliverables).toEqual(['Home page']);
    expect(result.projects?.[1].deliverables).toEqual(['Booking form','Confirmation emails']);
  });

  it('splits a pasted email thread into separate messages and briefs',async()=>{
    const first='From: Riley <riley@example.test>\nTo: Maya <maya@example.test>\nSubject: Website refresh\nDate: Mon, 1 Jun 2026\n\nPlease create a website with a home page.';
    const second='From: Riley <riley@example.test>\nTo: Maya <maya@example.test>\nSubject: Brand identity\nDate: Tue, 2 Jun 2026\n\nPlease create a logo and brand guide.';
    const combined=`${first}\n\n${second}`;
    expect(splitEmailMessages(combined)).toHaveLength(2);
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{}',{status:429})));
    const result=await parseEmailWithFallback(combined,'thread.eml','test-key');
    expect(result.projects?.map(project=>project.projectName)).toEqual(['Website refresh','Brand identity']);
    expect(result.projectSources).toEqual([first,second]);
  });
});
