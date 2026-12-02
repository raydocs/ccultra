import assert from 'node:assert/strict';
import test from 'node:test';
import {consolePage} from '../src/console.mjs';
import {brands, context} from '../src/layout.mjs';

test('CCUltr renders its order milestones and preview scope together without JavaScript', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccultr,base:'/',locale,route:'console',live:false});
    const html = consolePage(ctx);
    const orders = html.match(/<section[^>]+id="orders"[^>]*>([\s\S]*?)<\/section>/)[1];
    assert.doesNotMatch(orders,/<details|\shidden(?:\s|=|>)/);
    assert.ok(orders.includes(ctx.t('这不是订单，不会扣款。','這不是訂單，不會扣款。')));
    const list = orders.match(/<ol role="list">([\s\S]*?)<\/ol>/)[1];
    assert.deepEqual([...list.matchAll(/<li>([^<]+)<\/li>/g)].map((match)=>match[1]), [
      ctx.t('确认报价','確認報價'),
      ctx.t('等待确认付款','等待確認付款'),
      ctx.t('查看开通结果','查看開通結果'),
    ]);
    assert.ok(orders.includes(`data-return-to-plan href="${ctx.localizedHref('home','plans')}"`));
  }
});
