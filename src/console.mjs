import { apiPanels } from './console-api.mjs';
import { ccultrOrderReceipt, ccultrPlanDetails } from './console-ccultr.mjs';
import { claudccOrderProgress, claudccPlanDetails } from './console-claudcc.mjs';

function landingLink({ localizedHref, icon }, label, hash) {
  return `<a class="button button--quiet console-preview__action" href="${localizedHref('home',hash)}">${label}${icon('arrow')}</a>`;
}

function panel(ctx, { id, icon, title, state, body, tail = '' }, primary) {
  return `<section class="console-preview__panel${primary ? ' console-preview__panel--primary' : ''}" id="${id}" tabindex="-1" aria-labelledby="console-${id}-title">
    <header class="console-preview__panel-header">
      <span class="console-preview__panel-icon">${ctx.icon(icon)}</span>
      <h2 id="console-${id}-title">${title}</h2>
      <a class="console-preview__back-to-sections" href="#console-sections">${ctx.t('返回栏目','返回項目')}</a>
    </header>
    <div class="console-preview__panel-content">
      ${id === 'orders' ? `<h3 data-order-preview-selection>${state}</h3>` : state ? `<strong>${state}</strong>` : ''}
      ${body ? `<p>${body}</p>` : ''}
      ${tail}
    </div>
  </section>`;
}

function accountPanels(ctx) {
  const { brand, t, localizedHref } = ctx;
  const folio = brand.key === 'ccultr';
  const plans = {
    id: 'plans', icon: 'layers', title: folio ? t('共享与独享','共享與獨享') : t('套餐','方案'), nav: t('套餐','方案'),
    tail: folio ? ccultrPlanDetails(ctx) : claudccPlanDetails(ctx),
  };
  const orders = {
    id: 'orders', icon: 'wallet', title: t('订单','訂單'),
    state: t('订单流程示例','訂單流程範例'),
    body: t('这不是订单，不会扣款。','這不是訂單，不會扣款。'),
    tail: folio ? ccultrOrderReceipt(ctx) : claudccOrderProgress(ctx),
  };
  return [
    ...(folio ? [plans,orders] : [orders,plans]),
    {
      id: 'devices', icon: 'devices', title: t('设备','裝置'),
      state: t('预览不显示设备绑定记录','預覽不顯示裝置綁定紀錄'),
      body: t('付款前先确认套餐有没有设备限制。','付款前先確認方案有沒有裝置限制。'),
      tail: ctx.homeCatalog === 'sluice'
        ? landingLink(ctx,t('查看购买须知','查看購買須知'),folio ? 'ultr-buyer-terms' : 'claudcc-buyer-terms')
        : '',
    },
    {
      id: 'help', icon: 'book', title: t('使用说明','使用說明'),
      state: folio ? t('开通后再设置','開通後再設定') : t('不确定 Claude Code 是否装好？','不確定 Claude Code 是否已安裝？'),
      body: folio
        ? t('确认订单已开通，再按订单说明设置 Claude Code。','確認訂單已開通，再依照訂單說明設定 Claude Code。')
        : t('在电脑终端查版本，开通后按订单说明设置。','在電腦終端機查版本，開通後依訂單說明設定。'),
      tail: folio ? landingLink(ctx,t('查看开通流程','查看開通流程'),'guide') :
        `<a class="claudcc-console-help__guide" href="${localizedHref('home','guide')}">${t('查看安装和启动说明','查看安裝與啟動說明')}</a>`,
    },
  ];
}

export function consolePage(ctx) {
  const { brand, t, icon, localizedHref } = ctx;
  const api = brand.kind === 'api';
  const [primary,...rest] = api ? apiPanels(ctx,landingLink) : accountPanels(ctx);
  const title = api ? t('API 控制台','API 控制台') :
    brand.key === 'ccultr' ? t('套餐权益','方案權益') : t('订单与开通','訂單與開通');
  const summary = api ? t('这里只展示示例，不连接你的账号，也不会发送请求或扣费。','這裡只顯示範例，不會連到你的帳號，也不會送出請求或扣款。') :
    t('这里只展示示例，不会创建订单或扣款。','這裡只顯示範例，不會建立訂單或扣款。');
  return `<div class="console-preview console-preview--${brand.kind} wrap">
    <header class="console-preview__intro" data-enter>
      <div class="console-preview__intro-meta">
        <a href="${localizedHref('home')}" class="console-preview__back">${icon('arrow')}${t('返回首页','返回首頁')}</a>
        <span class="console-preview__sample">${t('界面预览','介面預覽')}</span>
      </div>
      <h1>${title}</h1>
      <p>${summary}</p>
    </header>
    <div class="console-preview__shell">
      <nav id="console-sections" class="console-preview__nav" tabindex="-1" aria-label="${t('控制台栏目','控制台項目')}">
        <div class="console-preview__workspace">
          ${icon(api ? 'terminal' : 'user')}
          <span><strong>${brand.name}</strong><small>${brand.domain}</small></span>
        </div>
        <ul>
          ${[primary,...rest].map(({ id, title, nav, icon: glyph })=>`<li><a href="#${id}">${icon(glyph)}<span>${nav || title}</span></a></li>`).join('')}
        </ul>
      </nav>
      <div class="console-preview__content">
        ${panel(ctx,primary,true)}
        <div class="console-preview__panels">${rest.map((item)=>panel(ctx,item,false)).join('')}</div>
      </div>
    </div>
  </div>`;
}
