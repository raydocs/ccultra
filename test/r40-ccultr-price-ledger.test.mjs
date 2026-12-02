import assert from 'node:assert/strict';
import test from 'node:test';
import { home as warm } from '../src/ccultr.mjs';
import { home as blue } from '../src/claudcc.mjs';
import { brands, context } from '../src/layout.mjs';

test('only the connected CCUltr folios show the use rule in their group header', () => {
  for (const [locale,solo,shared,unit] of [
    ['zh-Hans','单人使用','同一账号内共用额度','人民币'],
    ['zh-Hant','單人使用','同一帳號內共用額度','人民幣'],
  ]) {
    const settings = {base:'/',locale,route:'home'};
    const warmContext = context({...settings,brand:brands.ccultr});
    const connected = warm({...warmContext,catalog:'sluice'});
    for (const [kind,label] of [['dedicated',solo],['shared',shared]]) {
      const header = connected.match(new RegExp(`id="offers-${kind}-title"[^>]*>[\\s\\S]*?<ul class="offers-list"`))?.[0];
      assert.ok(header?.includes(`<p class="offer-group-scope">${label}</p>`));
      assert.ok(header.includes(`<span class="offer-group-unit">${unit}</span>`));
    }
    assert.match(connected, /<p class="offer-share sr-only"><\/p>/);
    assert.doesNotMatch(warm({...warmContext,catalog:'preview'}), /offer-group-scope|offer-share sr-only/);

    const claudcc = blue({...context({...settings,brand:brands.claudcc}),catalog:'sluice'});
    assert.doesNotMatch(claudcc, /offer-group-scope|offer-group-unit|offer-share sr-only/);
    assert.match(claudcc, /<p class="offer-share"><\/p>/);
  }
});
