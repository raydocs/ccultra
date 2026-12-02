import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

test('the Python handoff leads to a named request heading and puts how to run it before source', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const ctx = {...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog};
    const guide = home(ctx).split('id="guide"')[1];
    assert.match(guide,/<h3 id="api-request-title" tabindex="-1">/);
    assert.match(guide,/<div[^>]+aria-labelledby="api-request-title" data-guide>/);
    assert.match(guide,/<div class="api-python-run" data-example-python-run hidden>/);
    assert.ok(guide.indexOf('id="guide-key-requirement"') < guide.indexOf('id="api-request-title"'));
    assert.ok(guide.indexOf('id="api-request-title"') < guide.indexOf('data-example-python-run'));
    assert.ok(guide.indexOf('data-example-python-run') < guide.indexOf('id="guide-request-command"'));
  }
});
