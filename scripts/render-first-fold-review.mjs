import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brands, esc } from '../src/layout.mjs';

const widths = [
  {width:390,height:844,labels:['手机','手機']},
  {width:768,height:1024,labels:['平板','平板']},
  {width:1440,height:900,labels:['桌面','桌面']},
];
const captions = {
  ccso:['多模型 API 与请求终端','多模型 API 與請求終端機'],
  ccultr:['Claude Code 使用权与共享、独享选择','Claude Code 使用權與共享、獨享選擇'],
  claudcc:['Claude Code 套餐与开通流程','Claude Code 方案與開通流程'],
};
const signature = Buffer.from('89504e470d0a1a0a','hex');
const desktopId = (traditional)=>traditional ? 'desktop-hant' : 'desktop-hans';

function previewText(transcripts, name, traditional) {
  if (transcripts === null) return '';
  const entry = Object.hasOwn(transcripts,name) ? transcripts[name] : null;
  const text = (value)=>typeof value === 'string' && value.trim().length > 0;
  if (!entry || !text(entry.title) || !text(entry.lead) || !Array.isArray(entry.actions) ||
      entry.actions.length === 0 || !entry.actions.every(text)) {
    throw new Error(`first-fold-text.json 缺少 ${name} 的标题、说明或入口文字。`);
  }
  return `<details class="shot-text">
    <summary>查看首屏文字</summary>
    <p><b>${traditional ? '標題' : '标题'}：</b>${esc(entry.title)}</p>
    <p><b>${traditional ? '說明' : '说明'}：</b>${esc(entry.lead)}</p>
    <p><b>${traditional ? '按鈕和連結' : '按钮和链接'}：</b></p>
    <ul>${entry.actions.map((label)=>`<li>${esc(label)}</li>`).join('')}</ul>
  </details>`;
}

async function card(directory, brand, {width,height}, traditional, transcripts) {
  const name = `${brand.key}${traditional ? '-zh-Hant' : ''}-${width}.png`;
  const png = await readFile(join(directory,name));
  if (png.length < 33 || !png.subarray(0,8).equals(signature) || png.readUInt32BE(8) !== 13 ||
      png.toString('ascii',12,16) !== 'IHDR' || png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
    throw new Error(`${name} 必须是 ${width} × ${height} 的 PNG 原始截图。`);
  }
  const desktop = width === 1440;
  const id = desktop ? `${desktopId(traditional)}-${brand.key}` : '';
  const enlarge = traditional ? '看大圖' : '看大图';
  const returnLabel = traditional ? '回到三站對照' : '回到三站对照';
  const meta = desktop
    ? `<span class="shot-meta"><span>${brand.domain}</span><a class="shot-zoom" href="#${id}" aria-label="${enlarge}：${brand.name}">${enlarge}</a><a class="shot-zoom-return" href="#${desktopId(traditional)}">${returnLabel}</a></span>`
    : `<span>${brand.domain}</span>`;
  return `<figure class="shot"${desktop ? ` id="${id}" tabindex="-1"` : ''}>
    <figcaption><strong>${brand.name}</strong> ${meta}</figcaption>
    <img width="${width}" height="${height}" ${width === 390 && !traditional ? '' : 'loading="lazy" '}decoding="async" src="data:image/png;base64,${png.toString('base64')}" alt="${esc(brand.name + '：' + captions[brand.key][+traditional])}">
    ${previewText(transcripts,name,traditional)}
  </figure>`;
}

async function viewportGroups(directory, traditional, transcripts) {
  const groups = await Promise.all(widths.map(async (size,i) => {
    const cards = await Promise.all(Object.values(brands).map((brand)=>card(directory,brand,size,traditional,transcripts)));
    const desktop = size.width === 1440;
    return `<details name="${traditional ? 'viewport-hant' : 'viewport'}"${i === 0 ? ' open' : ''}>
      <summary${desktop ? ` id="${desktopId(traditional)}"` : ''}>${size.labels[+traditional]} <span>${size.width} × ${size.height}</span></summary>
      <div class="shots${desktop ? ' shots--desktop' : ''}">${cards.join('')}</div>
    </details>`;
  }));
  return groups.join('\n');
}

function localeSection(groups, traditional) {
  const [id,lang,title,back] = traditional
    ? ['hant','zh-Hant','繁體首屏','回到語言選擇']
    : ['hans','zh-Hans','简体首屏','返回语言选择'];
  return `<section class="locale" lang="${lang}" aria-labelledby="${id}">
    <div class="locale-head"><h2 id="${id}" tabindex="-1">${title}</h2><a href="#review-top">${back}</a></div>
    ${groups}
  </section>`;
}

