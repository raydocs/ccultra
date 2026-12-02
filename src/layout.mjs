import { shareCardMeta, shareWidth, shareHeight } from './share-meta.mjs';

export const brands = {
  ccso: { key: 'ccso', name: 'CCSO', domain: 'ccso.si', kind: 'api' },
  ccultr: { key: 'ccultr', name: 'CCUltr', domain: 'ccultr.com', kind: 'account' },
  claudcc: { key: 'claudcc', name: 'ClaudCC', domain: 'claudcc.com', kind: 'account' },
};

export const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const glyphs = {
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18m-9-9a16 16 0 0 1 0 18 16 16 0 0 1 0-18Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  external: '<path d="M13 5h6v6m0-6-8 8m6 0v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
  devices: '<rect x="3" y="5" width="14" height="11" rx="1"/><path d="M6 19h6"/><rect x="15" y="10" width="6" height="9" rx="1"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-14-4 16"/>',
  wallet: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-5 5h2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  key: '<circle cx="8" cy="10" r="4"/><path d="m11 13 8 8m-3-3 2-2m-5-1 2-2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  book: '<path d="M12 6v14m0-14C10 4 6 4 3 5v13c3-1 7-1 9 2 2-3 6-3 9-2V5c-3-1-7-1-9 1Z"/>',
  user: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
};
export const icon = (name, classes = '') => `<svg class="icon ${esc(classes)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name] ?? ''}</svg>`;

const marks = {
  ccso: '<path fill="currentColor" d="M14 3h7l-7 18H7L14 3ZM6 5h5L7 15H2L6 5Z"/>',
  ccultr: '<path fill="none" stroke="currentColor" stroke-width="1.65" d="M12 3 20 12 12 21 4 12 12 3Z M12 7.5 16 12 12 16.5 8 12 12 7.5Z M12 1v4m0 14v4M1 12h5m12 0h5"/>',
  claudcc: '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M11 4H8L4 8v8l4 4h3m2-16h3l4 4v8l-4 4h-3m-4-8h6"/>',
};
const faviconColors = {
  ccso: ['#101613','#d7fa8f'],
  ccultr: ['#f7f3ea','#933d27'],
  claudcc: ['#1749bc','#ffffff'],
};
function favicon({key}) {
  const [ground,ink] = faviconColors[key];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" color="${ink}"><rect width="24" height="24" rx="5" fill="${ground}"/><g transform="translate(2 2) scale(.833333)">${marks[key]}</g></svg>`;
}
export const wordmark = (b) => `<span class="wordmark-symbol"><svg viewBox="0 0 24 24" aria-hidden="true">${marks[b.key]}</svg></span><span class="wordmark-name">${b.name}</span>`;

export function context({ brand, base, assets, locale, route, live }) {
  const t = (hans, hant) => locale === 'zh-Hant' ? hant : hans;
  const hrefLocale = (page, lang, hash) => `${base}${lang === 'zh-Hant' ? 'zh-hant/' : ''}${page === 'console' ? 'console/' : ''}${hash ? '#' + hash : ''}`;
  const href = (page = 'home', hash) => hrefLocale(page, locale, hash);
  // Preview navigation carries the language of the page, not its offer or example context.
  const localizedHref = (page = 'home', hash) => `${href(page)}?lang=${locale}${hash ? '#' + hash : ''}`;
  return { brand, assets, locale, route, live, t, href, hrefLocale, localizedHref, esc, icon };
}

export function ccsoCatalogHref(base, locale) {
  // An explicit language takes precedence over a saved preference on the CCSO site.
  return locale === 'zh-Hant' ? `${base}zh-hant/?lang=zh-Hant#models` : `${base}?lang=zh-Hans#models`;
}

function navItems({ brand, t, catalog }) {
  return brand.kind === 'api'
    ? [['models', catalog === 'sluice' ? t('模型和价格','模型與價格') : t('模型目录','模型目錄')], ['guide', t('接入文档','串接文件')], ['faq', t('常见问题','常見問題')]]
    : [['plans', t('套餐','方案')], ['guide', brand.key === 'ccultr' ? t('开通流程','開通流程') : t('使用说明','使用說明')], ['faq', t('常见问题','常見問題')]];
}

