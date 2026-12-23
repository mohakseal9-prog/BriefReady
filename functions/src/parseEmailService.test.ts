import {afterEach,describe,expect,it,vi} from 'vitest';
import {parseEmailWithFallback} from './parseEmailService.js';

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
});
