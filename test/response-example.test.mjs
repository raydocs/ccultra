import assert from 'node:assert/strict';
import test from 'node:test';
import { formatLabels, responseExample } from '../src/assets/examples.mjs';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

const wireTextPaths = {
  'anthropic-messages':'content[0].text',
  'openai-responses':'output[0].content[0].text',
  'openai-completions':'choices[0].message.content',
  'gemini-generatecontent':'candidates[0].content.parts[0].text',
};

test('each supported protocol shows a localized reply at its raw JSON text path', () => {
  assert.deepEqual(Object.keys(wireTextPaths).sort(),Object.keys(formatLabels).sort());
  for (const [format,path] of Object.entries(wireTextPaths)) {
    for (const hans of [true,false]) {
      const {textPath,body} = responseExample(format,hans);
      assert.equal(textPath,path);
      const wire = JSON.parse(JSON.stringify(body));
      const text = textPath.match(/[\w]+/g).reduce((value,key)=>value[key],wire);
      assert.match(text,hans ? /缓存/ : /快取/);
      for (const field of ['id','usage','usageMetadata','status','output_text']) {
        assert.ok(!Object.hasOwn(wire,field));
      }
    }
  }
});

test('text blocks use their actual protocol types, and unrecognized formats have no excerpt', () => {
  assert.equal(responseExample('anthropic-messages',true).body.content[0].type,'text');
  const message = responseExample('openai-responses',true).body.output[0];
  assert.equal(message.type,'message');
  assert.equal(message.content[0].type,'output_text');
  for (const format of [null,undefined,'unknown','__proto__']) {
    assert.equal(responseExample(format,true),null);
  }
});

test('raw Responses guidance is localized, beside the example path, and hidden without a verified selection', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog};
    const panel = home(ctx).match(/<details[^>]+data-example-response[^>]*>[\s\S]*?<\/details>/)?.[0];
    assert.ok(panel);
    assert.match(panel,/data-response-path[^>]*>[^<]*<\/code><\/p>\s*<p[^>]+data-response-raw-note hidden>[\s\S]*?<\/p>\s*<pre\b/);
    assert.match(panel,/output<\/code>.*message<\/code>.*content<\/code>.*output_text<\/code>.*text<\/code>/);
    assert.match(panel,locale === 'zh-Hans' ? /不要写死数组下标/ : /不要寫死陣列索引/);
  }
});
