import assert from 'node:assert/strict';
import test from 'node:test';
import { home as claudcc } from '../src/claudcc.mjs';
import { home as ccultr } from '../src/ccultr.mjs';
import { brands, context } from '../src/layout.mjs';

test('only ClaudCC public prices place the live status, retry and script fallback in one results panel', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const args = {base:'/',assets:'/assets/',locale,route:'home',live:false};
    const blue = context({...args,brand:brands.claudcc});
    const warm = context({...args,brand:brands.ccultr});
    const landing = claudcc({...blue,catalog:'sluice'});
    const panel = landing.match(/<div data-offer-feedback="idle">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(panel);
    assert.match(panel, /role="status" tabindex="-1" data-offer-status/);
    const idle = blue.t('价目未加载。如果一直不显示，请刷新页面。','價格尚未載入。若一直沒有顯示，請重新整理頁面。');
    assert.ok(panel.includes(`data-offer-status>${idle}</p>`));
    assert.ok(panel.includes(`data-offer-retry hidden>${blue.t('重试','重試')}</button>`));
    assert.match(panel, /<noscript><p data-offer-fallback>[^<]+<\/p><\/noscript>/);
    assert.doesNotMatch(claudcc(blue), /data-offer-feedback/);
    const warmLanding = ccultr({...warm,catalog:'sluice'});
    assert.doesNotMatch(warmLanding, /data-offer-feedback/);
    assert.ok(warmLanding.includes(`data-offer-status>${idle}</p>`));
    for (const account of [landing,warmLanding]) assert.doesNotMatch(account,/正在(?:读取|讀取|載入)|aria-busy="true"/);
  }
});
