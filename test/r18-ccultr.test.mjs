import test from 'node:test';
import assert from 'node:assert/strict';
import { brands, context } from '../src/layout.mjs';
import { home } from '../src/ccultr.mjs';

test('the CCUltr connected guide keeps a native localized order preview link and visible picker target', () => {
  for (const [locale,path] of [['zh-Hans','/'],['zh-Hant','/zh-hant/']]) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'home'});
    const connected = home({...ctx,catalog:'sluice'});
    const preview = home({...ctx,catalog:'preview'});
    assert.ok(connected.includes(`data-ccultr-order-preview href="${path}console/?lang=${locale}#orders"`));
    assert.match(connected,/<fieldset id="ultr-plan-picker"[^>]*tabindex="-1"/);
    assert.doesNotMatch(preview,/data-ccultr-order-preview/);
    assert.ok(preview.includes(`class="button button--quiet ultr-guide__action" href="${path}console/#orders"`));
  }
});
