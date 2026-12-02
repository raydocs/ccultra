import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccso.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCSO offers a keyless, status-based reference next to the request, without assuming provenance', () => {
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    const html = home({...context({brand:brands.ccso,base:'/',assets:'/assets/',locale,route:'home'}),catalog});
    assert.match(html,/<a class="api-error-jump" href="#api-errors">/);
    const [,panel] = html.match(/<section class="api-troubleshoot" aria-labelledby="api-errors">([\s\S]*?)<\/section>/);
    assert.match(panel,/<h3 id="api-errors" tabindex="-1">/);
    assert.match(panel,/<code lang="en">curl -i<\/code>/);
    assert.doesNotMatch(panel,/<(?:form|textarea|input|script|button)\b/);
    const cases = new Map([...panel.matchAll(/<details>\s*<summary>.*?<code lang="en">(\d+)<\/code>[\s\S]*?<\/summary>([\s\S]*?)<\/details>/g)]
      .map(([,status,body])=>[status,body]));
    assert.deepEqual([...cases.keys()],['401','402','404','429']);
    assert.match(cases.get('401'),/X-Fells-Deny: key[\s\S]*upstream/);
    assert.match(cases.get('402'),/API allowance exhausted[\s\S]*unsettled bills/);
    assert.match(cases.get('404'),/\/v1[\s\S]*模型 ID/);
    assert.match(cases.get('429'),/Retry-After[\s\S]*Token/);
    assert.match(panel,/X-Should-Retry: false[\s\S]*X-Request-Id/);
  }
});
