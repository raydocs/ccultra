import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccultr.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCUltr publishes the offer directory before the linked buying terms, only in connected mode', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'home'});
    const connected = home({...ctx,catalog:'sluice'});
    const plans = connected.indexOf('<section id="plans"');
    const directory = connected.indexOf('data-subscription-offers');
    const terms = connected.indexOf('id="ultr-buyer-terms" tabindex="-1"');
    assert.ok(plans >= 0 && plans < directory && directory < terms && terms < connected.indexOf('<section id="guide"'));
    const groups = [...connected.slice(directory,terms).matchAll(/<section\b[^>]*data-offer-group="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
    assert.deepEqual(groups.map(([,kind])=>kind),['dedicated','shared']);
    for (const [,kind,markup] of groups) {
      assert.equal(markup.match(/href="#ultr-buyer-terms"/g)?.length,1,kind);
    }

    const preview = home({...ctx,catalog:'preview'});
    assert.match(preview,/<table class="ultr-comparison">/);
    assert.doesNotMatch(preview,/data-subscription-offers|id="ultr-buyer-terms"/);
  }
});
