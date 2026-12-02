import { anthropicRegionNote, subscriptionOffers } from './subscriptions.mjs';

const plans = [
  {
    key: 'shared',
    short: ['共享', '共享'],
    title: ['共享套餐', '共享方案'],
    explain: ['多人共用额度', '多人共用額度'],
    prices: ['查看共享价目', '查看共享價格'],
  },
  {
    key: 'dedicated',
    short: ['独享', '獨享'],
    title: ['独享套餐', '獨享方案'],
    explain: ['单人使用', '單人使用'],
    prices: ['查看独享价目', '查看獨享價格'],
  },
];

const steps = [
  {
    icon: 'layers',
    title: ['选择套餐', '選擇方案'],
    detail: ['比较共享和独享', '比較共享與獨享'],
    target: '#plans',
  },
  {
    icon: 'wallet',
    title: ['确认订单', '確認訂單'],
    detail: ['核对金额、使用期限和开通时间。', '核對金額、使用期限與開通時間。'],
  },
  {
    icon: 'terminal',
    title: ['开始使用', '開始使用'],
    detail: ['开通后，按订单里的说明使用 Claude Code。', '開通後，依照訂單說明使用 Claude Code。'],
  },
];

const questions = [
  {
    title: ['买的是账号，还是使用权？', '買的是帳號，還是使用權？'],
    detail: ['买的是套餐期限内的使用权，不是账号本身。', '買的是方案有效期間內的使用權，不是帳號本身。'],
  },
  {
    title: ['套餐包含 API 额度吗？', '方案包含 API 額度嗎？'],
    detail: ['不包含。套餐只供 Claude Code 使用，不能用来调用模型 API。', '不包含。方案僅供 Claude Code 使用，不能用來呼叫模型 API。'],
    apiCatalog: true,
  },
  {
    title: ['付款后多久能用？', '付款後多久可以使用？'],
    detail: ['开通时间以订单为准。如果还没开通，先查订单状态，不要重复付款。', '開通時間以訂單為準。如果還沒開通，請先查看訂單狀態，不要重複付款。'],
  },
];

export function quotaIllustration(key) {
  const shared = key === 'shared';
  return `<svg class="ultr-medal" viewBox="0 0 220 168" fill="none" aria-hidden="true">
    <defs>
      <pattern id="ultr-hatch-${key}" width="3.6" height="3.6" patternTransform="rotate(28)" patternUnits="userSpaceOnUse">
        <path d="M0 0v3.6" stroke="currentColor" opacity=".42"/>
      </pattern>
    </defs>
    <path d="M26 84h168M110 10v148" stroke="currentColor" opacity=".31" stroke-dasharray="2 4"/>
    <circle cx="110" cy="84" r="69" stroke="currentColor" opacity=".38"/>
    ${shared ? `
      <ellipse cx="84" cy="84" rx="43" ry="48" stroke="currentColor"/>
      <ellipse cx="136" cy="84" rx="43" ry="48" stroke="currentColor"/>
      <ellipse cx="84" cy="84" rx="39" ry="44" stroke="currentColor" opacity=".79"/>
      <ellipse cx="136" cy="84" rx="39" ry="44" stroke="currentColor" opacity=".79"/>
      <path d="M110 46c11 7 17 22 17 38s-6 31-17 38c-11-7-17-22-17-38s6-31 17-38Z" stroke="currentColor" fill="url(#ultr-hatch-${key})"/>
      <path d="M69 84h18m-9-9v18m55-9h18m-9-9v18" stroke="currentColor"/>
    ` : `
      <circle cx="110" cy="84" r="53" fill="url(#ultr-hatch-${key})" stroke="currentColor"/>
      <circle cx="110" cy="84" r="48" stroke="currentColor"/>
      <path d="m110 42 38 42-38 42-38-42 38-42Z" fill="var(--ultr-medal-ground,#f3e4d6)" stroke="currentColor"/>
      <path d="m110 58 23 26-23 26-23-26 23-26Z" stroke="currentColor"/>
      <path d="M110 73v22m-11-11h22" stroke="currentColor"/>
    `}
    <path d="M35 22h14m-14 0v14m150-14h-14m14 0v14M35 146h14m-14 0v-14m150 14h-14m14 0v-14" stroke="currentColor" opacity=".57"/>
  </svg>`;
}

function planButton(t, { key }) {
  const label = key === 'shared' ? t('共享说明', '共享說明') : t('独享说明', '獨享說明');
  return `<button class="button button--quiet" type="button" data-plan="${key}">${label}</button>`;
}

