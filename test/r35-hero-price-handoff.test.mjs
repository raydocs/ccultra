import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCSO starts with a single native hero directory link before a model is chosen', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    const connected = home({...ctx,catalog:'sluice'});
    const hero = connected.split('id="models"')[0];
    const action = hero.match(/<div class="api-actions">([^<]*<a[^]*?<\/a>)<\/div>/)?.[1];
    assert.match(action,/^<a class="button button--primary" href="#models" data-hero-price>查看模型(?:和价格|與價格)<\/a>$/);
    assert.doesNotMatch(connected,/data-hero-price-(?:result|labels)/);
    assert.doesNotMatch(home({...ctx,catalog:'preview'}),/data-hero-price/);
  }
});
