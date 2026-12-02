import { esc } from './layout.mjs';
import { studyBlockingOutcomes, studyStepRule } from './review-record.mjs';

const recode = ['Recode','https://www.recode.cat/'];
const pairs = {
  ccso:{title:'查模型怎么计费和接入', ours:['CCSO','http://127.0.0.1:8756/?lang=zh-Hans'], other:['BeatAPI','https://beatapi.io/zh'],
    prompt:'任选一款有公开价格的文字模型，说清输入和输出按什么单位收费。再找接入说明，指出发请求前要准备什么。',
    check:'核对两种计费单位和发请求前的必要条件。不比较价格高低、模型表现，也不发请求。'},
  ccultr:{title:'比较共享和独享', ours:['CCUltr','http://127.0.0.1:8757/?lang=zh-Hans'], other:recode,
    prompt:'找一档共享套餐，再找一档独享对照。说说两档的使用方式有什么区别，页面上的总价分别对应多长时间。',
    check:'核对共享与独享的使用范围、价格和期限是否看懂。只记是否正确对应，不抄金额；没有公开的条件标为「页面未公开」。'},
  claudcc:{title:'找开通前后的准备步骤', ours:['ClaudCC','http://127.0.0.1:8758/?lang=zh-Hans'], other:recode,
    prompt:'你想用 Claude Code。在公开页面找出付款前能做哪些准备，以及套餐开通后第一次使用要做什么。页面没说的地方不用猜。',
    check:'核对使用者能不能把付款前的准备和开通后的操作分开。若某站没有给出同类步骤，标为「页面未公开」，不要当成没找到。'},
};

const directions = ['ours','reference'];
const outcomes = ['独立完成','需要提示','没找到或说错','页面未公开',...studyBlockingOutcomes];
const devices = ['手机','平板','电脑','电脑模拟窄屏'];
const preferences = ['第 1 个','第 2 个','差不多','不可比'];
const style = `
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
html{background:#f4f4ef;color:#222b24;font:1rem/1.62 "PingFang SC","Microsoft YaHei",system-ui,sans-serif}
body,h1,h2,h3,p{margin:0}
main{max-inline-size:79rem;margin:auto;padding:clamp(1rem,4.4vw,4rem)}
h1{max-inline-size:17em;font-size:clamp(2rem,4.6vw,3.65rem);line-height:1.2;overflow-wrap:anywhere}
h2{font-size:1.3rem;line-height:1.3}
a{color:#24503b;text-underline-offset:.23em;overflow-wrap:anywhere}
button,select,input,textarea{font:inherit;color:inherit}
:focus-visible{outline:2px solid #34664a;outline-offset:3px}
.back,.start,.links a,summary{min-block-size:2.75rem;align-content:center}
.back{display:inline-block;margin-block-end:.8rem}
.lead,.note{max-inline-size:46rem;color:#44524a}
.lead{margin-block:.72rem 1.3rem}
.note{margin-block:.7rem 0;font-size:.9em}
.study-steps{margin-block-end:.85rem}
.panel-grid{display:grid;gap:clamp(.75rem,2vw,1.4rem);grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));align-items:stretch}
.pick,.leg{min-inline-size:0;background:#fffef9;border:1px solid #c8d2c7;border-radius:.52rem;padding:clamp(.8rem,2vw,1.4rem)}
.pick p{margin-block:.48rem;color:#44524a}
.links{display:flex;gap:0 .85rem;flex-wrap:wrap;align-items:center}
.links a{display:inline-flex;align-items:center;font-size:.92em;font-weight:650}
.instrument{margin-block-start:1.15rem}
.leg legend{padding-inline:.42rem;color:#294735;font-weight:700}
.start,button{display:inline-flex;align-items:center;justify-content:center;min-block-size:2.75rem;max-inline-size:100%;border:1px solid #28543d;border-radius:.32rem;padding:.44em .72em;background:#28543d;color:#fffef9;font-weight:670;text-decoration:none;cursor:pointer}
.start:hover,button:hover{background:#224632}
.fields{display:grid;gap:.65rem;margin-block-start:.85rem}
.fields label,.field{display:grid;gap:.22rem;align-content:start;max-inline-size:100%;font-weight:650;overflow-wrap:anywhere}
input,select,textarea{min-inline-size:0;inline-size:100%;max-inline-size:100%;min-block-size:2.75rem;padding:.36em .54em;border:1px solid #899e8d;border-radius:.26rem;background:white;font-weight:450}
textarea{resize:vertical}
.session{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:.65rem;max-inline-size:32rem;margin-block:0 1rem}
.preference{display:grid;gap:.65rem;max-inline-size:38rem;margin-block:1.1rem}
details{margin-block:1.15rem;border-block-start:1px solid #c8d2c7}
details p{max-inline-size:48rem;color:#44524a;margin-block:.42rem}
summary{cursor:pointer;font-weight:650}
.save{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem .8rem}
.save p{color:#44524a;font-size:.88em;max-inline-size:34rem}
@media print{
  html{background:white;color:black}
  main{padding:0}
  h1{font-size:24pt}
  .back,.start,.save,details,.note:not(.study-provenance,.study-steps){display:none}
  .panel-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}
  .leg{break-inside:avoid;padding:.45rem}
  input,textarea,select{background:white}
}`;

function page(title, content, script = '') {
  return `<!doctype html>
<html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; form-action 'none'; base-uri 'none'">
<title>${esc(title)}</title><style>${style}</style>${script}</head><body><main>${content}</main></body></html>\n`;
}

