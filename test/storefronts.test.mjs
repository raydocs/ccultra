import test from 'node:test';
import assert from 'node:assert/strict';
import { brands, context, page } from '../src/layout.mjs';
import { home as ccso } from '../src/ccso.mjs';
import { home as ccultr } from '../src/ccultr.mjs';
import { home as claudcc } from '../src/claudcc.mjs';
import { consolePage } from '../src/console.mjs';
import { models } from '../src/assets/catalog.mjs';
import { exampleLink, exampleSelection, requestExample, requestLines } from '../src/assets/examples.mjs';

const views = { ccso, ccultr, claudcc };
for (const [site, home] of Object.entries(views)) {
  test(`${site}: each Chinese storefront and console has a working language and core flow`, () => {
    for (const locale of ['zh-Hans','zh-Hant']) {
      for (const route of ['home','console']) {
        const ctx = context({brand:brands[site],base:`/${site}/`,assets:'/assets/',locale,route,live:false});
        const html = page(ctx,route === 'home' ? home(ctx) : consolePage(ctx));
        assert.match(html,new RegExp(`<html lang="${locale}"`));
        assert.ok(html.includes(`href="/${site}/${route === 'console' ? 'console/' : ''}"`));
        assert.ok(html.includes(`href="/${site}/zh-hant/${route === 'console' ? 'console/' : ''}"`));
        assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length,1);
        assert.match(html,/class="locales" role="group"/);
        const navGuide = site === 'ccso' ? ctx.t('接入文档','串接文件') :
          site === 'ccultr' ? ctx.t('开通流程','開通流程') : ctx.t('使用说明','使用說明');
        const guideLink = `href="${route === 'home' ? '#guide' : ctx.localizedHref('home','guide')}">${navGuide}</a>`;
        assert.ok(html.includes(guideLink));
        assert.doesNotMatch(html,/recode\.cat|reclaude\.ai|\bdata-mode="live"/i);
        assert.match(html,locale === 'zh-Hans' ? /界面预览，不涉及付款/ : /介面預覽，不涉及付款/);
        if (route === 'home') {
          const moment = site === 'ccso' ? 'cursor-spotlight' : 'word-highlight';
          assert.deepEqual([...html.matchAll(/ data-moment="([^"]+)"/g)].map((m)=>m[1]),[moment]);
          assert.ok(html.includes('/assets/visuals.mjs'));
          assert.doesNotMatch(html,/taste-moments\/|\bmodulepreload\b/);
          assert.equal(html.includes('/assets/api-site.mjs'),site === 'ccso');
          assert.match(html,site === 'ccso' ? /id="models"/ : /id="plans"/);
          assert.match(html,/id="guide"/);
          assert.match(html,/id="faq"/);
          if (site !== 'ccso') {
            assert.match(html,/data-plan="dedicated"/);
            assert.match(html,/data-plan="shared"/);
            assert.doesNotMatch(html,/立即开通|立即開通/);
            const groupName = site === 'ccultr' ? 'ultr-quota' : 'cc-preview';
            const choices = [...html.matchAll(new RegExp(`<input[^>]*name="${groupName}"[^>]*value="([^"]+)"`,'g'))].map((match)=>match[1]);
            assert.deepEqual(choices,site === 'ccultr' ? ['shared','dedicated'] : ['choose','before','after']);
            assert.doesNotMatch(html,/额度只给你用|額度只供你使用|不与他人共用额度|不與他人共用額度|不与其他用户共用账号额度|不與其他使用者共用帳號額度/);
            if (site === 'ccultr') assert.match(html,/<fieldset[^>]+id="ultr-plan-picker"[^>]+tabindex="-1"/);
            if (site === 'claudcc') {
              assert.match(html,/<div[^>]+id="guide" role="group" tabindex="-1" aria-labelledby="claudcc-guide-title"/);
              const plans = html.slice(html.indexOf('id="plans"'),html.indexOf('id="guide"'));
              assert.equal((plans.match(/>Claude Code</g) ?? []).length,1);
              assert.doesNotMatch(plans,/30 天|待确认|待確認/);
            }
          }
        } else assert.doesNotMatch(html,/taste-moments|visuals\.mjs|api-site\.mjs| data-moment=/);
      }
    }
  });
}

