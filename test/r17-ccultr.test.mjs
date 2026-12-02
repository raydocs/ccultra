import test from 'node:test';
import assert from 'node:assert/strict';
import { brands, context } from '../src/layout.mjs';
import { home as ccultr } from '../src/ccultr.mjs';

test('CCUltr connects the price groups with native, initially hidden comparison links', () => {
  for (const [locale,dedicated,shared] of [
    ['zh-Hans','查看独享价目','查看共享价目'],
    ['zh-Hant','查看獨享價格','查看共享價格'],
  ]) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'home'});
    const html = ccultr({...ctx,catalog:'sluice'});
    const groups = Object.fromEntries([...html.matchAll(/<section [^>]*data-offer-group="(shared|dedicated)"[^>]*>([\s\S]*?)<\/section>/g)]
      .map(([,kind,markup])=>[kind,markup]));
    assert.ok(groups.shared.includes(`<a href="#offers-dedicated-title" data-offer-compare hidden>${dedicated}</a>`));
    assert.ok(groups.dedicated.includes(`<a href="#offers-shared-title" data-offer-compare hidden>${shared}</a>`));
    for (const kind of ['shared','dedicated']) {
      assert.match(groups[kind],new RegExp(`<div class="offer-group-head" id="offers-${kind}-title" tabindex="-1" data-offer-anchor role="group" aria-labelledby="offers-${kind}-heading">[\\s\\S]*<a href="#ultr-buyer-terms">[\\s\\S]*</div></div>\\s*<ul`));
      assert.match(groups[kind],/data-offer-alternative hidden/);
    }
    assert.doesNotMatch(ccultr({...ctx,catalog:'preview'}),/data-offer-compare/);
  }
});
