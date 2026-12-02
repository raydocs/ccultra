import test from 'node:test';
import assert from 'node:assert/strict';
import { rememberSupportIntent, supportStartPath } from '../src/assets/support-intent.mjs';

const selection = {
  code: 'a09b'.repeat(16),
  label: 'Max 双人共享',
  priceMicro: 68_009_001,
  periodDays: 30,
  source: '/zh-hant/',
};
const timestamp = Date.UTC(2026, 10, 30);

test('support return targets stay on the configured locale app and open consultation', () => {
  for (const [locale, prefix] of [
    ['zh-Hans', '/zh'], ['zh-CN', '/zh'], ['zh-Hant', '/zh-hant'], ['zh-TW', '/zh-hant'],
  ]) {
    const origin = 'https://store.example';
    const path = supportStartPath(locale);
    assert.match(path, /^\/(?!\/)/);
    const start = new URL(path, origin);
    const next = new URL(start.searchParams.get('next'), origin);
    assert.equal(start.origin, origin);
    assert.equal(start.pathname, `${prefix}/app/start`);
    assert.equal(next.origin, origin);
    assert.equal(next.pathname, `${prefix}/app/`);
    assert.deepEqual([...next.searchParams], [['support', '1']]);
  }
  for (const locale of [undefined, 'en', '//other.example', 'zh-hant/../app']) {
    assert.equal(supportStartPath(locale), null);
  }
});

test('stores only the Fells v1 draft fields, keeping CNY millionths exact', () => {
  const entries = new Map();
  const storage = { setItem: (key, value) => entries.set(key, value) };
  assert.equal(rememberSupportIntent(storage, {
    ...selection, email: 'do-not-keep@example.test', password: 'do-not-keep', poolId: 42,
  }, timestamp), true);
  assert.deepEqual([...entries.keys()], ['fells.support.purchase.v1']);
  assert.deepEqual(JSON.parse(entries.get('fells.support.purchase.v1')), {
    source: '/zh-hant/',
    createdAt: timestamp,
    title: 'Max 双人共享',
    product: 'subscription',
    publicCode: selection.code,
    serviceDays: 30,
    months: 1,
    amountMicro: 68_009_001,
  });
});

test('invalid selections cannot replace the current draft', () => {
  let writes = 0;
  const storage = { setItem: () => writes++ };
  for (const invalid of [
    null, { ...selection, code: 'max' }, { ...selection, label: ' ' },
    { ...selection, priceMicro: '68009001' }, { ...selection, priceMicro: 68.5 },
    { ...selection, periodDays: 0 }, { ...selection, source: '//other.example' },
    { ...selection, source: '/\\other.example' }, { ...selection, source: '/?private=query' },
  ]) {
    assert.equal(rememberSupportIntent(storage, invalid, timestamp), false);
  }
  assert.equal(rememberSupportIntent(storage, selection, NaN), false);
  assert.equal(writes, 0);
});

test('missing or blocked storage returns false so the caller can retain the selection', () => {
  assert.equal(rememberSupportIntent(null, selection, timestamp), false);
  const blocked = { setItem() { throw new DOMException('Not allowed', 'SecurityError'); } };
  assert.equal(rememberSupportIntent(blocked, selection, timestamp), false);
});