function planPicker({ t, catalog, icon }) {
  return `<div class="ultr-picker-shell hero__stage" data-visual>
    <fieldset id="ultr-plan-picker" class="ultr-picker" tabindex="-1">
      <legend>${t('选择使用方式', '選擇使用方式')}</legend>
      ${plans.map(({ key, short }, i) => `
        <input id="ultr-select-${key}" name="ultr-quota" type="radio" value="${key}" aria-controls="ultr-panel-${key}" aria-describedby="ultr-description-${key} ultr-scope-${key}"${i === 0 ? ' checked' : ''}>
        <label for="ultr-select-${key}"><span>${t(...short)}</span><span class="ultr-picker__index" aria-hidden="true">0${i + 1}</span></label>`).join('')}
      <div class="ultr-picker__panels">
        ${plans.map(plan => `<div id="ultr-panel-${plan.key}" class="ultr-picker__panel ultr-picker__panel--${plan.key}">
          <div class="ultr-picker__story">
            <strong id="ultr-description-${plan.key}">${t(...plan.explain)}</strong>
            <p id="ultr-scope-${plan.key}" class="ultr-picker__scope">${t('仅供 Claude Code 使用，不含 API 额度。', '僅供 Claude Code 使用，不含 API 額度。')}</p>
          </div>
          ${catalog === 'sluice'
            ? `<a class="button button--quiet" href="#offers-${plan.key}-title">${t(...plan.prices)}${icon('arrow')}</a>`
            : planButton(t, plan)}
        </div>`).join('')}
      </div>
    </fieldset>
  </div>`;
}

function comparison({ t, icon }) {
  return `<table class="ultr-comparison">
    <caption class="sr-only">${t('两种套餐的使用方式', '兩種方案的使用方式')}</caption>
    <thead><tr>${plans.map(plan => `<th scope="col">${icon(plan.key === 'shared' ? 'layers' : 'key')} ${t(...plan.title)}</th>`).join('')}</tr></thead>
    <tbody>
      <tr>${plans.map(plan => `<td>${t(...plan.explain)}。</td>`).join('')}</tr>
      <tr>${plans.map(plan => `<td>${planButton(t, plan)}</td>`).join('')}</tr>
    </tbody>
  </table>
  <dl class="ultr-comparison-notes">
    <div>
      <dt>${t('共同点', '共同點')}</dt>
      <dd>${t('有效期内可用 Claude Code，不含 API 额度。', '有效期間內可使用 Claude Code，不含 API 額度。')}</dd>
    </div>
    <div>
      <dt>${t('尚未公布', '尚未公布')}</dt>
      <dd>${t('价格、设备限制、续费规则和开通安排。', '價格、裝置限制、續訂規則與開通安排。')}</dd>
    </div>
  </dl>`;
}

function buyerTerms({ t }) {
  return `<div class="ultr-buyer-terms" id="ultr-buyer-terms" tabindex="-1" role="group" aria-labelledby="ultr-buyer-terms-heading">
    <h3 id="ultr-buyer-terms-heading">${t('购买须知', '購買須知')}</h3>
    <dl>
      <div>
        <dt>${t('使用权', '使用權')}</dt>
        <dd>${t('有效期内可用 Claude Code。', '有效期間內可使用 Claude Code。')}</dd>
      </div>
      <div>
        <dt>${t('账号与 API', '帳號與 API')}</dt>
        <dd>${t('不转让账号，不提供 API 额度。', '不轉讓帳號，不提供 API 額度。')}</dd>
      </div>
      <div class="ultr-buyer-terms__preflight">
        <dt>${t('付款前确认', '付款前確認')}</dt>
        <dd>
          <p>${t('先问清这档套餐的 Claude Code 使用额度和设备限制，再确认什么时候开通、有效期从哪天算起。', '先問清楚這個方案的 Claude Code 使用額度與裝置限制，再確認何時開通、有效期限從哪天起算。')}</p>
          <div class="ultr-buyer-terms__actions">
            <a href="#faq" data-ccultr-policy-link>${t('查看续费和退款说明', '查看續訂與退款說明')}</a>
            <a class="ultr-buyer-terms__return" href="#plans" data-purchase-terms-return>${t('返回价目表', '回到價格表')}</a>
          </div>
          ${anthropicRegionNote(t)}
        </dd>
      </div>
    </dl>
  </div>`;
}

function orderPreview({ t, icon, brand, href, localizedHref }, openCatalog) {
  return `<div class="ultr-order-stage" data-visual>
    <div class="ultr-order">
      <div class="ultr-order__top"><strong>${brand.name}</strong><span>${t('订单预览', '訂單預覽')}</span></div>
      <div class="ultr-order__title">
        <strong>${t('开通进度', '開通進度')}</strong>
        <span>${t('待确认', '待確認')}</span>
      </div>
      <dl>
        <div><dt>${t('使用工具', '使用工具')}</dt><dd>Claude Code</dd></div>
        <div><dt>${t('开通时间', '開通時間')}</dt><dd>${t('以订单为准', '以訂單為準')}</dd></div>
      </dl>
      <div class="ultr-order__footer">
        <p id="ultr-order-preview-note">${icon('info')} ${t('只预览，不下单，也不扣款。', '僅供預覽，不會送出訂單或扣款。')}</p>
        <a class="button button--quiet ultr-guide__action"${openCatalog ? ' data-ccultr-order-preview' : ''} href="${(openCatalog ? localizedHref : href)('console', 'orders')}" aria-describedby="ultr-order-preview-note">${t('预览订单页', '預覽訂單頁')}</a>
      </div>
    </div>
  </div>`;
}

