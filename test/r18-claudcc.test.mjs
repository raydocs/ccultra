import assert from 'node:assert/strict';
import test from 'node:test';
import { home } from '../src/claudcc.mjs';
import { brands, context } from '../src/layout.mjs';

test('ClaudCC keeps the local version check separate from the order steps and links to the selected language', () => {
  for (const [locale,docsLocale] of [['zh-Hans','zh-CN'],['zh-Hant','zh-TW']]) {
    for (const [catalog,fellsSupport] of [['preview',false],['sluice',false],['sluice',true]]) {
      const ctx = {...context({brand:brands.claudcc,base:'/',assets:'/assets/',locale,route:'home'}),catalog,fellsSupport};
      const html = home(ctx);
      assert.ok(html.includes(`${ctx.t('安装与','安裝與')}<strong>使用</strong></h2>`));
      const [,panel] = html.match(/<aside class="claudcc-guide__readiness" id="claudcc-local-check-title" tabindex="-1" aria-labelledby="claudcc-local-check-heading" data-landing-target>([\s\S]*?)<\/aside>/);
      assert.match(panel,/<h3 id="claudcc-local-check-heading">/);
      assert.match(panel,/<code lang="en">claude <span>--version<\/span><\/code>/);
      const instruction = ctx.t('查版本不用先买套餐。','查看版本不必先買方案。');
      assert.ok(panel.includes(instruction) && panel.indexOf(instruction) < panel.indexOf('id="claudcc-check-command"'));
      assert.doesNotMatch(panel,/<(?:form|script)\b/);
      const [,outcomes] = panel.match(/<dl class="claudcc-guide__outcomes">([\s\S]*?)<\/dl>/);
      assert.deepEqual([...outcomes.matchAll(/<dt>([^<]+)<\/dt>/g)].map(([,label])=>label), [
        ctx.t('看到版本号','看到版本號碼'), ctx.t('提示找不到命令','提示找不到指令'),
      ]);
      assert.ok(outcomes.includes(ctx.t('不代表套餐已开通。','不代表方案已開通。')));
      assert.match(outcomes,/<ul class="claudcc-guide__platforms" role="list" aria-labelledby="claudcc-install-title">/);
      const recheck = outcomes.indexOf(ctx.t('装好后，再运行一次上面的检查命令。','安裝後，再執行一次上面的檢查指令。'));
      const troubleshooting = outcomes.indexOf(ctx.t('仍找不到命令？检查路径','還是找不到指令？檢查路徑'));
      assert.ok(recheck > outcomes.indexOf('class="claudcc-guide__platforms"') && troubleshooting > recheck);
      assert.doesNotMatch(outcomes,/<(?:button|input)\b|\bdownload[\s=>]/);
      const links = [...outcomes.matchAll(/href="([^"]+)"/g)].map(([,url])=>new URL(url));
      assert.deepEqual(links.map(({hostname,pathname,hash})=>[hostname,pathname,hash]), [
        ['code.claude.com',`/docs/${docsLocale}/setup`,'#install-claude-code'],
        ['code.claude.com',`/docs/${docsLocale}/setup`,'#set-up-on-windows'],
        ['code.claude.com',`/docs/${docsLocale}/troubleshoot-install`,'#command-not-found-claude-after-installation'],
      ]);
      assert.ok(html.indexOf('class="claudcc-guide__readiness"') < html.indexOf('class="claudcc-guide__checks"'));
      if (catalog === 'sluice') assert.ok(html.includes(`href="#claudcc-local-check-title">${ctx.t('先检查 Claude Code 是否装好','先檢查 Claude Code 是否已安裝')}</a>`));
    }
  }
});
