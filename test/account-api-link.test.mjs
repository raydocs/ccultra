import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cp, mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

const accountSites = ['ccultr','claudcc'];
const locales = [
  {language:'zh-Hans',directory:'',label:'查看 CCSO 模型目录'},
  {language:'zh-Hant',directory:'zh-hant',label:'查看 CCSO 模型目錄'},
];
const catalogLink = (html)=>[...html.matchAll(/<a\b[^>]*\bdata-api-catalog-link\b[^>]*>[\s\S]*?<\/a>/g)].map(([link])=>link);

test('account builds only point to CCSO when there is a trusted catalog destination',async (t)=>{
  const work = await mkdtemp(join(tmpdir(),'ccultra-api-link-'));
  t.after(()=>rm(work,{recursive:true,force:true}));
  await Promise.all(['src','scripts'].map((folder)=>cp(new URL(`../${folder}/`,import.meta.url),join(work,folder),{recursive:true})));
  const build = (...args)=>spawnSync(process.execPath,['scripts/build.mjs',...args],{cwd:work,encoding:'utf8'});
  const html = (...parts)=>readFile(join(work,'dist',...parts,'index.html'),'utf8');
  const expected = (base,{directory,language})=>`${base}${directory ? directory+'/' : ''}?lang=${language}#models`;
  function verify(markup,href,label) {
    const links = catalogLink(markup);
    assert.equal(links.length,1);
    assert.ok(links[0].includes(`href="${href}"`));
    assert.match(links[0],/\brel="noreferrer"/);
    assert.doesNotMatch(links[0],/\btarget=/);
    assert.ok(links[0].includes(label));
    assert.ok(markup.indexOf(links[0]) > markup.indexOf('id="faq"'));
    assert.ok(markup.indexOf(links[0]) < markup.indexOf('</main>'));
  }

  const preview = build();
  assert.equal(preview.status,0,preview.stderr);
  for (const locale of locales) {
    assert.match(await html('preview','ccso',locale.directory),/id="models"/);
    for (const site of accountSites) {
      verify(await html('preview',site,locale.directory),expected('/ccso/',locale),locale.label);
      assert.deepEqual(catalogLink(await html('preview',site,locale.directory,'console')),[]);
    }
  }

  for (const site of accountSites) {
    const solo = build(`--site=${site}`);
    assert.equal(solo.status,0,solo.stderr);
    for (const locale of locales) assert.deepEqual(catalogLink(await html(site,locale.directory)),[]);
    const optedIn = build(`--site=${site}`,'--link-ccso','--sluice-catalog','--share-metadata','--fells-support');
    assert.equal(optedIn.status,0,optedIn.stderr);
    for (const locale of locales) {
      verify(await html(site,locale.directory),expected('https://ccso.si/',locale),locale.label);
      assert.deepEqual(catalogLink(await html(site,locale.directory,'console')),[]);
    }
  }
  for (const invalid of [['--link-ccso'],['--site=ccso','--link-ccso'],['--site=ccultr','--link-ccso=https://example.com/']]) {
    assert.equal(build(...invalid).status,2,invalid.join(' '));
  }
});
