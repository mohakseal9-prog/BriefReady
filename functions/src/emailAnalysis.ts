import {z} from 'zod';
import {parseFallbackEmail} from './fallbackEmailParser.js';

export interface ModelEmailResult {
  clientName: string;
  clientEmail: string;
  company: string;
  projectName: string;
  category: string;
  objective: string;
  targetAudience: string;
  budget: string;
  timeline: string;
  deliverables: string[];
  requirements: string[];
  extractedData: Record<string, string>;
  missingInformation: string[];
  confidence: number;
  questions: Array<{priority: 'P0' | 'P1' | 'P2'; question: string; reason: string}>;
  projects?: ModelProjectResult[];
}

export interface ModelProjectResult {
  projectName: string;
  category: string;
  objective: string;
  targetAudience: string;
  budget: string;
  timeline: string;
  deliverables: string[];
  requirements: string[];
  extractedData: Record<string, string>;
  missingInformation: string[];
  confidence: number;
  questions: Array<{priority: 'P0' | 'P1' | 'P2'; question: string; reason: string}>;
}

const questionSchema=z.object({priority:z.enum(['P0','P1','P2']),question:z.string(),reason:z.string()});
const projectResultSchema=z.object({
  projectName:z.string().default(''),category:z.string().default(''),objective:z.string().default(''),
  targetAudience:z.string().default(''),budget:z.string().default(''),timeline:z.string().default(''),
  deliverables:z.array(z.string()).default([]),requirements:z.array(z.string()).default([]),
  extractedData:z.record(z.string()).default({}),missingInformation:z.array(z.string()).default([]),
  confidence:z.number().min(0).max(100).default(0),questions:z.array(questionSchema).default([])
});
export const modelResultSchema=projectResultSchema.extend({
  clientName:z.string().default(''),clientEmail:z.string().default(''),company:z.string().default(''),
  projects:z.array(projectResultSchema).optional()
});

export function parseModelResult(value: unknown): ModelEmailResult | null {
  try {
    return modelResultSchema.parse(value);
  } catch {
    return null;
  }
}

export function normalizeModelAnalysis(
  model: ModelEmailResult,
  sourceText: string,
  fileName?: string,
  options:{projectScoped?:boolean;parserSource?:'google-ai-studio'|'fallback'}={}
): {
  clientName: string;
  clientEmail: string;
  company: string;
  projectName: string;
  category: string;
  objective: string;
  targetAudience: string;
  budget: string;
  timeline: string;
  deliverables: string[];
  requirements: string[];
  extractedData: Record<string, string>;
  missingInformation: string[];
  confidence: number;
  questions: Array<{priority: 'P0' | 'P1' | 'P2'; question: string; reason: string}>;
  parserSource: 'google-ai-studio' | 'fallback';
} {
  const fallback=parseFallbackEmail(sourceText,fileName);
  const emailsInText: string[] = sourceText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const clientName=model.clientName.trim()||fallback.clientName;
  const clientEmail = emailsInText.includes(model.clientEmail) ? model.clientEmail : fallback.clientEmail;
  const company=model.company.trim()||fallback.company;
  const projectName=model.projectName.trim()||(options.projectScoped?'':fallback.projectName);
  const category=model.category.trim()||(options.projectScoped?'':fallback.category);
  const objective=model.objective.trim()||(options.projectScoped?'':fallback.objective);

  const deliverables = model.deliverables?.length ? model.deliverables : [];
  const requirements = model.requirements?.length ? model.requirements : [];
  const targetAudience = model.targetAudience?.trim() || (options.projectScoped?'':fallback.targetAudience);
  const budget = model.budget?.trim() || (options.projectScoped?'':fallback.budget);
  const timeline = model.timeline?.trim() || (options.projectScoped?'':fallback.timeline);
  const normalizedDeliverables=deliverables.length?deliverables:(options.projectScoped?[]:fallback.deliverables);

  const missingInfo = [...new Set([
    ...(!clientName ? ['Client Name'] : []),
    ...(!clientEmail ? ['Client Email'] : []),
    ...(!company ? ['Company'] : []),
    ...(!projectName ? ['Project Name'] : []),
    ...(!category ? ['Category'] : []),
    ...(!objective ? ['Objective'] : []),
    ...(!targetAudience ? ['Target Audience'] : []),
    ...(!budget ? ['Budget'] : []),
    ...(!timeline ? ['Timeline'] : []),
    ...(!normalizedDeliverables.length ? ['Deliverables'] : []),
    ...(!requirements.length ? ['Requirements'] : [])
  ])].slice(0, 10);

  const fallbackQuestions = generateFallbackQuestions({
    clientName,
    clientEmail,
    company,
    projectName,
    category,
    objective,
    targetAudience,
    budget,
    timeline,
    deliverables:normalizedDeliverables,
    requirements
  });

  const combinedQuestions=fallbackQuestions;

  const extractedData:Record<string,string>={...(model.extractedData||{})};
  const fields:Record<string,string>={
    'Client name':clientName,
    'Client email':clientEmail,
    Company:company,
    Project:projectName,
    Category:category,
    Objective:objective,
    'Target audience':targetAudience,
    Budget:budget,
    Timeline:timeline,
    Deliverables:normalizedDeliverables.join(', '),
    Requirements:requirements.join(', ')
  };
  for(const [label,value] of Object.entries(fields))if(value&&!extractedData[label])extractedData[label]=value;

  return {
    clientName,
    clientEmail,
    company,
    projectName,
    category,
    objective,
    targetAudience,
    budget,
    timeline,
    deliverables:normalizedDeliverables,
    requirements,
    extractedData,
    missingInformation: missingInfo,
    confidence: typeof model.confidence === 'number' ? model.confidence : 0,
    questions: combinedQuestions,
    parserSource: options.parserSource||'google-ai-studio'
  };
}

function generateFallbackQuestions(data: {
  clientName: string; clientEmail: string; company: string; projectName: string;
  category: string; objective: string; targetAudience: string; budget: string;
  timeline: string; deliverables: string[]; requirements: string[];
}): Array<{priority: 'P0' | 'P1' | 'P2'; question: string; reason: string}> {
  const questions: Array<{priority: 'P0' | 'P1' | 'P2'; question: string; reason: string}> = [];

  if (!data.objective) questions.push({priority: 'P0', question: 'What is the main objective of this project?', reason: 'Core purpose drives all decisions'});
  if (!data.timeline) questions.push({priority: 'P0', question: 'When do you need the project delivered?', reason: 'A delivery date or timeframe is needed to plan the work.'});
  if (!data.deliverables.length) questions.push({priority: 'P0', question: 'What are the expected deliverables?', reason: 'Clear deliverables prevent scope creep'});
  if (!data.budget) questions.push({priority: 'P1', question: 'What budget range should we plan around?', reason: 'A budget helps set a realistic project scope.'});

  return questions.slice(0, 8);
}
