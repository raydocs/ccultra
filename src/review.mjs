import { brands, esc } from './layout.mjs';
import { shareCardPath, shareHeight, shareWidth } from './share-meta.mjs';

const cases = [
  {
    site:'ccso', port:8756, goal:'查模型价格，再看怎么接入', cover:'深绿色分享图，带有请求终端和多模型 API 标题。',
    task:'在首页选 Gemini 4 Neon，找到它的输入价和输出价。然后打开同一款模型的请求示例，核对接口和运行前要准备什么。',
    shortcuts:[
      ['http://127.0.0.1:8756/?lang=zh-Hans&model=gpt-6.2-astra&format=openai-completions&sample=python#guide-title','另试：从 Key 预览回到 Astra 的 Python 示例'],
      ['/ccso/?lang=zh-Hans#models','打开不带价格的预览'],
    ],
    references:[
      ['https://openrouter.ai/docs/quickstart#using-the-openrouter-api','OpenRouter 快速接入'],
      ['https://openrouter.ai/compare','OpenRouter 模型对比'],
      ['https://docs.beatapi.io/zh/quick-guide','BeatAPI 快速指南'],
    ],
    limit:'可以比较从模型到命令的路径。不比较可用模型数量，也不测试真实调用或扣费。',
  },
  {
    site:'ccultr', port:8757, goal:'挑一档共享，再和独享比价', cover:'暖色纸面，铜版双圆和菱形分别代表共享与独享。',
    task:'从首页找一档还有名额的共享套餐。记下多少人共用、人民币价格和使用天数，再找独享套餐核对这三项。',
    shortcuts:[
      ['http://127.0.0.1:8757/?lang=zh-Hans#guide','另试：从开通流程回到价目'],
      ['/ccultr/?lang=zh-Hans#ultr-plan-picker','打开不带价目的预览'],
    ],
    references:[['https://www.recode.cat/','Recode 首页'],['https://www.recode.cat/#S6','Recode 公开价目']],
    limit:'只比较公开页面能否看懂权益、期限和下一步；本地价目是测试数据，不拿金额和竞品比。',
  },
  {
    site:'claudcc', port:8758, goal:'查独享价格，确认电脑能用', cover:'淡蓝分享图，三步流程从选套餐到开始使用。',
    task:'从首页找到独享套餐的价格和使用天数。再找出付款前就能做的安装检查，以及开通后才要做的事。',
    shortcuts:[
      ['http://127.0.0.1:8758/?lang=zh-Hans&step=before#walkthrough','另试：从订单预览回到「等开通」'],
      ['/claudcc/?lang=zh-Hans#plans','打开不带价目的预览'],
    ],
    references:[['https://www.recode.cat/','Recode 首页'],['https://www.recode.cat/#S4','Recode 公开使用流程']],
    limit:'没有对照站的实际订单，不能比较支付、交付或售后。本页也不发起真实订单或验收。',
  },
];

function link([href,label]) {
  return `<a href="${esc(href)}">${esc(label)}</a>`;
}

