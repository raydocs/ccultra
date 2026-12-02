import { ccultrOrderPreviewTarget, ccultrOrderReferenceChanged, enhanceCcultrOrderReturn, readPreviewPlan } from './ccultr-order-reference.mjs';
import { offerLanguageLink, readOfferReference, retainOfferReference } from './offer-reference.mjs';

const html = document.documentElement;
const hans = html.lang === 'zh-Hans';
const t = (simplified, traditional) => hans ? simplified : traditional;
const select = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const liveCatalog = html.dataset.catalog === 'sluice';
const accountCatalog = liveCatalog && html.dataset.site !== 'ccso';
const purchaseTermsFragment = {
  ccultr: '#ultr-buyer-terms',
  claudcc: '#claudcc-buyer-terms',
}[html.dataset.site];
const ccultrOrderReturn = select('[data-return-to-plan]');

const languageKey = `ccultra.language.${html.dataset.site}`;
try {
  // A saved language is a default, not a replacement for a genuine purchase-terms history entry.
  const existingTerms = accountCatalog && location.hash === purchaseTermsFragment && !readOfferReference(location.search) &&
    ['#offers-dedicated-title','#offers-shared-title'].includes(history.state?.purchaseTermsType);
  if (hans && localStorage.getItem(languageKey) === 'zh-Hant' &&
    !existingTerms && !matchMedia('print').matches && !new URL(location.href).searchParams.has('lang')) {
    const alt = select('a[data-language][hreflang="zh-Hant"]');
    if (alt) {
      const target = new URL(alt.href);
      // A copied offer and its CCUltr order-preview handoff both specify a locale.
      const exactLocale = (accountCatalog || ccultrOrderReturn) && offerLanguageLink(new URL(location.href),target);
      if (!exactLocale) {
        target.search = location.search;
        target.hash = location.hash;
        location.replace(target);
      }
    }
  }
} catch { /* Visible links still work if storage is blocked. */ }

if (accountCatalog) {
  const languageLinks = all('a[data-language]').map((link)=>[link,new URL(link.href)]);
  const carried = new Set();
  function syncOfferLanguageLinks() {
    const current = new URL(location.href);
    for (const [link,base] of languageLinks) {
      const offer = offerLanguageLink(current,base);
      if (offer) carried.add(link);
      else if (!carried.delete(link)) continue;
      const href = (offer ?? base).href;
      if (link.href !== href) link.href = href;
    }
  }
  syncOfferLanguageLinks();
  for (const event of ['hashchange','popstate','pageshow']) window.addEventListener(event,syncOfferLanguageLinks);
}

