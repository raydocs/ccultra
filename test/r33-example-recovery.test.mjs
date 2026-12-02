import assert from 'node:assert/strict';
import test from 'node:test';
import { models } from '../src/assets/catalog.mjs';
import { exampleSelection, recoveryFormatIntent, requestParameters } from '../src/assets/examples.mjs';

const model = 'gpt-6.2-astra';
const format = 'openai-completions';
const stale = new URLSearchParams({model,format,sample:'python'});
const compatible = {id:'gpt-6.2-sol',formats:['openai-responses',format],exampleFormat:'openai-responses'};
const incompatible = {id:'claude-fable-5-2',formats:['anthropic-messages'],exampleFormat:'anthropic-messages'};
const listings = [compatible,incompatible];

function replace(target) {
  const query = new URLSearchParams(stale);
  query.set('model',target.id);
  query.set('format',recoveryFormatIntent(stale,models));
  return exampleSelection(query,listings);
}

test('a removed model stays unselected until a user deliberately chooses a compatible replacement', () => {
  assert.deepEqual(exampleSelection(stale,listings),{model:undefined,issue:'model'});
  const choice = replace(compatible);
  assert.equal(choice.model,compatible);
  assert.equal(choice.format,format);
  assert.equal(choice.issue,null);
  assert.match(requestParameters(choice.model,'http://127.0.0.1',choice.format).address,/\/v1\/chat\/completions$/);
});

test('an incompatible replacement still uses its advertised default and reports the format change', () => {
  const choice = replace(incompatible);
  assert.equal(choice.model,incompatible);
  assert.equal(choice.format,'anthropic-messages');
  assert.equal(choice.issue,'format');
});

test('unknown or ambiguous query values cannot seed a recovery preference', () => {
  for (const search of ['',`format=${format}`,`model=${model}`,`model=${model}&format=`,
    `model=unknown&format=${format}`,`model=${model}&format=toString`, `model=${model}&format=%00`,
    `model=${model}&model=${model}&format=${format}`, `model=${model}&format=${format}&format=${format}`]) {
    assert.equal(recoveryFormatIntent(new URLSearchParams(search),models),null);
  }
  assert.equal(recoveryFormatIntent(stale,models),format);
});
