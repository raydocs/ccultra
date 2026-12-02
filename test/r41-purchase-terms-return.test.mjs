import assert from 'node:assert/strict';
import test from 'node:test';
import { home as warm } from '../src/ccultr.mjs';
import { home as blue } from '../src/claudcc.mjs';
import { brands, context } from '../src/layout.mjs';

test('both public buying notes have a local price return even without JavaScript', () => {
  for (const [site,home,heading,prices] of [
    ['ccultr',warm,'ultr-buyer-terms','plans'],
    ['claudcc',blue,'claudcc-buyer-terms','claudcc-prices'],
  ]) for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands[site],base:'/',locale,route:'home'});
    const connected = home({...ctx,catalog:'sluice'});
    const headingAt = connected.indexOf(`id="${heading}" tabindex="-1"`);
    assert.ok(headingAt > 0);
    const localReturn = [...connected.matchAll(/<a\b[^>]+data-purchase-terms-return[^>]*>/g)];
    assert.equal(localReturn.length,1);
    assert.ok(localReturn[0].index > headingAt);
    assert.match(localReturn[0][0], new RegExp(`href="#${prices}"`));
    assert.ok(connected.includes(`id="${prices}"`));
    for (const type of ['shared','dedicated']) {
      const group = connected.split(`data-offer-group="${type}"`)[1]?.split('</section>')[0];
      assert.match(group,new RegExp(`id="offers-${type}-title" tabindex="-1"`));
      assert.ok(group.includes(`href="#${heading}"`));
    }
    assert.doesNotMatch(home(ctx),/data-purchase-terms-return/);
  }
});

test('CCUltr buying notes separate account use allowance from the excluded API credits',()=>{
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'home'});
    const html = warm({...ctx,catalog:'sluice'});
    assert.ok(html.includes(ctx.t('不转让账号，不提供 API 额度。','不轉讓帳號，不提供 API 額度。')));
    const preflight = html.split('class="ultr-buyer-terms__preflight"')[1]?.match(/<p>([^<]+)<\/p>/)?.[1];
    assert.ok(preflight?.includes(ctx.t('Claude Code 使用额度','Claude Code 使用額度')));
    assert.ok(preflight.includes(ctx.t('设备限制','裝置限制')));
    assert.ok(preflight.includes(ctx.t('从哪天算起','從哪天起算')));
    assert.doesNotMatch(preflight,/\d|API/);
  }
});

test('account buyers can check the official region requirements without JavaScript', () => {
  for (const [site, home] of [['ccultr', warm], ['claudcc', blue]]) {
    for (const locale of ['zh-Hans', 'zh-Hant']) {
      const ctx = context({brand:brands[site], base:'/', locale, route:'home'});
      const html = home({...ctx, catalog:'sluice'});
      const [note, duplicate] = html.match(/<p class="account-region-note">.*?<\/p>/g) ?? [];
      assert.ok(note);
      assert.equal(duplicate, undefined);
      assert.ok(html.indexOf(note) > html.indexOf('data-purchase-terms-return'));
      assert.ok(note.includes(ctx.t('付款前，请确认你所在的地区在', '付款前，請確認你所在的地區列在')));
      assert.match(note, /<a href="https:\/\/www\.anthropic\.com\/legal\/supported-regions" rel="noreferrer">/);
      assert.ok(note.includes(ctx.t('的支持名单', '的支援清單')));
      assert.doesNotMatch(home(ctx), /class="account-region-note"/);
    }
  }
});
