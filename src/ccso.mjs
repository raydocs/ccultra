import { models } from './assets/catalog.mjs';
import { exampleLink, formatLabels, requestExample, requestParameters, requestTokens, responseExample, sdkConfiguration, sdkLabels } from './assets/examples.mjs';

const vendorNames = { anthropic:'Anthropic', openai:'OpenAI', google:'Google' };

export function routingIllustration() {
  const rays = Array.from({length:48}, (_,i)=>`<path d="M320 27v${i % 4 ? 7 : 15}" transform="rotate(${i*7.5} 320 250)"/>`).join('');
  return `<svg class="api-orbit" viewBox="0 0 640 500" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="api-glow"><stop stop-color="#a5e951" stop-opacity=".22"/><stop offset="1" stop-color="#9be962" stop-opacity="0"/></radialGradient>
      <linearGradient id="api-line" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#9fce74" stop-opacity=".13"/><stop offset=".6" stop-color="#d7fa8f" stop-opacity=".82"/><stop offset="1" stop-color="#c0ef8d" stop-opacity=".22"/></linearGradient>
    </defs>
    <ellipse cx="320" cy="255" rx="310" ry="245" fill="url(#api-glow)"/>
    <g stroke="#b8da9f" stroke-opacity=".27">${rays}<circle cx="320" cy="250" r="194"/><circle cx="320" cy="250" r="173" stroke-dasharray="2 5"/><circle cx="320" cy="250" r="145"/><circle cx="320" cy="250" r="86" stroke-dasharray="3 5"/><path d="M15 250h610M320 16v468" stroke-dasharray="2 9"/></g>
    <g stroke="url(#api-line)" stroke-width="1.3"><ellipse cx="320" cy="250" rx="230" ry="102" transform="rotate(-28 320 250)"/><ellipse cx="320" cy="250" rx="230" ry="102" transform="rotate(28 320 250)"/><path d="m56 332 101-62h163l157-112 112-1M39 209l122-1 159 42 162 86h114"/></g>
    <g fill="#d7fa8f"><circle cx="157" cy="270" r="3.5"/><circle cx="477" cy="158" r="3.5"/><circle cx="482" cy="336" r="3.5"/><circle cx="161" cy="209" r="2.5"/><circle cx="588" cy="157" r="2.5"/><circle cx="56" cy="332" r="2.5"/></g>
  </svg>`;
}

function apiRow(ctx, model, priceUnit, firstInFamily) {
  const {t, esc, href} = ctx;
  const live = ctx.catalog === 'sluice';
  return `<tr role="row" tabindex="-1" data-model-id="${model.id}" data-vendor="${model.vendor}"${live ? ' hidden' : firstInFamily ? ' data-family-start' : ''}>
<th role="rowheader" scope="row"><div class="model-family-heading"><strong>${model.label}</strong>${live ? '' : `<span class="model-family-mark" lang="en">${esc(vendorNames[model.vendor])}</span>`}</div><div class="model-row-meta"><span class="model-id">${model.id}</span>${live ? `<span class="model-price-unit" data-model-price-unit aria-hidden="true" hidden>${priceUnit}</span>` : ''}</div>${!live && model.retained ? `<span class="model-edition">${t('保留版本','保留版本')}</span>` : ''}</th>
${live ? `
<td role="cell" class="price-cell"><span class="stack-label" aria-hidden="true">${t('输入','輸入')}</span><span data-model-input>${t('待公布','待公布')}</span></td>
<td role="cell" class="price-cell"><span class="stack-label" aria-hidden="true">${t('输出','輸出')}</span><span data-model-output>${t('待公布','待公布')}</span></td>
<td role="cell" class="model-state"><span class="model-availability" data-model-state></span><span class="model-id" data-model-formats lang="en"></span></td>` : ''}
<td role="cell" class="model-actions">
  <a class="api-example-link" href="${esc(exampleLink(href('home'),model.id))}" data-example="${esc(model.id)}" aria-label="${t('查看示例','查看範例')}：${esc(model.label)}" hidden>${t('查看示例','查看範例')}</a>
  ${live ? `<div class="api-example-choices" data-model-example-options hidden>
    <span>${t('请求示例','請求範例')}</span><div class="api-example-choices__links" data-model-option-links></div>
  </div>` : ''}
</td>
</tr>`;
}

function catalogRows(ctx, priceUnit) {
  if (ctx.catalog === 'sluice') {
    return Object.entries(vendorNames).map(([vendor,name])=>`<tbody role="rowgroup" data-model-family="${vendor}">
      <tr class="model-family-band" role="row" hidden><th class="model-family-band__cell" role="rowheader" scope="rowgroup" colspan="5"><span><span lang="en">${ctx.esc(name)}</span><small data-model-family-count></small></span></th></tr>
      ${models.filter((model)=>model.vendor === vendor).map((model)=>apiRow(ctx,model,priceUnit,false)).join('')}
    </tbody>`).join('');
  }
  const families = new Set();
  return `<tbody role="rowgroup">${models.map((model)=>{
    const firstInFamily = !families.has(model.vendor);
    families.add(model.vendor);
    return apiRow(ctx,model,priceUnit,firstInFamily);
  }).join('')}</tbody>`;
}

