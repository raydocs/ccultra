import assert from 'node:assert/strict';
import test from 'node:test';
import {consolePage} from '../src/console.mjs';
import {brands, context} from '../src/layout.mjs';

test('ClaudCC order preview uses the actual configured channel, without implying a real order', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.claudcc,base:'/',locale,route:'console',live:false});
    const ordinary = consolePage(ctx);
    assert.ok(ordinary.includes(ctx.t('在订单里查看是否已开通。','在訂單中查看是否已開通。')));
    assert.doesNotMatch(ordinary,/客服|工单|工單|到账|入帳|验收|驗收/);
    const connected = consolePage({...ctx,fellsSupport:true});
    assert.ok(connected.includes(ctx.t('客服开通示例','客服開通範例')));
    assert.match(connected,/客服工[单單]/);
    for (const html of [ordinary, connected]) {
      assert.ok(html.includes(ctx.t('这不是订单，不会扣款。','這不是訂單，不會扣款。')));
      assert.ok(html.includes(`class="button button--quiet claudcc-order-progress__guide" href="${ctx.href('home')}?lang=${locale}#claudcc-guide-opened">${ctx.t('查看开通后的设置','查看開通後的設定')}</a>`));
      assert.match(html,/data-claudcc-order-return[^>]* hidden/);
    }
  }
});