export function home(ctx) {
  const { t, icon, href, esc, apiCatalogHref } = ctx;
  const openCatalog = ctx.catalog === 'sluice';
  const apiCatalogLink = typeof apiCatalogHref === 'string' && apiCatalogHref
    ? `<a class="ultr-question__catalog" href="${esc(apiCatalogHref)}" rel="noreferrer" data-api-catalog-link><span>${t('查看 CCSO 模型目录', '查看 CCSO 模型目錄')}</span>${icon('arrow')}</a>`
    : '';
  return `
    <section class="ultr-hero hero" aria-labelledby="ultr-title" data-enter>
      <div class="wrap ultr-hero__layout">
        <div class="ultr-hero__copy hero-text">
          <p class="ultr-label">${t('共享与独享', '共享與獨享')}</p>
          <h1 id="ultr-title"><span lang="en">Claude Code</span> <span>${t('套餐', '方案')}</span></h1>
          <div class="ultr-hero__deck">
            <div class="ultr-hero__intro">
              <p class="ultr-hero__lede hero__lead">${t('买的是有效期内的使用权，不是账号。', '買的是有效期間內的使用權，不是帳號。')}</p>
              ${openCatalog ? '' : `<p class="ultr-hero__preview">${t('套餐预览，暂不能购买。', '方案預覽，暫時無法購買。')}</p>`}
            </div>
            <div class="ultr-hero__actions btn-row">
              <a class="button button--primary" href="#plans">${openCatalog ? t('查看公开价目', '查看公開價格') : t('比较套餐', '比較方案')}</a>
              <a class="button button--quiet" href="#guide">${t('查看开通流程', '查看開通流程')}</a>
            </div>
          </div>
        </div>
        ${planPicker(ctx)}
      </div>
    </section>

    <section id="plans" class="ultr-section ultr-plans" aria-labelledby="ultr-plans-title" tabindex="-1" data-landing-target>
      <div class="wrap">
        <header class="ultr-section__head">
          <h2 id="ultr-plans-title" data-landing-title>${openCatalog ? t('套餐价目', '方案價格') : t('套餐对比', '方案比較')}</h2>
          <p>${openCatalog ? t('本页只展示公开价格，不收款。', '本頁只列出公開價格，不收款。') : t('以下为套餐预览，暂不能购买。', '以下為方案預覽，目前無法購買。')}</p>
        </header>
        ${openCatalog ? subscriptionOffers(ctx, { anchorGroups: true, receiptSupport: true, groupUsage: true, receiptScope: true, receiptTermsHref: '#ultr-buyer-terms' }) + buyerTerms(ctx) : comparison(ctx)}
      </div>
    </section>

    <section id="guide" class="ultr-section ultr-guide" aria-labelledby="ultr-guide-title" tabindex="-1" data-landing-target>
      <div class="wrap ultr-section__split">
        <div>
          <header class="ultr-section__head">
            <h2 id="ultr-guide-title" class="ultr-guide-moment" data-moment="word-highlight" data-landing-title>${t('开通', '開通')}<wbr><strong>流程</strong></h2>
          </header>
          <ol class="ultr-steps" role="list">
            ${steps.map(({ icon: name, title, detail, target }) => `
              <li class="ultr-step">
                <div class="ultr-step__mark">${icon(name)}</div>
                <div><h3>${t(...title)}</h3><p>${target ? `<a class="ultr-step__link" href="${target}">${t(...detail)}</a>` : t(...detail)}</p></div>
              </li>`).join('')}
          </ol>
        </div>
        ${orderPreview(ctx, openCatalog)}
      </div>
    </section>

    <section id="faq" class="ultr-section ultr-faq" aria-labelledby="ultr-faq-title" tabindex="-1" data-landing-target>
      <div class="wrap ultr-faq__folio">
        <header class="ultr-section__head">
          <h2 id="ultr-faq-title" data-landing-title>${t('常见问题', '常見問題')}</h2>
          <div class="ultr-faq__policy">
            <h3>${t('续费和退款', '續訂與退款')}</h3>
            <p>${t('本页未列出续费和退款规则，付款前请先确认。', '本頁未列出續訂與退款規則，付款前請先確認。')}</p>
          </div>
        </header>
        <div class="ultr-questions">
          ${questions.map(({ title, detail, apiCatalog }) => `
            <details class="ultr-question">
              <summary>${icon('plus')} <span>${t(...title)}</span></summary>
              <p>${t(...detail)}${apiCatalog ? apiCatalogLink : ''}</p>
            </details>`).join('')}
          <div class="ultr-faq__close">
            <a class="button button--quiet ultr-faq__action" href="#plans"${openCatalog ? ' data-ccultr-policy-return' : ''}>${openCatalog ? t('回到价目表', '回到價格表') : t('比较套餐', '比較方案')}</a>
          </div>
        </div>
      </div>
    </section>`;
}