test('request examples use the selected model and the matching protocol', () => {
  const endpoint = 'https://ccso.si';
  for (const model of models) {
    const example = requestExample(model,endpoint,false);
    const match = {
      anthropic: [`${endpoint}/v1/messages`,'x-api-key:'],
      openai: [`${endpoint}/v1/responses`,'Authorization: Bearer'],
      google: [`${endpoint}/v1beta/models/${model.id}:generateContent`,'x-goog-api-key:'],
    }[model.vendor];
    assert.ok(example.includes(match[0]) && example.includes(match[1]));
    assert.ok(example.includes(model.id));
    assert.ok(example.includes('$CCSO_API_KEY'));
    assert.equal(requestLines(example).map(({indent,keyword,value})=>indent+keyword+value).join('\n'), example);
    const payload = JSON.parse(example.split("  -d '")[1].slice(0,-1));
    assert.ok(JSON.stringify(payload).includes('用一句話解釋什麼是快取。'));
  }
});

test('each console opens on its own example without an account or a transaction', () => {
  const primaryBySite = {ccso:'usage',ccultr:'plans',claudcc:'orders'};
  const cssBySite = {ccso:'api',ccultr:'ccultr',claudcc:'claudcc'};
  for (const [site, id] of Object.entries(primaryBySite)) for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands[site],base:`/${site}/`,assets:'/assets/',locale,route:'console'});
    const markup = consolePage(ctx);
    const html = page(ctx,markup);
    assert.match(markup,new RegExp(`class="console-preview__panel console-preview__panel--primary" id="${id}" tabindex="-1"`));
    assert.ok(markup.indexOf('console-preview__panel--primary') < markup.indexOf('console-preview__panels'));
    assert.ok(html.includes(`/assets/console-${cssBySite[site]}.css`));
    assert.doesNotMatch(markup,/<form\b|\bdata-plan=|\b(?:req_id|pool_id)=|class="console-preview__welcome"/);
    if (site === 'ccso') {
      assert.match(markup,/data-outcome="completed"/);
      assert.match(markup,/data-outcome="interrupted"/);
    } else {
      assert.match(markup,/data-order-preview-selection/);
      assert.match(markup,locale === 'zh-Hans' ? /这不是订单，不会扣款。/ : /這不是訂單，不會扣款。/);
      if (site === 'ccultr') assert.ok(markup.includes(`data-return-to-plan href="${ctx.localizedHref('home','plans')}"`));
      else assert.doesNotMatch(markup,/data-return-to-plan/);
    }
  }
});

test('hero and guide commands stay readable before activation and never copy an unloaded catalog', () => {
  for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale:'zh-Hans',route:'home'}),catalog};
    const html = ccso(ctx);
    for (const id of ['hero-request-command','guide-request-command']) {
      const copy = html.match(new RegExp(`<button[^>]+command="--copy"[^>]+commandfor="${id}"[^>]*>`));
      assert.ok(copy);
      assert.match(copy[0],/\bdisabled>/);
      const code = html.match(new RegExp(`<code id="${id}"[^>]*>([\\s\\S]*?)</code>`));
      assert.ok(code);
      if (catalog === 'sluice') assert.doesNotMatch(code[1], /\$CCSO_API_KEY|\/v1\/messages/);
      else assert.match(code[1], /\/v1\/messages[\s\S]*\$CCSO_API_KEY[\s\S]*messages/);
    }
  }
});

test('first-call help is keyless and response examples wait for a defined protocol', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale,route:'home'}),catalog};
    const html = ccso(ctx);
    const setup = html.match(/<button[^>]+commandfor="guide-setup-command"[^>]*>/)?.[0];
    assert.ok(setup);
    assert.match(setup,/\bdisabled>/);
    const [requirement] = html.match(/<p\b[^>]* id="guide-key-requirement">[^]*?<\/p>/) ?? [];
    assert.match(requirement, locale === 'zh-Hans' ? /能调用所选模型.*预览页不能创建密钥/ : /可呼叫所選模型.*預覽頁無法建立金鑰/);
    assert.ok(html.indexOf(requirement) < html.indexOf('<details class="api-setup">'));
    assert.match(html, /commandfor="guide-request-command" aria-describedby="guide-key-requirement"/);
    assert.match(html,/<code id="guide-setup-command">[^<]*IFS= read -rs CCSO_API_KEY/);
    const fields = [...html.matchAll(/<input[^>]*>/g)].map(([field])=>field);
    assert.ok(fields.every((field)=>!field.includes('CCSO_API_KEY')));
    const response = html.match(/<details class="api-response" data-example-response[^>]*>/)?.[0];
    assert.equal(response?.includes(' hidden'),catalog === 'sluice');
  }
});

