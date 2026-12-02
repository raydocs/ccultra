import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchPublicCatalog, models, normalizePublicCatalog, plans, publicCatalogPath } from '../src/assets/catalog.mjs';
import { readOfferReference, resolveOfferReference } from '../src/assets/offer-reference.mjs';

const offers = (models = [], subscriptions = []) => ({ schema_version: 1, models, subscriptions });

function model(model, extra = {}) {
  return {
    model,
    offered: true,
    routable: true,
    availability: 'available',
    client_formats: { api: ['openai-responses'] },
    ...extra,
  };
}

function subscription(code, extra = {}) {
  return {
    code: code.repeat(64),
    name: 'Ultra 独享',
    family: 'ultra',
    currency: 'CNY',
    price_micro: 800_500_000,
    period_days: 30,
    share_denominator: 1,
    open: true,
    status: 'available',
    free_seats: 3,
    ...extra,
  };
}

test('the preview records are editorial, not prices, availability or stock', () => {
  assert.equal(models.length, 8);
  assert.equal(new Set(models.map((model) => model.id)).size, models.length);
  assert.equal(models.find((model) => model.retained).id, 'claude-opus-4-6');
  assert.ok(models.every((model) => !('price' in model) && !('availability' in model) && !('formats' in model)));
  assert.deepEqual(plans, [{ id: 'shared' }, { id: 'dedicated' }]);
});

test('public models follow exact allowlist and client projection, in editorial order', () => {
  const response = normalizePublicCatalog(offers([
    model('gpt-6.2-astra', {
      client_formats: { api: ['openai-responses', 'openai-responses', 'unknown'], claude_code: ['anthropic-messages'] },
      example_format: 'anthropic-messages',
    }),
    model('claude-opus-4-6', {
      client_formats: { api: ['anthropic-messages'] },
      availability: 'temporarily_unavailable',
      example_format: 'anthropic-messages',
    }),
    model('claude-opus-4-5'),
    model('gemini-4-neon', { offered: false }),
    model('gemini-4-carbon', { client_formats: { api: [], web_chat: ['gemini-generatecontent'] }, formats: ['gemini-generatecontent'] }),
    model('gemini-4-argon', { routable: false }),
  ]));

  assert.deepEqual(response.models.map(({ id }) => id), ['claude-opus-4-6', 'gpt-6.2-astra', 'gemini-4-argon']);
  assert.deepEqual(response.models[1].formats, ['openai-responses']);
  assert.equal(response.models[1].exampleFormat, null);
  assert.equal(response.models[0].availability, 'temporarily_unavailable');
  assert.equal(response.models[0].exampleFormat, 'anthropic-messages');
  assert.equal(response.models[2].availability, 'unverified');
});

test('only complete selling prices are shown; explicit zero is distinct from missing', () => {
  const common = { priced: true, list_priced: true, usd_in: 1_000_000, usd_out: 2_000_000 };
  const response = normalizePublicCatalog(offers([
    model('claude-opus-5-5', {
      ...common,
      selling_prices: { usd_in: 0, usd_out: 12_500_000, usd_cache_r: 200_000, long_threshold: 128_000, usd_in_long: 0, usd_out_long: 20_000_000 },
    }),
    model('claude-fable-5-2', common),
    model('claude-opus-4-6', { ...common, selling_prices: { usd_in: 0, usd_out: 12_500_000, long_threshold: 128_000 } }),
  ]));

  const [complete, absent, missingLong] = response.models;
  assert.equal(complete.price.input, 0);
  assert.equal(complete.price.output, 12.5);
  assert.equal(complete.price.cacheRead, 0.2);
  assert.equal(complete.price.cacheWrite, null);
  assert.equal(complete.price.longThreshold, 128_000);
  assert.equal(complete.price.outputLong, 20);
  assert.equal(absent.price, null);
  assert.equal(missingLong.price, null);
});

test('subscriptions use exact backend period and price, with conservative stock states', () => {
  const response = normalizePublicCatalog(offers([], [
    subscription('a', { name: '<svg onload=evil()>', share_denominator: 2 }),
    subscription('b', { open: false }),
    subscription('c', { free_seats: 0 }),
    subscription('d', { family: 'pro', share_denominator: 2 }),
    subscription('e', { family: 'other' }),
    subscription('f', { price_micro: 0 }),
  ]));

  assert.deepEqual(response.subscriptions.map(({ label, kind, state, price, periodDays, freeSeats }) =>
    [label, kind, state, price, periodDays, freeSeats]), [
    ['Ultra', 'shared', 'available', 800.50, 30, 3],
    ['Ultra', 'dedicated', 'not_open', 800.50, 30, 0],
    ['Ultra', 'dedicated', 'sold_out', 800.50, 30, 0],
  ]);
});

