export type Status = 'confirmed' | 'unclear' | 'missing';
export interface Clarification { id: string; question: string; answer?: string; status: Status; }
export interface Request { id: string; clientName: string; subject: string; status: Status; createdAt: string; updatedAt?: string; progress: number; summary?: string; missingInformation?: string[]; }
export interface ParsedResult { requestId: string; clientName: string; projectName: string; summary: string; objectives: string[]; deliverables: string[]; timeline: string; budget: string; requirements: string[]; fields: { key: string; label: string; value: string; status: Status }[]; clarifications: Clarification[]; rawEmail: string; }
