import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateApiCost } from '../src/assets/api-estimate.mjs';
import { normalizePublicCatalog } from '../src/assets/catalog.mjs';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

const base = {input:2,output:7,perRequest:0.01,longThreshold:null};
const usage = {inputTokens:1_000,outputTokens:4_000,requests:100};

test('uses per-million public selling prices and adds the known flat rate to each request', () => {
  const {models:[{price}]} = normalizePublicCatalog({
    schema_version:1,
    models:[{
      model:'gpt-6.2-astra',offered:true,client_formats:{api:['openai-responses']},routable:true,availability:'available',
      priced:true,list_priced:true,usd_in:10_000_000,usd_out:20_000_000,
      selling_prices:{usd_in:2_000_000,usd_out:7_000_000,usd_req:10_000,long_threshold:0},
    }],
    subscriptions:[],
  });
  const result = estimateApiCost(price,usage);
  assert.equal(result.status,'calculated');
  assert.equal(result.usd,4);
  assert.equal(result.perRequest,0.01);
  assert.equal(result.long,false);
  assert.equal(result.costs.input,0.2);
  assert.ok(Math.abs(result.costs.output - 2.8) < 1e-12);
  assert.equal(result.costs.fixed,1);
});

test('an unknown fixed rate is distinguishable from an explicit zero', () => {
  const noFlat = {...base,perRequest:null};
  const result = estimateApiCost(noFlat,usage);
  assert.equal(result.usd,3);
  assert.equal(result.perRequest,null);
  assert.equal(result.costs.fixed,null);
  assert.deepEqual(estimateApiCost({input:0,output:0,perRequest:0,longThreshold:null},usage),
    {status:'calculated',usd:0,perRequest:0,long:false,costs:{input:0,output:0,fixed:0}});
});

test('does not invent a price if the catalog lacks complete standard prices', () => {
  for (const price of [null,undefined,{...base,input:null},{...base,output:NaN},{...base,longThreshold:undefined}]) {
    assert.deepEqual(estimateApiCost(price,usage),{status:'unpriced'});
  }
});

test('long rates apply to both directions of one full request, strictly above the prompt threshold', () => {
  const price = {...base,longThreshold:1_000,inputLong:8,outputLong:10};
  // Aggregate inputs and each output exceed the threshold, but a single
  // prompt does not, so the applicable rates stay standard.
  const equal = estimateApiCost(price,usage);
  assert.equal(equal.long,false);
  assert.equal(equal.usd,4);
  const long = estimateApiCost(price,{inputTokens:2_000,outputTokens:4_000,requests:100});
  assert.equal(long.long,true);
  assert.ok(Math.abs(long.usd - 6.6) < Number.EPSILON * 6.6);
  assert.deepEqual(long.costs,{input:1.6,output:4,fixed:1});
});

test('above threshold an unconfirmed long rate is not replaced with a zero or a base price', () => {
  const above = {...usage,inputTokens:1_001};
  for (const missing of [0,null,undefined,NaN]) {
    const price = {...base,longThreshold:1_000,inputLong:10,outputLong:missing};
    assert.deepEqual(estimateApiCost(price,above),{status:'unpriced-long'});
    assert.equal(estimateApiCost(price,usage).status,'calculated');
  }
});

test('blank, fractional, negative or unsafe counts never produce an estimate', () => {
  for (const field of ['inputTokens','outputTokens','requests']) {
    for (const value of [undefined,'',-1,1.25,NaN,Infinity,Number.MAX_SAFE_INTEGER+1]) {
      assert.deepEqual(estimateApiCost(base,{...usage,[field]:value}),{status:'invalid-usage'});
    }
  }
  assert.deepEqual(estimateApiCost(base,{...usage,requests:0}),{status:'invalid-usage'});
  assert.equal(estimateApiCost(base,{inputTokens:0,outputTokens:0,requests:1}).usd,0.01);
});

test('the localized disclosure sits only in the guide and has blank usage inputs', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale,route:'home'});
    const html = home(ctx);
    const estimate = html.match(/<details class="api-estimate"[\s\S]*?<\/details>/)[0];
    assert.ok(html.indexOf(estimate) > html.indexOf('id="guide"'));
    assert.ok(html.indexOf(estimate) < html.indexOf('id="faq"'));
    assert.match(estimate,locale === 'zh-Hant' ? /估算費用/ : /估算费用/);
    assert.match(estimate,/<form[^>]+hidden>/);
    const inputs = [...estimate.matchAll(/<input[^>]+>/g)].map(([input])=>input);
    assert.equal(inputs.length,3);
    assert.ok(inputs.every((input)=>input.includes('required') && !input.includes('value=')));
    assert.match(estimate,/<output[^>]+aria-live="polite"/);
    assert.match(estimate,/<span[^>]+data-estimate-costs hidden>/);
    assert.deepEqual([...estimate.matchAll(/data-estimate-cost="(input|output|fixed)"/g)].map(([,kind])=>kind),['input','output','fixed']);
    assert.match(estimate,locale === 'zh-Hant' ? /全部輸入 Token，包括命中快取/ : /全部输入 Token，包括命中缓存/);
  }
});
