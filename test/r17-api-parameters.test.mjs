import assert from 'node:assert/strict';
import test from 'node:test';
import { requestExample, requestParameters } from '../src/assets/examples.mjs';

const origin = 'http://127.0.0.1:8763';

test('API parameters expose the complete selected request URL and exact wire model ID', () => {
  const rows = [
    ['claude-opus-5-5','anthropic-messages','/v1/messages',false],
    ['gpt-6.2-astra','openai-responses','/v1/responses',false],
    ['gpt-6.2-astra','openai-completions','/v1/chat/completions',false],
    ['gemini-4-argon','gemini-generatecontent','/v1beta/models/gemini-4-argon:generateContent',true],
  ];
  for (const [modelId,format,path,modelInAddress] of rows) {
    const model = {id:modelId,formats:[format]};
    const parameters = requestParameters(model,origin,format);
    assert.deepEqual(parameters,{address:origin+path,modelId,modelInAddress});
    const snippet = requestExample(model,origin,true,format);
    assert.equal(snippet.split('"')[1],parameters.address);
    const body = JSON.parse(snippet.split("  -d '")[1].slice(0,-1));
    assert.equal(body.model,modelInAddress ? undefined : modelId);
  }
});

test('only expose selected formats the model advertises; URI encoding does not change the ID', () => {
  const model = {id:'gemini name/a',vendor:'google',formats:['gemini-generatecontent','openai-responses']};
  const native = requestParameters(model,origin,'gemini-generatecontent');
  assert.equal(new URL(native.address).pathname,'/v1beta/models/gemini%20name%2Fa:generateContent');
  assert.equal(native.modelId,model.id);
  assert.equal(requestParameters(model,origin,'openai-responses').modelInAddress,false);
  assert.equal(requestParameters(model,origin,'openai-completions'),null);
  assert.equal(requestParameters(model,origin,undefined),null);
  assert.equal(requestParameters(undefined,origin,'openai-responses'),null);
  assert.equal(requestParameters({formats:model.formats},origin,'openai-responses'),null);
  assert.equal(requestParameters(model,undefined,'openai-responses'),null);
});
