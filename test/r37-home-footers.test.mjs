import assert from 'node:assert/strict';
import test from 'node:test';
import { brands, context, page } from '../src/layout.mjs';
import { home as ccso } from '../src/ccso.mjs';
import { home as ccultr } from '../src/ccultr.mjs';
import { home as claudcc } from '../src/claudcc.mjs';
import { consolePage } from '../src/console.mjs';

function footer(html) {
  return html.match(/<footer class="shared-footer closing">([\s\S]*?)<\/footer>/)?.[1] ?? '';
}

test('home footers describe their specific product and point only to existing sections in either language', () => {
  const sites = { ccso, ccultr, claudcc };
  for (const locale of ['zh-Hans','zh-Hant']) {
    for (const catalog of ['preview','sluice']) {
      const descriptions = new Set();
      for (const [key, render] of Object.entries(sites)) {
        const brand = brands[key];
        const ctx = { ...context({brand,base:'/',assets:'/assets/',locale,route:'home',live:false}), catalog };
        const html = page(ctx,render(ctx));
        const fragment = footer(html);
        assert.ok(fragment.includes(brand.domain));
        assert.match(fragment,/不涉及付款/);
        descriptions.add(fragment.match(/<p>([^<]+)<\/p>/)?.[1]);
        const nav = fragment.match(/<nav[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
        const anchors = [...nav.matchAll(/href="#([^"]+)"/g)].map(([,id])=>id);
        assert.equal(anchors.length,3);
        for (const id of anchors) assert.ok(html.includes(`id="${id}"`),`${key} is missing #${id}`);
        assert.equal(nav.match(/class="footer-route"/g)?.length,1);
        assert.match(nav,brand.kind === 'api' ? /href="#models" class="footer-route"/ : /href="#guide" class="footer-route"/);
        const preview = { ...ctx, route:'console', catalog:'preview' };
        const consoleFooter = footer(page(preview,consolePage(preview)));
        assert.match(consoleFooter,/不涉及付款/);
        assert.doesNotMatch(consoleFooter,/class="footer-route"/);
      }
      assert.equal(descriptions.size,3);
      assert.ok(!descriptions.has(undefined));
    }
  }
});
