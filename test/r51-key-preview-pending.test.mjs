import assert from 'node:assert/strict';
import test from 'node:test';
import { models } from '../src/assets/catalog.mjs';
import { pendingKeyPreviewSearch } from '../src/assets/examples.mjs';

const selection = 'model=gpt-6.2-astra&format=openai-completions';
const pending = (query)=>pendingKeyPreviewSearch(new URLSearchParams(query),models)?.toString() ?? null;

test('only the explicit model, format, and optional known sample survive a pending Key-preview trip',()=>{
  assert.equal(pending(selection),selection);
  assert.equal(pending(`${selection}&sample=python&key=opaque&quote=opaque&lang=zh-Hans`),`${selection}&sample=python`);
});

test('unknown, missing, and ambiguous choices do not become a pending Key-preview selection',()=>{
  for (const query of ['', 'model=gpt-6.2-astra', 'model=unknown&format=openai-completions',
    'model=gpt-6.2-astra&format=unrecognized', `${selection}&model=gpt-6.2-astra`, `${selection}&format=openai-completions`,
    `${selection}&sample=python&sample=python`, `${selection}&sample=curl`]) {
    assert.equal(pending(query),null);
  }
});
