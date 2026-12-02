import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';
import { models } from '../src/assets/catalog.mjs';

test('connected catalog uses named native row groups and does not promise a count before loading', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    const html = home({...ctx,catalog:'sluice'});
    const table = html.match(/<table[^>]*id="api-model-rows"[^>]*>[\s\S]*?<\/table>/)?.[0];
    assert.ok(table);
    assert.match(html,/<input[^>]*aria-controls="api-model-rows"[^>]*data-model-search/);
    const groups = [...table.matchAll(/<tbody role="rowgroup" data-model-family="([^"]+)">([\s\S]*?)<\/tbody>/g)];
    assert.deepEqual(groups.map(([,vendor])=>vendor),[...new Set(models.map(({vendor})=>vendor))]);
    for (const [,vendor,group] of groups) {
      assert.match(group,/<tr class="model-family-band" role="row" hidden><th[^>]*scope="rowgroup" colspan="5">/);
      assert.match(group,/<small data-model-family-count><\/small>/);
      assert.doesNotMatch(group,/model-family-mark/);
      const ids = [...group.matchAll(/data-model-id="([^"]+)"/g)].map(([,id])=>id);
      assert.deepEqual(ids,models.filter((model)=>model.vendor===vendor).map(({id})=>id));
    }
    const preview = home(ctx);
    assert.doesNotMatch(preview,/data-model-family-count/);
    assert.match(preview,/class="model-family-mark"/);
  }
});
