import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/ccultr.mjs';
import { brands, context } from '../src/layout.mjs';

test('CCUltr links the API FAQ to the configured catalogue only when supplied', () => {
  for (const [locale, path, question, label] of [
    ['zh-Hans', '/ccso/', '套餐包含 API 额度吗？', '查看 CCSO 模型目录'],
    ['zh-Hant', '/ccso/zh-hant/', '方案包含 API 額度嗎？', '查看 CCSO 模型目錄'],
  ]) {
    const ctx = context({ brand: brands.ccultr, base: '/ccultr/', locale, route: 'home' });
    const apiCatalogHref = `${path}?lang=${locale}#models`;
    for (const catalog of ['preview', 'sluice']) {
      assert.doesNotMatch(home({ ...ctx, catalog }), /data-api-catalog-link/);
      const linked = home({ ...ctx, catalog, apiCatalogHref });
      const entries = [...linked.matchAll(/<details class="ultr-question">([\s\S]*?)<\/details>/g)];
      const withLink = entries.filter((entry) => entry[1].includes('data-api-catalog-link'));
      assert.equal(withLink.length, 1);
      assert.ok(withLink[0][1].includes(question));
      assert.ok(withLink[0][1].includes(`href="${apiCatalogHref}" rel="noreferrer" data-api-catalog-link><span>${label}</span>`));
      assert.doesNotMatch(withLink[0][1], /\btarget=/);
    }
  }
});
