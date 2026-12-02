import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';
import { formatLabels, responseExample } from '../src/assets/examples.mjs';

test('connected workbench does not render a response or route before the catalog is known', () => {
  for (const locale of ['zh-Hans','zh-Hant']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    const connected = home({...ctx,catalog:'sluice'}).split('</section>')[0];
    assert.match(connected,/<code[^>]+data-hero-route hidden>/);
    assert.match(connected,/<div[^>]+data-hero-response hidden>/);
    assert.match(connected,/<blockquote data-hero-response-text><\/blockquote>/);
    assert.match(connected,/<pre[^>]* inert><code id="hero-request-command" data-hero-code><\/code>/);

    const preview = home(ctx).split('</section>')[0];
    assert.match(preview,/<span data-hero-request-path>\/v1\/messages<\/span>/);
    assert.match(preview,/<code data-hero-response-path lang="en">content\[0\]\.text<\/code>/);
    assert.ok(preview.includes(ctx.t('返回示例','回應範例')));
    assert.ok(preview.includes(responseExample('anthropic-messages',locale === 'zh-Hans').text));
  }
});

test('hero setup places model and interface before the copy action in DOM order',()=>{
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'});
    const hero = home({...ctx,catalog}).split('</section>')[0];
    assert.match(hero,/<select\b[^>]*data-hero-model[\s\S]*<select\b[^>]*data-hero-format-select[\s\S]*<button\b[^>]*commandfor="hero-request-command"[\s\S]*<pre\b[^>]*tabindex="0"[^>]*><code id="hero-request-command"/);
    assert.doesNotMatch(hero,/tabindex="[1-9]/);
  }
});

test('the hero excerpt is the same localized text described by the wire sample', () => {
  for (const format of Object.keys(formatLabels)) for (const hans of [true,false]) {
    const {text,textPath,body} = responseExample(format,hans);
    assert.equal(text,textPath.match(/\w+/g).reduce((node,key)=>node[key],body));
    assert.ok(text.includes(hans ? '缓存' : '快取'));
  }
});
