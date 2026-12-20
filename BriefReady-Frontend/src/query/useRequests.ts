import {useQuery} from '@tanstack/react-query';
import {requests} from '../api/mocks';
import type {Request} from '../api/types';
async function fetchRequests():Promise<Request[]>{
 // Mock API adapter; replace this function with a fetch call when the service exists.
 await new Promise(resolve=>window.setTimeout(resolve,120));
 return requests;
}
export function useRequests(){return useQuery({queryKey:['requests'],queryFn:fetchRequests})}