test('unclassified sharing tiers published by Sluice are not mistaken for unknown families', () => {
  const {subscriptions} = normalizePublicCatalog(offers([], [
    subscription('1', {family:'',share_denominator:4,price_micro:120_505_000,period_days:45}),
    subscription('2', {family:'other',share_denominator:4}),
  ]));
  assert.deepEqual(subscriptions.map(({family,kind,shareDenominator,price,periodDays})=>[family,kind,shareDenominator,price,periodDays]),
    [['','shared',4,120.505,45]]);
});

test('distinguishes a genuinely empty catalog from an incompatible response', () => {
  assert.deepEqual(normalizePublicCatalog(offers()), { models: [], subscriptions: [] });
  assert.throws(() => normalizePublicCatalog({ schema_version: 2, models: [], subscriptions: [] }), TypeError);
  assert.throws(() => normalizePublicCatalog({ schema_version: 1, models: [] }), TypeError);
});

test('an unreadable raw match cannot masquerade as a missing or replaced quote', () => {
  const exact = subscription('a', {family:'',share_denominator:4,period_days:45});
  const offerReference = readOfferReference(`?tier=legacy-4&days=45&offer=${exact.code}`);
  const replacement = subscription('b', {family:'',share_denominator:4});
  const options = {offerReference};
  const unreadable = {...exact,price_micro:null};
  const data = offers([], [replacement,unreadable]);
  const ordinary = normalizePublicCatalog(data);
  const checked = normalizePublicCatalog(data,options);
  assert.deepEqual(Object.keys(ordinary),['models','subscriptions']);
  assert.deepEqual(checked.subscriptions,ordinary.subscriptions);
  assert.equal(checked.unreadableOfferReference,true);
  assert.deepEqual(normalizePublicCatalog(offers([], [unreadable]),options),
    {models:[],subscriptions:[],unreadableOfferReference:true});
  assert.deepEqual(normalizePublicCatalog(data,{offerReference:{invalid:true}}),ordinary);
  assert.deepEqual(normalizePublicCatalog(offers(),options),{models:[],subscriptions:[]});

  const otherPeriod = normalizePublicCatalog(offers([], [{...unreadable,period_days:30},replacement]),options);
  assert.equal(otherPeriod.unreadableOfferReference,undefined);
  assert.equal(resolveOfferReference(offerReference,otherPeriod.subscriptions).state,'changed');
  const otherType = normalizePublicCatalog(offers([], [{...unreadable,share_denominator:2}]),options);
  assert.equal(otherType.unreadableOfferReference,undefined);
  assert.equal(resolveOfferReference(offerReference,otherType.subscriptions).state,'missing');
  const valid = normalizePublicCatalog(offers([], [unreadable,exact]),options);
  assert.equal(valid.unreadableOfferReference,undefined);
  assert.equal(resolveOfferReference(offerReference,valid.subscriptions).state,'current');
  const conflictingCode = normalizePublicCatalog(offers([], [{...exact,period_days:30},unreadable,replacement]),options);
  assert.equal(conflictingCode.unreadableOfferReference,true);
  assert.deepEqual(conflictingCode.subscriptions,ordinary.subscriptions);
});

test('account quote integrity is opt-in and does not make another catalog request', async (t) => {
  const exact = subscription('a', {price_micro:null});
  const offerReference = readOfferReference(`?tier=ultra-1&days=30&offer=${exact.code}`);
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(offers([], [exact])));
  assert.deepEqual(await fetchPublicCatalog({offerReference}),{models:[],subscriptions:[],unreadableOfferReference:true});
  assert.equal(fetch.mock.callCount(),1);
  assert.deepEqual(await fetchPublicCatalog(),{models:[],subscriptions:[]});
});

test('requests the public catalog without credentials and rejects static fallbacks', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(offers()));
  assert.deepEqual(await fetchPublicCatalog(), { models: [], subscriptions: [] });
  const [path, options] = fetch.mock.calls[0].arguments;
  assert.equal(path, publicCatalogPath);
  assert.equal(options.mode, 'same-origin');
  assert.equal(options.credentials, 'omit');
  assert.equal(options.redirect, 'error');
  assert.ok(options.signal instanceof AbortSignal);

  fetch.mock.mockImplementation(async () => new Response('<h1>Fallback</h1>', { headers: { 'Content-Type': 'text/html' } }));
  await assert.rejects(fetchPublicCatalog(), /content type/);

  fetch.mock.mockImplementation(async () => Response.json({ error: 'catalog unavailable' }, { status: 503 }));
  await assert.rejects(fetchPublicCatalog(), /503/);
});