let carryTerms;
const termsReturn = select('[data-purchase-terms-return]');
if (termsReturn && purchaseTermsFragment) {
  const policyReturn = select('[data-ccultr-policy-return]');
  const followupReturn = policyReturn ?? select('[data-claudcc-preflight-return]');
  const terms = purchaseTermsFragment;
  const followup = policyReturn ? '#faq' : followupReturn ? '#claudcc-local-check-title' : null;
  const defaults = new Map([termsReturn,followupReturn].filter(Boolean)
    .map((link)=>[link,[link.getAttribute('href'),link.textContent]]));
  const types = new Map([
    ['#offers-dedicated-title',t('返回独享价目','回到獨享價格')],
    ['#offers-shared-title',t('返回共享价目','回到共享價格')],
  ]);
  const knownType = (value) => types.has(value) ? value : null;
  const savedType = () => knownType(history.state?.purchaseTermsType);
  let pending;
  function remember(type) {
    if (type === savedType()) return;
    // Keep reading context on this native history entry, never in a shareable URL.
    history.replaceState({...history.state,purchaseTermsType:type},'');
  }
  if (accountCatalog) {
    const key = `ccultra.${html.dataset.site}.terms-locale`;
    try {
      const saved = sessionStorage.getItem(key);
      if (saved !== null) {
        sessionStorage.removeItem(key);
        const transfer = JSON.parse(saved);
        const type = knownType(transfer?.type);
        if (type && location.hash === terms && !readOfferReference(location.search) &&
            transfer.target === location.href && transfer.source === document.referrer &&
            performance.getEntriesByType('navigation')[0]?.type === 'navigate') remember(type);
      }
    } catch { /* The ordinary price-return link still works without tab storage. */ }
    carryTerms = (current,target,locale)=>{
      try {
        const type = savedType();
        if (type && current.hash === terms && target.hash === terms &&
            target.origin === current.origin && !readOfferReference(current.search) &&
            ['zh-Hans','zh-Hant'].includes(locale) && locale !== html.lang) {
          const source = new URL(current);
          source.hash = '';
          // Send only the named group to this actual locale navigation, never to copied URLs.
          sessionStorage.setItem(key,JSON.stringify({type,source:source.href,target:target.href}));
        } else sessionStorage.removeItem(key);
      } catch { /* Language switching stays native if storage is blocked. */ }
    };
  }
  function syncReturns() {
    for (const [link,fallback] of defaults) {
      // Linked quotes still belong at their existing receipt landing, including failed checks.
      const type = location.hash === (link === termsReturn ? terms : followup) &&
        !(link === policyReturn && readOfferReference(location.search)) ? savedType() : null;
      const [href,label] = type ? [type,types.get(type)] : fallback;
      if (link.getAttribute('href') !== href) link.setAttribute('href',href);
      if (link.textContent !== label) link.textContent = label;
    }
  }
  function commitArrival() {
    if (pending?.to !== location.href) return;
    const activation = pending;
    pending = null;
    if (!activation.event.defaultPrevented) remember(activation.type);
  }
  document.addEventListener('click',(event)=>{
    // A second native activation can arrive before the first hashchange is delivered.
    commitArrival();
    pending = null;
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || (link.target && link.target !== '_self') || (link.hash !== terms && link.hash !== followup)) return;
    const group = link.closest('[data-offer-group]')?.querySelector('[data-offer-anchor]');
    const fromTerms = location.hash === terms && (!policyReturn || link.hasAttribute('data-ccultr-policy-link'));
    const type = link.hash === terms ? knownType(group && `#${group.id}`) : (fromTerms ? savedType() : null);
    // The link clicked, not the former URL's hash, identifies the price group.
    if (link.href === location.href) {
      remember(type);
      syncReturns();
    } else pending = {from:location.href,to:link.href,type,event};
  });
  window.addEventListener('hashchange',({oldURL,newURL})=>{
    if (pending?.from === oldURL && pending.to === newURL) commitArrival();
    syncReturns();
  });
  window.addEventListener('popstate',()=>{ commitArrival(); syncReturns(); });
  window.addEventListener('pageshow',syncReturns);
  syncReturns();
}

const previewChoices = [
  ['plan', all('input[name="ultr-quota"][value]')],
  ['step', all('input[name="cc-preview"][value]')],
].filter(([, inputs]) => inputs.length > 0);

if (previewChoices.length) {
  const orderPreviewLink = select('[data-ccultr-order-preview]');
  function syncOrderPreviewLink() {
    if (!orderPreviewLink) return;
    const verified = select('[data-ccultr-order-reference]:not([hidden])')?.dataset.ccultrOrderReference;
    const target = ccultrOrderPreviewTarget(orderPreviewLink.href,new URL(location.href),verified);
    orderPreviewLink.href = target.href;
  }
  if (orderPreviewLink) document.addEventListener(ccultrOrderReferenceChanged,syncOrderPreviewLink);

  function savePreviewChoice(key, value) {
    const target = new URL(location.href);
    target.searchParams.set(key, value);
    if (target.href !== location.href) history.replaceState(history.state, '', target);
    if (key === 'plan') syncOrderPreviewLink();
  }

  function restorePreviewChoices() {
    const params = new URLSearchParams(location.search);
    for (const [key, inputs] of previewChoices) {
      const selected = inputs.find((input) => input.value === params.get(key)) ??
        inputs.find((input) => input.defaultChecked);
      if (selected) selected.checked = true;
    }
    syncOrderPreviewLink();
  }
  for (const [key, inputs] of previewChoices) {
    // A native selection can happen before this module loads.
    const nativeChoice = inputs.find((input) => input.checked && !input.defaultChecked);
    if (nativeChoice) savePreviewChoice(key, nativeChoice.value);
    for (const input of inputs) input.addEventListener('change', () => {
      if (input.checked) savePreviewChoice(key, input.value);
    });
  }
  restorePreviewChoices();
  window.addEventListener('pageshow', restorePreviewChoices);
  window.addEventListener('popstate', restorePreviewChoices);
}