function header(ctx) {
  const {brand, locale, route, t, localizedHref, hrefLocale, live} = ctx;
  const links = navItems(ctx).map(([anchor, label]) => `<a href="${route === 'home' ? '#' + anchor : localizedHref('home',anchor)}">${label}</a>`).join('');
  const languages = `<div class="locales" role="group" aria-label="${t('语言','語言')}"><a lang="zh-Hans" hreflang="zh-Hans" ${locale === 'zh-Hans' ? 'aria-current="true"' : ''} data-language href="${hrefLocale(route,'zh-Hans')}">简体</a><a lang="zh-Hant" hreflang="zh-Hant" ${locale === 'zh-Hant' ? 'aria-current="true"' : ''} data-language href="${hrefLocale(route,'zh-Hant')}">繁體</a></div>`;
  const consoleLink = live ? '/app/' : localizedHref('console');
  const consoleLabel = live ? t('控制台','控制台') : t('控制台预览','控制台預覽');
  const consoleCurrent = route === 'console' ? ' aria-current="page"' : '';
  return `<a class="skip-link" href="#main">${t('跳到正文','跳到主要內容')}</a>
<header class="shared-header">
  <div class="wrap header-inner">
    <a class="wordmark" href="${localizedHref('home')}" aria-label="${brand.name} ${t('首页','首頁')}">${wordmark(brand)}</a>
    <nav class="desktop-nav" aria-label="${t('主导航','主導覽')}">${links}</nav>
    <div class="header-tools">${languages}<a class="button button--header head-console" href="${consoleLink}"${consoleCurrent}>${consoleLabel}${route === 'home' ? icon('arrow') : ''}</a>
    <details class="mobile-nav"><summary aria-label="${t('网站导航','網站導覽')}">${icon('menu')}</summary><nav aria-label="${t('主导航','主導覽')}">${links}<a href="${consoleLink}"${consoleCurrent}>${consoleLabel}</a></nav></details></div>
  </div>
</header>`;
}

function footer(ctx) {
  const {brand, t, localizedHref, live, route, icon} = ctx;
  const preferred = route === 'home' && (brand.kind === 'api' ? 'models' : 'guide');
  const links = navItems(ctx).map(([anchor, label]) => `<a href="${route === 'home' ? '#' + anchor : localizedHref('home',anchor)}"${anchor === preferred ? ' class="footer-route"' : ''}>${label}${anchor === preferred ? icon('arrow') : ''}</a>`).join('');
  const summary = brand.kind === 'api' ? t('多模型 API，按量计费。','多模型 API，按用量計費。')
    : route !== 'home' ? t('Claude Code 套餐与使用说明。','Claude Code 方案與使用說明。')
    : brand.key === 'ccultr' ? t('Claude Code 使用权','Claude Code 使用權')
    : t('Claude Code 开通与设置','Claude Code 開通與設定');
  return `<footer class="shared-footer closing"><div class="wrap footer-inner"><div class="footer-identity">
    <a class="wordmark" href="${localizedHref('home')}">${wordmark(brand)}</a>
    <p>${summary}</p>
  </div><nav aria-label="${t('页脚导航','頁尾導覽')}">${links}</nav><div class="footer-meta"><span>${brand.domain}</span>${live ? '' : `<span>${t('界面预览，不涉及付款。','介面預覽，不涉及付款。')}</span>`}</div></div></footer>`;
}

function planDialog({t, href, live}) {
  return `<dialog id="plan-dialog" class="plan-dialog" aria-labelledby="plan-title">
<div class="dialog-head"><p class="micro">${live ? t('套餐详情','方案詳情') : t('套餐预览','方案預覽')}</p><form method="dialog"><button class="symbol-button" aria-label="${t('关闭','關閉')}" autofocus>${icon('close')}</button></form></div>
<h2 id="plan-title" data-order-title></h2>
<dl class="order-summary"><div><dt>使用方式</dt><dd data-order-kind></dd></div><div><dt>${t('使用工具','使用工具')}</dt><dd>Claude Code</dd></div><div><dt>${t('价格','價格')}</dt><dd>${t('尚未公布','尚未公布')}</dd></div></dl>
<p class="dialog-note">${live ? t('下单前，请确认具体的使用方式和开通时间。','購買前，請確認實際的使用方式與開通時間。') : t('开通时间、有效期起算日和设备限制尚未公布。当前不能下单或付款。','開通時間、有效期限的起算日和裝置限制尚未公布。目前無法下單或付款。')}</p>
<div class="dialog-actions"><form method="dialog"><button class="button button--quiet">${t('关闭详情','關閉詳情')}</button></form><a class="button button--primary" data-order-action href="${live ? '/app/' : href('console','orders')}">${live ? t('前往控制台','前往控制台') : t('预览订单页','預覽訂單頁')}</a></div>
</dialog>`;
}

