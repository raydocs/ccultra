// ClaudCC · an activation walkthrough, with a real usable selector and no live orders.
import { anthropicRegionNote, subscriptionOffers } from './subscriptions.mjs';

function modeCards(t, orders, liveCatalog, supportHandoff) {
  return [
    {
      key: 'choose',
      label: t('选套餐', '選方案'),
      sub: t('下单前', '下單前'),
      title: t('独享还是共享？', '獨享還是共享？'),
      icon: 'layers',
      choices: [
        ['dedicated', 'user', t('独享', '獨享'), t('单人使用', '單人使用'), t('独享价格', '獨享價格')],
        ['shared', 'layers', t('共享', '共享'), t('多人共用账号额度', '多人共用帳號額度'), t('共享价格', '共享價格')],
      ],
    },
    {
      key: 'before',
      label: t('等开通', '等候開通'),
      sub: t('付款后', '付款後'),
      title: supportHandoff ? t('在客服工单里看进度', '在客服工單中查看進度') : t('在订单里看进度', '在訂單中查看進度'),
      icon: 'clock',
      next: [t('预览订单页', '預覽訂單頁'), orders],
      rows: supportHandoff ? [
        [t('收款确认', '款項確認'), t('由客服核实', '由客服核對')],
        [t('开通方式', '開通方式'), t('确认到账后人工开通', '確認入帳後人工開通')],
      ] : [
        [t('订单状态', '訂單狀態'), t('等待开通', '等待開通')],
        [t('开通时间', '開通時間'), t('以订单为准', '以訂單為準')],
      ],
      note: supportHandoff ? '' : t('还没开通时，不用反复登录。', '還沒開通時，不用反覆登入。'),
    },
    {
      key: 'after',
      label: t('开始使用', '開始使用'),
      sub: t('开通后', '開通後'),
      title: supportHandoff ? t('先按工单里的说明设置', '先依工單中的說明設定') : t('按说明设置，再打开工具', '依說明設定，再開啟工具'),
      icon: 'terminal',
      next: [t('查看开通后的设置', '查看開通後的設定'), '#claudcc-guide-opened'],
      rows: supportHandoff ? [
        [t('试用', '試用'), t('在 Claude Code 里发一条消息', '在 Claude Code 中傳一則訊息')],
        [t('验收', '驗收'), t('试用无误后回工单确认', '試用無誤後回工單確認')],
      ] : [
        [t('需要做什么', '需要做什麼'), t('按订单说明完成设置', '依訂單說明完成設定')],
        [t('有效期', '有效期限'), t('在订单里查看', '在訂單中查看')],
      ],
    },
  ];
}

function waitingOrderPreview({href, locale}) {
  return `${href('console')}?step=before&amp;lang=${locale}#orders`;
}

function activationExhibit(ctx) {
  const {t, icon} = ctx;
  return `<div class="claudcc-handoff" aria-labelledby="claudcc-handoff-title" role="group" data-visual>
    <svg class="claudcc-handoff__graphic" viewBox="0 0 720 400" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M452-46C436 84 500 126 602 165S735 257 706 418M488-46C472 69 528 107 625 143S768 241 739 418M524-46C509 56 555 87 650 122S800 226 772 418M560-46C547 42 585 67 675 101S833 212 805 418" />
      <path class="claudcc-handoff__signal" d="M-12 323h146c44 0 64-20 83-54l44-78c17-30 46-44 78-44h166c37 0 57-16 77-46l74-110" />
      <circle cx="260" cy="193" r="6" /><circle cx="505" cy="147" r="4" />
    </svg>
    <div class="claudcc-handoff__header">
      <h2 id="claudcc-handoff-title">${t('从订单到终端', '從訂單到終端機')}</h2>
      <span class="claudcc-handoff__sample">${t('开通示例', '開通範例')}</span>
    </div>
    <ol class="claudcc-handoff__steps" role="list">
      <li class="claudcc-handoff__order">
        <p class="claudcc-handoff__step"><span aria-hidden="true">01</span> ${t('订单预览', '訂單預覽')}</p>
        <dl class="claudcc-handoff__state"><dt>${t('订单状态', '訂單狀態')}</dt><dd>${t('等待开通', '等候開通')}</dd></dl>
        <a class="claudcc-handoff__order-link" href="${waitingOrderPreview(ctx)}">${t('查看订单示例', '查看訂單範例')}${icon('arrow')}</a>
      </li>
      <li class="claudcc-handoff__shell">
        <p class="claudcc-handoff__step"><span aria-hidden="true">02</span> ${t('开通后', '開通後')}</p>
        <p class="claudcc-handoff__command"><span aria-hidden="true">$</span><code lang="en">claude</code></p>
        <p class="claudcc-handoff__instruction">${t('按开通说明完成设置后，在项目目录运行。', '依開通說明完成設定後，在專案目錄執行。')}</p>
        <a class="claudcc-handoff__guide-link" href="#claudcc-guide-opened">${t('查看开通后的设置', '查看開通後的設定')}${icon('arrow')}</a>
      </li>
    </ol>
  </div>`;
}