function rememberModelFilters(event, language, target, directory) {
  const locale = language.hreflang;
  if (html.dataset.site !== 'ccso' || event.defaultPrevented || event.button !== 0 ||
    event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
    (language.target && language.target !== '_self') || target.origin !== location.origin ||
    !['zh-Hans','zh-Hant'].includes(locale) || locale === html.lang ||
    target.pathname.endsWith('/zh-hant/') !== (locale === 'zh-Hant')) return;
  const key = directory?.dataset.modelFilterKey;
  if (!key) return;
  const query = select('[data-model-search]',directory).value;
  const vendor = select('[data-vendor-filter][aria-pressed="true"]',directory)?.dataset.vendorFilter;
  let comparison;
  if (liveCatalog && ['#models','#api-model-title'].includes(location.hash)) {
    const compare = select('[data-api-compare]:not([hidden])',directory);
    if (compare) {
      const controls = all('[data-compare-model]:enabled',compare);
      const ids = controls.map((control)=>control.value);
      if (ids.length === 2 && ids.some(Boolean)) comparison = {open:compare.open,ids};
    }
  } else if (liveCatalog && location.hash === '#guide-title' && target.hash === '#guide-title') {
    const detail = {};
    directory.dispatchEvent(new CustomEvent('ccso:estimate-comparison-handoff',{detail}));
    comparison = detail.comparison;
  }
  try {
    if (comparison?.fromEstimate) {
      sessionStorage.setItem(key,JSON.stringify({href:target.href,locale,comparison}));
    } else if ((vendor && (query || vendor !== 'all')) || comparison) {
      sessionStorage.setItem(key,JSON.stringify({href:target.href,locale,query,vendor,comparison}));
    } else sessionStorage.removeItem(key);
  } catch { /* The language link still works without tab storage. */ }
}

function readClaudccOrderContext(params) {
  const plans = params.getAll('plan');
  const steps = params.getAll('step');
  if (plans.length === 1 && !steps.length && ['shared','dedicated'].includes(plans[0])) return {plan:plans[0]};
  if (!plans.length && steps.length === 1 && steps[0] === 'before') return {step:steps[0]};
  return null;
}

const detailsMenu = select('.mobile-nav');
document.addEventListener('click', (event) => {
  const language = event.target.closest('a[data-language]');
  if (language) {
    const sameTab = !event.defaultPrevented && event.button === 0 && !event.altKey && !event.ctrlKey &&
      !event.metaKey && !event.shiftKey && (!language.target || language.target === '_self');
    if (sameTab) {
      try { localStorage.setItem(languageKey, language.hreflang); } catch { /* Routing is independent of storage. */ }
    }
    const target = new URL(language.href);
    const current = new URL(location.href);
    const offer = accountCatalog ? offerLanguageLink(current,target) : null;
    if (offer && !sameTab) {
      language.href = offer.href;
      return;
    }
    target.search = offer?.search ?? '';
    target.hash = offer?.hash ?? current.hash;
    const plan = readPreviewPlan(current.searchParams);
    if (plan) target.searchParams.set('plan',plan);
    if (ccultrOrderReturn) retainOfferReference(current,target);
    for (const [key, inputs] of previewChoices) {
      const choice = inputs.find((input) => input.checked);
      if (choice) target.searchParams.set(key, choice.value);
    }
    if (html.dataset.site === 'claudcc') {
      const order = readClaudccOrderContext(current.searchParams);
      if (!order?.plan) target.searchParams.delete('plan');
      if (order && select('[data-claudcc-order-return]')) {
        if (order.step) target.searchParams.set('step', order.step);
        target.searchParams.set('lang', language.hreflang);
      }
    }
    const directory = select('[data-market-models]');
    const model = current.searchParams.get('model');
    if (directory && all('[data-model-id]',directory).some((row)=>row.dataset.modelId === model)) {
      target.searchParams.set('model',model);
      const format = current.searchParams.get('format');
      if (directory.dataset.apiFormats?.split(' ').includes(format)) target.searchParams.set('format',format);
    }
    const samples = current.searchParams.getAll('sample');
    if (directory && samples.length === 1 && samples[0] === 'python') target.searchParams.set('sample','python');
    if (html.dataset.site === 'ccso' && target.origin === location.origin) {
      const guide = !directory && select('[data-api-guide-return]');
      const destination = guide && new URL(guide.href);
      if (destination?.hash === '#guide-title' && destination.origin === target.origin) target.search = destination.search;
      target.searchParams.delete('lang');
      const requested = current.searchParams.getAll('lang');
      const locales = ['zh-Hans','zh-Hant'];
      if (requested.length === 1 && requested[0] === html.lang && locales.includes(html.lang) && locales.includes(language.hreflang)) {
        target.searchParams.set('lang',language.hreflang);
      }
    }
    rememberModelFilters(event,language,target,directory);
    if (sameTab) carryTerms?.(current,target,language.hreflang);
    language.href = target.href;
  }
  if (detailsMenu?.open && (!detailsMenu.contains(event.target) || event.target.closest('.mobile-nav nav a'))) detailsMenu.open = false;
});

