import {describe,it,expect}from'vitest';import {MockEmailParser}from'./parser';import {RateLimiter,checkAccessLimit,checkCode,hashCode,verifyRoomAccess}from'./security';
describe('mock parser',()=>{it('does not capture "for" from Thanks for',async()=>{const r=await new MockEmailParser().parse({content:'Thanks for reaching out'});expect(r.title).not.toContain('for')});it('adds missing info from content',async()=>{const r=await new MockEmailParser().parse({content:'Hello Maya, a website'});expect(r.missingInfo).toContain('Objective');expect(r.missingInfo).not.toContain('Deliverables')})});
describe('security',()=>{
 it('checks codes in constant time',()=>{expect(checkCode('ABC123',hashCode('ABC123'))).toBe(true);expect(checkCode('ABC124',hashCode('ABC123'))).toBe(false)});
 it('rate limits 5 attempts',()=>{const r=new RateLimiter(5,600000);for(let i=0;i<5;i++)expect(r.check('ip')).toBe(true);expect(r.check('ip')).toBe(false)});
 it('returns a generic access error after 5 attempts',()=>{
  const r=new RateLimiter(5,600000);
  for(let i=0;i<5;i++)checkAccessLimit(r,'ip:id');
  try{checkAccessLimit(r,'ip:id');throw new Error('Expected rate limit')}
  catch(error){
   const denied=error as Error&{code:string;status:number};
   expect(denied.code).toBe('ACCESS_DENIED');
   expect(denied.status).toBe(429);
   expect(denied.message).toBe('Unable to open this room.');
  }
 });
 it('uses the same generic error for wrong IDs and wrong keys',()=>{
  const capture=(fn:()=>void)=>{try{fn()}catch(error){return error as Error&{code:string;status:number}};throw new Error('Expected access denial')};
  const wrongId=capture(()=>verifyRoomAccess('ABC123',undefined));
  const wrongKey=capture(()=>verifyRoomAccess('ABC124','ABC123'));
  expect({code:wrongId.code,message:wrongId.message,status:wrongId.status}).toEqual({code:wrongKey.code,message:wrongKey.message,status:wrongKey.status});
  expect(wrongId.code).toBe('ACCESS_DENIED');
 });
});
