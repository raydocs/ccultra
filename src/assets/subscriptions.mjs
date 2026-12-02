import { fetchPublicCatalog } from './catalog.mjs';
import { ccultrOrderReferenceChanged } from './ccultr-order-reference.mjs';
import { availableOfferAlternative, canonicalOfferLanding, offerLink, readOfferReference, resolveOfferReference } from './offer-reference.mjs';
import { rememberSupportIntent, supportStartPath } from './support-intent.mjs';

export function trackClaudccPreflightReturn(heading, browser = window) {
  if (!heading) return;
  const {history,location,performance} = browser;
  const fragment = `#${heading.id}`;
  const links = [...heading.parentElement.querySelectorAll('.claudcc-guide__platforms a,.claudcc-guide__readiness-links a')];
  for (const link of links) link.addEventListener('click',(event)=>{
    if (location.hash !== fragment || event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || (link.target && link.target !== '_self')) return;
    history.replaceState({...history.state,claudccSetupDocs:{href:link.href,top:link.getBoundingClientRect().top}},'');
  });

  const saved = history.state?.claudccSetupDocs;
  const source = saved && links.find((link)=>link.href === saved.href);
  const returning = source && Number.isFinite(saved.top) && performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  const input = returning ? new AbortController() : null;
  let interrupted = false;
  if (input) for (const event of ['wheel','touchstart','pointerdown','keydown']) {
    browser.addEventListener(event,()=>{ interrupted = true; },{capture:true,passive:true,signal:input.signal});
  }

  browser.addEventListener('pageshow',({persisted})=>{
    if (!persisted && !returning) return;
    const {claudccSetupDocs,...rest} = history.state ?? {};
    if (claudccSetupDocs) history.replaceState(rest,'');
    if (!persisted && claudccSetupDocs && location.hash === fragment) {
      // A cold Back restores old absolute pixels while the price rows above are still loading.
      // Restore the link that actually opened the docs, not a generic scroll-to-top or focus change.
      browser.requestAnimationFrame(()=>{
        input.abort();
        if (interrupted || location.hash !== fragment) return;
        const rect = source.getBoundingClientRect();
        const wanted = Math.min(Math.max(0,saved.top),Math.max(0,browser.innerHeight - rect.height));
        if (Math.abs(rect.top - wanted) > 1) browser.scrollBy({top:rect.top - wanted,behavior:'instant'});
      });
    } else input?.abort();
  });
}

