export function anthropicRegionNote(t) {
  return `<p class="account-region-note">${t('付款前，请确认你所在的地区在 ', '付款前，請確認你所在的地區列在 ')}<a href="https://www.anthropic.com/legal/supported-regions" rel="noreferrer"><span lang="en">Anthropic</span> ${t('的支持名单', '的支援清單')}</a>上。</p>`;
}

function oppositeGroupLink(t, kind, hook) {
  const shared = kind === 'shared';
  const label = shared ? t('查看独享价目', '查看獨享價格') : t('查看共享价目', '查看共享價格');
  return `<a href="#offers-${shared ? 'dedicated' : 'shared'}-title" ${hook} hidden>${label}</a>`;
}

function copyFallback(t) {
  return `<span class="offer-copy-status" role="status"></span>
          <textarea class="offer-copy-fallback" aria-label="${t('套餐信息，可手动复制', '方案資訊，可手動複製')}" readonly hidden rows="6"></textarea>`;
}

function supportButton(t) {
  return `<button type="button" class="button button--primary offer-support" data-offer-support hidden>${t('登录后咨询', '登入後詢問')}</button>`;
}

export function subscriptionOffers({t,fellsSupport,esc},{anchorGroups = false, quoteSummary = anchorGroups, statusPanel = false, typeAnchors = false, receiptSupport = false, groupUsage = false, receiptScope = false, receiptTermsHref = ''} = {}) {
  const stableGroups = anchorGroups || typeAnchors;
  const showGroupUsage = anchorGroups && groupUsage;
  const groups = [
    ['dedicated', anchorGroups ? t('独享套餐', '獨享方案') : t('独享', '獨享')],
    ['shared', anchorGroups ? t('共享套餐', '共享方案') : t('共享', '共享')],
  ];
  const idleLabel = t('价目未加载。如果一直不显示，请刷新页面。', '價格尚未載入。若一直沒有顯示，請重新整理頁面。');
  const retryLabel = statusPanel ? t('重试', '重試') : t('重新读取', '重新讀取');
  const status = `<p class="offers-status" role="status" tabindex="-1" data-offer-status>${idleLabel}</p>
    <button class="button button--quiet offers-retry" type="button" data-offer-retry hidden>${retryLabel}</button>`;
  const noScript = `<noscript><p data-offer-fallback>${t('请开启 JavaScript，再查看套餐价目。', '請開啟 JavaScript，再查看方案價格。')}</p></noscript>`;
  const share = `<p class="offer-share${showGroupUsage ? ' sr-only' : ''}"></p>`;
  return `<div class="offers" data-subscription-offers${typeAnchors ? ' data-offer-type-anchors' : ''}${fellsSupport ? ' data-offer-support-mode="fells"' : ''}>
    ${statusPanel ? `<div data-offer-feedback="idle">${status}${noScript}</div>` : status + noScript}
    ${quoteSummary ? `<div class="offer-reference" data-offer-reference hidden>
      <p role="status" data-offer-reference-text></p>
      <div class="offer-reference__quote" data-offer-reference-quote hidden>
        <div>
          <strong class="offer-reference__name" data-offer-quote-name></strong>
          <p class="offer-reference__meta" data-offer-quote-state></p>
        </div>
        <div class="offer-reference__amount">
          <p class="offer-reference__meta">${receiptScope ? `${t('当前公开价', '目前公開價格')}<span class="offer-reference__currency">${t('（人民币）', '（人民幣）')}</span>` : t('当前公开价', '目前的公開價格')}</p>
          <p class="offer-reference__price"><strong data-offer-quote-amount></strong><span data-offer-quote-period></span></p>
        </div>
        ${receiptScope ? `<p class="offer-reference__scope"><strong><span lang="en">Claude Code</span> ${t('使用权', '使用權')}</strong><span>${t('不转让账号，不含 API 额度。', '不轉讓帳號，不含 API 額度。')}</span></p>` : ''}
        <div class="offer-actions offer-reference__actions" data-offer-receipt-copy>
          <button type="button" class="button button--quiet offer-copy" command="--copy-offer" data-offer-copy disabled>${t('复制这档套餐', '複製這個方案')}</button>
          ${receiptSupport && fellsSupport ? supportButton(t) : ''}
          ${receiptTermsHref ? `<a class="offer-reference__terms-link" href="${esc(receiptTermsHref)}">${t('购买须知', '購買須知')}</a>` : ''}
          ${copyFallback(t)}
        </div>
      </div>
      <a data-offer-jump hidden>${t('查看这档套餐', '查看這個方案')}</a>
      <a data-offer-recovery hidden></a>
    </div>` : `<p class="offer-reference" data-offer-reference hidden><span role="status" data-offer-reference-text></span>
      <a data-offer-jump hidden>${t('跳到对应套餐', '跳到對應方案')}</a>
    </p>`}
    <div class="offers-groups" data-offer-groups${stableGroups ? '' : ' hidden'}>
      ${groups.map(([kind,label])=>`<section class="offers-group" aria-labelledby="offers-${kind}-${stableGroups ? 'heading' : 'title'}" data-offer-group="${kind}"${stableGroups ? ' data-offer-group-state="idle"' : ' hidden'}>
        ${stableGroups ? `<div class="offer-group-head" id="offers-${kind}-title" tabindex="-1" data-offer-anchor role="group" aria-labelledby="offers-${kind}-heading">` : ''}
        ${showGroupUsage ? '<div class="offer-group-title">' : ''}
        <h3 id="offers-${kind}-${stableGroups ? 'heading' : 'title'}">${label}</h3>
        ${showGroupUsage ? `<span class="offer-group-unit">${t('人民币', '人民幣')}</span></div>` : ''}
        ${showGroupUsage ? `<p class="offer-group-scope">${kind === 'dedicated' ? t('单人使用', '單人使用') : t('同一账号内共用额度', '同一帳號內共用額度')}</p>` : ''}
        ${typeAnchors ? `<p class="offer-group-currency">${t('以人民币计', '以人民幣計')}</p>` : ''}
        ${stableGroups ? `<div class="offer-group-links">
          <a href="#${typeAnchors ? 'claudcc-buyer-terms' : 'ultr-buyer-terms'}">${t('购买须知', '購買須知')}</a>
          ${oppositeGroupLink(t,kind,'data-offer-compare')}
        </div></div>` : ''}
        <ul class="offers-list" role="list" data-offer-list${stableGroups ? ' hidden' : ''}></ul>
        ${stableGroups ? `<div class="offer-group-status" data-offer-group-status><span${typeAnchors ? ' role="status"' : ''}>${idleLabel}</span>
          <button class="button button--quiet" type="button" hidden>${t('重试', '重試')}</button>
          ${oppositeGroupLink(t,kind,'data-offer-alternative')}
        </div>` : ''}
        ${stableGroups ? noScript : ''}
      </section>`).join('')}
    </div>
    <p class="offers-note" data-offer-note hidden>${t('公开价不锁定名额。实际付款金额和开通条件以正式报价为准。', '公開價格不會保留名額。實際付款金額與開通條件以正式報價為準。')}</p>
    <template data-offer-item>
      <li><article class="offer">
        <header class="offer-head"><h4></h4><span class="offer-state"></span></header>
        <p class="offer-price"><strong></strong><span></span></p>
        ${typeAnchors ? `<div class="offer-usage">${share}
          <a class="offer-buyer-terms" href="#claudcc-buyer-terms" data-offer-buyer-terms hidden>${t('购买须知', '購買須知')}</a>
        </div>` : share}
        <div class="offer-actions">
          <button type="button" class="button button--quiet offer-copy" command="--copy-offer" data-offer-copy>${t('复制套餐信息', '複製方案資訊')}</button>
          ${fellsSupport ? supportButton(t) : ''}
          ${copyFallback(t)}
        </div>
      </article></li>
    </template>
  </div>`;
}
