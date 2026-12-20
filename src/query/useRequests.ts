import { useQuery } from '@tanstack/react-query';
import type { Request } from '../api/types';
import { apiUrl } from '../api/client';
export async function getRequests(): Promise<Request[]> { const response = await fetch(apiUrl('/api/requests')); if (!response.ok) throw new Error(`Requests unavailable (${response.status}).`); return response.json() as Promise<Request[]>; }
export function useRequests() { return useQuery({ queryKey: ['requests'], queryFn: getRequests, retry: false }); }
