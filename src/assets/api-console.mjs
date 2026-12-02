export function guideReturnUrl(current, href, models, formats, language) {
  const page = new URL(current);
  const target = new URL(href,page);
  if (target.origin !== page.origin || target.username || target.password) return null;
  const params = page.searchParams;
  const model = params.getAll('model');
  const format = params.getAll('format');
  const sample = params.getAll('sample');
  const locale = params.getAll('lang');
  const explicitLocale = locale.length === 1 && locale[0] === language && ['zh-Hans','zh-Hant'].includes(language);
  const selected = model.length === 1 && models.includes(model[0]) && format.length === 1 && formats.includes(format[0]) &&
    (sample.length === 0 || sample.length === 1 && sample[0] === 'python');
  if (!selected && !explicitLocale) return null;
  const choice = new URLSearchParams();
  if (selected) {
    choice.set('model',model[0]);
    choice.set('format',format[0]);
    if (sample.length) choice.set('sample',sample[0]);
    target.hash = 'guide-title';
  }
  if (explicitLocale) choice.set('lang',language);
  target.search = choice;
  return target;
}

const link = globalThis.document?.querySelector('[data-api-guide-return]');
if (link) {
  const target = guideReturnUrl(location.href,link.href,link.dataset.models.split(' '),link.dataset.formats.split(' '),document.documentElement.lang);
  if (target) {
    link.href = target.href;
    if (target.hash === '#guide-title') link.firstElementChild.textContent = link.dataset.returnLabel;
  }
}
