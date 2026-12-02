import assert from 'node:assert/strict';
import test from 'node:test';
import { studyPages } from '../src/review-study.mjs';
import { formatStudyRecord, studyBlockingOutcomes, studyStepRule } from '../src/review-record.mjs';

test('each study pair asks the same question from both homepages in either order',()=>{
  const pages = new Map(studyPages());
  const index = pages.get('');
  assert.equal(pages.size,7);
  assert.match(index,/每人只做一个 Recode 相关的题/);
  assert.match(index,/若显示英文[\s\S]*选「中文」[\s\S]*不计入任务/);
  for (const [id,localName,externalName,external] of [
    ['ccso','CCSO','BeatAPI','https://beatapi.io/zh'],
    ['ccultr','CCUltr','Recode','https://www.recode.cat/'],
    ['claudcc','ClaudCC','Recode','https://www.recode.cat/'],
  ]) {
    const [ours,reference] = ['ours','reference'].map((order)=>{
      assert.ok(index.includes(`href="${id}/${order}/"`));
      const html = pages.get(`${id}/${order}`);
      assert.match(html,/<html lang="zh-Hans">/);
      assert.match(html,/form-action 'none'/);
      assert.doesNotMatch(html,/<form\b|<iframe\b/);
      assert.match(html,/页面未公开/);
      for (const outcome of studyBlockingOutcomes) assert.ok(html.includes(`<option>${outcome}</option>`));
      assert.match(html,/aria-describedby="study-preference-note"/);
      assert.match(html,/品牌进站后可见，这不是盲测/);
      const homes = [...html.matchAll(/<a class="start" href="([^"]+)" target="_blank" rel="noopener noreferrer">/g)].map(([,url])=>url);
      const sources = [...html.matchAll(/data-study-leg data-site="([^"]+)" data-study-source="([^"]+)"/g)].map(([,name,source])=>[name,source]);
      assert.equal(homes.length,2);
      assert.ok(html.includes(`${localName} 用的是本地测试目录，${externalName} 是公开对照站。`));
      return {homes,sources,prompt:html.match(/<p class="lead">(.*?)<\/p>/)?.[1]};
    });
    assert.ok(ours.prompt);
    assert.equal(reference.prompt,ours.prompt);
    assert.deepEqual(reference.homes,[...ours.homes].reverse());
    assert.deepEqual(ours.sources,[[localName,'fixture'],[externalName,'reference']]);
    assert.deepEqual(reference.sources,[...ours.sources].reverse());
    assert.equal(ours.homes[1],external);
    const start = new URL(ours.homes[0]);
    assert.equal(start.hostname,'127.0.0.1');
    assert.equal(start.pathname,'/');
    assert.equal(start.hash,'');
    assert.equal(start.search,'?lang=zh-Hans');
  }
});

test('local export preserves order and the observer’s own notes without completing missing fields',()=>{
  const notes = formatStudyRecord('比较共享和独享','07','第 2 个','「周期」读了两遍',[
    {site:'Recode',source:'reference',values:{first:'价目',steps:'0',result:'页面未公开'}},
    {site:'CCUltr',source:'fixture',values:{answer:'只记是否看懂\n不抄金额'}},
  ],{device:'电脑模拟窄屏',visual:'第 1 个',visualDetail:'标题和价目留白舒服'});
  assert.ok(notes.indexOf('第 1 个网站：Recode') < notes.indexOf('第 2 个网站：CCUltr'));
  assert.match(notes,/本场要求：两站都用简体中文/);
  assert.match(notes,/不验证实际价格，也不测试付款、扣费或开通/);
  assert.match(notes,/场次编号：07\n测试设备：电脑模拟窄屏\n/);
  assert.match(notes,/第 1 个网站：Recode\n页面来源：公开对照站\n/);
  assert.match(notes,/第 2 个网站：CCUltr\n页面来源：本地测试目录（不代表实际价格或可用情况）\n/);
  assert.match(notes,/用了几步：0\n当时怎么说的：\n结果：页面未公开/);
  assert.match(notes,/只记是否看懂\n不抄金额/);
  assert.ok(notes.includes(studyStepRule));
  assert.match(notes,/哪家更好用：第 2 个\n哪句话需要读两遍：「周期」读了两遍/);
  assert.match(notes,/只看界面，哪家更精致：第 1 个\n具体是哪一处：标题和价目留白舒服/);
  assert.doesNotMatch(notes,/分数|独立完成|undefined/);
});

test('explicit study blockers remain separate and never produce a comparative preference',()=>{
  for (const result of ['网站打不开','没能切到简体','不可比']) {
    for (const preference of ['第 1 个','第 2 个','差不多','','不可比']) {
      const notes = formatStudyRecord('比较共享和独享','08',preference,'',[
        {site:'CCUltr',source:'fixture',values:{result:'独立完成'}},
        {site:'Recode',source:'reference',values:{result}},
      ],{visual:preference});
      assert.ok(notes.includes(`结果：${result}\n`));
      const allowed = preference === '不可比' ? preference : '';
      assert.ok(notes.includes(`哪家更好用：${allowed}\n`));
      assert.ok(notes.includes(`只看界面，哪家更精致：${allowed}\n`));
      assert.match(notes,/第一步做了什么：\n用了几步：\n/);
      assert.match(notes,/测试设备：\n/);
    }
  }
});

test('the observer can read the step rule before opening either homepage without seeing the answers',()=>{
  for (const [path,html] of studyPages()) {
    if (!path) continue;
    const beforeLegs = html.slice(0,html.indexOf('data-study-leg'));
    assert.ok(beforeLegs.includes(studyStepRule));
    assert.match(beforeLegs,/<p\b[^>]*id="study-steps"/);
    assert.match(beforeLegs,/<label\b[^>]*for="study-device">测试设备<select id="study-device" data-record="device"><option value="">未记录<\/option><option>手机<\/option><option>平板<\/option><option>电脑<\/option><option>电脑模拟窄屏<\/option>/);
    assert.match(html,/data-record="steps"[^>]*aria-describedby="study-steps"/);
    assert.match(html,/<details><summary>做完再打开：观察者怎么核对<\/summary>/);
    assert.equal([...html.matchAll(/<select\b[^>]*data-study-preference/g)].length,2);
    assert.match(html,/<label\b[^>]*for="study-visual">只看界面，哪家更精致？<select id="study-visual"/);
  }
});
