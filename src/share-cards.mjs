import { brands, esc, wordmark } from './layout.mjs';
import { shareHeight, shareWidth } from './share-meta.mjs';
import { ccsoShare } from './share-cards/ccso.mjs';
import { ccultrShare } from './share-cards/ccultr.mjs';
import { claudccShare } from './share-cards/claudcc.mjs';

const render = { ccso:ccsoShare, ccultr:ccultrShare, claudcc:claudccShare };

export function shareCard(site,locale) {
  const brand = brands[site];
  const t = (hans,hant) => locale === 'zh-Hant' ? hant : hans;
  const brandMark = `${wordmark(brand)}<span class="share-domain" lang="en">${esc(brand.domain)}</span>`;
  const {css,body} = render[site]({t,brandMark});
  return `<!doctype html>
<html lang="${esc(locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(brand.name)} · ${t('分享图','分享圖')}</title>
<style>
*,*::before,*::after { box-sizing:border-box; }
html,body { margin:0; }
:root { font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif; }
:root[lang="zh-Hant"] { font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",system-ui,sans-serif; }
.share-card { width:${shareWidth}px; height:${shareHeight}px; overflow:hidden; }
.share-domain { order:1; margin-inline-start:auto; color:inherit; opacity:.78; font:600 33px/1.05 ui-monospace,monospace; letter-spacing:-.04em; }
${css}
</style>
</head>
<body><main class="share-card share-${site}">${body}</main></body></html>`;
}
