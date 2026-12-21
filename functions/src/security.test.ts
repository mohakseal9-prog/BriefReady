import {describe,expect,it} from 'vitest';
import {RateLimiter,checkCode,hashCode} from './security';

describe('room access security',()=>{
 it('checks submitted access keys against the stored hash',()=>{
  expect(checkCode('ABC123',hashCode('ABC123'))).toBe(true);
  expect(checkCode('ABC124',hashCode('ABC123'))).toBe(false);
 });

 it('limits repeated room access attempts',()=>{
  const limiter=new RateLimiter(5,600_000);
  for(let attempt=0;attempt<5;attempt++)expect(limiter.check('ip')).toBe(true);
  expect(limiter.check('ip')).toBe(false);
 });
});