export function reviewPage() {
  const cards = cases.map(({site,port,goal,cover,task,shortcuts,references,limit})=>{
    const brand = brands[site];
    const start = `http://127.0.0.1:${port}`;
    return `<article class="case" aria-labelledby="case-${site}">
      <img width="${shareWidth}" height="${shareHeight}" src="/assets/${shareCardPath(brand,'zh-Hans')}" alt="${esc(cover)}">
      <div class="case-body">
        <p class="domain">${esc(brand.domain)}</p>
        <h2 id="case-${site}">${esc(goal)}</h2>
        <p>${esc(task)}</p>
        <div class="actions"><a class="primary" href="${start}/?lang=zh-Hans">从简体首页开始</a><a href="${start}/zh-hant/?lang=zh-Hant">從繁體首頁開始</a></div>
        <div class="reference">
          <h3>公开对照</h3><p>${references.map(link).join(' · ')}</p><p>${esc(limit)}</p>
          <details><summary>另试一条路径</summary><ul>${shortcuts.map((item)=>`<li>${link(item)}</li>`).join('')}</ul></details>
        </div>
      </div>
    </article>`;
  }).join('');

  return `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>三站同任务对照</title>
<style>
*,*::before,*::after{box-sizing:border-box}
html{background:#f4f4ef;color:#242c26;font:1rem/1.6 "PingFang SC","Microsoft YaHei",system-ui,sans-serif}
body{margin:0}
main{max-inline-size:83rem;margin-inline:auto;padding:clamp(1.1rem,4vw,4.2rem)}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(2.12rem,5vw,4rem);line-height:1.2;letter-spacing:-.033em}
h2{font-size:1.35rem;line-height:1.35}
h3{font-size:.91rem}
a{color:#28543d;text-underline-offset:.24em}
:focus-visible{outline:2px solid #346248;outline-offset:3px}
.return{display:inline-flex;align-items:center;min-block-size:2.75rem;margin-block-end:1.25rem}
.lead{max-inline-size:43rem;margin-block:.8rem 1.55rem;color:#435047}
.study{margin-block:0 1.4rem;padding:.78rem 1rem;border-inline-start:2px solid #346248;background:#e8ede6;color:#435047}
.study a{display:inline-flex;align-items:center;min-block-size:2.75rem;font-weight:700}
.cases{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:clamp(.9rem,2vw,1.35rem);align-items:stretch}
.case{display:grid;grid-template-rows:auto 1fr;min-inline-size:0;background:#fffef9;border:1px solid #cfd8cd;border-radius:.6rem;overflow:hidden}
.case img{display:block;inline-size:100%;block-size:auto;background:#e6ebe3}
.case-body{display:grid;grid-template-rows:auto auto 1fr auto auto;gap:.6rem;padding:1.1rem min(4vw,1.25rem)}
.case-body>p:not(.domain){color:#44534b}
.domain{font:.81rem/1.4 ui-monospace,monospace;color:#4d5f52}
.actions{display:flex;flex-wrap:wrap;align-items:baseline;gap:.2rem .75rem;padding-block:.35rem}
.actions a{display:inline-flex;align-items:center;min-block-size:2.75rem;font-size:.88rem;font-weight:650}
.actions .primary{background:#28543d;color:#fffef9;border-radius:.29rem;padding:.43rem .72rem;text-decoration:none}
.actions .primary:hover{background:#224733}
.reference{border-block-start:1px solid #d8dfd4;padding-block-start:.65rem;font-size:.9rem;color:#48564d}
.reference p{margin-block-start:.3rem}
.reference summary{min-block-size:2.75rem;align-content:center;cursor:pointer;font-weight:650}
.reference ul{margin-block:0 .5rem;padding-inline-start:1.25rem}
.reference li+li{margin-block-start:.4rem}
.keyboard-check{max-inline-size:47rem;margin-block-start:1.35rem;border-block-start:1px solid #cfd8cd;color:#435047}
.keyboard-check summary{min-block-size:2.75rem;align-content:center;cursor:pointer;font-weight:700}
.keyboard-check ul{margin-block:.55rem;padding-inline-start:1.35rem}
.further{max-inline-size:47rem;margin-block-start:1.35rem;padding-block-start:1rem;border-block-start:1px solid #cfd8cd;color:#435047;font-size:.9rem;overflow-wrap:anywhere}
</style>
</head>
<body>
<main>
  <a class="return" href="/">返回三站预览</a>
  <h1>三站同任务对照</h1>
  <p class="lead">下面三张卡用来验收本站的具体路径，参考链接有些直接打开文档或价目，不适合当成同一个起点。</p>
  <p class="study"><a href="/review/study/">打开同题对照记录</a><br>要请第一次来的读者试用，选好题和顺序。两个站都从首页开始。</p>
  <div class="cases">${cards}</div>
  <details class="keyboard-check">
    <summary id="keyboard-check">用键盘核对页内跳转</summary>
    <p>在本地测试站的首页打开菜单，选一个入口。跳过去后先别点页面，按一次 <kbd>Tab</kbd>：</p>
    <ul>
      <li>CCSO 的「常见问题」：焦点应到第一道计费问题。</li>
      <li>CCUltr 的「常见问题」：焦点应到第一道账号与使用权问题。</li>
      <li>ClaudCC 的「使用说明」：焦点应到「复制检查命令」；选「常见问题」则应到第一道 API 额度问题。</li>
    </ul>
    <p>这些步骤用来验收键盘顺序，不是同题测评的提示。</p>
  </details>
  <p class="further">模型和账号价目链接使用本地测试目录。若打不开本地站，可从源码目录运行 <code>npm run demo</code>。其他链接是普通页面预览或外部公开资料，不需要在这里登录或付款。</p>
</main>
</body></html>`;
}
