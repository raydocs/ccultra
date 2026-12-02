import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/claudcc.mjs';
import { consolePage } from '../src/console.mjs';
import { brands, context } from '../src/layout.mjs';

test('ClaudCC links the waiting stage to an order example without treating public offers as selected plans', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const config = {brand:brands.claudcc,base:'/claudcc/',assets:'/assets/',locale,live:false};
    const landing = context({...config,route:'home'});
    const console = context({...config,route:'console'});
    const preview = home(landing);
    const connected = home({...landing,catalog:'sluice'});
    const setupLabel = landing.t('查看开通后的设置','查看開通後的設定');
    const stageLink = `href="${landing.href('console')}?step=before&amp;lang=${locale}#orders">${landing.t('预览订单页','預覽訂單頁')}</a>`;
    assert.ok(preview.includes(stageLink));
    assert.ok(connected.includes(stageLink));
    for (const landingPage of [preview, connected, home({...landing,catalog:'sluice',fellsSupport:true})]) {
      const after = landingPage.split('id="cc-panel-after"')[1]?.split('</fieldset>')[0];
      assert.ok(after?.includes(`href="#claudcc-guide-opened">${setupLabel}</a>`));
    }
    for (const landingPage of [preview,connected]) {
      const faqs = [...landingPage.matchAll(/<details name="claudcc-faq">([\s\S]*?)<\/details>/g)].map(([,answer])=>answer);
      const linked = faqs.filter((answer)=>answer.includes(stageLink));
      assert.equal(linked.length,1);
      assert.ok(linked[0].includes(landing.t('下单后多久能用？','下單後多久能用？')));
    }
    assert.match(preview, /button[^>]*data-plan="shared"/);
    assert.match(preview, /button[^>]*data-plan="dedicated"/);
    assert.doesNotMatch(connected, /button[^>]*data-plan=/);

    const orders = consolePage(console).split('<section',2)[1];
    assert.ok(orders.includes(`data-claudcc-order-return href="${console.href('home','plans')}" hidden`));
    assert.ok(orders.includes(`href="${console.href('home')}?lang=${locale}#claudcc-guide-opened">${setupLabel}</a>`));
    assert.ok(orders.includes(console.t('这不是订单，不会扣款。','這不是訂單，不會扣款。')));
    assert.equal((orders.match(/data-claudcc-opening-stage/g) ?? []).length,1);
    assert.match(orders,/data-claudcc-opening-stage>\s*<span[^>]*>02<\/span>/);
  }
});