function modelComparison({t,icon,href,esc}) {
  const sides = [t('第一款模型','第一款模型'),t('第二款模型','第二款模型')];
  const fields = [
    ['input',t('标准输入价','標準輸入價')],
    ['output',t('标准输出价','標準輸出價')],
    ['cache-read',t('标准缓存读取价','標準快取讀取價')],
    ['state',t('目录状态','目錄狀態')],
    ['formats',t('请求格式','請求格式')],
    ['long',t('长上下文计费','長上下文計費')],
    ['example',t('接入文档','串接文件')],
  ];
  return `<details class="api-compare" data-api-compare data-compare-home="${esc(href('home'))}" hidden>
    <summary>${icon('chevron')} ${t('比较两款模型','比較兩款模型')}</summary>
    <div class="api-compare__content">
      <fieldset class="api-compare__picker">
        <legend class="sr-only">${t('选择要比较的模型','選擇要比較的模型')}</legend>
        <div class="api-compare__fields">${sides.map((label,i)=>`<div>
          <label for="api-compare-choice-${i}">${label}</label>
          ${sampleSelect(`<select id="api-compare-choice-${i}" data-compare-model disabled><option value="">${t('请选择','請選擇')}</option></select>`,t('请选择','請選擇'),esc)}
        </div>`).join('')}</div>
      </fieldset>
      <p class="api-compare__note" data-compare-note role="status"></p>
      <table class="api-compare__table" role="table" data-compare-table hidden>
        <caption tabindex="-1">${t('公开单价 · 美元 / 百万 Token','公開單價 · 美元／百萬 Token')}</caption>
        <thead role="rowgroup"><tr role="row"><td role="cell" class="api-compare__corner"></td>${sides.map((_,i)=>`<th scope="col" role="columnheader" id="api-compare-column-${i}" data-compare-value="name"></th>`).join('')}</tr></thead>
        <tbody role="rowgroup">${fields.map(([key,label])=>`<tr role="row"${key === 'long' ? ' data-compare-long hidden' : key === 'cache-read' ? ' data-compare-cache-read hidden' : ''}>
          <th scope="row" role="rowheader" id="api-compare-row-${key}">${label}</th>
          ${sides.map((_,i)=>`<td role="cell" headers="api-compare-row-${key} api-compare-column-${i}">
            <span class="api-compare__side" data-compare-short-title="${i}" aria-hidden="true"></span>
            ${key === 'example' ? `<a class="api-example-link" data-compare-value="example">${t('查看示例','查看範例')}</a>` : `<span data-compare-value="${key}"></span>`}
          </td>`).join('')}
        </tr>`).join('')}</tbody>
      </table>
      <div class="api-compare__meta" data-compare-meta hidden>
        <p data-compare-no-format hidden>${t('按当前目录，两款模型没有共同的请求格式。','依目前的目錄，這兩款模型沒有共同的請求格式。')}</p>
        <p>${t('上表列的是标准档单价，不含缓存写入、长上下文和工具调用等费用。实际价格和可调用范围以 API Key 为准。','上表列的是標準級距單價，不含快取寫入、長上下文和工具呼叫等費用。實際價格與可呼叫範圍以 API 金鑰為準。')}</p>
      </div>
      ${estimatePanel({t},true)}
    </div>
  </details>`;
}

function copyControl({t, icon}, target) {
  const link = target === 'example-share-address';
  const setup = target === 'guide-setup-command' || target === 'guide-setup-powershell';
  const example = target === 'guide-request-command';
  const label = link ? t('复制链接','複製連結') :
    setup ? t('复制设置命令','複製設定指令') :
    example ? t('复制示例','複製範例') :
    target === 'guide-sdk-base' ? t('复制 Base URL','複製 Base URL') :
    target === 'guide-request-address' ? t('复制请求地址','複製請求網址') :
    target === 'guide-model-id' ? t('复制模型 ID','複製模型 ID') : t('复制命令','複製指令');
  return `<div class="api-copy-control">
    <button type="button" class="button button--quiet api-copy" command="--copy" commandfor="${target}"${example ? ' aria-describedby="guide-key-requirement"' : ''} disabled>
      ${icon('copy','copy-symbol')}${icon('check','copy-confirm')}${label}
    </button>
    <span class="api-copy-feedback" role="status"></span>
  </div>`;
}

function requestMarkup(example, esc) {
  return requestTokens(example).map(({text,kind})=>kind
    ? `<span class="api-shell-${kind}">${esc(text)}</span>`
    : esc(text)).join('');
}

function samplePicker(t) {
  return `<fieldset class="api-sample-picker">
    <legend class="sr-only">${t('示例语言','範例語言')}</legend>
    <label><input class="sr-only" type="radio" name="ccso-sample" value="curl" data-example-sample checked disabled><span lang="en">curl</span></label>
    <label><input class="sr-only" type="radio" name="ccso-sample" value="python" data-example-sample disabled><span lang="en">Python 3</span></label>
  </fieldset>`;
}

