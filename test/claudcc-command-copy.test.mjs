import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { home } from '../src/claudcc.mjs';
import { consolePage } from '../src/console.mjs';
import { brands, context, page } from '../src/layout.mjs';

test('ClaudCC guide enhances only its rendered local CLI commands',()=>{
  for (const locale of ['zh-Hans','zh-Hant']) for (const catalog of ['preview','sluice']) {
    for (const fellsSupport of [false,true]) {
      const ctx = {...context({brand:brands.claudcc,base:'/',assets:'/assets/',locale,route:'home'}),catalog,fellsSupport};
      const html = page(ctx,home(ctx));
      const buttons = [...html.matchAll(/<button\b[^>]*command="--copy-guide-command"[^>]*commandfor="([^"<>]+)"[^>]*hidden>/g)];
      const commandFor = buttons.map(([,id])=>id);
      assert.deepEqual(commandFor,catalog==='sluice'&&fellsSupport ? ['claudcc-check-command'] : ['claudcc-check-command','claudcc-launch-command']);
      const contents = commandFor.map((id)=>{
        const [markup] = html.match(new RegExp(`<pre\\b[^>]*id="${id}"[^>]*>[\\s\\S]*?<\\/pre>`));
        assert.match(markup,/tabindex="-1"/);
        return markup.replace(/<[^>]+>/g,'');
      });
      assert.deepEqual(contents,commandFor.length===1 ? ['claude --version'] : ['claude --version','claude']);
      assert.match(html,/<script type="module" src="\/assets\/claudcc-command-copy.mjs"><\/script>/);
      const console = {...ctx,route:'console'};
      assert.doesNotMatch(page(console,consolePage(console)),/claudcc-command-copy\.mjs|data-guide-copy/);
    }
  }
  for (const key of ['ccso','ccultr']) {
    const ctx = context({brand:brands[key],route:'home',base:'/',assets:'/assets/',locale:'zh-Hans'});
    assert.doesNotMatch(page(ctx,''),/claudcc-command-copy\.mjs/);
  }
});

test('manual command selection only reveals a clipped command while the original action is current',async()=>{
  const script = await readFile(new URL('../src/assets/claudcc-command-copy.mjs',import.meta.url),'utf8');
  for (const {mode,top,select,reveal} of [
    {mode:'denied',top:-50,select:true,reveal:true},
    {mode:'denied',top:90,select:true,reveal:false},
    {mode:'scrolled',top:-50,select:false,reveal:false},
    {mode:'copied',top:-50,select:false,reveal:false},
  ]) {
    const visibility = [];
    const status = {textContent:''};
    const range = {selectNodeContents(){},getBoundingClientRect:()=>({top,bottom:top+20})};
    let handler, complete, selected = false;
    const target = {
      textContent:'claude --version',
      focus(){ document.activeElement = target; },
      scrollIntoView(options){ visibility.push(options.block); },
    };
    const button = {dataset:{},nextElementSibling:status,closest:()=>({contains:(node)=>node===target}),
      getAttribute:()=>null,removeAttribute(){},addEventListener:(_,click)=>{ handler = click; }};
    const document = {documentElement:{lang:'zh-Hans'},activeElement:button,querySelectorAll:()=>[button],
      querySelector:()=>null,getElementById:()=>target,createRange:()=>range};
    const globals = {
      document, window:{}, HTMLButtonElement:class {}, location:{hash:'#claudcc-local-check-title'},
      scrollY:120,innerHeight:568,clearTimeout(){},setTimeout(){},
      navigator:{clipboard:{writeText:()=>new Promise((accept,reject)=>{ complete = mode==='copied' ? accept : reject; })}},
      getSelection:()=>({removeAllRanges(){},addRange(value){ selected = value === range; }}),
    };
    runInNewContext(script,globals);
    const activation = handler();
    if (mode === 'scrolled') globals.scrollY += 80;
    complete();
    await activation;
    assert.equal(selected,select,mode);
    assert.equal(document.activeElement,select ? target : button,mode);
    assert.deepEqual(visibility,reveal ? ['nearest'] : [],mode);
  }
});
