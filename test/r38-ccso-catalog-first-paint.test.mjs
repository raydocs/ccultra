import assert from 'node:assert/strict';
import test from 'node:test';
import {home} from '../src/ccso.mjs';
import {brands, context} from '../src/layout.mjs';

test('CCSO only presents a copyable model command after the connected catalog is available', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    const connectedHero = home({...ctx,catalog:'sluice'}).split('</section>')[0];
    assert.match(connectedHero,/<pre[^>]*\sinert><code id="hero-request-command" data-hero-code><\/code>/);
    assert.match(connectedHero,/<div class="api-specimen-state" data-hero-catalog-status role="status">/);
    assert.ok(connectedHero.includes(ctx.t('模型目录未加载','模型目錄尚未載入')));
    assert.match(connectedHero,/<button[^>]*commandfor="hero-request-command" disabled>/);
    assert.match(connectedHero,/<a href="#guide">/);

    const previewHero = home(ctx).split('</section>')[0];
    assert.doesNotMatch(previewHero,/data-hero-catalog-status|\sinert/);
    assert.match(previewHero,/<code id="hero-request-command" data-hero-code>[\s\S]*\/v1\/messages/);
  }
});

test('the connected catalogue offers only native documentation while scripts are off', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    const connected = home({...ctx,catalog:'sluice'});
    const [,directory] = connected.match(/<section id="models"[^>]*>([\s\S]*?)<\/section>/);
    const [,fallback] = directory.match(/<noscript>\s*<div data-catalog-noscript>([\s\S]*?)<\/div>\s*<\/noscript>/);
    assert.ok(directory.includes(ctx.t('读取模型和价格需要 JavaScript。','讀取模型與價格需要 JavaScript。')));
    assert.deepEqual([...fallback.matchAll(/href="([^"]+)"/g)].map(([,href])=>href),['#guide-title','#faq']);
    assert.match(directory,/<p class="api-directory-note" data-catalog-key-scope hidden>/);
    assert.doesNotMatch(fallback,/data-model-id|data-model-input|data-catalog-key-scope/);
    assert.doesNotMatch(home(ctx),/data-catalog-noscript|data-catalog-key-scope/);
  }
});

test('the directory waits for known interfaces before showing exact example links', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    const [,connected] = home({...ctx,catalog:'sluice'}).match(/<section id="models"[^>]*>([\s\S]*?)<\/section>/);
    assert.match(connected,/<div class="api-example-choices" data-model-example-options hidden>\s*<span>[^<]+<\/span><div class="api-example-choices__links" data-model-option-links><\/div>/);
    assert.doesNotMatch(connected,/data-model-example-format=/);
    assert.doesNotMatch(home(ctx),/data-model-example-options/);
  }
});
