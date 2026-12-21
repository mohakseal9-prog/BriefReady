export class ApiError extends Error{
 constructor(public code:string,message:string,public status:number){super(message);this.name='ApiError'}
}
export async function apiFetch<T>(path:string,init:RequestInit={},token?:string):Promise<T>{
 const headers=new Headers(init.headers);
 if(!headers.has('Content-Type'))headers.set('Content-Type','application/json');
 if(token)headers.set('Authorization',`Bearer ${token}`);
 let response:Response;
 try{response=await fetch(`${import.meta.env.VITE_API_BASE_URL||''}/api${path}`,{...init,headers})}
 catch{throw new ApiError('NETWORK_ERROR','Unable to reach BriefReady. Check your connection and try again.',0)}
 const body=await response.json().catch(()=>({})) as {error?:{code?:string;message?:string}};
 if(!response.ok)throw new ApiError(body.error?.code||'INTERNAL_ERROR',body.error?.message||`Request failed (${response.status}).`,response.status);
 return body as T;
}
