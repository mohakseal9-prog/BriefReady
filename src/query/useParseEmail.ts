import { useMutation } from '@tanstack/react-query';
import type { ParsedResult } from '../api/types';
import { apiUrl } from '../api/client';
export interface ParseEmailInput { email: string; file?: File; }
export async function postParseEmail(input: ParseEmailInput): Promise<ParsedResult> { const body = input.file ? new FormData() : JSON.stringify({ email: input.email }); if (input.file && body instanceof FormData) body.append('file', input.file); const response = await fetch(apiUrl('/api/parseEmail'), { method: 'POST', headers: input.file ? undefined : { 'Content-Type': 'application/json' }, body }); if (!response.ok) throw new Error(`Email parsing failed (${response.status}).`); return response.json() as Promise<ParsedResult>; }
export function useParseEmail() { return useMutation({ mutationFn: postParseEmail }); }
