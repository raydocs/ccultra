import assert from 'node:assert/strict';
import test from 'node:test';
import { brands, context, page } from '../src/layout.mjs';

test('account metadata names the Claude Code product and states the usage boundary in both languages', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const brand of [brands.ccultr,brands.claudcc]) {
    const ctx = context({brand,base:'/',assets:'/assets/',locale,route:'home',live:false});
    for (const catalog of ['preview','sluice']) {
      const html = page({...ctx,catalog,shareMetadata:true},'');
      assert.ok(html.includes(`<title>${brand.name} · ${ctx.t('Claude Code 套餐','Claude Code 方案')}</title>`));
      const descriptions = [...html.matchAll(/<meta (?:name="description"|property="og:description") content="([^"]+)"/g)];
      assert.equal(descriptions.length,2);
      for (const [,copy] of descriptions) {
        assert.ok(copy.includes(ctx.t('使用权','使用權')));
        assert.ok(copy.includes(ctx.t('不转让账号','不轉讓帳號')));
      }
    }
  }
});

test('the API preview description does not advertise prices without a public catalog', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home',live:false});
    const description = (catalog) => page({...ctx,catalog},'').match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(description('preview')?.includes(ctx.t('模型目录','模型目錄')));
    assert.ok(description('sluice')?.includes(ctx.t('模型价格','模型價格')));
  }
});
