import assert from 'node:assert/strict';
import test from 'node:test';
import { models } from '../src/assets/catalog.mjs';
import { readEstimateComparison, restoreComparisonSelection } from '../src/assets/api-compare.mjs';

const neon = 'gemini-4-neon';
const fable = 'claude-fable-5-2';

test('a verified estimate guide keeps only the same two model IDs in order',()=>{
  const selection = readEstimateComparison({
    open:true,ids:[fable,neon],fromEstimate:neon,usage:[180000,500,200],amount:72.80,
  },neon,models);
  assert.deepEqual(selection,{open:true,ids:[fable,neon]});
  assert.deepEqual(restoreComparisonSelection(selection,new Set([neon,fable])),selection);
  assert.deepEqual(restoreComparisonSelection(selection,new Set([neon,'gpt-6.2-astra'])),{open:true,ids:['',neon]});
});

test('an ordinary directory snapshot, a different guide, or a forged model pair is not a guide handoff',()=>{
  const pair = {open:true,ids:[fable,neon],fromEstimate:neon};
  for (const [snapshot,requested] of [
    [{open:true,ids:pair.ids},neon], [pair,fable], [{...pair,open:false},neon],
    [{...pair,ids:[neon,neon]},neon], [{...pair,ids:[neon,'unexpected-model']},neon],
    [{...pair,ids:[fable,'gpt-6.2-astra']},neon], [{...pair,ids:[fable,neon,'gpt-6.2-astra']},neon],
  ]) assert.equal(readEstimateComparison(snapshot,requested,models),null);
});
