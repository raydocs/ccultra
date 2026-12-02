import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccultr.mjs';
import { brands, context } from '../src/layout.mjs';

test('the preview explains time-limited use without promising a monthly term', () => {
  for (const [locale,term] of [['zh-Hans','有效期内可用 Claude Code'],['zh-Hant','有效期間內可使用 Claude Code']]) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'home'});
    const preview = home({...ctx,catalog:'preview'});
    const connected = home({...ctx,catalog:'sluice'});
    const title = (page)=>page.match(/<h1 id="ultr-title">[^]*?<\/h1>/)?.[0];
    assert.ok(title(preview));
    assert.equal(title(preview),title(connected));
    assert.doesNotMatch(preview,/月套餐|月付方案|按月/);
    const terms = preview.match(/class="ultr-comparison-notes">([^]*?)<\/dl>/)?.[1];
    assert.ok(terms?.includes(term));
  }
});

test('the FAQ states the published payment and API boundaries without guessing checkout or setup', () => {
  for (const [locale,notice,scope] of [
    ['zh-Hans','本页未列出续费和退款规则，付款前请先确认。','不能用来调用模型 API'],
    ['zh-Hant','本頁未列出續訂與退款規則，付款前請先確認。','不能用來呼叫模型 API'],
  ]) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'home'});
    for (const [catalog,fellsSupport] of [['preview',false],['sluice',false],['sluice',true]]) {
      const html = home({...ctx,catalog,fellsSupport});
      const faq = html.match(/<section id="faq"[^>]+>([\s\S]*?)<\/section>/)?.[1];
      assert.ok(faq?.includes(notice));
      assert.ok(faq.includes(scope));
      assert.doesNotMatch(faq,/订单确认页|訂單確認頁|不提供 API (?:Key|金鑰)/);
    }
  }
});
