import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccultr.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCUltr reads the native FAQ disclosures before the return to plans', () => {
  for (const locale of ['zh-Hans', 'zh-Hant']) {
    for (const catalog of ['preview', 'sluice']) {
      const ctx = context({brand:brands.ccultr, base:'/', locale, route:'home'});
      const html = home({...ctx,catalog});
      const faq = html.match(/<section id="faq"[^>]+>([\s\S]*?)<\/section>/)?.[1];
      assert.ok(faq);
      assert.match(faq, /<h2 id="ultr-faq-title"(?:\s[^>]*)?>/);
      assert.match(faq, /<details class="ultr-question">\s*<summary>/);
      const links = [...faq.matchAll(/<a [^>]*href="#plans"/g)];
      assert.equal(links.length, 1);
      assert.ok(links[0].index > faq.lastIndexOf('</details>'));
    }
  }
});
