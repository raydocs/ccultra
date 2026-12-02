import assert from 'node:assert/strict';
import test from 'node:test';
import { compareApiModels, restoreComparisonSelection } from '../src/assets/api-compare.mjs';
import { normalizePublicCatalog } from '../src/assets/catalog.mjs';

const astra = 'gpt-6.2-astra';
const argon = 'gemini-4-argon';
const sol = 'gpt-6.2-sol';
function model(id, formats, sellingPrices, availability = 'available') {
  return {
    model:id, offered:true, routable:availability === 'available', availability,
    client_formats:{api:formats}, priced:true, list_priced:true,
    usd_in:90_000_000, usd_out:91_000_000, selling_prices:sellingPrices,
  };
}
function listings(...models) {
  return normalizePublicCatalog({schema_version:1,models,subscriptions:[]}).models;
}

test('comparison keeps the chosen order and compares separate public USD unit rates', () => {
  const rows = listings(
    model(astra,['openai-responses'],{usd_in:2_000_000,usd_out:8_000_000,long_threshold:0}),
    model(sol,['openai-responses','openai-completions'],{usd_in:3_000_000,usd_out:4_000_000,long_threshold:0}),
  );
  const result = compareApiModels(rows,[sol,astra]);
  assert.deepEqual(result.columns.map(({model,input,output})=>[model.id,input,output]),[[sol,3,4],[astra,2,8]]);
  assert.equal(result.hasSharedFormat,true);
  assert.equal(result.showLong,false);
});

test('a published zero is not a missing price and the long threshold is independent of availability', () => {
  const rows = listings(
    model(astra,['openai-responses'],{usd_in:0,usd_out:10_500_000,long_threshold:128_000,usd_in_long:0,usd_out_long:19_000_000},'temporarily_unavailable'),
    model(argon,['gemini-generatecontent']),
    model(sol,['openai-completions'],{usd_in:2_000_000,usd_out:4_000_000,long_threshold:0}),
  );
  const result = compareApiModels(rows,[astra,argon]);
  assert.deepEqual(result.columns.map(({model,input,output,longThreshold,priced,formats})=>
    [input,output,longThreshold,priced,model.availability,formats]),[
    [0,10.5,128_000,true,'temporarily_unavailable',['openai-responses']],
    [null,null,null,false,'available',['gemini-generatecontent']],
  ]);
  assert.equal(result.showLong,true);
  assert.equal(result.hasSharedFormat,false);
  assert.deepEqual(compareApiModels(rows,[astra,sol]).columns.map(({priced,longThreshold})=>[priced,longThreshold]),[[true,128_000],[true,null]]);
});

test('comparison uses the positive standard cached-read rate, not its long-context counterpart', () => {
  const rows = listings(
    model(astra,['openai-responses'],{usd_in:2_000_000,usd_out:8_000_000,usd_cache_r:200_000,
      long_threshold:128_000,usd_in_long:4_000_000,usd_out_long:16_000_000,usd_cache_r_long:400_000}),
    model(sol,['openai-completions'],{usd_in:3_000_000,usd_out:4_000_000,usd_cache_r:1,long_threshold:0},'temporarily_unavailable'),
  );
  const comparison = compareApiModels(rows,[sol,astra]);
  assert.deepEqual(comparison.columns.map(({cacheRead})=>cacheRead),[0.000001,0.20]);
  assert.equal(comparison.showCacheRead,true);
  assert.equal(comparison.hasSharedFormat,false);
  assert.equal(comparison.columns[0].model.availability,'temporarily_unavailable');
});

test('zero or unconfirmed cached-read prices never count as free rates', () => {
  const rates = {usd_in:2_000_000,usd_out:8_000_000,long_threshold:0};
  for (const missing of [undefined,0,-1,NaN,Infinity,'100000']) {
    const rows = listings(
      model(astra,['openai-responses'],{...rates,usd_cache_r:missing}),
      model(sol,['openai-completions'],{...rates,usd_cache_r:300_000}),
      model(argon,['gemini-generatecontent'],rates),
    );
    const one = compareApiModels(rows,[astra,sol]);
    assert.deepEqual(one.columns.map(({cacheRead})=>cacheRead),[null,0.30]);
    assert.equal(one.showCacheRead,true);
    const two = compareApiModels(rows,[astra,argon]);
    assert.deepEqual(two.columns.map(({cacheRead})=>cacheRead),[null,null]);
    assert.equal(two.showCacheRead,false);
  }
});

test('neither missing nor duplicate selections fall back to a model', () => {
  const rows = listings(model(astra,['openai-responses']),model(sol,['openai-completions']));
  for (const ids of [[],['',sol],[astra,''],[astra,astra],[astra,argon]]) {
    assert.equal(compareApiModels(rows,ids),null);
  }
});

test('a comparison handed across languages keeps order and collapsed state', () => {
  const available = new Set([astra,sol]);
  assert.deepEqual(restoreComparisonSelection({open:false,ids:[sol,astra]},available),{open:false,ids:[sol,astra]});
  assert.deepEqual(restoreComparisonSelection({open:true,ids:['',sol]},available),{open:true,ids:['',sol]});
});

test('a destination only restores current comparison models and never substitutes a stale slot', () => {
  const available = new Set([astra,sol]);
  assert.deepEqual(restoreComparisonSelection({open:true,ids:[argon,sol]},available),{open:true,ids:['',sol]});
  assert.deepEqual(restoreComparisonSelection({open:true,ids:[sol,sol]},available),{open:true,ids:[sol,'']});
  for (const state of [null,{open:true,ids:[argon,'']},{open:true,ids:[sol,1]},{open:'true',ids:[sol,astra]},{open:true,ids:[sol,astra,argon]}]) {
    assert.equal(restoreComparisonSelection(state,available),null);
  }
});
