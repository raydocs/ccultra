import assert from 'node:assert/strict';
import test from 'node:test';
import {home} from '../src/claudcc.mjs';
import {brands, context} from '../src/layout.mjs';

test('ClaudCC explains use rights and shows the example order and launch before the step selector', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = context({brand:brands.claudcc,base:'/',locale,route:'home'});
    const body = home({...ctx,catalog});
    const hero = body.slice(0,body.indexOf('</section>'));
    const lead = hero.match(/<p class="hero__lead">([\s\S]*?)<\/p>/)?.[1].replace(/<[^>]*>/g,'');
    assert.ok(lead?.includes(ctx.t('套餐有效期内的使用权','方案有效期間內的使用權')));
    assert.ok(lead.includes(ctx.t('不转让账号，也不含 API 额度。','不轉讓帳號，也不含 API 額度。')));
    assert.ok(hero.includes(ctx.t('开通示例','開通範例')));
    assert.ok(hero.includes(ctx.t('等待开通','等候開通')));
    assert.ok(hero.includes(`href="${ctx.href('console')}?step=before&amp;lang=${locale}#orders"`));
    assert.match(hero, /<code lang="en">claude<\/code>/);
    assert.match(hero, /href="#claudcc-guide-opened"/);
    assert.doesNotMatch(hero, /name="cc-preview"/);
    const stages = [...body.matchAll(/<input\b[^>]+name="cc-preview"[^>]+value="([^"]+)"/g)];
    assert.deepEqual(stages.map(([,stage])=>stage),['choose','before','after']);
    assert.ok(stages[0].index > body.indexOf('id="walkthrough"'));
    assert.ok(body.includes(ctx.t('本页未列出续费和退款规则，付款前请先确认。', '本頁未列出續訂與退款規則，付款前請先確認。')));
  }
});
