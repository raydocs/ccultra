import assert from 'node:assert/strict';
import test from 'node:test';
import { home as ccso } from '../src/ccso.mjs';
import { home as ccultr } from '../src/ccultr.mjs';
import { home as claudcc } from '../src/claudcc.mjs';
import { brands, context, page } from '../src/layout.mjs';

test('each landing navigation fragment focuses a named section or group without JavaScript',()=>{
  for (const [brand,view] of Object.entries({ccso,ccultr,claudcc})) {
    for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
      const ctx = {...context({brand:brands[brand],base:'/',assets:'/assets/',locale,route:'home'}),catalog};
      const html = page(ctx,view(ctx));
      const menu = html.match(/<nav class="desktop-nav"[^>]*>(.*?)<\/nav>/)?.[1];
      assert.ok(menu);
      const targets = [...menu.matchAll(/href="#([\w-]+)"/g)].map(([,id])=>id);
      assert.equal(targets.length,3);
      for (const id of targets) {
        const matches = [...html.matchAll(new RegExp(`<([a-z][\\w-]*)\\b[^>]*\\bid="${id}"[^>]*>`,'g'))];
        assert.equal(matches.length,1,`${brand}/${locale} #${id}`);
        const [[target,tag]] = matches;
        assert.ok(tag === 'section' || (tag === 'div' && /\brole="group"/.test(target)));
        assert.match(target,/tabindex="-1"/);
        const label = target.match(/aria-labelledby="([\w-]+)"/)?.[1];
        assert.ok(label);
        assert.match(target,/data-landing-target/);
        assert.match(html,new RegExp(`<h2\\b[^>]*id="${label}"[^>]*data-landing-title[^>]*>`));
      }
    }
  }
});
