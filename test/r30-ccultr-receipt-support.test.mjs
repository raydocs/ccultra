import assert from 'node:assert/strict';
import test from 'node:test';
import { home as ccultr } from '../src/ccultr.mjs';
import { home as claudcc } from '../src/claudcc.mjs';
import { brands, context } from '../src/layout.mjs';

test('only an enabled CCUltr catalogue opts its exact receipt into consultation', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    for (const [brand,view] of [['ccultr',ccultr],['claudcc',claudcc]]) {
      for (const fellsSupport of [false,true]) {
        const ctx = context({brand:brands[brand],base:'/',locale,route:'home'});
        const html = view({...ctx,catalog:'sluice',fellsSupport});
        const actions = html.match(/data-offer-receipt-copy>([\s\S]*?)<\/div>/)?.[1];
        assert.ok(actions);
        assert.match(actions, /data-offer-copy disabled/);
        const consultation = /<button type="button"[^>]+data-offer-support hidden/;
        if (brand === 'ccultr' && fellsSupport) assert.match(actions,consultation);
        else assert.doesNotMatch(actions,consultation);
        const row = html.match(/<template data-offer-item>([\s\S]*?)<\/template>/)?.[1];
        assert.ok(row);
        assert.equal(consultation.test(row),fellsSupport);
      }
    }
  }
});
