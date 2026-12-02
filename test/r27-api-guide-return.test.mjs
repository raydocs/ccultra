import assert from 'node:assert/strict';
import test from 'node:test';
import { guideReturnUrl } from '../src/assets/api-console.mjs';
import { models } from '../src/assets/catalog.mjs';
import { formatLabels } from '../src/assets/examples.mjs';
import { home } from '../src/ccso.mjs';
import { consolePage } from '../src/console.mjs';
import { brands, context, page } from '../src/layout.mjs';

const origin = 'https://ccso.si';
const modelIds = models.map(({id})=>id);
const formats = Object.keys(formatLabels);
const selection = 'model=gpt-6.2-astra&format=openai-completions';

test('CCSO console returns only the public example selection along its existing localized home link', () => {
  for (const base of ['/','/ccso/']) for (const localePath of ['','zh-hant/']) {
    const home = base+localePath;
    const current = `${origin}${home}console/?${selection}&sample=python&foreign=ignored#keys`;
    const url = guideReturnUrl(current,`${home}#guide`,modelIds,formats);
    assert.equal(url.href,`${origin}${home}?${selection}&sample=python#guide-title`);
  }
  const curl = guideReturnUrl(`${origin}/console/?${selection}#keys`,'/#guide',modelIds,formats);
  assert.equal(curl.href,`${origin}/?${selection}#guide-title`);
});

test('missing, unknown or ambiguous example choices use the ordinary guide link', () => {
  const invalid = ['', 'model=gpt-6.2-astra', 'format=openai-completions', 'model=unknown&format=openai-completions',
    'model=gpt-6.2-astra&format=unknown', `${selection}&model=gpt-6.2-sol`, `${selection}&format=openai-responses`,
    `${selection}&sample=other`, `${selection}&sample=python&sample=python`];
  for (const query of invalid) assert.equal(guideReturnUrl(`${origin}/console/?${query}#keys`,'/#guide',modelIds,formats),null);
  assert.equal(guideReturnUrl(`${origin}/console/?${selection}`,'https://outside.example/#guide',modelIds,formats),null);
});

test('the Key preview round trip preserves only a matching explicit language marker', () => {
  for (const [locale, path] of [['zh-Hans','/'],['zh-Hant','/zh-hant/']]) {
    const back = (query, actual = locale)=>guideReturnUrl(`${origin}${path}console/?${query}#keys`,`${path}#guide`,modelIds,formats,actual);
    const chosen = back(`${selection}&sample=python&lang=${locale}&foreign=ignored`);
    assert.equal(chosen.href,`${origin}${path}?${selection}&sample=python&lang=${locale}#guide-title`);
    const unmatched = locale === 'zh-Hans' ? 'zh-Hant' : 'zh-Hans';
    for (const marker of [`lang=${unmatched}`,'lang=unknown',`lang=${locale}&lang=${locale}`,'lang=']) {
      assert.equal(back(`${selection}&${marker}`).href,`${origin}${path}?${selection}#guide-title`);
    }
    assert.equal(back(`${selection}&lang=de`, 'de').href,`${origin}${path}?${selection}#guide-title`);
    assert.equal(back(`model=unknown&lang=${locale}&foreign=ignored`).href,`${origin}${path}?lang=${locale}#guide`);
  }
});

test('both directions are native locale links before the API-console initializer runs', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const homeCtx = context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale,route:'home'});
    const consoleCtx = context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale,route:'console'});
    const localePath = `/ccso/${locale === 'zh-Hant' ? 'zh-hant/' : ''}`;
    assert.ok(home(homeCtx).includes(`href="${localePath}console/#keys" data-api-key-preview`));
    const consoleHtml = page(consoleCtx,consolePage(consoleCtx));
    assert.ok(consoleHtml.includes(`href="${localePath}#guide" data-api-guide-return`));
    assert.match(consoleHtml,/type="module" src="\/assets\/api-console\.mjs"/);
    assert.doesNotMatch(page(homeCtx,home(homeCtx)),/src="\/assets\/api-console\.mjs"/);
  }
  const accountCtx = context({brand:brands.ccultr,base:'/ccultr/',assets:'/assets/',locale:'zh-Hans',route:'console'});
  assert.doesNotMatch(page(accountCtx,consolePage(accountCtx)),/api-console\.mjs|data-api-guide-return/);
});
