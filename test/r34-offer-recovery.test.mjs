import assert from 'node:assert/strict';
import test from 'node:test';
import {availableOfferAlternative} from '../src/assets/offer-reference.mjs';
import {subscriptionOffers} from '../src/subscriptions.mjs';

const active = {code:'a'.repeat(64),kind:'shared',state:'available',priceMicro:145_000_000};
const original = {...active,state:'sold_out'};
const shared = {...active,code:'b'.repeat(64)};
const dedicated = {...active,code:'c'.repeat(64),kind:'dedicated'};

test('a current unavailable quote prefers another priced offer of the same type', () => {
  const exact = {state:'current',offer:original};
  assert.equal(availableOfferAlternative(exact,[original,dedicated,shared]),shared);
  assert.equal(availableOfferAlternative(exact,[original,dedicated]),dedicated);
  assert.equal(availableOfferAlternative({state:'current',offer:{...original,state:'not_open'}},[dedicated]),dedicated);
  assert.equal(availableOfferAlternative(exact,[original,{...shared,priceMicro:0},{...dedicated,state:'sold_out'}]),null);
  assert.equal(availableOfferAlternative(exact,[active]),null);
});

test('pending, stale, invalid and already available quotes do not offer another choice', () => {
  for (const state of ['loading','none','invalid','missing','changed','error']) {
    assert.equal(availableOfferAlternative({state,offer:original},[dedicated]),null);
  }
  assert.equal(availableOfferAlternative({state:'current',offer:active},[dedicated]),null);
  assert.equal(availableOfferAlternative({state:'current',offer:original},[]),null);
});

test('only a quote receipt has an initially hidden recovery anchor', () => {
  const ctx = {t:(text)=>text,fellsSupport:true};
  const receipt = subscriptionOffers(ctx,{quoteSummary:true});
  assert.equal((receipt.match(/data-offer-recovery/g) ?? []).length,1);
  assert.match(receipt,/<a data-offer-jump hidden>查看这档套餐<\/a>\s*<a data-offer-recovery hidden><\/a>/);
  assert.doesNotMatch(receipt.split('<template data-offer-item>')[1],/data-offer-recovery/);
  assert.doesNotMatch(subscriptionOffers(ctx),/data-offer-recovery/);
});
