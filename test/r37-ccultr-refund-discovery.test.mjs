import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccultr.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCUltr links buying terms to the visible refund notice without adding a second return action', () => {
  for (const [locale,topic,explanation,termsReturn,back,compare] of [
    ['zh-Hans','续费和退款','查看续费和退款说明','返回价目表','回到价目表','比较套餐'],
    ['zh-Hant','續訂與退款','查看續訂與退款說明','回到價格表','回到價格表','比較方案'],
  ]) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'home'});
    for (const catalog of ['sluice','preview']) {
      const html = home({...ctx,catalog});
      const faq = html.match(/<section id="faq"[^>]+>([\s\S]*?)<\/section>/)?.[1];
      const terms = html.match(/<div class="ultr-buyer-terms"[^>]*>([\s\S]*?)<\/dl>/)?.[1];
      assert.ok(faq);
      assert.ok(faq.split('<details')[0].includes(`<h3>${topic}</h3>`));
      assert.equal(faq.match(/<details class="ultr-question">/g)?.length,3);
      assert.equal(faq.match(/href="#plans"/g)?.length,1);
      if (catalog === 'sluice') {
        assert.ok(faq.includes(`href="#plans" data-ccultr-policy-return>${back}</a>`));
        const toNote = terms?.indexOf(`<a href="#faq" data-ccultr-policy-link>${explanation}</a>`) ?? -1;
        const toPrices = terms?.indexOf(`href="#plans" data-purchase-terms-return>${termsReturn}</a>`) ?? -1;
        assert.ok(toNote >= 0 && toNote < toPrices);
      } else {
        assert.ok(faq.includes(`href="#plans">${compare}</a>`));
        assert.doesNotMatch(faq,/data-ccultr-policy-return/);
        assert.equal(terms,undefined);
      }
    }
  }
});