export function mountSubscriptionOffers(root, locale) {
  const t = (hans, hant) => locale === 'zh-Hant' ? hant : hans;
  const find = (selector) => root.querySelector(selector);
  const status = find('[data-offer-status]');
  const feedback = find('[data-offer-feedback]');
  const loadingLabel = feedback ? t('正在读取价格和名额…', '正在載入價格和名額…') : t('正在读取套餐…', '正在讀取方案…');
  const quoteErrorLabel = t('暂时无法核对链接里的套餐。', '暫時無法核對連結中的方案。');
  const typeAnchors = root.hasAttribute('data-offer-type-anchors');
  const claudccOfferReturns = typeAnchors ? document.querySelectorAll('[data-claudcc-offer-return]') : [];
  const claudccTermsQuote = typeAnchors ? document.querySelector('#claudcc-buyer-terms [data-claudcc-terms-quote]') : null;
  const retry = find('[data-offer-retry]');
  const groups = find('[data-offer-groups]');
  const note = find('[data-offer-note]');
  const reference = find('[data-offer-reference]');
  const referenceText = find('[data-offer-reference-text]');
  const quote = find('[data-offer-reference-quote]');
  const receiptCopy = quote?.querySelector('[data-offer-receipt-copy]');
  const jump = find('[data-offer-jump]');
  const recovery = find('[data-offer-recovery]');
  const template = find('[data-offer-item]');
  const preparedCopies = new WeakMap();
  let latestCopyAttempt = 0;
  const planGroups = [...groups.querySelectorAll('[data-offer-group]')].map((element)=>{
    const message = element.querySelector('[data-offer-group-status]');
    return {
      element,
      heading:element.querySelector('[data-offer-anchor]'),
      list:element.querySelector('[data-offer-list]'),
      message,
      retry:message?.querySelector('button'),
      alternative:message?.querySelector('[data-offer-alternative]'),
      comparison:element.querySelector('[data-offer-compare]'),
    };
  });
  const anchored = planGroups.some(({message})=>message);
  const warm = anchored && document.documentElement.dataset.site === 'ccultr';
  const buyerTermsId = warm ? 'ultr-buyer-terms' : typeAnchors ? 'claudcc-buyer-terms' : null;
  if (typeAnchors) trackClaudccPreflightReturn(document.getElementById('claudcc-local-check-title'));
  const warmRetryLabels = warm
    ? new Map([retry,...planGroups.map((group)=>group.retry)].filter(Boolean).map((button)=>[button,button.textContent]))
    : null;
  const warmGroupLinkLabels = warm
    ? new Map(planGroups.flatMap(({alternative,comparison})=>[alternative,comparison]).filter(Boolean).map((link)=>[link,link.textContent]))
    : null;
  if (quote && root.closest('#plans') && scrollY === 0 && document.activeElement === document.body && !navigator.userActivation?.hasBeenActive) {
    // A copied offer-row fragment is not present on an incoming page until the fetch finishes.
    // Recover at the static price section once, never again on fetch completion or retry.
    const landing = canonicalOfferLanding(location.href);
    if (landing) location.replace(landing.href);
  }
  const supportPath = root.dataset.offerSupportMode === 'fells' ? supportStartPath(locale) : null;
  const cny = new Intl.NumberFormat(locale, {style:'currency', currency:'CNY', currencyDisplay:'narrowSymbol',
    minimumFractionDigits:2, maximumFractionDigits:6});
  const states = {
    available:t('有名额', '有名額'),
    sold_out:t('暂无名额', '目前無名額'),
    not_open:t('暂未开放', '尚未開放'),
  };
  const refMessages = {
    current:t('已找到链接里的套餐。这次查询不锁价，也不保留名额。', '已找到連結中的方案。這次查詢不會鎖定價格，也不保留名額。'),
    changed:t('链接里的套餐信息有更新。请核对当前价格和周期。', '連結中的方案資訊已有更新。請核對目前的價格與期間。'),
    missing:t('链接里的套餐不在当前目录中。', '連結中的方案不在目前的目錄中。'),
    invalid:t('套餐链接不完整。请从列表重新选择。', '方案連結不完整。請從清單重新選擇。'),
  };
  let fetching = false;

  function syncRetryLabel(button, pending) {
    if (!warmRetryLabels?.has(button)) return;
    const label = pending ? t('重试中…','重試中…') : warmRetryLabels.get(button);
    if (button.textContent !== label) button.textContent = label;
  }

  function captureReadingPosition(exactReady = false) {
    if (!anchored) return null;
    const hash = location.hash;
    const priceLanding = exactReady && warm && hash === '#plans' ? root.closest('#plans') : null;
    const pastPriceHeading = priceLanding?.querySelector('#ultr-plans-title')?.getBoundingClientRect().bottom <= 0;
    const termsAnchor = buyerTermsId && (hash === `#${buyerTermsId}` || pastPriceHeading)
      ? document.getElementById(buyerTermsId)
      : null;
    if (priceLanding) {
      // On a copied price link, protect only the note the reader has already scrolled into.
      const note = (termsAnchor?.querySelector('#ultr-buyer-terms-heading') ?? termsAnchor)?.getBoundingClientRect();
      if (!note || note.top < 0 || note.bottom > innerHeight) return null;
    }
    const anchor = termsAnchor ?? (!typeAnchors && (hash === '#guide' || hash === '#faq')
      ? document.querySelector(`${hash} h2`)
      : planGroups.find(({heading})=>heading && `#${heading.id}` === hash)?.heading);
    if (!anchor) return null;
    const focus = document.activeElement;
    if (priceLanding && focus !== document.body && focus !== priceLanding) return null;
    const retryHandoff = focus === retry ? status : planGroups.find((group)=>focus === group.retry)?.heading;
    const section = anchor.closest('[data-landing-target]');
    const focusedFragment = section && focus === section && `#${section.id}` === hash;
    if (focus !== document.body && focus !== anchor && !retryHandoff && !focusedFragment) return null;

    let heading = anchor;
    let {top,bottom} = anchor.getBoundingClientRect();
    const readingAway = bottom <= 0 || top >= innerHeight;
    if (readingAway) {
      // The reader moved on from the fragment. Keep the heading they can see, not the old target.
      const followOn = buyerTermsId ? `#${buyerTermsId}, #guide h2, #faq h2` : '#guide h2, #faq h2';
      for (const candidate of document.querySelectorAll(followOn)) {
        const position = candidate.getBoundingClientRect();
        if (position.top >= 0 && position.top < innerHeight) {
          heading = candidate;
          top = position.top;
          break;
        }
      }
      if (heading === anchor) return null;
    }
    if (top < 0) return null;
    const y = scrollY;
    return () => {
      const active = document.activeElement;
      if (location.hash !== hash || (active !== focus && active !== retryHandoff)) return;
      // Read after the synchronous commit so native scroll anchoring gets first refusal.
      const drift = heading.getBoundingClientRect().top - top;
      const nativeDelta = scrollY - y;
      // The stale fragment or terms anchor may drive a partial native adjustment. Correct the residual
      // when the reading heading really moved in the document, not for scroll alone.
      const needsCorrection = readingAway || heading === termsAnchor
        ? Math.abs(drift + nativeDelta) > 1
        : Math.abs(nativeDelta) < 1;
      if (needsCorrection && Math.abs(drift) > 1) window.scrollBy({top:drift,behavior:'instant'});
    };
  }

  function updateGroupStatus(group, state, otherKindAvailable = false, describeOtherKindAvailability = false) {
    const {list,message,retry:control,alternative,comparison} = group;
    if (!message) return;
    group.element.dataset.offerGroupState = state;
    const shared = group.element.dataset.offerGroup === 'shared';
    const states = {
      loading:typeAnchors ? loadingLabel : t('正在读取价目…', '正在讀取價格…'),
      error:typeAnchors ? t('暂时读不到价格和名额。', '暫時讀不到價格和名額。') : t('暂时无法读取价目。', '暫時無法讀取價格。'),
      empty:shared ? t('暂无共享套餐。', '目前沒有共享方案。') : t('暂无独享套餐。', '目前沒有獨享方案。'),
    };
    message.querySelector('span').textContent = states[state] ?? '';
    if (state === 'loading') {
      control.setAttribute('aria-disabled','true');
      control.hidden = document.activeElement !== control;
      syncRetryLabel(control,!control.hidden);
    } else {
      control.removeAttribute('aria-disabled');
      if (state !== 'error' && document.activeElement === control) group.heading.focus({preventScroll:true});
      control.hidden = state !== 'error';
      syncRetryLabel(control,false);
    }
    alternative.hidden = state !== 'empty' || !otherKindAvailable;
    if (comparison) comparison.hidden = state !== 'ready' || !otherKindAvailable;
    if (warmGroupLinkLabels) {
      const availabilityLabel = describeOtherKindAvailability
        ? (shared ? t('查看有名额的独享套餐', '查看有名額的獨享方案') : t('查看有名额的共享套餐', '查看有名額的共享方案'))
        : null;
      for (const link of [alternative,comparison]) {
        if (link) {
          const label = availabilityLabel ?? warmGroupLinkLabels.get(link);
          if (link.textContent !== label) link.textContent = label;
        }
      }
    }
    message.hidden = state === 'ready';
    list.hidden = state !== 'ready';
  }

  const periodLabel = (days) => t(` / ${days} 天`, `／${days} 天`);

  function offerDisplay(offer) {
    const pro = offer.family === 'pro';
    const use = pro ? t('体验','體驗') :
      offer.kind === 'dedicated' ? t('独享','獨享') : `${offer.shareDenominator} 人共享`;
    const family = pro ? 'Pro' : offer.label;
    const prefix = family ? `${family} ` : '';
    const amount = cny.format(offer.price);
    const terms = `${amount}（${offer.periodDays} 天）`;
    return {label:prefix + use, prefix, use, amount, terms, state:states[offer.state]};
  }

  function setOfferPhrase(element, prefix, phrase) {
    if (!warm) {
      element.textContent = prefix + phrase;
      return;
    }
    const unit = document.createElement('span');
    unit.className = 'ultr-offer-unit';
    unit.textContent = phrase;
    element.replaceChildren(prefix,unit);
  }

  function prepareCopy(actions, offer, {label,amount,terms,state}, targetId) {
    const copy = actions.querySelector('[data-offer-copy]');
    const fallback = actions.querySelector('.offer-copy-fallback');
    const feedback = actions.querySelector('.offer-copy-status');
    fallback.id = targetId;
    fallback.value = [
      `${t('Claude Code 使用权','Claude Code 使用權')}：${label}`,
      t(`复制时显示的公开价（人民币）：${amount} / ${offer.periodDays} 天`, `複製時顯示的公開價格（人民幣）：${amount}／${offer.periodDays} 天`),
      `${t('复制时显示的名额','複製時顯示的名額')}：${state}`,
      t('不转让账号，不含 API 额度。', '不轉讓帳號，不含 API 額度。'),
      t('打开链接核对当前价格和名额：', '開啟連結核對目前的價格和名額：'),
      offerLink(location.href,offer),
      t('分享不锁价，也不保留名额。实际付款金额以正式报价为准。', '分享不會鎖定價格，也不保留名額。實際付款金額以正式報價為準。'),
    ].join('\n');
    copy.setAttribute('commandfor',fallback.id);
    copy.setAttribute('aria-label',`${copy.textContent}：${label}，${terms}`);
    const confirmation = t(`已复制 ${terms}的套餐信息。未发送，也未下单。`, `已複製 ${terms}的方案資訊。尚未送出，也未下單。`);
    preparedCopies.set(copy,{fallback,feedback,confirmation});
    if (actions === receiptCopy) copy.disabled = false;
    return {copy,feedback};
  }

  function prepareSupport(actions, offer, display, copyControls) {
    const support = actions?.querySelector('[data-offer-support]');
    if (!support) return;
    if (!supportPath || offer?.state !== 'available') {
      support.hidden = true;
      support.onclick = null;
      support.removeAttribute('aria-label');
      return;
    }
    const {label,terms} = display;
    const {copy,feedback} = copyControls;
    support.hidden = false;
    support.setAttribute('aria-label',`${support.textContent}：${label}，${terms}`);
    support.onclick = () => {
      if (!root.contains(support) || support.closest('[hidden]')) return;
      let remembered = false;
      try {
        remembered = rememberSupportIntent(window.sessionStorage,{
          code:offer.code,label:`${label}（${offer.periodDays} 天）`,priceMicro:offer.priceMicro,periodDays:offer.periodDays,source:location.pathname,
        });
      } catch { /* Access to sessionStorage can be blocked. */ }
      if (remembered) location.assign(supportPath);
      else {
        feedback.textContent = t('浏览器无法保留所选套餐。可以先复制套餐信息。', '瀏覽器無法保留選取的方案。可以先複製方案資訊。');
        copy.focus();
      }
    };
  }

  function clearReceiptCopy() {
    prepareSupport(receiptCopy,null);
    const copy = receiptCopy?.querySelector('[data-offer-copy]');
    const prepared = preparedCopies.get(copy);
    if (!prepared) return;
    preparedCopies.delete(copy);
    copy.disabled = true;
    copy.removeAttribute('commandfor');
    copy.removeAttribute('aria-label');
    prepared.fallback.hidden = true;
    prepared.fallback.value = '';
    prepared.feedback.textContent = '';
  }

  function setCcultrOrderReference(offer) {
    if (!anchored || !quote || document.documentElement.dataset.site !== 'ccultr') return;
    const verifiedSearch = offer ? new URL(offerLink(location.href,offer)).search : '';
    if (verifiedSearch === (quote.dataset.ccultrOrderReference ?? '')) return;
    if (verifiedSearch) quote.dataset.ccultrOrderReference = verifiedSearch;
    else delete quote.dataset.ccultrOrderReference;
    quote.dispatchEvent(new Event(ccultrOrderReferenceChanged,{bubbles:true}));
  }

  function showReference({state,offer}) {
    reference.hidden = state === 'none';
    const replacement = quote && state === 'changed';
    referenceText.textContent = replacement
      ? t('链接中的原套餐已不在当前价目中。你可以查看同类套餐，再核对价格和使用期限。', '連結中的原方案已不在目前的價目表中。你可以查看同類方案，再核對價格與使用期間。')
      : refMessages[state] ?? '';
    if (offer) jump.href = `#offer-${offer.code}`;
    else jump.removeAttribute('href');
    jump.hidden = !offer;
    setClaudccOfferReturns(state === 'current' ? offer : null);
    if (!quote) return;
    jump.textContent = replacement ? t('查看同类套餐','查看同類方案') :
      (warm && state === 'current' ? t('在价目表中查看','在價格表中查看') : t('查看这档套餐','查看這個方案'));
    quote.hidden = state !== 'current';
    if (quote.hidden) return;
    const display = offerDisplay(offer);
    setOfferPhrase(quote.querySelector('[data-offer-quote-name]'),display.prefix,display.use);
    setOfferPhrase(quote.querySelector('[data-offer-quote-state]'),`${t('名额状态','名額狀態')}：`,display.state);
    quote.querySelector('[data-offer-quote-amount]').textContent = display.amount;
    quote.querySelector('[data-offer-quote-period]').textContent = periodLabel(offer.periodDays);
    if (receiptCopy) {
      const copyControls = prepareCopy(receiptCopy,offer,display,'copy-current-offer-receipt');
      prepareSupport(receiptCopy,offer,display,copyControls);
    }
    setCcultrOrderReference(offer);
  }

  function setClaudccOfferReturns(offer) {
    if (!claudccOfferReturns.length) return;
    const row = offer && document.getElementById(`offer-${offer.code}`);
    const exact = row && root.contains(row) && row.dataset.offerLinked === 'current';
    for (const link of claudccOfferReturns) {
      if (exact) link.setAttribute('href',`#${row.id}`);
      else link.removeAttribute('href');
      link.hidden = !exact;
    }
    if (claudccTermsQuote) {
      const availableQuote = exact && offer.state === 'available';
      const display = availableQuote ? offerDisplay(offer) : null;
      const name = claudccTermsQuote.querySelector('.claudcc-plan-terms__quote-name');
      if (name) name.textContent = display?.label ?? '';
      claudccTermsQuote.querySelector('strong').textContent = display
        ? `${display.amount}${periodLabel(offer.periodDays)}` : '';
      claudccTermsQuote.hidden = !availableQuote;
    }
  }

  function showOfferRecovery(offer) {
    if (!recovery) return;
    const row = offer && document.getElementById(`offer-${offer.code}`);
    if (!row || !groups.contains(row) || row.closest('[hidden]')) {
      recovery.hidden = true;
      recovery.removeAttribute('href');
      recovery.textContent = '';
      return;
    }
    recovery.href = `#${row.id}`;
    const label = document.createElement('span');
    if (warm) {
      label.textContent = `${t('查看另一档：', '查看另一個方案：')}${offerDisplay(offer).label}（${offer.periodDays} 天）`;
    } else {
      const kind = document.createElement('span');
      kind.className = 'offer-recovery-kind';
      kind.textContent = offer.kind === 'dedicated' ? t('独享套餐', '獨享方案') : t('共享套餐', '共享方案');
      label.append(t('查看有名额的', '查看有名額的'), kind);
    }
    recovery.replaceChildren(label);
    recovery.hidden = false;
  }

  function render(offer, linked, canReviewTerms, referenceDays) {
    const node = template.content.cloneNode(true);
    const card = node.querySelector('.offer');
    const solo = offer.kind === 'dedicated';
    const display = offerDisplay(offer);
    const {amount,state} = display;
    card.id = `offer-${offer.code}`;
    card.tabIndex = -1;
    if (linked) card.setAttribute('data-offer-linked',linked);
    if (typeAnchors) {
      const terms = card.querySelector('[data-offer-buyer-terms]');
      if (linked === 'current') terms.hidden = false;
      else if (canReviewTerms && offer.state === 'available') {
        const destination = new URL(offerLink(location.href,offer));
        destination.searchParams.set('lang',locale);
        destination.hash = 'claudcc-buyer-terms';
        terms.href = destination.href;
        terms.dataset.offerDirectTerms = '';
        terms.hidden = false;
      }
      if (!terms.hidden && offer.state === 'available') {
        const label = t('核对这档套餐','核對這個方案');
        terms.textContent = label;
        terms.setAttribute('aria-label',`${label}：${display.label}，${display.terms}`);
      }
    }
    setOfferPhrase(node.querySelector('h4'),display.prefix,display.use);
    const badge = node.querySelector('.offer-state');
    badge.dataset.state = offer.state;
    badge.textContent = state;
    node.querySelector('.offer-price strong').textContent = amount;
    node.querySelector('.offer-price span').textContent = periodLabel(offer.periodDays);
    node.querySelector('.offer-share').textContent = solo ? t('单人使用', '單人使用') : t('同一账号内共用额度', '同一帳號內共用額度');
    const actions = node.querySelector('.offer-actions');
    if ((warm || typeAnchors) && linked === 'changed') {
      const comparison = document.createElement('p');
      comparison.className = warm ? 'ultr-offer-comparison' : 'claudcc-offer-comparison';
      comparison.id = `offer-comparison-${offer.code}`;
      // The link carries a requested duration, not evidence of a former sale or price.
      comparison.textContent = referenceDays !== offer.periodDays
        ? t(`链接写的是 ${referenceDays} 天，这档是 ${offer.periodDays} 天。`, `連結上寫的是 ${referenceDays} 天，這個方案是 ${offer.periodDays} 天。`)
        : t('这是同类套餐，不是链接中的原套餐。', '這是同類方案，不是連結中的原方案。');
      if (warm) actions.before(comparison);
      else card.prepend(comparison);
      card.setAttribute('aria-describedby',comparison.id);
    }
    const copyControls = prepareCopy(actions,offer,display,`copy-${offer.code}`);
    prepareSupport(actions,offer,display,copyControls);
    return node;
  }

  async function copyOffer(button, field) {
    const prepared = preparedCopies.get(button);
    if (!prepared || prepared.fallback !== field || !root.contains(button)) return;
    const {feedback,confirmation} = prepared;
    const attempt = ++latestCopyAttempt;
    const focusAtStart = document.activeElement;
    const locationAtStart = location.href;
    const scrollAtStart = scrollY;
    // An older result must not change the newer attempt's feedback or selection.
    const isCurrent = () => attempt === latestCopyAttempt && button.isConnected && preparedCopies.get(button) === prepared;
    feedback.textContent = '';
    try {
      await navigator.clipboard.writeText(field.value);
      if (!isCurrent()) return;
      field.hidden = true;
      feedback.textContent = confirmation;
    } catch {
      if (!isCurrent()) return;
      if (document.activeElement !== focusAtStart || location.href !== locationAtStart ||
          Math.abs(scrollY - scrollAtStart) > 1 || document.visibilityState !== 'visible') {
        feedback.textContent = t('未能自动复制。可回到这档重试。', '無法自動複製。可回到這個方案重試。');
        return;
      }
      field.hidden = false;
      field.focus();
      field.select();
      // Keep the plan and its price in view without collapsing the selection.
      field.scrollTop = 0;
      feedback.textContent = t('已选中套餐信息，请手动复制。', '已選取方案資訊，請手動複製。');
    }
  }

  if ('commandForElement' in HTMLButtonElement.prototype && 'CommandEvent' in window) {
    root.addEventListener('command',(event)=>{
      if (event.command === '--copy-offer') copyOffer(event.source,event.target);
    },true);
  } else {
    root.addEventListener('click',(event)=>{
      const copy = event.target.closest('[data-offer-copy]');
      if (copy) copyOffer(copy,document.getElementById(copy.getAttribute('commandfor')));
    });
  }

  async function load() {
    if (fetching) return;
    fetching = true;
    const requestedReference = readOfferReference(location.search);
    const checkingQuote = requestedReference && !requestedReference.invalid;
    const restoreLoading = captureReadingPosition();
    retry.setAttribute('aria-disabled','true');
    syncRetryLabel(retry,!retry.hidden);
    groups.setAttribute('aria-busy','true');
    if (!anchored) groups.hidden = true;
    note.hidden = reference.hidden = true;
    showOfferRecovery(null);
    setClaudccOfferReturns(null);
    if (quote) quote.hidden = true;
    setCcultrOrderReference(null);
    clearReceiptCopy();
    if (requestedReference?.invalid) showReference({state:'invalid'});
    for (const group of planGroups) updateGroupStatus(group, 'loading');
    if (feedback) feedback.dataset.offerFeedback = 'loading';
    status.textContent = checkingQuote ? t('正在核对链接里的套餐…', '正在核對連結中的方案…') : loadingLabel;
    restoreLoading?.();
    try {
      const { subscriptions, unreadableOfferReference } = await fetchPublicCatalog({offerReference:checkingQuote ? requestedReference : undefined});
      const linked = unreadableOfferReference ? {state:'none'} : resolveOfferReference(requestedReference,subscriptions);
      const unreadableKind = unreadableOfferReference
        ? (requestedReference.tier.endsWith('-1') ? 'dedicated' : 'shared')
        : null;
      const canReviewTerms = typeAnchors && (requestedReference === null ||
        (linked.state === 'current' && linked.offer.state === 'available'));
      const restoreReady = captureReadingPosition(linked.state === 'current');
      for (const group of planGroups) {
        const groupKind = group.element.dataset.offerGroup;
        const rows = subscriptions.filter(({kind})=>kind === groupKind);
        group.list.replaceChildren(...rows.map((row)=>render(
          row,row === linked.offer ? linked.state : null,canReviewTerms,requestedReference?.days,
        )));
        group.element.hidden = !group.message && rows.length === 0;
        const otherKindAvailable = subscriptions.some(({kind,state})=>kind !== groupKind && state === 'available');
        const describeOtherKindAvailability = warm && otherKindAvailable && !unreadableOfferReference &&
          !rows.some(({state})=>state === 'available');
        updateGroupStatus(group, rows.length ? 'ready' : groupKind === unreadableKind ? 'error' : 'empty',
          otherKindAvailable, describeOtherKindAvailability);
      }
      showReference(linked);
      note.hidden = subscriptions.length === 0;
      groups.hidden = !anchored && note.hidden;
      showOfferRecovery(availableOfferAlternative(linked,subscriptions));
      if (feedback) feedback.dataset.offerFeedback = unreadableOfferReference ? 'error' : subscriptions.length ? 'ready' : 'empty';
      const noBlueSeats = typeAnchors && requestedReference === null && subscriptions.length > 0 &&
        !subscriptions.some(({state})=>state === 'available');
      status.textContent = unreadableOfferReference ? quoteErrorLabel
        : noBlueSeats ? t('目前没有可用名额，价格以人民币计。', '目前沒有可用名額，價格以人民幣計。')
        : subscriptions.length ? t(`共 ${subscriptions.length} 档套餐，价格以人民币计。`, `共 ${subscriptions.length} 種方案，價格以人民幣計。`)
        : t('暂无套餐。', '目前沒有可查看的方案。');
      if (!unreadableOfferReference && document.activeElement === retry) status.focus({preventScroll:anchored && !typeAnchors});
      retry.hidden = !unreadableOfferReference;
      restoreReady?.();
    } catch {
      const restoreError = captureReadingPosition();
      if (feedback) feedback.dataset.offerFeedback = 'error';
      status.textContent = checkingQuote
        ? t('暂时无法核对链接里的套餐，请重试。', '暫時無法核對連結中的方案，請再試一次。')
        : feedback ? t('暂时读不到价格和名额。', '暫時讀不到價格和名額。')
        : t('暂时无法读取套餐，请重试。', '暫時無法讀取方案，請再試一次。');
      syncRetryLabel(retry,false);
      retry.hidden = false;
      for (const group of planGroups) updateGroupStatus(group, 'error');
      restoreError?.();
    } finally {
      fetching = false;
      groups.removeAttribute('aria-busy');
      retry.removeAttribute('aria-disabled');
      syncRetryLabel(retry,false);
    }
  }
  retry.addEventListener('click', load);
  for (const group of planGroups) group.retry?.addEventListener('click',()=>{
    if (fetching) return;
    group.retry.focus({preventScroll:true});
    load();
  });
  window.addEventListener('pageshow',(event)=>{ if (event.persisted) load(); });
  load();
}

const offersRoot = document.querySelector('[data-subscription-offers]');
if (offersRoot) mountSubscriptionOffers(offersRoot, document.documentElement.lang);
