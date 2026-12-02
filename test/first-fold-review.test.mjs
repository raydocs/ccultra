import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {deflateSync} from 'node:zlib';
import {renderFirstFoldReview} from '../scripts/render-first-fold-review.mjs';

function solidPng(width,height) {
  function chunk(type,data) {
    const body = Buffer.concat([Buffer.from(type),data]);
    const size = Buffer.alloc(4);
    const checksum = Buffer.alloc(4);
    let crc = -1;
    for (const byte of body) {
      crc ^= byte;
      for (let bit=0; bit<8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    size.writeUInt32BE(data.length);
    checksum.writeUInt32BE((crc ^ -1) >>> 0);
    return Buffer.concat([size,body,checksum]);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width,0);
  header.writeUInt32BE(height,4);
  header[8] = 8; // 8-bit grayscale; each row starts with filter 0.
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(Buffer.alloc((width+1)*height))),chunk('IEND',Buffer.alloc(0)),
  ]);
}

test('desktop comparison keeps one offline image per witness and offers local zoom and return links', async (t)=>{
  const directory = await mkdtemp(join(tmpdir(),'first-fold-review-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const brands = [['ccso','CCSO'],['ccultr','CCUltr'],['claudcc','ClaudCC']];
  const sizes = [[390,844],[768,1024],[1440,900]];
  const locales = [['','hans','看大图','回到三站对照'],['-zh-Hant','hant','看大圖','回到三站對照']];
  const transcripts = {};
  for (const [width,height] of sizes) {
    const png = solidPng(width,height);
    for (const [brand] of brands) for (const [suffix] of locales) {
      const name = `${brand}${suffix}-${width}.png`;
      await writeFile(join(directory,name),png);
      transcripts[name] = {title:'标题',lead:'说明',actions:['查看价目']};
    }
  }
  await writeFile(join(directory,'first-fold-text.json'),JSON.stringify(transcripts));
  const html = await renderFirstFoldReview(directory,{withTraditional:true,withText:true});
  const captures = sizes.length * brands.length * locales.length;
  assert.equal([...html.matchAll(/<img[^>]* src="data:image\/png;base64,/g)].length,captures);
  assert.equal([...html.matchAll(/<details class="shot-text">/g)].length,captures);
  assert.equal([...html.matchAll(/class="shot-zoom"/g)].length,brands.length * locales.length);
  assert.doesNotMatch(html,/<script\b/i);
  for (const [,locale,enlarge,back] of locales) {
    const group = `desktop-${locale}`;
    assert.match(html,new RegExp(`<summary id="${group}">`));
    for (const [brand,name] of brands) {
      const id = `${group}-${brand}`;
      assert.ok(html.includes(`<figure class="shot" id="${id}" tabindex="-1">`));
      assert.ok(html.includes(`class="shot-zoom" href="#${id}" aria-label="${enlarge}：${name}">${enlarge}</a><a class="shot-zoom-return" href="#${group}">${back}</a>`));
    }
  }
});