test('Base URL, model ID and full request address have separate copy targets and wait for the connected catalog', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale,route:'home'}),catalog};
    const html = ccso(ctx);
    const [,attributes,panel] = html.match(/<details class="api-parameters"([^>]*)>([\s\S]*?)<\/details>/);
    assert.equal(attributes.includes(' hidden'),catalog === 'sluice');
    assert.doesNotMatch(panel,/\$CCSO_API_KEY|<input\b/);
    const [sdkRow] = panel.match(/<div class="api-parameters__sdk"[^>]+>/);
    assert.equal(sdkRow.includes(' hidden'),catalog === 'sluice');
    assert.match(panel,/<span lang="en">Base URL<\/span>/);
    assert.match(panel,/<span[^>]+data-sdk-note hidden>/);
    for (const [id,value] of [['guide-sdk-base',`https://${brands.ccso.domain}`],['guide-request-address',`https://${brands.ccso.domain}/v1/messages`],['guide-model-id',models[0].id]]) {
      const [,code] = panel.match(new RegExp(`<code id="${id}"[^>]*>([^<]*)</code>`));
      const [button] = panel.match(new RegExp(`<button[^>]+command="--copy"[^>]+commandfor="${id}"[^>]*>`));
      assert.equal(code,catalog === 'sluice' ? '' : value);
      assert.match(button,/\bdisabled>/);
    }
  }
});

test('the default model directory omits unavailable pricing while the connected view keeps it', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale,route:'home'});
    const preview = page(ctx,ccso(ctx));
    assert.match(preview,/<table class="api-table api-table--preview"/);
    assert.doesNotMatch(preview,/ data-model-(?:input|output|state)/);
    assert.equal([...preview.matchAll(/data-model-id=/g)].length,models.length);
    assert.deepEqual([...preview.matchAll(/data-vendor="([a-z]+)" data-family-start>/g)].map(([,vendor])=>vendor),
      [...new Set(models.map(({vendor})=>vendor))]);
    assert.equal([...preview.matchAll(/class="model-edition"/g)].length,models.filter(({retained})=>retained).length);
    const connected = {...ctx,catalog:'sluice'};
    const feed = page(connected,ccso(connected));
    assert.doesNotMatch(feed,/api-table--preview/);
    assert.doesNotMatch(feed,/data-family-start>/);
    for (const cell of ['input','output','state']) {
      assert.equal([...feed.matchAll(new RegExp(` data-model-${cell}(?=[ >])`,'g'))].length,models.length);
    }
  }
});

test('the model comparison starts empty and only enhances a connected directory', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale,route:'home'});
    assert.doesNotMatch(ccso(ctx),/data-api-compare/);
    const connected = ccso({...ctx,catalog:'sluice'});
    const [,panel] = connected.match(/<details class="api-compare"[^>]+ hidden>([\s\S]*?)<\/details>/);
    assert.match(panel,/<table[^>]+data-compare-table hidden>/);
    for (const i of [0,1]) {
      assert.ok(panel.includes(`<label for="api-compare-choice-${i}">`));
      assert.ok(panel.includes(`id="api-compare-choice-${i}" data-compare-model disabled><option value="">`));
      assert.ok(panel.includes(`id="api-compare-column-${i}" data-compare-value="name"></th>`));
      for (const row of ['input','output','state','formats','long','example']) {
        assert.ok(panel.includes(`headers="api-compare-row-${row} api-compare-column-${i}"`));
      }
    }
  }
});

test('model directory recovery controls follow the filters without exposing an empty table', () => {
  const ctx = context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale:'zh-Hans',route:'home'});
  for (const catalog of ['preview','sluice']) {
    const html = ccso({...ctx,catalog});
    const note = html.indexOf('role="status" data-catalog-note');
    const reset = html.indexOf('data-model-reset hidden');
    const table = html.indexOf('data-model-table');
    assert.ok(html.indexOf('data-model-search') < note && note < reset && reset < table);
    assert.equal((html.match(/role="status" data-catalog-note/g) ?? []).length,1);
    assert.equal(html.startsWith('data-model-table hidden',table),catalog === 'sluice');
    assert.equal((html.match(/data-catalog-retry hidden/g) ?? []).length,catalog === 'sluice' ? 2 : 0);
  }
});

test('example links round-trip the selected model and protocol, and do not include credentials', () => {
  const gpt = {...models.find(({vendor})=>vendor === 'openai'), formats:['openai-responses','openai-completions']};
  const directory = [models[0],gpt];
  const url = new URL(exampleLink('/ccso/zh-hant/',gpt.id,'openai-completions'),'https://example.test');
  assert.equal(url.pathname,'/ccso/zh-hant/');
  assert.equal(url.hash,'#guide-title');
  assert.deepEqual([...url.searchParams.keys()],['model','format']);
  assert.deepEqual(exampleSelection(url.search,directory),{model:gpt,format:'openai-completions',issue:null});

  url.searchParams.set('format','gemini-generatecontent');
  assert.deepEqual(exampleSelection(url.search,directory),{model:gpt,format:'openai-responses',issue:'format'});
  assert.deepEqual(exampleSelection(url.search,[models[0]]),{model:undefined,issue:'model'});
  assert.deepEqual(exampleSelection('',directory),{model:models[0],format:'anthropic-messages',issue:null});

  const html = ccso(context({brand:brands.ccso,base:'/ccso/',assets:'/assets/',locale:'zh-Hant',route:'home'}));
  for (const model of models) {
    const link = exampleLink('/ccso/zh-hant/',model.id);
    assert.ok(html.includes(`href="${link}" data-example="${model.id}"`));
  }
});

