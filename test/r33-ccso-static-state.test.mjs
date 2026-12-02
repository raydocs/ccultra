import assert from 'node:assert/strict';
import test from 'node:test';
import { brands, context } from '../src/layout.mjs';
import { home } from '../src/ccso.mjs';
import { models } from '../src/assets/catalog.mjs';

test('the API guide does not present active model actions before the application is mounted', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const html = home({...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog});
    for (const selector of ['data-hero-model','data-example-model','data-model-search','data-vendor-filter']) {
      const controls = [...html.matchAll(new RegExp(`<[^>]+\\s${selector}(?=[ =])[\\s\\S]*?>`,'g'))];
      assert.ok(controls.length);
      for (const [control] of controls) assert.match(control,/\bdisabled\b/);
    }
    const links = [...html.matchAll(/<a\b[^>]* data-example="[^"]+"[^>]*>/g)];
    assert.equal(links.length,models.length);
    for (const [link] of links) assert.match(link,/\bhidden\b/);
    const code = html.match(/<code id="guide-request-command"[^>]*>([\s\S]*?)<\/code>/)?.[1];
    assert.ok(code);
    if (catalog === 'preview') {
      assert.ok(code.includes(models[0].id));
      assert.match(html,/<p class="api-code-note" data-example-note>[^<]+JavaScript/);
    } else {
      assert.doesNotMatch(code,/curl\b|正在[读讀]取/);
      assert.match(code,/JavaScript/);
    }
  }
});
