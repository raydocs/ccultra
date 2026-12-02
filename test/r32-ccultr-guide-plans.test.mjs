import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccultr.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCUltr guide offers the comparison before the separate order preview', () => {
  for (const [locale,label,path] of [
    ['zh-Hans','比较共享和独享','/'],
    ['zh-Hant','比較共享與獨享','/zh-hant/'],
  ]) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'home'});
    for (const [catalog,fellsSupport] of [['preview',false],['sluice',false],['sluice',true]]) {
      const html = home({...ctx,catalog,fellsSupport});
      const guide = html.match(/<section id="guide"[^>]+>([\s\S]*?)<\/section>/)?.[1];
      assert.ok(guide);
      assert.match(html, /<section id="plans"/);
      const comparison = `<a class="ultr-step__link" href="#plans">${label}</a>`;
      const orderHref = `href="${path}console/${catalog === 'sluice' ? `?lang=${locale}` : ''}#orders"`;
      assert.ok(guide.includes(orderHref));
      assert.ok(guide.includes(comparison));
      assert.ok(guide.indexOf(comparison) < guide.indexOf(orderHref));
      assert.ok(guide.includes('aria-describedby="ultr-order-preview-note"'));
    }
  }
});
