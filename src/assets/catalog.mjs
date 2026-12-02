// Editorial order for the preview and the public API storefront. This list is
// not evidence of routes, supported request formats, availability or prices.
export const models = Object.freeze([
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', vendor: 'anthropic' },
  { id: 'claude-fable-5-2', label: 'Claude Fable 5.2', vendor: 'anthropic' },
  { id: 'claude-opus-4-6', label: 'Claude Opus 4.6', vendor: 'anthropic', retained: true },
  { id: 'gpt-6.2-astra', label: 'GPT-6.2 Astra', vendor: 'openai' },
  { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', vendor: 'openai' },
  { id: 'gemini-4-argon', label: 'Gemini 4 Argon', vendor: 'google' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', vendor: 'google' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon', vendor: 'google' },
].map(Object.freeze));

const searchText = (value)=>value.normalize('NFKC').toLowerCase();
const searchKey = (value)=>value.replace(/[\s\p{Dash}]+/gu,'');

// Match input-method and typing variations for search only; version dots stay significant.
export function modelSearchMatcher(query) {
  const text = searchText(query).trim();
  if (!text) return ()=>true;
  const chatgpt = /^chatgpt(?=$|[\s\p{Dash}0-9])/u.test(text);
  const key = searchKey(chatgpt ? `gpt${text.slice('chatgpt'.length)}` : text);
  if (!/[\p{L}\p{N}]/u.test(key)) return ()=>false;
  return ({id,label,vendor})=>(!chatgpt || vendor === 'openai') &&
    [id,label].some((value)=>searchKey(searchText(value)).includes(key));
}

export const plans = Object.freeze([
  Object.freeze({ id: 'shared' }),
  Object.freeze({ id: 'dedicated' }),
]);

export const publicCatalogPath = '/api/app/public/catalog';

// This storefront lists conversational models. Only formats in the API
// client's projection apply here; the union also includes CLI and web chat.
const apiFormats = new Set([
  'anthropic-messages',
  'openai-completions',
  'openai-responses',
  'gemini-generatecontent',
]);
const availabilityStates = new Set(['available', 'temporarily_unavailable', 'not_configured', 'unverified']);
const modelById = new Map(models.map((model) => [model.id, model]));
const familyById = new Map([['ultra', 'Ultra'], ['max', 'Max'], ['pro', 'Pro'], ['', '']]);

function isNonnegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function fromMicro(value) {
  return isNonnegativeInteger(value) ? value / 1_000_000 : null;
}

function normalizePrice(row) {
  // Top-level USD prices are reference prices. Show the server's selling
  // projection instead. An explicit zero may be valid; a missing field is not.
  const selling = row.selling_prices;
  if (row.priced !== true || row.list_priced !== true || !selling) return null;
  const input = fromMicro(selling.usd_in);
  const output = fromMicro(selling.usd_out);
  if (input === null || output === null) return null;
  const longThreshold = selling.long_threshold;
  if (!isNonnegativeInteger(longThreshold)) return null;
  const inputLong = fromMicro(selling.usd_in_long);
  const outputLong = fromMicro(selling.usd_out_long);
  if (longThreshold > 0 && (inputLong === null || outputLong === null)) return null;
  return {
    input,
    output,
    cacheRead: fromMicro(selling.usd_cache_r),
    cacheWrite: fromMicro(selling.usd_cache_w),
    cacheWrite1h: fromMicro(selling.usd_cache_w_1h),
    cacheWrite30m: fromMicro(selling.usd_cache_w_30m),
    cacheWrite12h: fromMicro(selling.usd_cache_w_12h),
    perRequest: fromMicro(selling.usd_req),
    longThreshold: longThreshold || null,
    inputLong: longThreshold ? inputLong : null,
    outputLong: longThreshold ? outputLong : null,
    cacheReadLong: longThreshold ? fromMicro(selling.usd_cache_r_long) : null,
    cacheWriteLong: longThreshold ? fromMicro(selling.usd_cache_w_long) : null,
    cacheWrite1hLong: longThreshold ? fromMicro(selling.usd_cache_w_1h_long) : null,
    cacheWrite30mLong: longThreshold ? fromMicro(selling.usd_cache_w_30m_long) : null,
    cacheWrite12hLong: longThreshold ? fromMicro(selling.usd_cache_w_12h_long) : null,
  };
}

function normalizeModels(rows) {
  const byId = new Map();
  for (const row of rows) {
    const entry = modelById.get(row?.model);
    if (!entry || byId.has(entry.id) || row.offered !== true || !Array.isArray(row.client_formats?.api)) continue;
    const formats = [...new Set(row.client_formats.api.filter((format) => apiFormats.has(format)))];
    if (formats.length === 0) continue;
    const availability = availabilityStates.has(row.availability) &&
      (row.availability !== 'available' || row.routable === true)
      ? row.availability
      : 'unverified';
    byId.set(entry.id, {
      ...entry,
      formats,
      availability,
      price: normalizePrice(row),
      exampleFormat: formats.includes(row.example_format) ? row.example_format : null,
    });
  }
  return models.flatMap(({ id }) => byId.has(id) ? [byId.get(id)] : []);
}

function normalizeSubscriptions(rows) {
  const seen = new Set();
  const subscriptions = [];
  for (const row of rows) {
    const label = familyById.get(row?.family);
    if (label === undefined || typeof row.code !== 'string' || !/^[a-f0-9]{64}$/.test(row.code) || seen.has(row.code)) continue;
    const price = fromMicro(row.price_micro);
    if (row.currency !== 'CNY' || price === null || price <= 0 ||
        !isNonnegativeInteger(row.period_days) || row.period_days === 0 ||
        ![1, 2, 4].includes(row.share_denominator) || (row.family === 'pro' && row.share_denominator !== 1) ||
        typeof row.open !== 'boolean' || !isNonnegativeInteger(row.free_seats) ||
        !['available', 'sold_out'].includes(row.status)) continue;
    const state = !row.open ? 'not_open' : row.status === 'available' && row.free_seats > 0 ? 'available' : 'sold_out';
    seen.add(row.code);
    subscriptions.push({
      code: row.code,
      label,
      family: row.family,
      kind: row.share_denominator === 1 ? 'dedicated' : 'shared',
      price,
      priceMicro: row.price_micro,
      currency: row.currency,
      periodDays: row.period_days,
      shareDenominator: row.share_denominator,
      state,
      freeSeats: state === 'available' ? row.free_seats : 0,
    });
  }
  return subscriptions;
}

// Sluice PublicOffers v1: internal/modules/catalog/directory/offers.go.
// Throw on a different contract so the UI can distinguish an unavailable
// directory from a valid empty directory. Do not fall back to preview stock.
export function normalizePublicCatalog(payload, { offerReference } = {}) {
  if (payload?.schema_version !== 1 || !Array.isArray(payload.models) || !Array.isArray(payload.subscriptions)) {
    throw new TypeError('Invalid Sluice public catalog');
  }
  const catalog = {
    models: normalizeModels(payload.models),
    subscriptions: normalizeSubscriptions(payload.subscriptions),
  };
  // The caller supplies a parsed public tuple. A raw match does not confirm a price or availability.
  if (offerReference && !offerReference.invalid) {
    const { code, days, tier } = offerReference;
    const [family, count] = tier.split('-');
    const expectedFamily = family === 'legacy' ? '' : family;
    const share = Number(count);
    const supplied = payload.subscriptions.some((row) => row?.code === code && row.family === expectedFamily &&
      row.share_denominator === share && row.period_days === days);
    const verified = catalog.subscriptions.some((row) => row.code === code && row.family === expectedFamily &&
      row.shareDenominator === share && row.periodDays === days);
    if (supplied && !verified) {
      catalog.unreadableOfferReference = true;
      catalog.subscriptions = catalog.subscriptions.filter((row) => row.code !== code);
    }
  }
  return catalog;
}

const catalogDeadlineMs = 5_000;

async function readPublicCatalog(signal, offerReference) {
  const response = await fetch(publicCatalogPath, {
    mode: 'same-origin',
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) throw new Error(`Sluice public catalog: HTTP ${response.status}`);
  if (!/^application\/json\s*(?:;|$)/i.test(response.headers.get('content-type') ?? '')) {
    throw new TypeError('Unexpected Sluice public catalog content type');
  }
  return normalizePublicCatalog(await response.json(), { offerReference });
}

export async function fetchPublicCatalog({ signal, offerReference } = {}) {
  if (typeof AbortSignal.timeout === 'function' && (!signal || typeof AbortSignal.any === 'function')) {
    const timeout = AbortSignal.timeout(catalogDeadlineMs);
    return readPublicCatalog(signal ? AbortSignal.any([signal, timeout]) : timeout, offerReference);
  }

  // A WebView can provide abortable Fetch without the newer static helpers.
  const controller = new AbortController();
  const abort = () => controller.abort(signal?.reason);
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once:true });
  const timer = setTimeout(() => controller.abort(new DOMException('Catalog read timed out', 'TimeoutError')), catalogDeadlineMs);
  try {
    return await readPublicCatalog(controller.signal, offerReference);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
