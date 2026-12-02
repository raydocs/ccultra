const keys = ['tier','offer','days'];
const tierKey = ({family,shareDenominator}) => `${family || 'legacy'}-${shareDenominator}`;
const offerRowHash = /^#offer-[a-f0-9]{64}$/;

export function readOfferReference(search) {
  const params = new URLSearchParams(search);
  if (!keys.some((key)=>params.has(key))) return null;
  const [tier,code,days] = keys.map((key)=>params.get(key));
  if (keys.some((key)=>params.getAll(key).length !== 1) ||
      !/^(?:(?:ultra|max|legacy)-[124]|pro-1)$/.test(tier) ||
      !/^[a-f0-9]{64}$/.test(code) || !/^[1-9]\d*$/.test(days) || !Number.isSafeInteger(Number(days))) return {invalid:true};
  return {tier,code,days:Number(days)};
}

export function retainOfferReference(source, target) {
  const selected = readOfferReference(source.search);
  if (!selected || selected.invalid) return false;
  for (const key of keys) target.searchParams.set(key,source.searchParams.get(key));
  return true;
}

export function offerLanguageLink(source, target) {
  if (source.origin !== target.origin) return null;
  const link = new URL(target);
  link.search = '';
  if (!retainOfferReference(source,link)) return null;
  link.hash = offerRowHash.test(source.hash) ? 'plans' : source.hash;
  return link;
}

export function offerLink(page, offer) {
  const target = new URL(page);
  target.search = new URLSearchParams({tier:tierKey(offer),offer:offer.code,days:offer.periodDays}).toString();
  target.hash = 'plans';
  return target.href;
}

export function canonicalOfferLanding(page) {
  const target = new URL(page);
  if (!offerRowHash.test(target.hash)) return null;
  const reference = readOfferReference(target.search);
  if (!reference || reference.invalid) return null;
  target.hash = 'plans';
  return target;
}

export function resolveOfferReference(reference, offers) {
  if (!reference || reference.invalid) return {state:reference ? 'invalid' : 'none'};
  const candidates = offers.filter((offer)=>tierKey(offer) === reference.tier);
  const exact = candidates.find((offer)=>offer.code === reference.code && offer.periodDays === reference.days);
  if (exact) return {state:'current',offer:exact};
  if (candidates.length === 1) return {state:'changed',offer:candidates[0]};
  return {state:'missing'};
}

export function availableOfferAlternative(reference, offers) {
  if (reference.state !== 'current' || !['sold_out','not_open'].includes(reference.offer?.state)) return null;
  const original = reference.offer;
  const available = offers.filter((row) => row.code !== original.code && row.state === 'available' &&
    Number.isSafeInteger(row.priceMicro) && row.priceMicro > 0);
  return available.find((row) => row.kind === original.kind) ?? available[0] ?? null;
}
