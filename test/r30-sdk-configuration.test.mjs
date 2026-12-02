import assert from 'node:assert/strict';
import test from 'node:test';
import { requestParameters, sdkConfiguration, sdkLabels } from '../src/assets/examples.mjs';

test('SDK base URLs compose the same four requests as the full HTTP examples', () => {
  const origin = 'https://ccso.si';
  const cases = [
    ['gpt-6.2-astra','openai-responses','openai','/v1','/responses'],
    ['gpt-6.2-astra','openai-completions','openai','/v1','/chat/completions'],
    ['claude-fable-5-2','anthropic-messages','anthropic','','/v1/messages'],
    ['gemini-4-neon','gemini-generatecontent','google-genai','','/models/gemini-4-neon:generateContent','v1beta'],
  ];
  for (const [id,format,sdk,basePath,resource,version] of cases) {
    const model = {id,formats:[format]};
    const setting = sdkConfiguration(model,origin,format);
    assert.deepEqual(setting,{sdk,baseUrl:origin+basePath,...(version ? {version} : {})});
    assert.ok(sdkLabels[sdk]);
    const composed = setting.baseUrl + (setting.version ? `/${setting.version}` : '') + resource;
    assert.equal(composed,requestParameters(model,origin,format).address);
  }
});

test('SDK choice follows the selected advertised protocol, not the model vendor', () => {
  const example = {id:'claude-fable-5-2',vendor:'anthropic',formats:['anthropic-messages','openai-responses']};
  assert.equal(sdkConfiguration(example,'https://ccso.si','openai-responses').sdk,'openai');
  assert.equal(sdkConfiguration(example,'https://ccso.si','openai-completions'),null);
  assert.equal(sdkConfiguration(example,'https://ccso.si',undefined),null);
  assert.equal(sdkConfiguration(undefined,'https://ccso.si','openai-responses'),null);
  assert.equal(sdkConfiguration({id:example.id,formats:['unpublished']},'https://ccso.si','unpublished'),null);
});

test('SDK configuration accepts only a clean HTTPS origin or HTTP loopback for fixtures', () => {
  const format = 'openai-responses';
  const model = {id:'gpt-6.2-sol',formats:[format]};
  for (const endpoint of ['https://ccso.si:8443','http://127.0.0.1:8756','http://localhost:8756','http://[::1]:8756']) {
    assert.equal(sdkConfiguration(model,endpoint,format).baseUrl,`${endpoint}/v1`);
  }
  for (const endpoint of ['http://ccso.si','https://person@example.test','https://ccso.si/v1',
    'https://ccso.si/?q=test','https://ccso.si/#guide','file:///ccso','invalid','']) {
    assert.equal(sdkConfiguration(model,endpoint,format),null);
  }
});
