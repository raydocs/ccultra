import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

test('the estimate announces results separately from the named model links', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = {...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog:'sluice'};
    const html = home(ctx);
    const estimate = html.match(/<details[^>]+data-compare-estimate[^>]*>[\s\S]*?<\/details>/)?.[0];
    assert.ok(estimate);
    assert.match(estimate,/<output[^>]+aria-live="polite"[^>]*><\/output>/);
    const cards = [...estimate.matchAll(/<div data-estimate-result>([\s\S]*?)<\/div>/g)];
    assert.equal(cards.length,2);
    for (const [index,[,card]] of cards.entries()) {
      const id = `api-compare-estimate`;
      assert.ok(card.includes(`id="${id}-model-${index}"`));
      assert.ok(card.includes('data-estimate-amount'));
      const link = card.match(/<a[^>]+data-estimate-example[^>]*>/)?.[0];
      assert.ok(link);
      assert.ok(link.includes('hidden'));
      assert.doesNotMatch(link,/\bhref=/);
      assert.ok(link.includes(`aria-labelledby="${id}-example-${index} ${id}-model-${index}"`));
      assert.ok(card.includes(`id="${id}-example-${index}">${locale === 'zh-Hant' ? '查看請求範例' : '查看请求示例'}`));
    }
  }
});