function pythonRun(t) {
  return `<div class="api-python-run" data-example-python-run hidden>
    <p>${t('把示例存为','將範例存成')} <code lang="en">ccso_example.py</code>${t('。设置 API Key 后，在同一个终端运行：','。設定 API 金鑰後，在同一個終端機執行：')}</p>
    <section data-python-run-shell="posix">
      <pre tabindex="0" aria-label="${t('在 Bash 或 Zsh 运行 Python 示例','在 Bash 或 Zsh 執行 Python 範例')}"><code lang="en">export CCSO_API_KEY
python3 ccso_example.py</code></pre>
    </section>
    <section data-python-run-shell="powershell" hidden>
      <pre tabindex="0" aria-label="${t('在 PowerShell 运行 Python 示例','在 PowerShell 執行 Python 範例')}"><code lang="en">py -3 ccso_example.py</code></pre>
      <p>${t('如果找不到','若找不到')} <code lang="en">py</code>${t('，确认已安装 Python 3，再试','，請確認已安裝 Python 3，再試')} <code lang="en">python ccso_example.py</code>。</p>
      <p>${t('用完后，可以用','用完後，可以用')} <code lang="en">Remove-Item Env:CCSO_API_KEY</code> ${t('清除当前终端的 API Key。','清除目前終端機的 API 金鑰。')}</p>
    </section>
  </div>`;
}

function keySetup(ctx) {
  const {t,icon,href,esc} = ctx;
  const command = `printf '%s' '${t('请输入 CCSO API Key：','請輸入 CCSO API 金鑰：')}'; IFS= read -rs CCSO_API_KEY; printf '\\n'`;
  const powershell = `$env:CCSO_API_KEY = ([System.Net.NetworkCredential]::new('', (Read-Host 'CCSO API Key' -AsSecureString))).Password`;
  const terminalPanel = (id, shell, setup) => `<div class="api-setup__terminal">
    <div class="api-panel-top"><span lang="en">${icon('terminal')} ${shell}</span>${copyControl(ctx,id)}</div>
    <pre tabindex="0" aria-label="${shell} · ${t('设置 API Key 的命令','設定 API 金鑰的指令')}"><code id="${id}">${esc(setup)}</code></pre>
  </div>`;
  return `<details class="api-setup">
    <summary>${t('如何在终端设置 API Key','如何在終端機設定 API 金鑰')}</summary>
    <div class="api-setup__content">
      <div class="api-setup__picker" data-setup-picker hidden>
        <label for="guide-setup-shell">${t('你用的终端','你使用的終端機')}</label>
        ${sampleSelect(`<select id="guide-setup-shell" data-setup-shell disabled>
          <option value="posix" lang="en">Bash / Zsh</option>
          <option value="powershell" lang="en">PowerShell (Windows)</option>
        </select>`,'Bash / Zsh',esc)}
      </div>
      <p>${t('在终端运行下面的命令。看到提示后，粘贴 API Key 并按回车。终端不会显示原文，不要把 API Key 粘贴到网页里。','在終端機執行下面的指令。看到提示後，貼上 API 金鑰並按 Enter。終端機不會顯示原文，不要把 API 金鑰貼到網頁上。')}</p>
      <div class="api-setup__shell" data-setup-shell-panel="posix">
        ${terminalPanel('guide-setup-command','Bash / Zsh',command)}
        <p>${t('在同一个终端运行请求示例。','在同一個終端機執行請求範例。')}</p>
      </div>
      <div class="api-setup__shell" data-setup-shell-panel="powershell" hidden>
        ${terminalPanel('guide-setup-powershell','PowerShell',powershell)}
        <p>${t('此设置只对当前终端及从这里启动的程序生效。请在同一个 PowerShell 终端运行 Python 3 示例（需先安装 Python 3）。','此設定只對目前的終端機和從這裡啟動的程式生效。請在同一個 PowerShell 終端機執行 Python 3 範例（需先安裝 Python 3）。')}</p>
        <button class="button button--quiet" type="button" data-setup-open-python>${t('查看 Python 示例','查看 Python 範例')}</button>
      </div>
      <a class="api-setup__link" href="${href('console','keys')}" data-api-key-preview>${t('预览 API Key 页面','預覽 API 金鑰頁面')} ${icon('arrow')}</a>
    </div>
  </details>`;
}

