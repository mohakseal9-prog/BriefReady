import {describe,it,expect} from 'vitest';
import {findTextOffsets,verifyEvidence,verifyHighlights} from './verify';

describe('AI evidence verification',()=>{
 it('normalizes whitespace and computes original offsets',()=>{
  const email='Hello Maya,\nBudget   $5,000 please.';
  expect(findTextOffsets(email,'budget $5,000')).toEqual({
   start:email.indexOf('Budget'),
   end:email.indexOf('$5,000')+'$5,000'.length
  });
 });
 it('drops hallucinated evidence and highlights',()=>{
  const email='Budget $5,000';
  expect(verifyEvidence(email,{budget:'$9,000',objective:'Build a site'})).toEqual({});
  expect(verifyHighlights(email,[{text:'$9,000',kind:'budget',note:'Budget'}])).toEqual([]);
 });
});