function activationPreview(ctx, liveCatalog, supportHandoff) {
  const {t, icon} = ctx;
  const modes = modeCards(t, waitingOrderPreview(ctx), liveCatalog, supportHandoff);
  return `<section class="claudcc-walkthrough-section" id="walkthrough" tabindex="-1" aria-labelledby="claudcc-walkthrough-title" data-landing-target><div class="wrap claudcc-walkthrough">
    <div class="claudcc-walkthrough__head">
      <h2 class="claudcc-walkthrough__brand" id="claudcc-walkthrough-title" data-landing-title>${icon('terminal')} ${t('开通流程', '開通流程')}</h2>
    </div>
    <fieldset class="claudcc-stages">
      <legend class="sr-only">${t('选择要查看的开通步骤', '選擇要查看的開通步驟')}</legend>
      ${modes.map((mode, i) => `<input id="cc-preview-${mode.key}" name="cc-preview" class="claudcc-stage-input" type="radio" value="${mode.key}" aria-controls="cc-panel-${mode.key}" ${i === 0 ? 'checked' : ''}>
        <label class="claudcc-stage-label" for="cc-preview-${mode.key}">
          <span class="claudcc-stage-label__number" aria-hidden="true">0${i + 1}</span>
          <span>${mode.label}</span>
        </label>`).join('')}
      ${modes.map((mode) => `<div class="claudcc-stage-pane claudcc-stage-pane--${mode.key}" id="cc-panel-${mode.key}">
        <div class="claudcc-stage-pane__summary">
          <div class="claudcc-stage-pane__phase"><span class="claudcc-stage-pane__icon">${icon(mode.icon)}</span><span>${mode.sub}</span></div>
          <h3>${mode.title}</h3>
        </div>
        <div class="claudcc-stage-pane__spec">
          ${mode.choices ? liveCatalog ? `<ul class="claudcc-stage-pair claudcc-stage-pair--links" role="list">
            ${mode.choices.map(([kind, glyph, , detail, priceLabel]) => `<li><a href="#offers-${kind}-title"><span class="claudcc-stage-pair__title">${icon(glyph)}${priceLabel}${icon('arrow', 'claudcc-stage-pair__arrow')}</span><span class="claudcc-stage-pair__detail">${detail}</span></a></li>`).join('')}
          </ul>` : `<dl class="claudcc-stage-pair">
            ${mode.choices.map(([, glyph, label, detail]) => `<div><dt>${icon(glyph)}${label}</dt><dd>${detail}</dd></div>`).join('')}
          </dl>` : `<dl class="claudcc-stage-pane__facts">
            ${mode.rows.map(([label, detail]) => `<div><dt>${label}</dt><dd>${detail}</dd></div>`).join('')}
          </dl>`}
          ${mode.note ? `<p class="claudcc-stage-pane__note">${mode.note}</p>` : ''}
        </div>
        ${mode.next ? `<div class="claudcc-stage-pane__next">
          <a class="button button--primary" href="${mode.next[1]}">${mode.next[0]}</a>
        </div>` : ''}
      </div>`).join('')}
    </fieldset>
  </div></section>`;
}

function plan(t, icon, shared) {
  const name = shared ? t('共享套餐', '共享方案') : t('独享套餐', '獨享方案');
  return `<article class="claudcc-plan">
    <div class="claudcc-plan__top">
      <span class="claudcc-plan__mark">${icon(shared ? 'layers' : 'user')}</span>
      <h3>${name}</h3>
    </div>
    <p>${shared ? t('多人共用账号额度。', '多人共用帳號額度。') : t('单人使用。', '單人使用。')}</p>
    <button type="button" class="button button--quiet" data-plan="${shared ? 'shared' : 'dedicated'}">${shared ? t('查看共享套餐', '查看共享方案') : t('查看独享套餐', '查看獨享方案')}</button>
  </article>`;
}

function exactOfferReturn(t) {
  return `<a class="claudcc-offer-return" data-claudcc-offer-return hidden>${t('返回这档套餐', '回到這個方案')}</a>`;
}

