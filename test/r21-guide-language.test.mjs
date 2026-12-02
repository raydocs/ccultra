import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { exampleLanguage, exampleLink } from '../src/assets/examples.mjs';
import { brands, context } from '../src/layout.mjs';

test('the guide offers two code languages without changing the hero or putting a key in the page', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog};
    const html = home(ctx);
    const [,guide] = html.split('id="guide"');
    assert.doesNotMatch(html.slice(0,html.indexOf('id="guide"')),/data-example-sample|data-example-python-run/);
    assert.match(guide,/<fieldset class="api-sample-picker">[\s\S]*?value="curl" data-example-sample checked disabled[\s\S]*?value="python" data-example-sample disabled/);
    assert.match(guide,/<div class="api-python-run" data-example-python-run hidden>/);
    assert.match(guide,/export CCSO_API_KEY\npython3 ccso_example\.py/);
    const [run] = guide.match(/<div class="api-python-run"[\s\S]*?<\/div>/);
    assert.doesNotMatch(run,/<input|name="CCSO_API_KEY"|\$CCSO_API_KEY=/);
  }
});

test('a Python share link restores only a known sample language, without changing the interface value', () => {
  const host = 'https://ccso.si';
  const python = new URL(exampleLink(host+'/zh-hant/','gpt-6.2-astra','openai-completions','python'));
  assert.deepEqual([...python.searchParams],[['model','gpt-6.2-astra'],['format','openai-completions'],['sample','python']]);
  assert.equal(python.hash,'#guide-title');
  assert.equal(exampleLanguage(python.search),'python');
  const fallback = new URL(exampleLink(host+'/','gpt-6.2-astra','openai-completions','not-a-language'));
  assert.equal(fallback.searchParams.has('sample'),false);
  for (const query of ['', '?lang=zh-Hant', '?sample=curl', '?sample=python&sample=python', '?sample=unknown']) {
    assert.equal(exampleLanguage(query),'curl');
  }
});
