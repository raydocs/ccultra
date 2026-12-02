import assert from 'node:assert/strict';
import test from 'node:test';
import { models, modelSearchMatcher } from '../src/assets/catalog.mjs';

const search = (query)=>models.filter(modelSearchMatcher(query)).map(({id})=>id);

test('directory search accepts input-method and separator variants without changing canonical IDs',()=>{
  for (const query of ['gpt-6.2-astra','GPT 6.2 Astra','ＧＰＴ－６．２ Astra','GPT‑6.2 Astra']) {
    assert.deepEqual(search(query),['gpt-6.2-astra']);
  }
  assert.deepEqual(search('claude-opus-5-5'),['claude-opus-5-5']);
  assert.deepEqual(search('Opus5.5'),['claude-opus-5-5']);
  assert.deepEqual(search('Gemini 4—Neon'),['gemini-4-neon']);
  assert.deepEqual(search('GPT 62 Astra'),[]);
  assert.deepEqual(search('GPT 6.20'),[]);
});

test('leading ChatGPT is an OpenAI-only family search, not a substring rewrite',()=>{
  assert.deepEqual(search('ChatGPT 6.2 Astra'),['gpt-6.2-astra']);
  assert.deepEqual(search('ＣｈａｔＧＰＴ６．２ Sol'),['gpt-6.2-sol']);
  assert.deepEqual(search('ChatGPT'),['gpt-6.2-astra','gpt-6.2-sol']);
  for (const query of ['SuperChatGPT 6.2 Astra','ChatGPTX 6.2 Astra','ChatGPT Gemini']) {
    assert.deepEqual(search(query),[]);
  }
});

test('whitespace shows the directory, but punctuation and unrelated queries do not broaden results',()=>{
  assert.deepEqual(search(' \t　'),models.map(({id})=>id));
  for (const query of ['— -　','.','不存在的型号','Astra Gemini']) {
    assert.deepEqual(search(query),[]);
  }
});
