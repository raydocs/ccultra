import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalOfferLanding, offerLanguageLink, offerLink, readOfferReference, resolveOfferReference, retainOfferReference } from '../src/assets/offer-reference.mjs';

const original = {family:'max',shareDenominator:2,code:'a'.repeat(64),periodDays:30,state:'available'};
const refreshed = {...original,code:'b'.repeat(64)};
const other = {family:'ultra',shareDenominator:2,code:'d'.repeat(64),periodDays:30,state:'available'};

test('a share link strips other queries and preserves the exact public terms reference across languages', () => {
  const href = offerLink('https://ex.test/?apiKey=not-part-of-sharing#faq',original);
  const source = new URL(href);
  assert.equal(source.hash,'#plans');
  assert.deepEqual([...source.searchParams.keys()],['tier','offer','days']);
  const target = new URL('https://ex.test/zh-hant/#plans');
  retainOfferReference(source,target);
  assert.equal(target.search,source.search);
  assert.deepEqual(readOfferReference(target.search),{tier:'max-2',code:original.code,days:30});
});

test('a changed price fingerprint or period directs to current terms without impersonating the old quote', () => {
  const ref = readOfferReference(new URL(offerLink('https://ex.test/',original)).search);
  const sold = {...original,state:'sold_out'};
  const newPeriod = {...original,periodDays:45};
  assert.deepEqual(resolveOfferReference(ref,[other,sold]),{state:'current',offer:sold});
  assert.deepEqual(resolveOfferReference(ref,[other,refreshed]),{state:'changed',offer:refreshed});
  assert.deepEqual(resolveOfferReference(ref,[other,newPeriod]),{state:'changed',offer:newPeriod});
  assert.deepEqual(resolveOfferReference(ref,[other]),{state:'missing'});
});

test('native locale targets carry only the public reference and use a static landing for legacy fragments', () => {
  const source = new URL(offerLink('https://ex.test/',original));
  const target = new URL('https://ex.test/zh-hant/?localeTracking=discard#faq');
  const expected = source.search;
  source.searchParams.set('tracking','discard');
  source.hash = `offer-${original.code}`;
  const link = offerLanguageLink(source,target);
  assert.equal(link.pathname,target.pathname);
  assert.equal(link.search,expected);
  assert.equal(link.hash,'#plans');
  assert.equal(target.search,'?localeTracking=discard');
  source.hash = 'guide';
  assert.equal(offerLanguageLink(source,target).hash,'#guide');
  assert.equal(offerLanguageLink(source,new URL('https://other.test/zh-hant/')),null);
  source.searchParams.append('days','30');
  assert.equal(offerLanguageLink(source,target),null);
  source.search = '?tracking=discard';
  assert.equal(offerLanguageLink(source,target),null);
});

test('incoming public quote row fragments recover to a static price section without selecting a substitute', () => {
  const source = new URL(offerLink('https://ex.test/zh-hant/',original));
  const canonical = source.href;
  assert.equal(canonicalOfferLanding(source),null);
  for (const code of [original.code,refreshed.code]) {
    source.hash = `offer-${code}`;
    assert.equal(canonicalOfferLanding(source).href,canonical);
  }
  source.searchParams.append('days','30');
  assert.equal(canonicalOfferLanding(source),null);
  source.search = '';
  assert.equal(canonicalOfferLanding(source),null);
});

test('partial, duplicated or unrecognized links do not quietly select a tier', () => {
  assert.equal(readOfferReference('?other=1'),null);
  assert.deepEqual(resolveOfferReference(readOfferReference('?offer=not-an-offer'),[original]),{state:'invalid'});
  const source = new URL(offerLink('https://ex.test/',original));
  source.searchParams.append('days','30');
  const target = new URL('https://ex.test/zh-hant/#plans');
  retainOfferReference(source,target);
  assert.equal(target.search,'');
  assert.deepEqual(readOfferReference(source.search),{invalid:true});
});