export function page(ctx, content) {
  const {brand, assets, locale, route, live, t, hrefLocale} = ctx;
  const title = brand.kind === 'api' ? t('模型 API','模型 API') : t('Claude Code 套餐','Claude Code 方案');
  const meta = route === 'console' ? t('控制台预览','控制台預覽') : title;
  const summary = route === 'console'
    ? t('不用登录，查看控制台内的示例。','不用登入，就能查看控制台中的範例。')
    : brand.kind === 'api'
      ? ctx.catalog === 'sluice'
        ? t('查看 Claude、GPT 和 Gemini 的模型价格和请求示例。','查看 Claude、GPT 和 Gemini 的模型價格與請求範例。')
        : t('查看 Claude、GPT 和 Gemini 的模型目录和请求示例。','查看 Claude、GPT 和 Gemini 的模型目錄與請求範例。')
      : brand.key === 'ccultr'
        ? t('比较 Claude Code 的共享和独享套餐。购买的是有效期内的使用权，不转让账号。','比較 Claude Code 的共享與獨享方案。購買的是有效期間內的使用權，不轉讓帳號。')
        : t('查看 Claude Code 套餐的开通步骤。套餐提供约定期限内的使用权，不转让账号，也不含 API 额度。','查看 Claude Code 方案的開通步驟。方案提供約定期間內的使用權，不轉讓帳號，也不含 API 額度。');
  const storefront = route === 'home';
  const publicOffers = storefront && brand.kind === 'account' && ctx.catalog === 'sluice';
  const share = ctx.shareMetadata && route === 'home' && hrefLocale('home','zh-Hans') === '/' ? shareCardMeta(ctx) : null;
  return `<!doctype html>
<html lang="${locale}"${share ? ' prefix="og: https://ogp.me/ns#"' : ''} data-type="software" data-mode="${live ? 'live' : 'preview'}" data-site="${brand.key}" data-catalog="${ctx.catalog ?? 'preview'}"${ctx.catalogFixture ? ' data-catalog-fixture' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="page-type" content="software"><meta name="site-kind" content="software">
<meta name="description" content="${summary}">
<meta name="robots" content="noindex">
<meta property="og:title" content="${esc(share?.title ?? `${brand.name} · ${meta}`)}">
<meta property="og:description" content="${esc(share?.description ?? summary)}">
<meta property="og:type" content="website">
${share ? `<meta property="og:url" content="${esc(share.url)}">
<meta property="og:locale" content="${share.locale}">
<meta property="og:locale:alternate" content="${share.alternate}">
<meta property="og:site_name" content="${esc(brand.name)}">
<meta property="og:image" content="${esc(share.image)}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="${shareWidth}">
<meta property="og:image:height" content="${shareHeight}">
<meta property="og:image:alt" content="${esc(share.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image:alt" content="${esc(share.alt)}">` : ''}
<title>${brand.name} · ${meta}</title>
<link rel="alternate" hreflang="zh-Hans" href="${hrefLocale(route,'zh-Hans')}">
<link rel="alternate" hreflang="zh-Hant" href="${hrefLocale(route,'zh-Hant')}">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(favicon(brand))}">
<link rel="stylesheet" href="${assets}base.css">
<link rel="stylesheet" href="${assets}${brand.key}.css">
${route === 'console' ? `<link rel="stylesheet" href="${assets}console.css">` : ''}
${route === 'console' ? `<link rel="stylesheet" href="${assets}console-${brand.kind === 'api' ? 'api' : brand.key}.css">` : ''}
${route === 'console' && brand.key === 'ccultr' && !live ? `<script type="module" async src="${assets}ccultr-preview-return.mjs"></script>` : ''}
<script type="module" src="${assets}site.mjs"></script>
${storefront && brand.kind === 'api' ? `<script type="module" src="${assets}api-site.mjs"></script>` : ''}
${storefront && brand.key === 'claudcc' ? `<script type="module" src="${assets}claudcc-command-copy.mjs"></script>` : ''}
${route === 'console' && brand.kind === 'api' ? `<script type="module" src="${assets}api-console.mjs"></script>` : ''}
${publicOffers ? `<script type="module" src="${assets}subscriptions.mjs"></script>` : ''}
${storefront ? `<script type="module" src="${assets}visuals.mjs"></script>` : ''}
</head>
<body class="theme-${brand.key} page-${route}">
${header(ctx)}
<main id="main" tabindex="-1">${content}</main>
${footer(ctx)}
${brand.kind === 'account' && !publicOffers ? planDialog(ctx) : ''}
</body>
</html>\n`;
}
