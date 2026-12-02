import assert from 'node:assert/strict';
import test from 'node:test';
import { reviewPage } from '../src/review.mjs';

test('review separates three tasks, links to local previews, and makes the limits explicit', () => {
  const html = reviewPage();
  const groups = [...html.matchAll(/<article[^>]+aria-labelledby="case-([^"]+)">(.*?)<\/article>/gs)];
  assert.deepEqual(groups.map(([,site])=>site),['ccso','ccultr','claudcc']);
  assert.match(html,/<html lang="zh-Hans">/);
  assert.match(html,/name="robots" content="noindex"/);
  for (const [,site,group] of groups) {
    assert.ok(group.includes(`id="case-${site}"`));
    assert.match(group,/<img[^>]+alt="[^"]+"/);
    const primary = group.match(/<a class="primary" href="([^"]+)"/)?.[1];
    assert.ok(primary);
    const start = new URL(primary);
    assert.equal(start.hostname,'127.0.0.1');
    assert.equal(start.pathname,'/');
    assert.equal(start.search,'?lang=zh-Hans');
    assert.equal(start.hash,'');
    assert.ok(group.includes(`href="${start.origin}/zh-hant/?lang=zh-Hant"`));
    assert.match(group,/<details><summary>另试一条路径<\/summary>/);
  }
  assert.ok(groups[0][2].includes('openrouter.ai/docs/'));
  assert.ok(!groups[0][2].includes('recode.cat'));
  assert.ok(groups[0][2].includes('Gemini 4 Neon'));
  assert.match(groups[1][2],/测试数据/);
  assert.match(groups[2][2],/不能比较支付、交付或售后/);
  assert.match(html,/<details class="keyboard-check">\s*<summary id="keyboard-check">用键盘核对页内跳转<\/summary>/);
  assert.match(html,/<kbd>Tab<\/kbd>/);
});
