import assert from 'node:assert/strict';
import test from 'node:test';
import { models } from '../src/assets/catalog.mjs';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

test('directory return keeps the native fallback and exact price targets out of the Tab order', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const html = home({...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog});
    const guide = html.split('id="guide"')[1];
    assert.match(guide,/<a class="api-local-return" href="#api-model-title">/);
    assert.equal([...html.matchAll(/<tr role="row" tabindex="-1" data-model-id="[^"]+"/g)].length,models.length);
    if (catalog === 'sluice') assert.match(html,/data-compare-table hidden>\s*<caption tabindex="-1">/);
    else assert.doesNotMatch(html,/data-compare-table/);
  }
});
