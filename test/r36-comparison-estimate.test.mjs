import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';
import { compareApiModels } from '../src/assets/api-compare.mjs';
import { estimateApiCost } from '../src/assets/api-estimate.mjs';
import { normalizePublicCatalog } from '../src/assets/catalog.mjs';

test('comparison starts with folded, blank, separate inputs and one named result per model', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    ctx.catalog = 'sluice';
    const html = home(ctx);
    const disclosure = html.match(/<details[^>]* data-compare-estimate hidden>[\s\S]*?<\/details>/)?.[0];
    assert.ok(disclosure);
    assert.ok(html.indexOf(disclosure) > html.indexOf('data-compare-table'));
    assert.ok(html.indexOf(disclosure) < html.indexOf('id="guide"'));
    assert.match(disclosure,locale === 'zh-Hant' ? /兩款模型以相同用量估算/ : /按同一组用量估算两款模型/);
    assert.match(disclosure,/<form[^>]* aria-labelledby="api-compare-estimate-title"[^>]* hidden>/);
    const inputs = [...disclosure.matchAll(/<input[^>]+>/g)].map(([input])=>input);
    assert.equal(inputs.length,3);
    const ids = ['inputTokens','outputTokens','requests'].map((field)=>`api-compare-estimate-${field}`);
    ids.forEach((id,index)=>{
      assert.match(disclosure,new RegExp(`<label for="${id}"`));
      assert.ok(inputs[index].includes(`id="${id}"`) && inputs[index].includes('required'));
      assert.doesNotMatch(inputs[index],/\bvalue=/);
      assert.match(inputs[index],/aria-describedby="api-compare-estimate-usage"/);
      assert.equal(html.split(`id="${id}"`).length,2);
    });
    assert.match(disclosure,new RegExp(`<output for="${ids.join(' ')}"[^>]+aria-live="polite"`));
    assert.match(disclosure,/<div class="api-estimate__results" data-estimate-results hidden>\s*<p class="api-estimate__basis" data-estimate-basis>[^<]+<\/p>\s*<div data-estimate-result>/);
    const nonDiscounted = locale === 'zh-Hant' ? '不含網路搜尋' : '不含联网搜索';
    assert.equal(disclosure.split(nonDiscounted).length,2);
    const single = html.match(/<details[^>]* data-api-estimate>[^]*?<\/details>/)?.[0];
    assert.ok(single.includes(nonDiscounted));
    assert.doesNotMatch(single,/data-estimate-basis/);
    assert.equal([...disclosure.matchAll(/data-estimate-result-model/g)].length,2);
    assert.equal([...disclosure.matchAll(/data-estimate-amount/g)].length,2);
  }
});

test('one shared usage gives independent tier and request-fee results, not a fallback from the other model', () => {
  const neon = 'gemini-4-neon';
  const fable = 'claude-fable-5-2';
  const rows = [[neon,'gemini-generatecontent',{
    usd_in:1_000_000,usd_out:4_000_000,long_threshold:128_000,usd_in_long:2_000_000,usd_out_long:7_000_000,usd_req:500,
  }],[fable,'anthropic-messages',{
    usd_in:5_000_000,usd_out:25_000_000,long_threshold:64_000,usd_in_long:0,usd_out_long:0,
  }]].map(([model,format,selling_prices])=>({
    model,selling_prices,priced:true,list_priced:true,offered:true,routable:true,availability:'available',client_formats:{api:[format]},
  }));
  const {models} = normalizePublicCatalog({schema_version:1,models:rows,subscriptions:[]});
  const comparison = compareApiModels(models,[fable,neon]);
  const calculate = (inputTokens)=>comparison.columns.map(({model})=>estimateApiCost(model.price,{inputTokens,outputTokens:1000,requests:100}));
  const at = calculate(64_000);
  assert.equal(at[0].long,false);
  assert.equal(at[0].perRequest,null);
  assert.equal(at[1].perRequest,0.0005);
  const above = calculate(160_000);
  assert.deepEqual(above[0],{status:'unpriced-long'});
  assert.equal(above[1].status,'calculated');
  assert.equal(above[1].long,true);
  assert.ok(Math.abs(above[1].usd-32.75) < 1e-8);
});
