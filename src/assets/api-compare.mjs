import { exampleLink, formatLabels } from './examples.mjs';
import { mountApiComparisonEstimate } from './api-estimate.mjs';

// Rows are the normalized public catalogue, not the user's API Key view.
export function compareApiModels(listings, [first, second] = []) {
  if (!first || !second || first === second) return null;
  const models = [first,second].map((id)=>listings.find((model)=>model.id === id));
  if (models.some((model)=>!model)) return null;
  const columns = models.map((model)=>({
    model,
    input: model.price?.input ?? null,
    output: model.price?.output ?? null,
    cacheRead: Number.isFinite(model.price?.cacheRead) && model.price.cacheRead > 0 ? model.price.cacheRead : null,
    priced: model.price != null,
    longThreshold: model.price?.longThreshold > 0 ? model.price.longThreshold : null,
    formats: (model.formats ?? []).filter((format)=>Object.hasOwn(formatLabels,format)),
  }));
  return {
    columns,
    showCacheRead: columns.some((column)=>column.cacheRead !== null),
    showLong: columns.some((column)=>column.longThreshold !== null),
    hasSharedFormat: columns[0].formats.some((format)=>columns[1].formats.includes(format)),
  };
}

export function restoreComparisonSelection(snapshot, availableIds) {
  if (typeof snapshot?.open !== 'boolean' || !Array.isArray(snapshot.ids) || snapshot.ids.length !== 2 ||
    !snapshot.ids.every((id)=>typeof id === 'string')) return null;
  const ids = snapshot.ids.map((id)=>availableIds.has(id) ? id : '');
  if (ids[0] === ids[1]) ids[1] = '';
  return ids.some(Boolean) ? {open:snapshot.open,ids} : null;
}

export function readEstimateComparison(snapshot, guideModel, knownModels) {
  if (snapshot?.open !== true || snapshot.fromEstimate !== guideModel ||
    !Array.isArray(snapshot.ids) || snapshot.ids.length !== 2 || snapshot.ids[0] === snapshot.ids[1] ||
    !snapshot.ids.includes(guideModel) || !snapshot.ids.every((id)=>knownModels.some((model)=>model.id === id))) return null;
  return {open:true,ids:[...snapshot.ids]};
}

export function mountApiCompare(root, {locale,stateLabel,usd}) {
  if (!root) return null;
  const t = (hans,hant) => locale === 'zh-Hant' ? hant : hans;
  const count = new Intl.NumberFormat(locale);
  const find = (selector)=>root.querySelector(selector);
  const all = (selector)=>[...root.querySelectorAll(selector)];
  const controls = all('[data-compare-model]');
  const placeholders = controls.map((control)=>control.options[0]);
  const table = find('[data-compare-table]');
  const note = find('[data-compare-note]');
  const meta = find('[data-compare-meta]');
  const noFormat = find('[data-compare-no-format]');
  const cache = find('[data-compare-cache-read]');
  const long = find('[data-compare-long]');
  const estimator = mountApiComparisonEstimate(find('[data-compare-estimate]'),locale,root.dataset.compareHome);
  const cells = Object.fromEntries(['name','input','output','cache-read','state','formats','long','example'].map((key)=>
    [key,all(`[data-compare-value="${key}"]`)]));
  const shortTitles = controls.map((_,index)=>all(`[data-compare-short-title="${index}"]`));
  const unpublished = t('未公布','未公布');
  let listings = [];

  function render() {
    const chosen = controls.map((control)=>control.value);
    controls.forEach((control,index)=>{
      const view = control.parentElement.querySelector('[data-sample-selected]');
      const label = control.selectedOptions[0]?.label || '—';
      if (view.textContent !== label) view.textContent = label;
      for (const option of control.options) {
        option.disabled = Boolean(option.value) && option.value === chosen[1-index];
      }
    });
    const comparison = compareApiModels(listings,chosen);
    estimator?.update(comparison?.columns.map(({model})=>model) ?? []);
    table.hidden = meta.hidden = !comparison;
    noFormat.hidden = !comparison || comparison.hasSharedFormat;
    cache.hidden = !comparison?.showCacheRead;
    long.hidden = !comparison?.showLong;
    note.classList.toggle('sr-only',Boolean(comparison));
    const message = comparison ? t(
      `正在比较 ${comparison.columns[0].model.label} 和 ${comparison.columns[1].model.label}。`,
      `正在比較 ${comparison.columns[0].model.label} 和 ${comparison.columns[1].model.label}。`,
    ) : t('选择两款不同的模型，查看公开标准单价。','選擇兩款不同的模型，查看公開標準單價。');
    if (note.textContent !== message) note.textContent = message;
    if (!comparison) {
      for (const link of cells.example) {
        link.removeAttribute('href');
        delete link.dataset.example;
        link.removeAttribute('aria-label');
      }
      return;
    }
    comparison.columns.forEach(({model,input,output,cacheRead,priced,longThreshold,formats},index)=>{
      cells.name[index].textContent = model.label;
      shortTitles[index].forEach((title)=>{title.textContent = model.label;});
      cells.input[index].textContent = input === null ? unpublished : usd.format(input);
      cells.output[index].textContent = output === null ? unpublished : usd.format(output);
      cells['cache-read'][index].textContent = cacheRead === null ? t('待确认','待確認') : usd.format(cacheRead);
      cells.state[index].textContent = stateLabel(model);
      cells.formats[index].replaceChildren(...formats.map((format)=>{
        const label = root.ownerDocument.createElement('span');
        label.lang = 'en';
        label.textContent = formatLabels[format];
        return label;
      }));
      cells.long[index].textContent = !priced ? unpublished : longThreshold === null
        ? t('未列长上下文档位','未列長上下文級距')
        : t(`单次输入超过 ${count.format(longThreshold)} Token`,`單次輸入超過 ${count.format(longThreshold)} Token`);
      const link = cells.example[index];
      link.href = exampleLink(root.dataset.compareHome,model.id);
      link.dataset.example = model.id;
      link.setAttribute('aria-label',t(`查看示例：${model.label}`,`查看範例：${model.label}`));
    });
  }

  controls.forEach((control)=>control.addEventListener('change',render));
  return {
    update(next, snapshot) {
      listings = next;
      const ids = new Set(listings.map((model)=>model.id));
      const restored = !root.open && controls.every((control)=>!control.value)
        ? restoreComparisonSelection(snapshot,ids) : null;
      controls.forEach((control,index)=>{
        const chosen = restored?.ids[index] ?? control.value;
        control.replaceChildren(placeholders[index],...listings.map((model)=>new Option(model.label,model.id)));
        control.value = ids.has(chosen) ? chosen : '';
        control.disabled = ids.size < 2;
      });
      root.hidden = ids.size < 2;
      if (restored && !root.hidden) root.open = restored.open;
      render();
    },
  };
}
