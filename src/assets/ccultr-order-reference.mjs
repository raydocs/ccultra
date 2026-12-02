import { readOfferReference, retainOfferReference } from './offer-reference.mjs';

export const ccultrOrderReferenceChanged = 'ccultr-order-reference-change';

export function readPreviewPlan(searchParams) {
  const plans = searchParams.getAll('plan');
  return plans.length === 1 && ['shared','dedicated'].includes(plans[0]) ? plans[0] : null;
}

function validReference(search) {
  const reference = readOfferReference(search);
  return reference && !reference.invalid ? reference : null;
}

function orderTargetWithLocale(href, current) {
  const target = new URL(href,current);
  const locales = target.searchParams.getAll('lang');
  target.search = '';
  if (locales.length === 1 && ['zh-Hans','zh-Hant'].includes(locales[0])) target.searchParams.set('lang',locales[0]);
  return target;
}

export function ccultrOrderPreviewTarget(href, current, verifiedSearch) {
  const target = orderTargetWithLocale(href,current);
  const plan = readPreviewPlan(current.searchParams);
  if (plan) target.searchParams.set('plan',plan);
  const requested = validReference(current.search);
  const verified = verifiedSearch && validReference(verifiedSearch);
  if (requested && verified && requested.tier === verified.tier &&
      requested.code === verified.code && requested.days === verified.days) {
    retainOfferReference(current,target);
  }
  return target;
}

export function ccultrOrderReturnTarget(href, current) {
  const plan = readPreviewPlan(current.searchParams);
  const reference = validReference(current.search);
  if (!plan && !reference) return null;
  const target = orderTargetWithLocale(href,current);
  if (plan) target.searchParams.set('plan',plan);
  if (reference) retainOfferReference(current,target);
  target.hash = reference ? 'plans' : 'ultr-plan-picker';
  // A public reference can be checked only on the catalogue page. The hero's
  // separate picker still rides back in the link but must not label this example.
  return {target, reference:Boolean(reference), previewPlan:reference ? null : plan};
}

export function enhanceCcultrOrderReturn(link, current, t) {
  const destination = ccultrOrderReturnTarget(link.href,current);
  if (!destination) return null;
  const label = destination.reference
    ? t('返回刚才查看的套餐','回到剛才查看的方案') : t('返回所选套餐','返回所選方案');
  if (link.href !== destination.target.href) link.href = destination.target.href;
  if (link.textContent !== label) link.textContent = label;
  return destination;
}
