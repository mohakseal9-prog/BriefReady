import {createHash,timingSafeEqual,randomBytes}from'crypto';
export function hashCode(code:string){return createHash('sha256').update(code).digest()}
export function checkCode(code:string,hash:Buffer){return timingSafeEqual(hashCode(code),hash)}
export function generateCode(){return randomBytes(3).toString('hex').toUpperCase()}
export class RateLimiter{private hits=new Map<string,{count:number;reset:number}>();constructor(private limit:number,private windowMs:number){}check(key:string){const now=Date.now();const hit=this.hits.get(key);if(!hit||hit.reset<=now){this.hits.set(key,{count:1,reset:now+this.windowMs});return true}if(hit.count>=this.limit)return false;hit.count++;return true}}
