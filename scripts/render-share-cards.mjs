import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brands } from '../src/layout.mjs';
import { shareCard } from '../src/share-cards.mjs';
import { shareCardPath, shareWidth, shareHeight } from '../src/share-meta.mjs';

const source = resolve(dirname(fileURLToPath(import.meta.url)),'..');
const defaultBrowser = process.platform === 'darwin' ?
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'chromium';
const chrome = process.env.CHROME_BIN || defaultBrowser;
const work = await mkdtemp(join(tmpdir(),'ccultra-share-'));
try {
  const images = join(work,'images');
  await mkdir(images);
  for (const brand of Object.values(brands)) {
    for (const locale of ['zh-Hans','zh-Hant']) {
      const document = join(work,`${brand.key}-${locale}.html`);
      const image = join(work,shareCardPath(brand,locale).replace(/^share-cards\//,'images/'));
      await writeFile(document,shareCard(brand.key,locale));
      const result = spawnSync(chrome,[
        '--headless','--no-first-run','--disable-background-networking','--hide-scrollbars','--force-device-scale-factor=1',
        `--user-data-dir=${join(work,'profile')}`,`--window-size=${shareWidth},${shareHeight}`,`--screenshot=${image}`,
        pathToFileURL(document).href,
      ],{encoding:'utf8',timeout:20_000});
      if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr || `Chrome exited ${result.status}`);
      const png = await readFile(image);
      if (png.length < 24 || png.toString('hex',0,8) !== '89504e470d0a1a0a' ||
          png.readUInt32BE(16) !== shareWidth || png.readUInt32BE(20) !== shareHeight) {
        throw new Error(`Invalid share card: ${brand.key} ${locale}`);
      }
    }
  }
  await cp(images,join(source,'src','assets','share-cards'),{recursive:true});
  console.log('已生成三站的简繁分享图。');
} finally {
  await rm(work,{recursive:true,force:true,maxRetries:3});
}