function responsePanel({t,esc}, response) {
  const code = (value)=>`<code lang="en">${value}</code>`;
  return `<details class="api-response" data-example-response${response ? '' : ' hidden'}>
    <summary>${t('返回示例与核对方法','回應範例與核對方法')}</summary>
    <div class="api-response__content">
      <p>${t('把 curl 命令开头改成','將 curl 指令開頭改成')} <code lang="en">curl -i</code>${t('，就能看到 HTTP 状态码；Python 3 示例会直接显示。2xx 只说明 HTTP 请求成功，还要核对返回内容。','，就能看到 HTTP 狀態碼；Python 3 範例會直接顯示。2xx 只代表 HTTP 請求成功，仍要核對回應內容。')}</p>
      <p>${t('这里只展示正文相关字段，不是实时响应。','這裡只顯示正文相關欄位，不是即時回應。')}</p>
      <p class="api-response__path"><span>${t('示例中的正文','範例中的正文')}</span><code lang="en" data-response-path>${response ? esc(response.textPath) : ''}</code></p>
      <p class="api-response__raw-note" data-response-raw-note hidden>${t(`解析原始 JSON 时，在 ${code('output')} 中找 ${code('type')} 为 ${code('message')} 的项，再从相应的 ${code('content')} 中读取 ${code('output_text')} 项的 ${code('text')}。不要写死数组下标。`,`解析原始 JSON 時，從 ${code('output')} 找出 ${code('type')} 為 ${code('message')} 的項目，再從對應的 ${code('content')} 讀取 ${code('output_text')} 項目的 ${code('text')}。不要寫死陣列索引。`)}</p>
      <pre tabindex="0" aria-label="${t('响应正文示例','回應正文範例')}"><code data-response-body>${response ? esc(JSON.stringify(response.body,null,2)) : ''}</code></pre>
    </div>
  </details>`;
}

function parameterPanel(ctx, parameters, sdk) {
  const {t,esc} = ctx;
  const fields = [
    ['guide-model-id',t('模型 ID','模型 ID'),parameters?.modelId],
    ['guide-request-address',t('完整请求地址','完整請求網址'),parameters?.address,'POST'],
  ];
  return `<details class="api-parameters" data-example-parameters${parameters ? '' : ' hidden'}>
    <summary>${t('接入地址和模型 ID','串接網址與模型 ID')}</summary>
    <div class="api-parameters__content">
      <p data-parameter-status hidden></p>
      <dl>
        <div class="api-parameters__sdk" data-sdk-parameters${sdk ? '' : ' hidden'}>
          <dt><span lang="en">Base URL</span><span class="api-parameters__method" lang="en" data-sdk-name>${esc(sdkLabels[sdk?.sdk] ?? '')}</span></dt>
          <dd>
            <code id="guide-sdk-base" lang="en" tabindex="-1">${esc(sdk?.baseUrl ?? '')}</code>${copyControl(ctx,'guide-sdk-base')}
            <span class="api-parameters__sdk-note" data-sdk-note${sdk?.version ? '' : ' hidden'}>${t('使用 Gemini API（非 Vertex AI），将 API 版本设为','使用 Gemini API（並非 Vertex AI），將 API 版本設為')} <code lang="en" data-sdk-version>${esc(sdk?.version ?? '')}</code>。</span>
          </dd>
        </div>
        ${fields.map(([id,label,value,method])=>`<div>
        <dt>${label}${method ? `<span class="api-parameters__method" lang="en">${method}</span>` : ''}</dt>
        <dd><code id="${id}" lang="en" tabindex="-1">${esc(value ?? '')}</code>${copyControl(ctx,id)}</dd>
      </div>`).join('')}</dl>
      <p data-parameter-path-note${parameters?.modelInAddress ? '' : ' hidden'}>${t('请求地址已包含模型 ID。','請求網址已包含模型 ID。')}</p>
    </div>
  </details>`;
}

