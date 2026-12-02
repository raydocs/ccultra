import assert from 'node:assert/strict';
import test from 'node:test';
import { requestExample, requestParameters, requestTokens } from '../src/assets/examples.mjs';
import { models } from '../src/assets/catalog.mjs';

test('request highlighting preserves every byte of the command in each language and protocol', () => {
  const endpoint = 'https://ccso.si';
  const cases = [
    ['claude-opus-5-5','anthropic-messages','x-api-key'],
    ['gpt-6.2-astra','openai-responses','Authorization'],
    ['gpt-6.2-astra','openai-completions','Authorization'],
    ['gemini-4-argon','gemini-generatecontent','x-goog-api-key'],
  ];
  for (const [id,format,header] of cases) for (const hans of [true,false]) {
    const model = {...models.find((entry)=>entry.id===id),formats:[format]};
    const example = requestExample(model,endpoint,hans,format);
    const tokens = requestTokens(example);
    assert.equal(tokens.map(({text})=>text).join(''),example);
    assert.deepEqual(tokens.find(({kind})=>kind==='host'),{kind:'host',text:endpoint});
    assert.equal(tokens.find(({kind})=>kind==='route').text, new URL(requestParameters(model,endpoint,format).address).pathname);
    assert.ok(tokens.some(({kind,text})=>kind==='field'&&text===header));
    assert.ok(tokens.some(({kind,text})=>kind==='variable'&&text==='$CCSO_API_KEY'));
  }
});

test('body labels and string literals remain distinct without color and loading stays plain', () => {
  const key = '"text"';
  const value = JSON.stringify('含引号 "role" 和数字 512');
  const input = `curl "https://ccso.si/v1/messages"\n  -d '{\n    ${key}: ${value}\n  }'`;
  const tokens = requestTokens(input);
  assert.equal(tokens.map(({text})=>text).join(''),input);
  assert.ok(tokens.some((entry)=>entry.kind==='field'&&entry.text===key));
  assert.ok(tokens.some((entry)=>entry.kind==='string'&&entry.text===value));
  assert.ok(!tokens.some((entry)=>entry.kind==='literal'));
  const loading = '正在读取模型目录…';
  assert.deepEqual(requestTokens(loading),[{text:loading,kind:''}]);
});
