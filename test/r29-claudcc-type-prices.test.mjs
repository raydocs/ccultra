import assert from 'node:assert/strict';
import test from 'node:test';
import {home} from '../src/claudcc.mjs';
import {brands, context} from '../src/layout.mjs';

test('ClaudCC links each public account type to the focus group containing its heading and actions', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.claudcc,base:'/',locale,route:'home'});
    const html = home({...ctx,catalog:'sluice'});
    const hero = html.slice(0,html.indexOf('</section>'));
    const walkthrough = html.match(/<section class="claudcc-walkthrough-section"[\s\S]*?<\/section>/)?.[0];
    assert.ok(walkthrough);
    for (const kind of ['shared','dedicated']) {
      const id = `offers-${kind}-title`;
      assert.ok(walkthrough.includes(`href="#${id}"`));
      const section = html.split(`data-offer-group="${kind}"`)[1]?.split('</section>')[0];
      const heading = `offers-${kind}-heading`;
      const label = kind === 'shared' ? ctx.t('共享','共享') : ctx.t('独享','獨享');
      assert.ok(section.includes(`<div class="offer-group-head" id="${id}" tabindex="-1" data-offer-anchor role="group" aria-labelledby="${heading}">`));
      assert.ok(section.includes(`<h3 id="${heading}">${label}</h3>`));
      assert.ok(section.includes(`<p class="offer-group-currency">${ctx.t('以人民币计','以人民幣計')}</p>`));
      assert.ok(section.includes('href="#claudcc-buyer-terms"'));
      assert.match(section,/data-offer-group-state="idle"/);
      assert.ok(section.includes(ctx.t('价目未加载。','價格尚未載入。')));
    }
    const primary = hero.match(/<a\b[^>]*class="[^"]*\bbutton--primary\b[^"]*"[^>]*href="#claudcc-prices"[^>]*>([^<]*)/);
    assert.equal(primary?.[1].trim(),ctx.t('查看套餐价格','查看方案價格'));
    assert.ok(primary.index < hero.indexOf('class="claudcc-handoff"'));
    assert.ok(html.indexOf(walkthrough) > html.indexOf('id="claudcc-prices"'));
    assert.match(html,/<div class="claudcc-plan-terms" id="claudcc-buyer-terms" tabindex="-1" role="group" aria-labelledby="claudcc-buyer-terms-title" data-landing-target>\s*<h3 id="claudcc-buyer-terms-title">/);
    assert.doesNotMatch(html,/#ultr-buyer-terms/);
    assert.doesNotMatch(home(ctx),/href="#offers-(shared|dedicated)-title"/);
  }
});
