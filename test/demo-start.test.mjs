import assert from 'node:assert/strict';
import test from 'node:test';
import { demoStartPage } from '../src/demo-start.mjs';

test('the demo entry starts at each localized fixture homepage and keeps static previews secondary',()=>{
  const html = demoStartPage();
  assert.match(html,/<html lang="zh-Hans">/);
  assert.match(html,/测试数据/);
  assert.doesNotMatch(html,/<script\b|<form\b|<iframe\b|target="_blank"/);
  const sections = [...html.matchAll(/<article[^>]*aria-labelledby="site-([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.deepEqual(sections.map(([,site])=>site),['ccso','ccultr','claudcc']);
  for (const [[,site,text],port] of sections.map((section,index)=>[section,8756+index])) {
    const links = [...text.matchAll(/href="([^"]+)"/g)].map(([,href])=>new URL(href));
    assert.equal(links.length,2,site);
    for (const [index,[path,lang]] of [['/','zh-Hans'],['/zh-hant/','zh-Hant']].entries()) {
      const url = links[index];
      assert.equal(url.origin,`http://127.0.0.1:${port}`);
      assert.equal(url.pathname,path);
      assert.equal(url.hash,'');
      assert.deepEqual([...url.searchParams], [['lang',lang]]);
    }
  }
  const plain = html.match(/<details>[\s\S]*?<\/details>/)?.[0];
  assert.match(plain,/不显示价格/);
  for (const site of ['ccso','ccultr','claudcc']) assert.ok(plain.includes(`href="/${site}/"`));
  assert.match(html,/href="\/review\/study\/"/);
});
