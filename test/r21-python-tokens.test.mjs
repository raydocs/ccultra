import assert from 'node:assert/strict';
import test from 'node:test';
import { formatLabels, pythonExample, pythonTokens, requestParameters } from '../src/assets/examples.mjs';

test('Python highlighting preserves the complete source in both locales and labels the wire path', () => {
  const origin = 'https://example.test';
  for (const format of Object.keys(formatLabels)) {
    const model = {id:'model-id',formats:[format]};
    for (const hans of [true,false]) {
      const source = pythonExample(model,origin,hans,format);
      const tokens = pythonTokens(source);
      const {address} = requestParameters(model,origin,format);
      assert.equal(tokens.map(({text})=>text).join(''),source);
      assert.equal(tokens.find(({kind})=>kind === 'host').text,'"example.test"');
      assert.equal(tokens.find(({kind})=>kind === 'route').text,JSON.stringify(new URL(address).pathname));
      assert.ok(tokens.some(({text,kind})=>text === '"CCSO_API_KEY"' && kind === 'variable'));
    }
  }
});

test('Python examples require a selected format and only use HTTP for local fixtures', () => {
  const format = 'openai-responses';
  const model = {id:'model-id',formats:[format]};
  assert.match(pythonExample(model,'https://example.test',true,format),/^from http\.client import HTTPSConnection,/);
  assert.match(pythonExample(model,'http://127.0.0.1:8756',true,format),/^from http\.client import HTTPConnection,/);
  for (const origin of ['http://example.test','http://127.0.0.1.example.test','https://user@example.test','ftp://example.test']) {
    assert.equal(pythonExample(model,origin,true,format),'');
  }
  assert.equal(pythonExample(model,'https://example.test',true,'openai-completions'),'');
  assert.equal(pythonExample(null,'https://example.test',true,format),'');
});