function requestTroubleshooting({t,icon}) {
  const code = (value)=>`<code lang="en">${value}</code>`;
  const cases = [
    [401,t('检查 API Key','檢查 API 金鑰'),[
      t(`响应头里有 ${code('X-Fells-Deny: key')} 时，先确认请求带的是 CCSO 的 API Key，再检查 Key、账号和项目是否可用。`,`回應標頭有 ${code('X-Fells-Deny: key')} 時，先確認請求帶的是 CCSO 的 API 金鑰，再檢查金鑰、帳號和專案是否可用。`),
      t(`值为 ${code('upstream')} 时，说明请求是上游服务拒绝的，不必先换本站的 Key。`,`值若是 ${code('upstream')}，代表上游服務拒絕了請求，不用先換 CCSO 的金鑰。`),
    ]],
    [402,t('区分额度和账单','分辨額度與帳單問題'),[
      t(`正文出现 ${code('API allowance exhausted')}，表示 API 额度已用完。`,`回應內文出現 ${code('API allowance exhausted')}，表示 API 額度已用完。`),
      t(`出现 ${code('unsettled bills')} 时，先处理未结清的账单。重复发请求不会恢复调用。`,`出現 ${code('unsettled bills')} 時，請先處理未結清的帳單。重送請求不會恢復呼叫。`),
    ]],
    [404,t('核对请求地址和模型','核對請求網址與模型'),[
      t(`对照接入文档里的完整请求地址，先看路径有没有写错，例如重复加了 ${code('/v1')}。再核对模型 ID 和所选接口。只凭 404 不能判断模型已下架。`,`對照串接文件中的完整請求網址，先看路徑是否寫錯，例如多加了一次 ${code('/v1')}。再核對模型 ID 和選用的介面。光看 404，無法判斷模型是否已下架。`),
    ]],
    [429,t('区分临时限流和配额上限','分辨暫時限流與配額上限'),[
      t(`如果正文提示临时限流，且响应头里有 ${code('Retry-After')}，等到指定时间再试。`,`如果回應內文顯示暫時限流，且標頭有 ${code('Retry-After')}，請等到指定時間再試。`),
      t('如果正文说 API Key 的请求数、Token 数或金额已到上限，先核对这把 Key 的配额，不要反复重试。','如果回應內文顯示 API 金鑰的請求次數、Token 數或金額已達上限，請先核對這組金鑰的配額，不要一直重試。'),
    ]],
  ];
  return `<section class="api-troubleshoot" aria-labelledby="api-errors">
    <header>
      <h3 id="api-errors" tabindex="-1">${t('调用失败怎么查？','呼叫失敗怎麼查？')}</h3>
      <p>${t(`先看 HTTP 状态码，再对照返回的错误信息。如果用的是 curl，下次发请求时把 ${code('curl')} 改成 ${code('curl -i')}，就能同时看到状态码、响应头和正文。Python 3 示例会直接显示状态码。调用失败时，下面提到的响应头只要有返回，也会一起显示。`,`先看 HTTP 狀態碼，再對照回傳的錯誤訊息。如果用的是 curl，下次送出請求時把 ${code('curl')} 改成 ${code('curl -i')}，就能同時看到狀態碼、回應標頭和內文。Python 3 範例會直接顯示狀態碼。呼叫失敗時，下方提到的標頭若有回傳，也會一併顯示。`)}</p>
    </header>
    ${cases.map(([status,label,paragraphs])=>`<details>
      <summary>${icon('chevron')}${code(status)} <span>${label}</span></summary>
      <div class="api-troubleshoot__answer">${paragraphs.map((p)=>`<p>${p}</p>`).join('')}</div>
    </details>`).join('')}
    <footer class="api-troubleshoot__foot">
      <p>${t(`看到 ${code('X-Should-Retry: false')} 时，不要自动重试。排查时可以记下 ${code('X-Request-Id')}（如果有）。不要分享 API Key 或完整日志。`,`看到 ${code('X-Should-Retry: false')} 時，不要自動重試。排查時可以記下 ${code('X-Request-Id')}（如果有）。不要分享 API 金鑰或完整記錄。`)}</p>
      <a class="api-local-return" href="#guide-title">${icon('arrow')}${t('返回请求示例','返回請求範例')}</a>
    </footer>
  </section>`;
}