function planTerms(t, title, beforePayment = '') {
  return `<div class="claudcc-plan-terms"${beforePayment ? ' id="claudcc-buyer-terms" tabindex="-1" role="group" aria-labelledby="claudcc-buyer-terms-title" data-landing-target' : ''}>
    <h3${beforePayment ? ' id="claudcc-buyer-terms-title"' : ''}>${title}</h3>
    ${beforePayment ? `<p class="claudcc-plan-terms__quote" data-claudcc-terms-quote hidden><b class="claudcc-plan-terms__quote-name"></b><span>${t('公开价与期限', '公開價格與期限')}</span><strong></strong></p>` : ''}
    <dl>
      <div><dt>${t('使用工具', '使用工具')}</dt><dd lang="en">Claude Code</dd></div>
      <div><dt>${t('购买内容', '購買內容')}</dt><dd>${t('约定期限内的使用权，账号不转让。', '約定期間內的使用權，帳號不轉讓。')}</dd></div>
      <div><dt>${t('API 额度', 'API 額度')}</dt><dd>${t('不包含', '不包含')}</dd></div>
    </dl>
    ${beforePayment ? `<p class="claudcc-plan-terms__check">${beforePayment}</p>
      <div class="claudcc-plan-terms__actions">
        <a class="claudcc-plan-terms__guide" href="#claudcc-local-check-title">${t('先检查 Claude Code 是否装好', '先檢查 Claude Code 是否已安裝')}</a>
        ${exactOfferReturn(t)}
        <a class="claudcc-offer-return" data-purchase-terms-return href="#claudcc-prices">${t('查看公开价目', '查看公開價格')}</a>
      </div>
      ${anthropicRegionNote(t)}` : ''}
  </div>`;
}

function planComparison(t, icon) {
  return `<div class="claudcc-plan-comparison">
    <div class="claudcc-plan-comparison__options">${plan(t, icon, false)}${plan(t, icon, true)}</div>
    ${planTerms(t, t('两种套餐的共同点', '兩種方案的共通點'))}
  </div>`;
}

function publicPricing(ctx) {
  const {t, fellsSupport} = ctx;
  return `<div class="claudcc-public-pricing">
    <div class="claudcc-public-pricing__layout">
      <section class="claudcc-public-pricing__quotes" aria-labelledby="claudcc-prices-title">
        <div class="claudcc-public-pricing__heading" id="claudcc-prices" tabindex="-1" role="group" aria-labelledby="claudcc-prices-title" data-landing-target>
          <h3 id="claudcc-prices-title">${t('公开价目', '公開價格')}</h3>
          <a class="claudcc-public-pricing__terms-link" href="#claudcc-buyer-terms">${t('购买须知', '購買須知')}</a>
        </div>
        <p class="claudcc-public-pricing__scope">${fellsSupport
          ? t('登录后可问客服。这里不能下单或付款。', '登入後可詢問客服。本頁無法下單或付款。')
          : t('本页不能付款或开通套餐。', '本頁無法付款或開通方案。')}</p>
        ${subscriptionOffers(ctx, {quoteSummary:true, statusPanel:true, typeAnchors:true})}
      </section>
      ${planTerms(t, t('购买须知', '購買須知'), t('付款前请确认：有没有设备限制，什么时候能用，有效期从哪天算起。', '付款前請確認：有沒有裝置限制，何時能用，有效期限從哪一天算起。'))}
    </div>
  </div>`;
}

function help(ctx) {
  const {t,esc,apiCatalogHref} = ctx;
  const catalog = typeof apiCatalogHref === 'string' && apiCatalogHref
    ? {href:esc(apiCatalogHref),label:t('查看 CCSO 模型目录', '查看 CCSO 模型目錄'),catalog:true}
    : null;
  return [
    [t('套餐包含 API 额度吗？', '方案包含 API 額度嗎？'), t('不包含。套餐只提供 Claude Code 的使用权，不能用于 API 调用。', '不包含。方案只提供 Claude Code 的使用權，不能用於 API 呼叫。'), catalog],
    [t('下单后多久能用？', '下單後多久能用？'), t('开通时间以订单为准。急用的话，先确认开通时间，再决定是否付款。', '開通時間以訂單為準。如果趕著用，請先確認開通時間再付款。'), {href:waitingOrderPreview(ctx),label:t('预览订单页', '預覽訂單頁')}],
    [t('续费和退款规则是什么？', '續訂與退款規則是什麼？'), t('本页未列出续费和退款规则，付款前请先确认。', '本頁未列出續訂與退款規則，付款前請先確認。')],
  ];
}

