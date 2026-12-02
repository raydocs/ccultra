import assert from 'node:assert/strict';
import test from 'node:test';
import { brands, context, page } from '../src/layout.mjs';
import { consolePage } from '../src/console.mjs';
import { enhanceCcultrOrderReturn } from '../src/assets/ccultr-order-reference.mjs';

test('only the CCUltr preview console discovers the async return before the site module', () => {
  const early = '<script type="module" async src="/assets/ccultr-preview-return.mjs"></script>';
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccultr,base:'/',assets:'/assets/',locale,route:'console',live:false});
    const html = page(ctx,consolePage(ctx));
    assert.ok(html.includes(early));
    assert.ok(html.indexOf(early) < html.indexOf('<script type="module" src="/assets/site.mjs">'));
    assert.ok(html.includes(`data-return-to-plan href="${ctx.localizedHref('home','plans')}">`));
  }
  for (const [brand,route,live] of [
    [brands.ccultr,'home',false], [brands.ccultr,'console',true],
    [brands.claudcc,'console',false], [brands.ccso,'console',false],
  ]) {
    const ctx = context({brand,base:'/',assets:'/assets/',locale:'zh-Hans',route,live});
    assert.doesNotMatch(page(ctx,''),/ccultr-preview-return\.mjs/);
  }
});

test('early and normal return enhancement can run twice with the same validated context', () => {
  const url = 'https://example.test/zh-hant/';
  const fallback = {href:url + '?lang=zh-Hant#plans',textContent:'返回方案比較'};
  const t = (_hans,hant)=>hant;
  const link = {...fallback};
  const quote = `?tier=max-2&offer=${'4'.repeat(64)}&days=45`;
  const current = new URL(url + 'console/' + quote + '&unknown=value#orders');
  const enhanced = enhanceCcultrOrderReturn(link,current,t);
  assert.equal(enhanced.reference,true);
  assert.equal(link.href,url + '?lang=zh-Hant&' + quote.slice(1) + '#plans');
  assert.equal(link.textContent,'回到剛才查看的方案');
  assert.deepEqual(enhanceCcultrOrderReturn(link,current,t),enhanced);

  const invalid = {...fallback};
  const incomplete = new URL(url + 'console/?offer=bad&days=45#orders');
  assert.equal(enhanceCcultrOrderReturn(invalid,incomplete,t),null);
  assert.deepEqual(invalid,fallback);
});
