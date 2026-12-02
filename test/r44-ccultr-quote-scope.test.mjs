import assert from 'node:assert/strict';
import test from 'node:test';
import { home as warm } from '../src/ccultr.mjs';
import { home as blue } from '../src/claudcc.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCUltr discloses the use right within the hidden-until-verified quote before its actions', () => {
  for (const [locale,label,limit] of [
    ['zh-Hans','使用权','不转让账号，不含 API 额度。'],
    ['zh-Hant','使用權','不轉讓帳號，不含 API 額度。'],
  ]) {
    const settings = {base:'/',locale,route:'home'};
    const ctx = context({...settings,brand:brands.ccultr});
    const connected = warm({...ctx,catalog:'sluice'});
    const quote = connected.match(/data-offer-reference-quote hidden>[\s\S]*?(?=data-offer-receipt-copy)/)?.[0];
    assert.ok(quote?.includes(`<span lang="en">Claude Code</span> ${label}`));
    assert.ok(quote.includes(`<span>${limit}</span>`));
    assert.equal(connected.match(/offer-reference__scope/g)?.length,1);
    assert.doesNotMatch(warm(ctx),/offer-reference__scope/);
    assert.doesNotMatch(blue({...context({...settings,brand:brands.claudcc}),catalog:'sluice'}),/offer-reference__scope/);
  }
});

test('CCUltr names the currency within the receipt, not just above the ledger', () => {
  for (const [locale,warmLabel,blueLabel] of [
    ['zh-Hans','当前公开价（人民币）','当前公开价'],
    ['zh-Hant','目前公開價格（人民幣）','目前的公開價格'],
  ]) {
    const settings = {base:'/',locale,route:'home'};
    for (const [brand,render,label] of [
      [brands.ccultr,warm,warmLabel],
      [brands.claudcc,blue,blueLabel],
    ]) {
      const connected = render({...context({...settings,brand}),catalog:'sluice'});
      const price = connected.match(/<div class="offer-reference__amount">\s*<p class="offer-reference__meta">([\s\S]*?)<\/p>/);
      assert.equal(price?.[1].replace(/<[^>]*>/g,''),label,brand.key);
      assert.equal(price?.[1].includes('class="offer-reference__currency"'),brand.key==='ccultr');
    }
  }
});

test('the verified CCUltr receipt can reach the existing buying notes without replacing its quote actions', () => {
  for (const [locale,label] of [['zh-Hans','购买须知'], ['zh-Hant','購買須知']]) {
    const settings = {base:'/',locale,route:'home'};
    const ctx = context({...settings,brand:brands.ccultr});
    const connected = warm({...ctx,catalog:'sluice',fellsSupport:true});
    const quoteStart = connected.indexOf('data-offer-reference-quote hidden>');
    const quoteEnd = connected.indexOf('<a data-offer-jump',quoteStart);
    const receipt = connected.slice(quoteStart,quoteEnd);
    assert.ok(quoteStart >= 0 && quoteEnd > quoteStart);
    assert.match(receipt,/data-offer-copy disabled/);
    assert.match(receipt,/data-offer-support hidden/);
    assert.ok(receipt.includes(`<a class="offer-reference__terms-link" href="#ultr-buyer-terms">${label}</a>`));
    assert.match(connected,/<div class="ultr-buyer-terms" id="ultr-buyer-terms" tabindex="-1" role="group" aria-labelledby="ultr-buyer-terms-heading">\s*<h3 id="ultr-buyer-terms-heading">/);
    assert.doesNotMatch(warm(ctx),/offer-reference__terms-link/);
    assert.doesNotMatch(blue({...context({...settings,brand:brands.claudcc}),catalog:'sluice'}),/offer-reference__terms-link/);
  }
});