function guideCommand({t,icon,esc}, mode, command) {
  const check = mode === 'check';
  const id = `claudcc-${mode}-command`;
  const contents = check ? 'claude <span>--version</span>' : esc(command);
  const label = check ? t('复制检查命令','複製檢查指令') : t('复制启动命令','複製啟動指令');
  return `<div class="claudcc-command-line">
    <pre id="${id}" class="claudcc-guide__command" tabindex="-1"><code lang="en">${contents}</code></pre>
    <button type="button" class="claudcc-command-copy" data-guide-copy command="--copy-guide-command" commandfor="${id}" hidden>${icon('copy','command-copy-icon')}${icon('check','command-copy-check')}${label}</button>
    <span class="claudcc-command-copy-note" role="status"></span>
  </div>`;
}

function localReadiness(ctx, liveCatalog) {
  const {t,icon} = ctx;
  const docs = `https://code.claude.com/docs/${t('zh-CN', 'zh-TW')}`;
  return `<aside class="claudcc-guide__readiness" id="claudcc-local-check-title" tabindex="-1" aria-labelledby="claudcc-local-check-heading" data-landing-target>
    <h3 id="claudcc-local-check-heading">${t('先检查电脑上的 Claude Code', '先檢查電腦上的 Claude Code')}</h3>
    <div class="claudcc-guide__step-copy">
      <p>${t('查版本不用先买套餐。在要用的电脑上打开终端，运行：', '查看版本不必先買方案。在要用的電腦上開啟終端機，執行：')}</p>
      ${guideCommand(ctx,'check')}
      <dl class="claudcc-guide__outcomes">
        <div>
          <dt>${t('看到版本号', '看到版本號碼')}</dt>
          <dd><p>${t('终端能找到 Claude Code，不代表套餐已开通。', '終端機找得到 Claude Code，不代表方案已開通。')}</p></dd>
        </div>
        <div>
          <dt>${t('提示找不到命令', '提示找不到指令')}</dt>
          <dd>
            <div class="claudcc-guide__install">
              <p class="claudcc-guide__install-label" id="claudcc-install-title">${t('官方安装说明', '官方安裝說明')}</p>
              <ul class="claudcc-guide__platforms" role="list" aria-labelledby="claudcc-install-title">
                <li><a href="${docs}/setup#install-claude-code" rel="noreferrer" aria-label="${t('macOS / Linux 官方安装说明', 'macOS / Linux 官方安裝說明')}"><span lang="en">macOS / Linux</span>${icon('external')}</a></li>
                <li><a href="${docs}/setup#set-up-on-windows" rel="noreferrer" aria-label="${t('Windows 官方安装说明', 'Windows 官方安裝說明')}"><span lang="en">Windows</span>${icon('external')}</a></li>
              </ul>
            </div>
            <p>${t('装好后，再运行一次上面的检查命令。', '安裝後，再執行一次上面的檢查指令。')}</p>
            <div class="claudcc-guide__readiness-links">
              <a href="${docs}/troubleshoot-install#command-not-found-claude-after-installation">${t('仍找不到命令？检查路径', '還是找不到指令？檢查路徑')}</a>
            </div>
          </dd>
        </div>
      </dl>
      ${liveCatalog ? `<div class="claudcc-guide__preflight-return">
        ${exactOfferReturn(t)}
        <a class="claudcc-offer-return" data-claudcc-preflight-return href="#claudcc-prices">${t('查看公开价目', '查看公開價格')}</a>
      </div>` : ''}
    </div>
  </aside>`;
}