function estimatePanel({t}, paired = false) {
  const id = paired ? 'api-compare-estimate' : 'api-estimate';
  const title = paired ? t('估算两款模型的费用','估算兩款模型的費用') : t('估算费用','估算費用');
  const basis = t('估算时，命中缓存的输入也按未命中的费率算，不含联网搜索等附加费用。','估算時，命中快取的輸入也按未命中的費率計算，不含網路搜尋等附加費用。');
  const field = (name,label,min) => `<div class="api-estimate__field"><label for="${id}-${name}">${label}</label>
    <input id="${id}-${name}" name="${name}" type="number" inputmode="numeric" min="${min}" max="${Number.MAX_SAFE_INTEGER}" step="1" required aria-invalid="false" aria-describedby="${id}-usage">
  </div>`;
  const cost = (key,label) => `<span class="api-estimate__cost" data-estimate-cost="${key}"><span>${label}</span> <span data-estimate-cost-amount></span></span>`;
  const result = `<strong data-estimate-amount></strong> <span data-estimate-breakdown></span>
    <span class="api-estimate__costs" data-estimate-costs hidden>
      ${cost('input',t('输入费用','輸入費用'))}
      ${cost('output',t('输出费用','輸出費用'))}
      ${cost('fixed',t('固定请求费','固定請求費'))}
    </span>`;
  const columns = paired ? `<div class="api-estimate__results" data-estimate-results hidden>
    <p class="api-estimate__basis" data-estimate-basis>${basis}</p>${[0,1].map((i)=>`
    <div data-estimate-result>
      <span id="${id}-model-${i}" data-estimate-result-model lang="en"></span>
      ${result}
      <a class="api-example-link" data-estimate-example aria-labelledby="${id}-example-${i} ${id}-model-${i}" hidden><span id="${id}-example-${i}">${t('查看请求示例','查看請求範例')}</span></a>
    </div>`).join('')}
  </div>` : '';
  return `<details class="api-estimate${paired ? ' api-estimate--pair' : ''}" ${paired ? 'data-compare-estimate hidden' : 'data-api-estimate'}>
    <summary id="${id}-title">${title}</summary>
    <div class="api-estimate__content">
      ${paired ? '' : `<p class="api-estimate__model" data-estimate-model hidden></p>
      <p data-estimate-unavailable>${t('选好模型后才能估算。','選好模型後才能估算。')}</p>`}
      <form action="${paired ? `#${id}-title` : '#guide'}" method="get" aria-labelledby="${id}-title" autocomplete="off" novalidate hidden>
        <div class="api-estimate__inputs">
          <fieldset class="api-estimate__tokens">
            <legend>${t('每次请求','每次請求')}</legend>
            <div class="api-estimate__fields">
              ${field('inputTokens',t('输入 Token（含缓存）','輸入 Token（含快取）'),0)}
              ${field('outputTokens',t('输出 Token','輸出 Token'),0)}
            </div>
          </fieldset>
          ${field('requests',t('调用次数','呼叫次數'),1)}
        </div>
        <p class="api-estimate__usage" id="${id}-usage">${paired ? t('按同一组用量估算两款模型。','兩款模型以相同用量估算。') : ''}${t('填写全部输入 Token，包括命中缓存的部分。各次请求用量不同，请分开估算。','請填寫全部輸入 Token，包括命中快取的部分。各次請求用量不同，請分開估算。')}</p>
        <p class="api-estimate__error" id="${id}-error" role="status" data-estimate-error></p>
        <div class="api-estimate__action">
          <button class="button button--quiet" type="submit">${t('计算费用','計算費用')}</button>
          <output for="${id}-inputTokens ${id}-outputTokens ${id}-requests"${paired ? ' class="sr-only"' : ''} data-estimate-output aria-live="polite" aria-atomic="true">${paired ? '' : result}</output>
          ${columns}
        </div>
        <p class="api-estimate__terms">${paired ? t('能估算费用，不代表现在可以调用。','能估算費用，不代表目前可以呼叫。') : basis}${t('实际扣费以 API Key 适用的计费规则和用量为准。','實際扣款以 API 金鑰適用的計費規則與用量為準。')}</p>
      </form>
    </div>
  </details>`;
}

function sampleSelect(markup, value, esc) {
  return `<span class="api-sample-select">${markup}<span class="api-sample-select__view" aria-hidden="true"><span data-sample-selected>${esc(value)}</span></span></span>`;
}

function modelSelect(ctx, attribute) {
  const live = ctx.catalog === 'sluice';
  const options = live ? '' : models.map(({id,label})=>`<option value="${id}">${label}</option>`).join('');
  return sampleSelect(`<select ${attribute} disabled>${options}</select>`,live ? '—' : models[0].label,ctx.esc);
}

function formatSelect({t,esc}, attribute) {
  return sampleSelect(`<select ${attribute} aria-label="${t('接口','介面')}" hidden></select>`,'—',esc);
}

function snippet(ctx) {
  const {t, icon, esc, brand} = ctx;
  const first = models[0];
  const live = ctx.catalog === 'sluice';
  const hans = ctx.locale === 'zh-Hans';
  const endpoint = `https://${brand.domain}`;
  const format = 'anthropic-messages';
  const example = live ? '' : requestExample(first,endpoint,hans,format);
  const parameters = live ? null : requestParameters(first,endpoint,format);
  const response = live ? null : responseExample(format,hans);
  const command = `<pre aria-label="${t('请求命令','請求指令')}" tabindex="0"${live ? ' inert' : ''}><code id="hero-request-command" data-hero-code>${requestMarkup(example,esc)}</code></pre>`;
  return `<div class="api-console-art app-frame" data-visual data-moment="cursor-spotlight" data-moment-opts='{"rest":[0.64,0.35],"radius":420}'>
      <div class="api-specimen" role="group" aria-labelledby="api-specimen-title" data-hero-example>
        <div class="api-specimen-heading"><h2 id="api-specimen-title">${t('请求示例','請求範例')}</h2></div>
        <div class="api-specimen-body">
          <label class="api-specimen-model"><span>${t('模型','模型')}</span>${modelSelect(ctx,'data-hero-model')}</label>
          <div class="api-specimen-format"><span>${t('接口','介面')}</span><strong data-hero-format>${live ? '—' : formatLabels['anthropic-messages']}</strong>${formatSelect(ctx,'data-hero-format-select')}</div>
        </div>
        <div class="api-specimen-top">
          <span class="api-specimen-command" lang="en"><code class="api-specimen-route" data-hero-route${parameters ? '' : ' hidden'}><b>POST</b><span data-hero-request-path>${parameters ? esc(new URL(parameters.address).pathname) : ''}</span></code><span class="api-specimen-shell">${icon('terminal')} curl · Bash / Zsh</span></span>
          ${copyControl(ctx,'hero-request-command')}
        </div>
        <div class="api-specimen-result">
          ${command}
          ${live ? `<div class="api-specimen-state" data-hero-catalog-status role="status">
            <strong>${t('模型目录未加载','模型目錄尚未載入')}</strong>
            <p>${t('可以先查看 API Key 的设置步骤。','可以先查看 API 金鑰的設定步驟。')}</p>
          </div>` : ''}
          <div class="api-specimen-response" data-hero-response${response ? '' : ' hidden'}>
            <p><span class="api-specimen-response__example-label">${t('返回示例','回應範例')}</span><span class="api-specimen-response__path-label">${t('示例字段','範例欄位')}</span></p>
            <code data-hero-response-path lang="en">${esc(response?.textPath ?? '')}</code>
            <blockquote data-hero-response-text>${esc(response?.text ?? '')}</blockquote>
          </div>
        </div>
        <div class="api-specimen-foot"><span data-hero-example-note>${live ? t('网页不会调用模型。','網頁不會呼叫模型。') : t('网页不会执行这条命令。','網頁不會執行這行指令。')}</span><a href="#guide">${t('查看接入步骤','查看串接步驟')} ${icon('chevron')}</a></div>
      </div>
    </div>`;
}

