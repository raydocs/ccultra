import test from 'node:test';
import assert from 'node:assert/strict';
import { brands, context } from '../src/layout.mjs';
import { consolePage } from '../src/console.mjs';
import { home } from '../src/claudcc.mjs';

test('ClaudCC console help links to the installation guide in the same language', () => {
  for (const base of ['/', '/claudcc/']) for (const locale of ['zh-Hans', 'zh-Hant']) {
    const options = {brand:brands.claudcc,base,assets:'/assets/',locale};
    const preview = consolePage(context({...options,route:'console'}));
    const help = preview.match(/<section[^>]+id="help"[^>]*>[\s\S]*?<\/section>/)?.[0];
    const guidePath = `${base}${locale === 'zh-Hant' ? 'zh-hant/' : ''}?lang=${locale}#guide`;
    assert.ok(help?.includes(`href="${guidePath}"`));
    const landing = home(context({...options,route:'home'}));
    assert.match(landing, /<div[^>]+id="guide" role="group" tabindex="-1" aria-labelledby="claudcc-guide-title"/);
    assert.match(landing, /<aside class="claudcc-guide__readiness"/);
  }
});

test('ClaudCC console states both use arrangements and their common boundary at a glance',()=>{
  for (const base of ['/', '/claudcc/']) for (const locale of ['zh-Hans', 'zh-Hant']) {
    const ctx = context({brand:brands.claudcc,base,assets:'/assets/',locale,route:'console'});
    const preview = consolePage(ctx);
    const plans = preview.match(/<section[^>]+id="plans"[^>]*>[\s\S]*?<\/section>/)?.[0];
    const arrangements = plans?.match(/<dl class="claudcc-console-plans">([\s\S]*?)<\/dl>/)?.[1];
    assert.ok(arrangements);
    assert.deepEqual([...arrangements.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(([,name,use])=>[name,use]),[
      [ctx.t('独享','獨享'),ctx.t('单人使用','單人使用')],
      ['共享',ctx.t('多人共用同一个账号的额度','多人共用同一個帳號的額度')],
    ]);
    assert.ok(plans.includes(ctx.t('只提供使用权，不转让账号，也不含 API 额度','只提供使用權，不轉讓帳號，也不含 API 額度')));
    assert.ok(plans.includes(`href="${ctx.href('home')}?lang=${locale}#plans">${ctx.t('查看套餐说明','查看方案說明')}`));
    assert.doesNotMatch(plans,/<form\b|data-plan=|\/app\//);
  }
});