export function home(ctx) {
  const {t, icon, href} = ctx;
  const liveCatalog = ctx.catalog === 'sluice';
  const supportHandoff = liveCatalog && ctx.fellsSupport;
  const launchSteps = supportHandoff ? [
    [t('在工单里查看开通说明', '在工單中查看開通說明'), t('打开对应的客服工单，按里面的步骤设置 Claude Code。', '開啟對應的客服工單，依照其中的步驟設定 Claude Code。')],
    [t('先试用，再确认验收', '先試用，再確認驗收'), t('在 Claude Code 里试发一条消息。确认这份套餐可用后，回到工单选择「确认可以使用」。', '先在 Claude Code 中傳一則訊息。確認這份方案可用後，回到工單選擇「確認可以使用」。')],
  ] : [
    [t('先看订单里的使用说明', '先看訂單中的使用說明'), t('确认套餐已开通，再按这笔订单提供的说明完成设置。', '確認方案已開通，再依這筆訂單提供的說明完成設定。')],
    [t('在项目目录启动 Claude Code', '在專案目錄啟動 Claude Code'), t('已安装并完成设置后，在项目目录打开终端，运行：', '安裝並完成設定後，在專案目錄開啟終端機，執行：'), 'claude'],
  ];
  return `<section class="claudcc-hero hero" aria-labelledby="claudcc-title" data-enter>
    <div class="wrap claudcc-hero__grid">
      <div class="claudcc-hero__text hero-text">
        <p class="claudcc-hero__eyebrow">${t('账号套餐', '帳號方案')}</p>
        <h1 id="claudcc-title"><span lang="en">Claude Code</span> <span>${t('共享或独享', '共享或獨享')}</span></h1>
        <p class="hero__lead">${t('买的是套餐有效期内的使用权。', '買的是方案有效期間內的使用權。')}<span>${t('不转让账号，也不含 API 额度。', '不轉讓帳號，也不含 API 額度。')}</span></p>
        <a class="claudcc-hero__price button button--primary" href="${liveCatalog ? '#claudcc-prices' : '#plans'}">${liveCatalog ? t('查看套餐价格', '查看方案價格') : t('比较套餐', '比較方案')}${icon('arrow')}</a>
      </div>
      ${activationExhibit(ctx)}
    </div>
  </section>

  <section class="claudcc-plans" id="plans" aria-labelledby="claudcc-plans-title" tabindex="-1" data-landing-target>
    <div class="wrap">
      <div class="claudcc-section-intro">
        <h2 id="claudcc-plans-title" data-landing-title>${liveCatalog ? t('套餐和价格', '方案與價格') : t('独享与共享', '獨享與共享')}</h2>
        ${liveCatalog ? '' : `<p class="claudcc-plans__preview">${icon('info')}<span>${t('套餐预览，暂不能购买。', '方案預覽，暫時無法購買。')}</span></p>`}
      </div>
      ${liveCatalog ? publicPricing(ctx) : planComparison(t, icon)}
    </div>
  </section>

  ${activationPreview(ctx, liveCatalog, supportHandoff)}

  <section class="claudcc-guide" aria-labelledby="claudcc-guide-title">
    <div class="wrap claudcc-guide__layout" id="guide" role="group" tabindex="-1" aria-labelledby="claudcc-guide-title" data-landing-target>
      <div class="claudcc-section-intro">
        <h2 class="claudcc-guide-moment" id="claudcc-guide-title" data-landing-title data-moment="word-highlight">${t('安装与', '安裝與')}<strong>使用</strong></h2>
      </div>
      <div class="claudcc-guide__runbook">
        ${localReadiness(ctx, liveCatalog)}
        <p class="claudcc-guide__checks-label" id="claudcc-guide-opened" tabindex="-1">${t('开通后', '開通後')}</p>
        <ol class="claudcc-guide__checks" role="list" aria-labelledby="claudcc-guide-opened">
        ${launchSteps.map(([label, detail, command], i) => `<li class="claudcc-guide__row">
          <div class="claudcc-guide__step-title">
            <span class="claudcc-guide__tick" aria-hidden="true">${i + 1}</span>
            <h3>${label}</h3>
          </div>
          <div class="claudcc-guide__step-copy"><p>${detail}</p>${command ? guideCommand(ctx,'launch',command) : ''}</div>
        </li>`).join('')}
        </ol>
      </div>
    </div>
  </section>

  <section class="claudcc-faq" aria-labelledby="claudcc-faq-title">
    <div class="wrap claudcc-faq__layout" id="faq" role="group" tabindex="-1" aria-labelledby="claudcc-faq-title" data-landing-target>
      <div class="claudcc-section-intro">
        <h2 id="claudcc-faq-title" data-landing-title>${t('常见问题', '常見問題')}</h2>
      </div>
      <div class="claudcc-faq__items">
        ${help(ctx).map(([question, answer, action]) => `<details name="claudcc-faq">
          <summary>${question}<span class="claudcc-faq__indicator" aria-hidden="true">${icon('plus')}</span></summary>
          <p>${answer}</p>
          ${action?.catalog ? `<a class="claudcc-faq__catalog" href="${action.href}" rel="noreferrer" data-api-catalog-link><span>${action.label}</span>${icon('arrow')}</a>`
            : action ? `<a class="claudcc-faq__example" href="${action.href}">${action.label}</a>` : ''}
        </details>`).join('')}
        <div class="claudcc-faq__actions">
          ${liveCatalog ? `<a class="claudcc-faq__return" href="#claudcc-prices">${t('查看公开价目', '查看公開價格')}</a>` : ''}
          <a class="claudcc-faq__return" href="#claudcc-guide-opened">${t('查看开通后的设置', '查看開通後的設定')}</a>
        </div>
      </div>
    </div>
  </section>`;
}
