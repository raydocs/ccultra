import assert from 'node:assert/strict';
import test from 'node:test';
import { brands, context } from '../src/layout.mjs';
import { home as ccultr } from '../src/ccultr.mjs';
import { home as claudcc } from '../src/claudcc.mjs';

test('the shared receipt can copy only after live verification, with a manual fallback', () => {
  for (const [site,home] of Object.entries({ccultr,claudcc})) {
    for (const locale of ['zh-Hans','zh-Hant']) {
      const ctx = context({brand:brands[site],base:'/',assets:'/assets/',locale,route:'home'});
      assert.doesNotMatch(home(ctx),/data-offer-receipt-copy/);
      const html = home({...ctx,catalog:'sluice'});
      const [quote] = html.match(/<div[^>]*data-offer-reference-quote hidden>[^]*?(?=<a data-offer-jump)/) ?? [];
      assert.ok(quote?.includes('data-offer-receipt-copy'));
      const label = locale === 'zh-Hant' ? '複製這個方案' : '复制这档套餐';
      assert.match(quote,new RegExp(`<button[^>]*command="--copy-offer" data-offer-copy disabled>${label}</button>`));
      assert.match(quote,/<span[^>]*role="status"><\/span>/);
      assert.match(quote,/<textarea[^>]+readonly hidden\b/);
      assert.doesNotMatch(quote,/\bcommandfor=|data-offer-support/);
    }
  }
});
