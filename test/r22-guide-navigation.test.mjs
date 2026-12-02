import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { home as accountHome } from '../src/claudcc.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCSO guide and troubleshooting offer native return links to named focusable groups', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog};
    const html = home(ctx);
    const [,guide] = html.match(/<section class="api-guide" id="guide"[\s\S]*?>([\s\S]*?)<\/section>/);
    const [,errors] = html.match(/<section class="api-troubleshoot"[^>]*>([\s\S]*?)<\/section>/);
    assert.match(html,/<div class="wrap" id="api-model-title" role="group" tabindex="-1" aria-labelledby="api-model-heading" data-landing-target>\s*<div class="api-directory-title"><h2 id="api-model-heading" data-landing-title>/);
    assert.match(guide,/<div class="api-guide-copy" id="guide-title" role="group" tabindex="-1" aria-labelledby="api-guide-title" data-landing-target>\s*<div class="api-guide-heading">\s*<h2 id="api-guide-title" data-landing-title>/);
    assert.match(guide,/<a class="api-local-return" href="#api-model-title">/);
    assert.match(errors,/<footer[^>]*>[\s\S]*?<a class="api-local-return" href="#guide-title">/);
    const text = catalog === 'sluice'
      ? ctx.t('返回模型和价格','返回模型與價格') : ctx.t('返回模型目录','返回模型目錄');
    assert.ok(guide.includes(text));
  }
});

test('CCSO FAQ deep link targets the named group before the first native question', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog};
    const html = home(ctx);
    const [,faq] = html.match(/<section class="api-faq" aria-labelledby="api-faq-title">([\s\S]*?)<\/section>/);
    assert.match(faq,/<div class="api-faq-content" id="faq" role="group" tabindex="-1" aria-labelledby="api-faq-title" data-landing-target>\s*<h2 id="api-faq-title" data-landing-title>[^<]+<\/h2>\s*<div class="api-questions">\s*<details>\s*<summary>/);
    assert.equal([...html.matchAll(/\bid="faq"/g)].length,1);
    const [billing] = faq.match(/<details>[\s\S]*?<\/details>/);
    if (catalog === 'sluice') assert.match(billing,/<a class="api-local-return" href="#api-model-title">/);
    else assert.doesNotMatch(billing,/href="#api-model-title"/);
  }
});

test('ClaudCC guide and FAQ land on focusable wrappers before their native actions', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.claudcc,base:'/',assets:'/assets/',locale,route:'home'}),catalog};
    const html = accountHome(ctx);
    const [,guide] = html.match(/<section class="claudcc-guide" aria-labelledby="claudcc-guide-title">([\s\S]*?)<\/section>/);
    const [,faq] = html.match(/<section class="claudcc-faq" aria-labelledby="claudcc-faq-title">([\s\S]*?)<\/section>/);
    assert.match(guide,/<div class="wrap claudcc-guide__layout" id="guide" role="group" tabindex="-1" aria-labelledby="claudcc-guide-title" data-landing-target>/);
    assert.match(guide,/<h2\b[^>]*id="claudcc-guide-title" data-landing-title/);
    assert.match(guide,/<aside class="claudcc-guide__readiness" id="claudcc-local-check-title" tabindex="-1" aria-labelledby="claudcc-local-check-heading" data-landing-target>/);
    assert.match(guide,/<h3 id="claudcc-local-check-heading">/);
    assert.match(faq,/<div class="wrap claudcc-faq__layout" id="faq" role="group" tabindex="-1" aria-labelledby="claudcc-faq-title" data-landing-target>/);
    assert.match(faq,/<h2 id="claudcc-faq-title" data-landing-title>/);
    assert.match(faq,/<details name="claudcc-faq">/);
    const [,actions] = faq.match(/<\/details>\s*<div class="claudcc-faq__actions">([\s\S]*?)<\/div>/);
    assert.match(actions,/<a class="claudcc-faq__return" href="#claudcc-guide-opened">/);
    assert.match(html,/id="claudcc-guide-opened" tabindex="-1"/);
    if (catalog === 'sluice') {
      assert.match(actions,/<a class="claudcc-faq__return" href="#claudcc-prices">/);
      assert.match(html,/<div class="claudcc-public-pricing__heading" id="claudcc-prices" tabindex="-1" role="group" aria-labelledby="claudcc-prices-title" data-landing-target>\s*<h3 id="claudcc-prices-title">[^<]+<\/h3>\s*<a class="claudcc-public-pricing__terms-link" href="#claudcc-buyer-terms">/);
    } else assert.doesNotMatch(actions,/href="#claudcc-prices"/);
    assert.ok(faq.indexOf('<summary>') < faq.indexOf('<a '));
    assert.equal([...html.matchAll(/\bid="guide"/g)].length,1);
    assert.equal([...html.matchAll(/\bid="faq"/g)].length,1);
  }
});