export function home(ctx) {
  const {t, icon, brand, esc, href, locale} = ctx;
  const live = ctx.catalog === 'sluice';
  const example = live ? t('读取模型目录需要 JavaScript。','讀取模型目錄需要 JavaScript。') : requestExample(models[0], `https://${brand.domain}`, locale === 'zh-Hans');
  const parameters = live ? null : requestParameters(models[0],`https://${brand.domain}`,'anthropic-messages');
  const sdk = live ? null : sdkConfiguration(models[0],`https://${brand.domain}`,'anthropic-messages');
  const vendorButtons = [['all',t('全部厂商','所有廠商')],...Object.entries(vendorNames)].map(([key,label])=>`<button type="button" data-vendor-filter="${key}" aria-pressed="${key==='all'}" disabled>${label}</button>`).join('');
  const directoryTitle = live ? t('模型和价格','模型與價格') : t('模型目录','模型目錄');
  const priceUnit = t('美元 / 百万 Token','美元／百萬 Token');
  return `<section class="api-hero hero" aria-labelledby="api-title" data-enter>
  <div class="wrap api-hero-wrap">
    <div class="api-top-grid">
      <div class="api-hero-copy hero-text">
        <p class="api-eyebrow"><span aria-hidden="true"></span>Claude · GPT · Gemini</p>
        <h1 id="api-title">多模型 <span class="api-title__latin" lang="en">API</span></h1>
        <p class="api-lede"><span>${t('模型以新版本为主。','模型以新版本為主。')}</span><span>${t('输入和输出分别按 Token 计费。','輸入和輸出分別按 Token 計費。')}</span></p>
        <div class="api-actions"><a class="button button--primary" href="#models"${live ? ' data-hero-price' : ''}>查看${directoryTitle}</a></div>
      </div>
      ${snippet(ctx)}
    </div>
  </div>
</section>
<section id="models" class="api-directory" aria-labelledby="api-model-heading" tabindex="-1" data-landing-target data-market-models data-api-formats="${Object.keys(formatLabels).join(' ')}" data-model-filter-key="ccultra.model-filters.ccso">
    <div class="wrap" id="api-model-title" role="group" tabindex="-1" aria-labelledby="api-model-heading" data-landing-target>
      <div class="api-directory-title"><h2 id="api-model-heading" data-landing-title>${directoryTitle}</h2>${live ? `<p id="api-model-price-unit">${priceUnit}</p>` : ''}</div>
      <div class="api-directory-controls">
        <div class="api-filters" role="group" aria-label="${t('按厂商筛选','依廠商篩選')}">${vendorButtons}</div>
        <label class="api-search">${icon('search')}<span class="sr-only">${t('搜索模型','搜尋模型')}</span><input type="search" placeholder="${t('搜索模型名称或 ID','搜尋模型名稱或 ID')}" aria-controls="api-model-rows" data-model-search disabled></label>
      </div>
      <div class="api-directory-status">
        <p class="api-directory-note" role="status" data-catalog-note>${live ? t('读取模型和价格需要 JavaScript。','讀取模型與價格需要 JavaScript。') : t('目录预览。价格和开放状态尚未公布。','目錄預覽。價格與開放狀態尚未公布。')}</p>
        ${live ? `<p class="api-directory-note" data-catalog-key-scope hidden>${t('能否调用，还要看 API Key 的权限。','能否呼叫，還要看 API 金鑰的權限。')}</p>
        <button class="button button--quiet" type="button" data-catalog-retry hidden>${t('重试','重試')}</button>
        <noscript>
          <div data-catalog-noscript>
            <a class="api-local-return" href="#guide-title">${t('先看接入步骤','先看串接步驟')}</a>
            <a class="api-local-return" href="#faq">${t('查看常见问题','查看常見問題')}</a>
          </div>
        </noscript>` : ''}
        <button class="button button--quiet" type="button" data-model-reset hidden>${t('清除筛选','清除篩選')}</button>
      </div>
      ${live ? modelComparison(ctx) : ''}
      <div class="api-table-wrap" tabindex="0" role="region" aria-labelledby="api-model-heading" data-model-table${live ? ' hidden' : ''}>
        <table class="api-table${live ? ' api-table--grouped' : ' api-table--preview'}" id="api-model-rows" role="table"${live ? ' aria-describedby="api-model-price-unit"' : ''}>
          <caption class="sr-only">${live ? t('模型价目','模型價目') : t('模型列表','模型清單')}</caption>
          <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">${t('模型','模型')}</th>${live ? `<th role="columnheader" scope="col">${t('输入价','輸入價格')}</th><th role="columnheader" scope="col">${t('输出价','輸出價格')}</th><th role="columnheader" scope="col">${t('目录状态','目錄狀態')}</th>` : ''}<th role="columnheader" scope="col"><span class="sr-only">${t('请求示例','請求範例')}</span></th></tr></thead>
          ${catalogRows(ctx,priceUnit)}
        </table>
      </div>
    </div>
</section>
<section class="api-guide" id="guide" aria-labelledby="api-guide-title" tabindex="-1" data-landing-target>
  <div class="wrap api-guide-layout">
    <div class="api-guide-copy" id="guide-title" role="group" tabindex="-1" aria-labelledby="api-guide-title" data-landing-target>
      <div class="api-guide-heading">
        <h2 id="api-guide-title" data-landing-title>${t('接入文档','串接文件')}</h2>
        <a class="api-local-return" href="#api-model-title">${icon('arrow')}${live ? t('返回模型和价格','返回模型與價格') : t('返回模型目录','返回模型目錄')}</a>
      </div>
      <p class="api-guide-prerequisite" id="guide-key-requirement"><strong>${t('运行前','執行前')}</strong> <span>${t('先准备好能调用所选模型的 CCSO','請先備妥可呼叫所選模型的 CCSO')} <span class="api-guide-key-name">${t('API Key','API 金鑰')}</span>。${ctx.live ? '' : t('预览页不能创建密钥。','預覽頁無法建立金鑰。')}</span></p>
      ${keySetup(ctx)}
    </div>
    <div class="api-code-panel app-frame" role="group" aria-labelledby="api-request-title" data-guide>
      <div class="api-panel-top"><h3 id="api-request-title" tabindex="-1">${t('请求示例','請求範例')}</h3>${samplePicker(t)}${copyControl(ctx,'guide-request-command')}</div>
      <div class="api-fields">
        <label><span>${t('模型','模型')}</span>${modelSelect(ctx,'data-example-model')}</label>
        <div class="api-format"><span>${t('接口','介面')}</span><strong data-example-format>${live ? '—' : formatLabels['anthropic-messages']}</strong>${formatSelect(ctx,'data-example-format-select')}</div>
      </div>
      <div class="api-command-options">
        ${parameterPanel(ctx,parameters,sdk)}
        <details class="api-price-detail" data-example-rates hidden>
          <summary>${t('查看模型价格','查看模型價格')}</summary>
          <dl data-rate-list></dl>
          <p data-rate-threshold hidden></p>
        </details>
      </div>
      ${pythonRun(t)}
      <pre tabindex="0" aria-label="${t('请求示例代码','請求範例程式碼')}"><code id="guide-request-command" data-example-code>${requestMarkup(example,esc)}</code></pre>
      <p class="api-code-note" data-example-note>${live ? t('网页不会发送请求。','網頁不會送出請求。') : t('这是默认模型的示例。切换模型需要 JavaScript。','這是預設模型的範例。切換模型需要 JavaScript。')}</p>
      ${live ? `<button class="button button--quiet" type="button" data-catalog-retry hidden>${t('重新读取模型目录','重新讀取模型目錄')}</button>` : ''}
      ${responsePanel(ctx,live ? null : responseExample('anthropic-messages',locale === 'zh-Hans'))}
      <a class="api-error-jump" href="#api-errors">${t('调用出错了？按状态码排查','呼叫出錯了？依狀態碼排查')} ${icon('chevron')}</a>
      <div class="api-share" hidden>
        <span>${t('链接会保留所选模型、接口和示例语言。','連結會保留所選模型、介面及範例語言。')}</span>
        ${copyControl(ctx,'example-share-address')}
        <input id="example-share-address" type="url" readonly hidden aria-label="${t('请求示例链接','請求範例連結')}">
      </div>
      ${estimatePanel(ctx)}
    </div>
  </div>
</section>
<section class="api-faq" aria-labelledby="api-faq-title">
  <div class="wrap api-faq-layout">
    <div class="api-faq-content" id="faq" role="group" tabindex="-1" aria-labelledby="api-faq-title" data-landing-target>
      <h2 id="api-faq-title" data-landing-title>${t('常见问题','常見問題')}</h2>
      <div class="api-questions">
        <details>
          <summary>${t('调用怎么计费？','呼叫如何計費？')}</summary>
          <p>${t('文本模型按用量收费。输入和输出分别计价；缓存和长上下文如有单独价格，以对应档位为准。','文字模型按用量收費。輸入和輸出分開計價；快取和長上下文若另有價格，以對應級距為準。')}
            ${live ? `<a class="api-local-return" href="#api-model-title">${icon('arrow')}${t('查看模型单价','查看模型單價')}</a>` : ''}
          </p>
        </details>
        <details><summary>${t('Claude Code 套餐包含 CCSO 的 API 额度吗？','Claude Code 方案包含 CCSO 的 API 額度嗎？')}</summary><p>${t('不包含。CCSO 的 API 调用单独计费。','不包含。CCSO 的 API 呼叫另外計費。')}</p></details>
        <details><summary>${t('模型更新后，需要修改代码吗？','模型更新後，需要修改程式碼嗎？')}</summary><p>${t('要使用新版本，请在代码里改用新版本的模型 ID。旧 ID 不会自动指向新版本。','要使用新版本，請在程式碼中改用新版本的模型 ID。舊 ID 不會自動指向新版本。')}</p></details>
      </div>
    </div>
    ${requestTroubleshooting(ctx)}
  </div>
</section>`;
}
