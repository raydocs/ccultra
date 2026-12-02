import assert from 'node:assert/strict';
import test from 'node:test';
import { models } from '../src/assets/catalog.mjs';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

test('the connected model table names itself and describes units without announcing each repeated unit', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    const preview = home(ctx);
    assert.doesNotMatch(preview,/data-model-price-unit|api-model-price-unit/);
    const live = home({...ctx,catalog:'sluice'});
    const table = live.match(/<table[^>]*id="api-model-rows"[^>]*>[\s\S]*?<\/table>/)[0];
    assert.match(table,/<table[^>]*aria-describedby="api-model-price-unit"/);
    assert.match(table,locale === 'zh-Hant' ? /<caption[^>]*>模型價目/ : /<caption[^>]*>模型价目/);
    assert.match(live,locale === 'zh-Hant' ? /id="api-model-price-unit">美元／百萬 Token/ : /id="api-model-price-unit">美元 \/ 百万 Token/);
    assert.equal([...table.matchAll(/ data-model-price-unit aria-hidden="true" hidden/g)].length,models.length);
    assert.match(table,locale === 'zh-Hant' ? /目錄狀態/ : /目录状态/);
  }
});