export async function renderFirstFoldReview(directory, {withTraditional = false, withText = false} = {}) {
  const transcripts = withText ? JSON.parse(await readFile(join(directory,'first-fold-text.json'),'utf8')) : null;
  if (withText && (!transcripts || typeof transcripts !== 'object' || Array.isArray(transcripts))) {
    throw new Error('first-fold-text.json 应按截图文件名填写每张图的文字。');
  }
  const [simplified, traditional] = await Promise.all([
    viewportGroups(directory,false,transcripts),
    withTraditional ? viewportGroups(directory,true,transcripts) : null,
  ]);
  return `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>三站首屏对照</title>
<style>
*,*::before,*::after{box-sizing:border-box}
html{background:#f4f4ef;color:#232b25;font:1rem/1.6 "PingFang SC","Microsoft YaHei",system-ui,sans-serif}
body,h1,h2,p,figure{margin:0}
main{margin-inline:auto;max-inline-size:92rem;padding:clamp(1rem,3.6vw,3.5rem)}
h1{font-size:clamp(2.05rem,5vw,4rem);line-height:1.18}
a{color:#28543d;text-underline-offset:.25em}
:focus-visible{outline:2px solid #28543d;outline-offset:4px}
.intro{max-inline-size:40rem;margin-block:.85rem 1.55rem;color:#435047}
.locale-nav,.locale-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:.18rem 1.25rem}
.locale-nav a,.locale-head a{display:inline-flex;align-items:center;min-block-size:2.75rem}
.locale-nav a{font-weight:700}
.locale{margin-block-start:1.15rem}
.locale-head{justify-content:space-between;margin-block-end:.4rem}
.locale-head h2{scroll-margin-block-start:1rem}
details{border-block-start:1px solid #bfc9bd}
details:last-of-type{border-block-end:1px solid #bfc9bd}
summary{min-block-size:44px;padding:.65rem .2rem;cursor:pointer;font-weight:700}
summary span{margin-inline-start:.38em;color:#435047;font-size:.88em;font-weight:550}
.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:clamp(.88rem,2vw,1.5rem);align-items:start;padding-block:.35rem 1.15rem}
.shots--desktop{container:review-desktop / inline-size}
.shot{min-inline-size:0}
.shot figcaption{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 .55rem;margin-block-end:.45rem;overflow-wrap:anywhere}
.shot figcaption > span{color:#435047;font-size:.9em}
.shot-zoom,.shot-zoom-return{display:none}
/* Keep the three-up by default. At narrower widths the images already stack. */
@container review-desktop (inline-size >= 63rem) {
  .shots--desktop .shot figcaption{align-items:center}
  .shot-meta{display:flex;align-items:center;flex-wrap:wrap;gap:0 .75rem}
  .shot-zoom,.shot:target .shot-zoom-return{display:inline-flex;align-items:center;min-block-size:44px}
  .shots--desktop:has(> .shot:target) > .shot:not(:target),.shot:target .shot-zoom{display:none}
  .shots--desktop > .shot:target{grid-column:1/-1;scroll-margin-block-start:1rem}
}
.shot img{display:block;inline-size:100%;block-size:auto;border:1px solid #bfc9bd;border-radius:.4rem;background:#e8ece6}
.shot-text{margin-block-start:.5rem;color:#354a3d;overflow-wrap:anywhere}
.shot-text summary{font-size:.9rem}
.shot-text p{margin-block:0 .3rem}
.shot-text ul{margin-block:.15rem .65rem;padding-inline-start:1.35rem}
.questions{max-inline-size:44rem;padding-block:1.6rem .5rem}
.questions ol{padding-inline-start:1.45rem}
.questions p{margin-block:.65rem;color:#435047}
</style>
</head>
<body><main>
  <h1 id="review-top" tabindex="-1">三站首屏对照</h1>
  <p class="intro">${withTraditional ? '简体和繁体都是同一版前端的实际截图。请选同一种尺寸再对照。' : '同一尺寸下看三个站的简体首页。'}截图用的是测试数据，不是正式报价。文件可离线打开，截图里的按钮不能操作。${withText ? '每张图下也可展开标题、说明和入口文字。' : ''}</p>
  ${withTraditional ? `<nav class="locale-nav" aria-label="截图语言"><a href="#hans">简体首屏</a><a href="#hant" lang="zh-Hant">繁體首屏</a></nav>
  ${localeSection(simplified,false)}
  ${localeSection(traditional,true)}` : simplified}
  <section class="questions" aria-labelledby="questions-title">
    <h2 id="questions-title">先回答三个问题</h2>
    <ol>
      <li>第一眼能说清这个站是做什么的吗？</li>
      <li>如果要查价或查怎么用，你第一下会点哪里？</li>
      <li>哪一句话需要读两遍？</li>
    </ol>
    <p>${withText ? '可直接核对截图文字；如需验证操作和页面阅读顺序，请启动本地体验。' : '如需用键盘或读屏检查文案和操作，请启动本地体验，而不是用截图答题。'}联网时可另开 <a href="https://www.recode.cat/">Recode 公开首页</a>作参考。这里不比较售价、付款或交付，也不把截图当成用户测试结果。</p>
  </section>
</main></body></html>\n`;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const options = process.argv.slice(2);
  const withTraditional = options.includes('--with-traditional');
  const withText = options.includes('--with-text');
  const args = options.filter((arg)=>arg !== '--with-traditional' && arg !== '--with-text');
  const [directory, output = fileURLToPath(new URL('../dist/preview/design-review/first-fold-review.html',import.meta.url))] = args;
  if (!directory || args.length > 2 || args.some((arg)=>arg.startsWith('--'))) {
    console.error('npm run review:first-fold -- <截图目录> [输出文件] [--with-traditional] [--with-text]');
    process.exitCode = 2;
  } else {
    try {
      const html = await renderFirstFoldReview(directory,{withTraditional,withText});
      await mkdir(dirname(output),{recursive:true});
      await writeFile(output,html);
      console.log(`已生成 ${output}`);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