test('the optional account catalog loads only on storefronts and has no sample offers or checkout', () => {
  for (const site of ['ccultr','claudcc']) for (const locale of ['zh-Hans','zh-Hant']) {
    const base = context({brand:brands[site],base:'/',assets:'/assets/',locale,route:'home'});
    const ctx = {...base,catalog:'sluice'};
    const html = page(ctx,views[site](ctx));
    assert.match(html,/<section\b[^>]*\bid="plans"[\s\S]*data-subscription-offers/);
    assert.match(html,/role="status"[^>]+data-offer-status/);
    assert.match(html,/data-offer-retry hidden/);
    assert.doesNotMatch(html,/data-plan=|\baction=|立即购买|立即購買/);
    assert.match(html,/data-offer-copy/);
    assert.doesNotMatch(html,/data-offer-support/);
    assert.doesNotMatch(html.match(/<h1[^>]*>[\s\S]*?<\/h1>/)[0],/月套餐|月付方案/);
    assert.match(html,/data-offer-reference-quote hidden>/);
    assert.match(html,/data-offer-quote-amount><\/strong>/);
    assert.equal((html.match(/data-offer-alternative hidden/g) ?? []).length,2);
    assert.doesNotMatch(html,/确认可以使用|確認可以使用/);
    if (site === 'ccultr') assert.match(html,/id="ultr-buyer-terms" tabindex="-1"/);
    else {
      const plans = html.slice(html.indexOf('id="plans"'),html.indexOf('id="guide"'));
      const terms = locale === 'zh-Hant' ? /使用權，帳號不轉讓[\s\S]*API 額度<\/dt><dd>不包含/ :
        /使用权，账号不转让[\s\S]*API 额度<\/dt><dd>不包含/;
      assert.match(plans,terms);
      assert.ok(plans.indexOf('data-subscription-offers') < plans.indexOf('id="claudcc-buyer-terms"'));
      assert.match(plans,/<a class="claudcc-public-pricing__terms-link" href="#claudcc-buyer-terms">/);
      assert.match(plans,/<a class="claudcc-plan-terms__guide" href="#claudcc-local-check-title">/);
      assert.match(html,/<div[^>]+id="guide" role="group" tabindex="-1" aria-labelledby="claudcc-guide-title"/);
      assert.doesNotMatch(views[site](base),/claudcc-plan-terms__guide/);
    }
    for (const kind of ['shared','dedicated']) {
      const id = `offers-${kind}-title`;
      const headingId = `offers-${kind}-heading`;
      assert.ok(html.includes(`href="#${id}"`));
      const group = html.match(new RegExp(`<section[^>]+aria-labelledby="${headingId}"[^>]+data-offer-group="${kind}" data-offer-group-state="idle">([\\s\\S]*?)<\\/section>`))?.[1];
      assert.ok(group);
      const heading = group.split('<div class="offer-group-links">')[0];
      assert.match(heading,new RegExp(`<div class="offer-group-head" id="${id}" tabindex="-1" data-offer-anchor role="group" aria-labelledby="${headingId}">`));
      assert.match(heading,new RegExp(`<h3 id="${headingId}">`));
    }
    const withSupport = {...ctx,fellsSupport:true};
    const consultation = page(withSupport,views[site](withSupport));
    assert.match(consultation,/data-offer-support-mode="fells"/);
    assert.match(consultation,/data-offer-support hidden/);
    assert.equal(/确认可以使用|確認可以使用/.test(consultation),site === 'claudcc');
    assert.ok(html.includes('/assets/subscriptions.mjs'));
    assert.doesNotMatch(html,/id="plan-dialog"/);
    assert.doesNotMatch(page(base,views[site](base)),/data-subscription-offers|assets\/subscriptions.mjs/);
    const consoleCtx = {...ctx,route:'console'};
    assert.doesNotMatch(page(consoleCtx,consolePage(consoleCtx)),/data-subscription-offers|assets\/subscriptions.mjs/);
  }
});
