import assert from 'node:assert/strict';
import test from 'node:test';
import { ccultrOrderPreviewTarget, ccultrOrderReturnTarget } from '../src/assets/ccultr-order-reference.mjs';

const home = 'https://ccultr.test/zh-hant/';
const code = 'a'.repeat(64);
const verified = `?tier=max-1&offer=${code}&days=45`;

test('only the currently verified exact reference moves to the sample order route', () => {
  const source = new URL(home + verified + '&plan=dedicated&price=382&session=private#guide');
  assert.equal(ccultrOrderPreviewTarget('console/#orders',source,verified).href,
    `${home}console/?plan=dedicated&tier=max-1&offer=${code}&days=45#orders`);
  for (const stamp of [undefined,verified.replace('45','30'),verified.replace('max-1','max-2'),verified.replace(code,'b'.repeat(64))]) {
    assert.equal(ccultrOrderPreviewTarget('console/#orders',source,stamp).href,
      `${home}console/?plan=dedicated#orders`);
  }
  const duplicate = new URL(home + verified + '&days=45&plan=shared&plan=dedicated#guide');
  assert.equal(ccultrOrderPreviewTarget('console/#orders',duplicate,verified).href,`${home}console/#orders`);
});

test('the connected order preview keeps only the locale authored by its link', () => {
  for (const [locale, other, base] of [
    ['zh-Hans','zh-Hant','https://ccultr.test/'],
    ['zh-Hant','zh-Hans',home],
  ]) {
    const plain = new URL(`${base}?lang=${other}#guide`);
    const exact = new URL(`${base}${verified}&plan=dedicated&lang=${other}&price=382&session=private#guide`);
    const target = `console/?lang=${locale}&step=private#orders`;
    assert.equal(ccultrOrderPreviewTarget(target,plain).href,`${base}console/?lang=${locale}#orders`);
    assert.equal(ccultrOrderPreviewTarget(target,exact,verified).href,
      `${base}console/?lang=${locale}&plan=dedicated&tier=max-1&offer=${code}&days=45#orders`);
    assert.equal(ccultrOrderPreviewTarget(target,exact).href,`${base}console/?lang=${locale}&plan=dedicated#orders`);

    const invalid = new URL(`${base}${verified}&days=45&plan=shared&plan=dedicated&lang=${other}#guide`);
    assert.equal(ccultrOrderPreviewTarget(target,invalid,verified).href,`${base}console/?lang=${locale}#orders`);
    for (const marker of ['en',`${locale}&lang=${other}`]) {
      assert.equal(ccultrOrderPreviewTarget(`console/?lang=${marker}#orders`,plain).href,`${base}console/#orders`);
    }
  }
});

test('the sample order gives control back to the current public quote or the generic picker', () => {
  const exact = new URL(home + 'console/' + verified + '&plan=dedicated&price=382&session=private#orders');
  const returned = ccultrOrderReturnTarget(home + '#plans',exact);
  assert.equal(returned.target.href,`${home}?plan=dedicated&tier=max-1&offer=${code}&days=45#plans`);
  assert.equal(returned.reference,true);
  assert.equal(returned.previewPlan,null);

  const generic = new URL(home + 'console/?plan=shared&offer=unverified#orders');
  const picker = ccultrOrderReturnTarget(home + '#plans',generic);
  assert.equal(picker.target.href,`${home}?plan=shared#ultr-plan-picker`);
  assert.equal(picker.reference,false);
  assert.equal(picker.previewPlan,'shared');

  const invalid = new URL(home + 'console/' + verified + '&offer=duplicate&plan=shared&plan=dedicated#orders');
  assert.equal(ccultrOrderReturnTarget(home + '#plans',invalid),null);
});

test('the order receipt return keeps its link’s language, not unrelated console context', () => {
  for (const [locale, other, base] of [
    ['zh-Hans','zh-Hant','https://ccultr.test/'],
    ['zh-Hant','zh-Hans',home],
  ]) {
    const link = `${base}?lang=${locale}&unknown=ignore#plans`;
    const from = `${base}console/`;
    const generic = ccultrOrderReturnTarget(link,new URL(`${from}?lang=${other}&plan=shared&days=30&unknown=ignore#orders`));
    assert.equal(generic.target.href,`${base}?lang=${locale}&plan=shared#ultr-plan-picker`);
    assert.equal(generic.previewPlan,'shared');
    const exact = ccultrOrderReturnTarget(link,new URL(`${from}${verified}&plan=dedicated&lang=${other}&unknown=ignore#orders`));
    assert.equal(exact.target.href,`${base}?lang=${locale}&plan=dedicated&tier=max-1&offer=${code}&days=45#plans`);
    assert.equal(exact.previewPlan,null);
    const invalid = new URL(`${from}${verified}&days=30&plan=shared&plan=dedicated&lang=${other}#orders`);
    assert.equal(ccultrOrderReturnTarget(link,invalid),null);
  }
});

test('an exact account quote leaves the preview heading neutral while retaining the independent picker', () => {
  for (const page of ['https://ccultr.test/',home]) {
    const mixed = new URL('console/' + verified + '&plan=shared#orders',page);
    const order = ccultrOrderReturnTarget(page + '#plans',mixed);
    assert.equal(order.previewPlan,null);
    assert.equal(order.target.searchParams.get('plan'),'shared');
    assert.equal(order.target.searchParams.get('tier'),'max-1');
    assert.equal(order.target.hash,'#plans');

    mixed.searchParams.append('days','45');
    const invalid = ccultrOrderReturnTarget(page + '#plans',mixed);
    assert.equal(invalid.previewPlan,'shared');
    assert.equal(invalid.target.search,'?plan=shared');
    assert.equal(invalid.target.hash,'#ultr-plan-picker');
  }
});
