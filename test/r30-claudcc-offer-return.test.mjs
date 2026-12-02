import assert from 'node:assert/strict';
import test from 'node:test';
import {home as claudcc} from '../src/claudcc.mjs';
import {home as ccultr} from '../src/ccultr.mjs';
import {brands, context} from '../src/layout.mjs';

test('ClaudCC exact return slots are hidden until a real row is known and leave ordinary routes alone', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const args = {base:'/',assets:'/assets/',locale,route:'home',live:false};
    const blue = context({...args,brand:brands.claudcc});
    const warm = context({...args,brand:brands.ccultr});
    const page = claudcc({...blue,catalog:'sluice'});
    const label = blue.t('返回这档套餐','回到這個方案');
    const slots = [...page.matchAll(new RegExp(`<a class="claudcc-offer-return" data-claudcc-offer-return hidden>${label}</a>`,'g'))];
    assert.equal(slots.length,2);
    const quoteLabel = blue.t('公开价与期限','公開價格與期限');
    assert.ok(page.includes(`<p class="claudcc-plan-terms__quote" data-claudcc-terms-quote hidden><b class="claudcc-plan-terms__quote-name"></b><span>${quoteLabel}</span><strong></strong></p>`));
    const preflight = page.split('class="claudcc-guide__readiness"')[1].split('</aside>')[0];
    assert.ok(preflight.includes(slots[0][0]));
    assert.ok(preflight.includes(`data-claudcc-preflight-return href="#claudcc-prices">${blue.t('查看公开价目','查看公開價格')}</a>`));
    assert.match(page,/<ol class="claudcc-guide__checks" role="list" aria-labelledby="claudcc-guide-opened">/);
    assert.match(page,/<a class="offer-buyer-terms" href="#claudcc-buyer-terms" data-offer-buyer-terms hidden>/);
    assert.doesNotMatch(claudcc(blue),/data-claudcc-offer-return|data-claudcc-preflight-return|data-claudcc-terms-quote|data-offer-buyer-terms/);
    assert.doesNotMatch(ccultr({...warm,catalog:'sluice'}),/data-claudcc-offer-return|data-claudcc-preflight-return|data-claudcc-terms-quote|data-offer-buyer-terms/);
  }
});
