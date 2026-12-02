import assert from 'node:assert/strict';
import test from 'node:test';
import {home} from '../src/claudcc.mjs';
import {brands,context} from '../src/layout.mjs';

test('ClaudCC routes API shoppers from the no-API answer only when a catalog is configured',()=>{
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.claudcc,base:'/',assets:'/assets/',locale,route:'home',live:false});
    const path = locale === 'zh-Hant' ? '/ccso/zh-hant/' : '/ccso/';
    const destination = `${path}?lang=${locale}#models`;
    assert.doesNotMatch(home(ctx),/data-api-catalog-link/);
    const page = home({...ctx,apiCatalogHref:destination});
    assert.equal(page.match(/data-api-catalog-link/g)?.length,1);
    const answer = page.split('<details name="claudcc-faq">')[1].split('</details>')[0];
    const label = ctx.t('查看 CCSO 模型目录','查看 CCSO 模型目錄');
    assert.ok(answer.includes('<p>不包含。'));
    assert.ok(answer.includes(`href="${destination}" rel="noreferrer" data-api-catalog-link><span>${label}</span>`));
    assert.doesNotMatch(answer,/\btarget=/);
    assert.match(home({...ctx,apiCatalogHref:destination.replace(path,'/ccso&catalog/')}),/href="\/ccso&amp;catalog\//);
  }
});
