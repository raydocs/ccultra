// Optional Fells support handoff. A selection is only a draft for a message,
// not a quotation, reservation or order. Keep it in same-tab sessionStorage.
const storageKey = 'fells.support.purchase.v1';

export function supportStartPath(locale) {
  const prefix = locale === 'zh-Hans' || locale === 'zh-CN' ? '/zh' :
    locale === 'zh-Hant' || locale === 'zh-TW' ? '/zh-hant' : null;
  if (!prefix) return null;
  const appQuery = new URLSearchParams({ support: '1' });
  const loginQuery = new URLSearchParams({ next: `${prefix}/app/?${appQuery}` });
  return `${prefix}/app/start?${loginQuery}`;
}

// priceMicro is the raw CNY price_micro from the public subscription catalog.
// On failure the caller should keep the selection visible and offer to copy it.
export function rememberSupportIntent(storage, payload, now = Date.now()) {
  if (!payload || typeof payload !== 'object') return false;
  const { code, label, priceMicro, periodDays, source } = payload;
  const title = typeof label === 'string' ? label.trim() : '';
  if (typeof code !== 'string' || !/^[a-f0-9]{64}$/.test(code) ||
      !title || title.length > 200 || /\p{Cc}/u.test(title) ||
      !Number.isSafeInteger(priceMicro) || priceMicro <= 0 ||
      !Number.isSafeInteger(periodDays) || periodDays <= 0 ||
      !Number.isSafeInteger(now) || now < 0 ||
      typeof source !== 'string' || !/^\/(?!\/)[^\s?#\\\p{Cc}]*$/u.test(source)) return false;

  // Shape read by the Fells widget; the reader expires it after one hour.
  const intent = {
    source: source.slice(0, 200),
    createdAt: now,
    title,
    product: 'subscription',
    publicCode: code,
    serviceDays: periodDays,
    months: 1,
    amountMicro: priceMicro,
  };
  try {
    storage.setItem(storageKey, JSON.stringify(intent));
    return true;
  } catch {
    return false;
  }
}
