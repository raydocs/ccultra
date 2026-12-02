import assert from 'node:assert/strict';
import test from 'node:test';
import { consolePage } from '../src/console.mjs';
import { home as ccultrHome } from '../src/ccultr.mjs';
import { home as claudccHome } from '../src/claudcc.mjs';
import { brands, context, page } from '../src/layout.mjs';

test('each console pane has a native link to its focusable, named section navigation', () => {
  for (const brand of Object.values(brands)) {
    for (const locale of ['zh-Hans','zh-Hant']) {
      const ctx = context({brand,base:'/',assets:'/assets/',locale,route:'console'});
      const html = consolePage(ctx);
      const nav = html.match(/<nav id="console-sections"[^>]*tabindex="-1"[^>]*aria-label="[^"]+">([^]*?)<\/nav>/)?.[1];
      assert.ok(nav);
      const items = [...nav.matchAll(/href="#([\w-]+)"/g)].map(([,id])=>id);
      const panels = [...html.matchAll(/<section class="console-preview__panel[^>]*id="([\w-]+)"[^>]*>[\s\S]*?<header[^>]*>([\s\S]*?)<\/header>/g)];
      assert.deepEqual(panels.map(([,id])=>id),items);
      const label = locale === 'zh-Hant' ? '返回項目' : '返回栏目';
      for (const [,,heading] of panels) {
        assert.match(heading,new RegExp(`<a[^>]+href="#console-sections">${label}</a>`));
      }
    }
  }
});

test('common storefront and console navigation carries only the current page language',()=>{
  for (const brand of Object.values(brands)) for (const locale of ['zh-Hans','zh-Hant']) {
    const options = {brand,base:`/${brand.key}/`,assets:'/assets/',locale,live:false};
    const home = context({...options,route:'home'});
    const console = context({...options,route:'console'});
    const prefix = `/${brand.key}/${locale === 'zh-Hant' ? 'zh-hant/' : ''}`;
    const homeHref = `${prefix}?lang=${locale}`;
    const consoleHref = `${prefix}console/?lang=${locale}`;
    const storefront = page(home,'');
    assert.ok(storefront.includes(`class="button button--header head-console" href="${consoleHref}"`));
    assert.ok(storefront.includes(`<a href="${consoleHref}">${home.t('控制台预览','控制台預覽')}</a>`));
    assert.ok(storefront.includes('<a href="#guide">'));
    assert.ok(page({...home,live:true},'').includes('class="button button--header head-console" href="/app/"'));
    const preview = page(console,consolePage(console));
    assert.ok(preview.includes(`href="${homeHref}" class="console-preview__back"`));
    assert.ok(preview.includes(`class="wordmark" href="${homeHref}"`));
    assert.ok(preview.includes(`href="${homeHref}#guide"`));
  }
});

test('account device previews link to buying terms only when available in the storefront',()=>{
  for (const [brand,home,target] of [
    [brands.ccultr,ccultrHome,'ultr-buyer-terms'],
    [brands.claudcc,claudccHome,'claudcc-buyer-terms'],
  ]) for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand,base:`/${brand.key}/`,assets:'/assets/',locale,route:'console'});
    for (const homeCatalog of ['preview','sluice']) {
      const html = consolePage({...ctx,homeCatalog});
      const devices = html.match(/<section\b[^>]*id="devices"[^>]*>([\s\S]*?)<\/section>/)?.[1];
      const connected = homeCatalog === 'sluice';
      assert.ok(devices.includes(ctx.t('付款前先确认套餐有没有设备限制。','付款前先確認方案有沒有裝置限制。')));
      assert.equal(devices.includes(`href="${ctx.href('home')}?lang=${locale}#${target}"`),connected);
      const anchors = [...home({...ctx,route:'home',catalog:homeCatalog}).matchAll(new RegExp(`\\bid="${target}"`,'g'))];
      assert.equal(anchors.length,Number(connected),`${brand.key} ${locale}, ${homeCatalog}`);
      assert.doesNotMatch(devices,/<form\b|<button\b|\/app\//);
    }
  }
});

test('an interrupted API example links to billing explanations without asserting a charge',()=>{
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'console'});
    const html = consolePage(ctx);
    const records = [...html.matchAll(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/g)].map(([,record])=>record);
    const interrupted = records.find((record)=>record.includes('data-outcome="interrupted"'));
    const completed = records.find((record)=>record.includes('data-outcome="completed"'));
    assert.ok(interrupted.includes(ctx.t('扣费未确认','扣費尚未確認')));
    assert.ok(interrupted.includes(`<a class="console-api-log__billing-link" href="#billing">${ctx.t('查看扣费说明','查看扣費說明')}</a>`));
    assert.doesNotMatch(completed,/href="#billing"/);
    assert.match(html,/<section\b[^>]*id="billing" tabindex="-1" aria-labelledby="console-billing-title"/);
  }
});
