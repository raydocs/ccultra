import { brands, esc, wordmark } from './layout.mjs';

export const demoPreviewPort = 8746;
export const demoSites = [
  { site:'ccso', port:8756, use:'模型 API', task:'查模型和价格，估算一次调用的费用。' },
  { site:'ccultr', port:8757, use:'共享与独享', task:'比较两档套餐的期限和使用范围。' },
  { site:'claudcc', port:8758, use:'安装与开通', task:'看看付款前要检查什么，开通后怎么用。' },
];

export function demoStartPage() {
  const cards = demoSites.map(({site,port,use,task})=>{
    const brand = brands[site];
    const start = `http://127.0.0.1:${port}`;
    return `<article class="site ${site}" aria-labelledby="site-${site}">
      <p class="site-kind">${use}</p>
      <h2 id="site-${site}">${wordmark(brand)}</h2>
      <p class="site-task">${task}</p>
      <div class="routes">
        <a class="start" href="${start}/?lang=zh-Hans" aria-label="${esc(brand.name)} 简体首页">简体首页</a>
        <a href="${start}/zh-hant/?lang=zh-Hant" lang="zh-Hant" hreflang="zh-Hant" aria-label="${esc(brand.name)} 繁體首頁">繁體首頁</a>
      </div>
    </article>`;
  }).join('');
  const staticLinks = demoSites.map(({site})=>`<a href="/${site}/">${esc(brands[site].name)}</a>`).join('');
  return `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>三站本地体验</title>
<style>
*,*::before,*::after{box-sizing:border-box}
html{background:#f5f5ef;color:#20291f;font:1rem/1.6 "PingFang SC","Microsoft YaHei",system-ui,sans-serif}
body,h1,h2,p{margin:0}
main{max-inline-size:75rem;margin-inline:auto;padding:clamp(1.15rem,5vw,4.6rem)}
header{max-inline-size:42rem;margin-block-end:clamp(1.05rem,4vw,2.6rem)}
header p{color:#475548;margin-block-start:.7rem}
header p span{display:inline-block;max-inline-size:100%;text-wrap:pretty}
h1,h2{line-height:1.18;overflow-wrap:anywhere}
h1{font-size:clamp(2rem,4vw + 1rem,4rem);text-wrap:balance}
h2{font-size:clamp(1.5rem,2.25vw,2rem)}
a{color:inherit;text-underline-offset:.24em;overflow-wrap:anywhere}
:focus-visible{outline:2px solid currentColor;outline-offset:3px}
.sites{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:1rem}
.site{min-inline-size:0;display:grid;grid-template-rows:auto auto 1fr auto;align-items:start;gap:.5rem;padding:clamp(.9rem,2.5vw,1.5rem);color:var(--ink);background:var(--paper);border-block-start:3px solid var(--accent)}
.ccso{--ink:#eff5ea;--paper:#17231b;--accent:#d7fa8f;--button-ink:#1b270d;--quiet:#bfccc0}
.ccultr{--ink:#302018;--paper:#f0e4d3;--accent:#8c3b26;--button-ink:#fffaf2;--quiet:#654c3d}
.claudcc{--ink:#122648;--paper:#e9f1ff;--accent:#1847ad;--button-ink:#fff;--quiet:#425e80}
.site-kind{font-size:.88rem;font-weight:650;color:var(--quiet)}
.site-task{color:var(--quiet)}
.site h2{display:flex;align-items:center;gap:.45em;min-inline-size:0}
.wordmark-symbol{display:block;flex:none;inline-size:1.2em;block-size:1.2em;color:var(--accent)}
.wordmark-symbol svg{display:block;inline-size:100%;block-size:100%}
.routes,.review-links,.static-links{display:flex;flex-wrap:wrap;gap:.25rem .85rem;align-items:baseline}
.routes{margin-block-start:.4rem}
:is(.routes,.review-links,.static-links) a,summary{display:inline-flex;align-items:center;min-block-size:2.75rem;font-weight:620}
.routes a:focus-visible{outline-color:var(--accent)}
.start{background:var(--accent);color:var(--button-ink);padding:.48em .75em;border-radius:.28rem;text-decoration:none}
.start:hover{text-decoration:underline}
.after{margin-block-start:clamp(1.05rem,4vw,2.05rem);padding-block-start:.75rem;border-block-start:1px solid #bcc8b8;color:#344835}
summary{display:list-item;align-content:center;cursor:pointer}
.static-links{padding-inline-start:.95rem}
@media(forced-colors:active){.start{border:1px solid LinkText;text-decoration:underline}}
</style>
</head>
<body><main>
  <header>
    <h1>三站本地体验</h1>
    <p><span>价格、名额和模型状态都是测试数据。</span> <span>不用登录，不会下单或调用模型。</span></p>
  </header>
  <div class="sites">${cards}</div>
  <div class="after">
    <nav class="review-links" aria-label="对照工具">
      <a href="/review/">看三站体验任务</a>
      <a href="/review/study/">打开同题对照记录</a>
    </nav>
    <details><summary>只看静态页面，不显示价格</summary><div class="static-links">${staticLinks}</div></details>
  </div>
</main></body></html>\n`;
}
