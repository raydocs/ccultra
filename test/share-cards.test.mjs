import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { brands, context, page } from '../src/layout.mjs';
import { shareCard } from '../src/share-cards.mjs';
import { shareCardPath, shareHeight, shareWidth } from '../src/share-meta.mjs';

test('each site contains two authored and rasterized share cards matching the page language', async () => {
  for (const brand of Object.values(brands)) for (const locale of ['zh-Hans','zh-Hant']) {
    const html = shareCard(brand.key,locale);
    assert.ok(html.includes(`<html lang="${locale}">`));
    assert.ok(html.includes(brand.domain));
    assert.equal((html.match(/<h1>/g) ?? []).length,1);
    const url = new URL(`../src/assets/${shareCardPath(brand,locale)}`,import.meta.url);
    const image = await readFile(url);
    assert.equal(image.toString('hex',0,8),'89504e470d0a1a0a');
    assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[shareWidth,shareHeight]);
  }
});

test('only configured single-site home pages publish localized share metadata', () => {
  const descriptions = new Set();
  for (const brand of Object.values(brands)) for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand,base:'/',assets:'/assets/',locale,route:'home'});
    const html = page({...ctx,shareMetadata:true},'<h1>本地测试</h1>');
    const card = `https://${brand.domain}/assets/${shareCardPath(brand,locale)}`;
    assert.ok(html.includes(`property="og:image" content="${card}"`));
    assert.ok(html.includes(`property="og:url" content="https://${brand.domain}${ctx.href()}"`));
    assert.ok(html.includes(`property="og:locale" content="${locale === 'zh-Hans' ? 'zh_CN' : 'zh_TW'}"`));
    assert.match(html,/property="og:image:alt" content="[^"]+"/);
    assert.match(html,/name="twitter:card" content="summary_large_image"/);
    assert.match(html,/name="robots" content="noindex"/);
    descriptions.add(html.match(/property="og:description" content="([^"]+)"/)?.[1]);
    for (const options of [{...ctx},{...ctx,route:'console',shareMetadata:true},
      {...context({brand,base:`/${brand.key}/`,assets:'/assets/',locale,route:'home'}),shareMetadata:true}]) {
      assert.doesNotMatch(page(options,''),/property="og:(?:image|url)"|summary_large_image/);
    }
  }
  assert.equal(descriptions.size,Object.keys(brands).length * 2);
});
