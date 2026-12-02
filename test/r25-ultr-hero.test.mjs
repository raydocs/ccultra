import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccultr.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCUltr puts the API limit with either radio choice and labels the actual next action', () => {
  for (const locale of ['zh-Hans', 'zh-Hant']) {
    const ctx = context({brand:brands.ccultr,base:'/',assets:'/assets/',locale,route:'home'});
    const preview = home(ctx).split('</fieldset>')[0];
    const connected = home({...ctx,catalog:'sluice'}).split('</fieldset>')[0];
    for (const [kind,hans,hant] of [['shared','共享说明','共享說明'],['dedicated','独享说明','獨享說明']]) {
      for (const view of [preview, connected]) {
        assert.match(view,new RegExp(`aria-describedby="ultr-description-${kind} ultr-scope-${kind}"`));
        const fact = locale === 'zh-Hant' ? '不含 API 額度。' : '不含 API 额度。';
        const scope = view.match(new RegExp(`<p id="ultr-scope-${kind}"[^>]*>([^<]+)</p>`))?.[1];
        assert.ok(scope?.includes(fact));
      }
      assert.match(preview,new RegExp(`<button[^>]*data-plan="${kind}">${locale === 'zh-Hant' ? hant : hans}</button>`));
      assert.match(connected,new RegExp(`<a[^>]*href="#offers-${kind}-title"`));
    }
  }
});