function options(values, missing = '未记录') {
  return `<option value="">${missing}</option>${values.map((value)=>`<option>${esc(value)}</option>`).join('')}`;
}

function leg([site,href,source],i) {
  return `<fieldset class="leg" data-study-leg data-site="${esc(site)}" data-study-source="${esc(source)}"><legend>第 ${i + 1} 个网站</legend>
      <a class="start" href="${esc(href)}" target="_blank" rel="noopener noreferrer">打开第 ${i + 1} 个网站（新标签页）</a>
      <div class="fields">
        <label>第一步做了什么<input data-record="first" autocomplete="off" maxlength="120"></label>
        <label>用了几步<input data-record="steps" type="number" min="0" max="999" inputmode="numeric" aria-describedby="study-steps"></label>
        <label>当时怎么说的<textarea data-record="answer" rows="2" maxlength="300"></textarea></label>
        <label>结果<select data-record="result">${options(outcomes)}</select></label>
        <label>卡在哪里<textarea data-record="stuck" rows="2" maxlength="300"></textarea></label>
      </div>
    </fieldset>`;
}

function studyIndex() {
  const choices = Object.entries(pairs).map(([id,{title,ours,other}])=>`<article class="pick"><h2>${esc(title)}</h2>
    <p>${esc(ours[0])} 对 ${esc(other[0])}</p><div class="links">
    <a href="${id}/ours/" aria-label="${esc(`先试 ${ours[0]}（${title}）`)}">先试 ${esc(ours[0])}</a><a href="${id}/reference/" aria-label="${esc(`先试 ${other[0]}（${title}）`)}">先试 ${esc(other[0])}</a>
    </div></article>`).join('');
  return page('同题对照记录',`<a class="back" href="/review/">返回三站预览任务</a>
  <h1>同题对照记录</h1>
  <p class="lead">找第一次用这些站的人。每人用同一部设备试两个首页；同一题轮换先看哪家。每人只做一个 Recode 相关的题，免得第二次已经知道去哪点。</p>
  <div class="panel-grid">${choices}</div>
  <p class="note">开测前确认两个首页都显示简体。Recode 若显示英文，由观察者先在语言菜单选「中文」，再回到首页；这一步不计入任务。繁体单独测试；没能切到简体就如实记录。不提前打开价目或文档。</p>
  <p class="note">本站价目来自本地测试目录。若打不开本地站，可从源码目录运行 <code>npm run demo</code>。开测前确认参考站首页也能打开。不登录、不购买、不调用 API，也不比较网速。</p>`);
}

function studySheet({title,ours,other,prompt,check},order) {
  const sites = [[...ours,'fixture'],[...other,'reference']];
  if (order === 'reference') sites.reverse();
  return page(title,`<a class="back" href="/review/study/">返回选题和顺序</a>
  <h1 id="study-title">${esc(title)}</h1>
  <p class="lead">${esc(prompt)} 不用登录或付款。</p>
  <p class="note" id="study-privacy">给观察者：先确认两个首页都显示简体，再按编号试。不提示入口，不记录姓名、账号、密钥或金额。</p>
  <p class="note study-steps" id="study-steps"><strong>步数怎么算：</strong>${esc(studyStepRule)}</p>
  <section class="instrument" aria-label="观察记录" aria-describedby="study-privacy" data-study-sheet>
    <div class="session">
      <label class="field" for="study-session">场次编号<input id="study-session" data-record="session" autocomplete="off" maxlength="24"></label>
      <label class="field" for="study-device">测试设备<select id="study-device" data-record="device">${options(devices)}</select></label>
    </div>
    <div class="panel-grid">${sites.map(leg).join('')}</div>
    <div class="preference">
      <label class="field" for="study-usable">两站都试过后，觉得哪家更好用？<select id="study-usable" data-record="prefer" data-study-preference aria-describedby="study-preference-note">${options(preferences)}</select></label>
      <label class="field">哪句话需要读两遍？<textarea data-record="wording" rows="2" maxlength="300"></textarea></label>
      <label class="field" for="study-visual">只看界面，哪家更精致？<select id="study-visual" data-record="visual" data-study-preference aria-describedby="study-preference-note">${options(preferences)}</select></label>
      <label class="field" for="study-visual-detail">具体是哪一处？<textarea id="study-visual-detail" data-record="visualDetail" rows="2" maxlength="300"></textarea></label>
      <p id="study-preference-note" role="status">没法对照时，只需记下原因。</p>
    </div>
    <div class="save"><button type="button" data-study-download hidden>下载本场记录</button><p>不上传，也不会自动保存。填完可以下载文本；没填时也可以打印空表。</p></div>
    <p class="note study-provenance">${esc(ours[0])} 用的是本地测试目录，${esc(other[0])} 是公开对照站。测试数据不代表实际价格或可用情况。</p>
  </section>
  <details><summary>做完再打开：观察者怎么核对</summary>
    <p>这场顺序：${esc(sites.map(([site])=>site).join(' → '))}。${esc(check)}</p>
    <p>页面缺少对应内容、界面语言不同，或网络打不开时单独记，不按失败算。</p>
    <p>品牌进站后可见，这不是盲测；不要把一场记录换算成设计分，也不要据此判断真实扣费、开通或售后。</p>
  </details>`,`<script type="module" src="/review/study/record.mjs"></script>`);
}

export function studyPages() {
  return [['',studyIndex()],...Object.entries(pairs).flatMap(([id,pair])=>
    directions.map((order)=>[`${id}/${order}`,studySheet(pair,order)]))];
}