detailsMenu?.addEventListener('focusout', ({relatedTarget}) => {
  if (relatedTarget && !detailsMenu.contains(relatedTarget)) detailsMenu.open = false;
});
detailsMenu?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && detailsMenu.open) {
    detailsMenu.open = false;
    select('summary',detailsMenu)?.focus();
  }
});

const consoleNav = select('.console-preview__nav');
if (consoleNav) {
  const links = all('a[href^="#"]',consoleNav);
  function syncConsoleLocation() {
    const target = select(':target');
    const active = target ? links.find((link)=>link.hash === `#${target.id}`) : links[0];
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  syncConsoleLocation();
  window.addEventListener('hashchange',syncConsoleLocation);
  window.addEventListener('pageshow',syncConsoleLocation);
}

const dialog = select('#plan-dialog');
const planLabel = (kind) => kind === 'dedicated' ? t('独享套餐','獨享方案') : t('共享套餐','共享方案');
const orderParams = new URLSearchParams(location.search);
const claudccOrder = html.dataset.site === 'claudcc' ? readClaudccOrderContext(orderParams) : null;
const ccultrDestination = ccultrOrderReturn ? enhanceCcultrOrderReturn(ccultrOrderReturn,new URL(location.href),t) : null;
const selectedPlan = claudccOrder?.plan ?? ccultrDestination?.previewPlan;
const savedPlan = select('[data-order-preview-selection]');
if (savedPlan && ['dedicated','shared'].includes(selectedPlan)) {
  savedPlan.textContent = t(`${planLabel(selectedPlan)} · 订单预览`, `${planLabel(selectedPlan)} · 訂單預覽`);
} else if (savedPlan && claudccOrder?.step === 'before') {
  savedPlan.textContent = t('订单示例：等待开通','訂單範例：等候開通');
  select('[data-claudcc-opening-stage]')?.setAttribute('data-preview-focus','');
}
const claudccOrderReturn = select('[data-claudcc-order-return]');
if (claudccOrderReturn && claudccOrder) {
  const destination = new URL(claudccOrderReturn.href);
  if (claudccOrder.plan) {
    destination.searchParams.set('plan',claudccOrder.plan);
    claudccOrderReturn.textContent = `返回${planLabel(claudccOrder.plan)}`;
  } else {
    destination.searchParams.set('step',claudccOrder.step);
    destination.hash = 'cc-preview-before';
    claudccOrderReturn.textContent = t('返回开通流程','返回開通流程');
  }
  destination.searchParams.set('lang', html.lang);
  claudccOrderReturn.href = destination.href;
  claudccOrderReturn.hidden = false;
}

if (!liveCatalog && claudccOrder?.plan && location.hash === '#plans') {
  const planButton = select(`#plans button[data-plan="${claudccOrder.plan}"]`);
  if (planButton) {
    function focusReturnedPlan() {
      if (location.hash !== '#plans' || document.activeElement !== document.body) return;
      planButton.focus({preventScroll:true});
      planButton.scrollIntoView({block:'center'});
    }
    // Let the browser finish its native #plans landing before focusing a choice.
    if (document.readyState === 'complete') focusReturnedPlan();
    else window.addEventListener('pageshow', focusReturnedPlan, {once:true});
  }
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('button[data-plan]');
  if (!trigger || !dialog || dialog.open) return;
  const kind = trigger.dataset.plan;
  if (kind !== 'dedicated' && kind !== 'shared') return;
  select('[data-order-title]',dialog).textContent = planLabel(kind);
  select('[data-order-kind]',dialog).textContent = kind === 'dedicated' ? t('单人使用','單人使用') : t('多人共用额度','多人共用額度');
  const cta = select('[data-order-action]',dialog);
  const next = new URL(cta.href);
  next.searchParams.set('plan',kind);
  if (html.dataset.site === 'claudcc') next.searchParams.set('lang', html.lang);
  cta.href = next.href;
  // Native modal close restores the prior focus. A pointer click doesn't focus
  // its button in every browser, so establish the invoker before opening.
  if (document.activeElement !== trigger) trigger.focus({preventScroll:true});
  dialog.showModal();
});

