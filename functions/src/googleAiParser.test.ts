import {afterEach,describe,expect,it,vi} from 'vitest';
import {askGoogleAIStudio} from './googleAiParser.js';

const result={
  clientName:'Avery Client',clientEmail:'avery@example.com',company:'Avery Studio',projectName:'Studio site',
  category:'Web Design',objective:'Launch a new studio website',targetAudience:'Design clients',budget:'$8,000',timeline:'6 weeks',
  deliverables:['Website'],requirements:['Mobile friendly'],extractedData:{},missingInformation:[],confidence:92,questions:[]
};
const originalKey=process.env.GOOGLE_AI_STUDIO_API_KEY;
const originalModel=process.env.GEMINI_MODEL;

afterEach(()=>{
  vi.unstubAllGlobals();
  if(originalKey===undefined)delete process.env.GOOGLE_AI_STUDIO_API_KEY;else process.env.GOOGLE_AI_STUDIO_API_KEY=originalKey;
  if(originalModel===undefined)delete process.env.GEMINI_MODEL;else process.env.GEMINI_MODEL=originalModel;
});

describe('Google AI Studio email parsing',()=>{
  it('returns null without calling Google when the key is unset',async()=>{
    delete process.env.GOOGLE_AI_STUDIO_API_KEY;
    const fetchMock=vi.fn();vi.stubGlobal('fetch',fetchMock);
    await expect(askGoogleAIStudio('Client email')).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns null when quota is exhausted so the caller can use fallback parsing',async()=>{
    process.env.GOOGLE_AI_STUDIO_API_KEY='test-key';
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{}',{status:429})));
    await expect(askGoogleAIStudio('Client email')).resolves.toBeNull();
  });

  it('parses a valid JSON response from the configured model',async()=>{
    process.env.GOOGLE_AI_STUDIO_API_KEY='test-key';
    process.env.GEMINI_MODEL='gemini-test';
    const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(result)}]}}]}),{status:200}));
    vi.stubGlobal('fetch',fetchMock);
    await expect(askGoogleAIStudio('Client email')).resolves.toMatchObject({clientName:'Avery Client',projectName:'Studio site'});
    expect(fetchMock.mock.calls[0][0]).toContain('/models/gemini-test:generateContent');
  });
});
