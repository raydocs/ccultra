import { exampleLink, formatLabels } from './examples.mjs';

const tokensPerMillion = 1_000_000;
const isRate = (value) => Number.isFinite(value) && value >= 0;
const isCount = (value, minimum = 0) => Number.isSafeInteger(value) && value >= minimum;

function hasStandardRates(price) {
  return Boolean(price && isRate(price.input) && isRate(price.output) &&
    (price.longThreshold === null || isCount(price.longThreshold, 1)));
}

/**
 * Estimate USD at the public selling rates. Token counts are per request;
 * requests in this estimate all have the same usage, without cache or tools.
 */
export function estimateApiCost(price, {inputTokens, outputTokens, requests}) {
  if (!hasStandardRates(price)) return {status:'unpriced'};
  if (!isCount(inputTokens) || !isCount(outputTokens) || !isCount(requests,1)) return {status:'invalid-usage'};

  // Sluice checks the whole prompt for this request; output and other
  // requests do not count towards the threshold. If the projected long
  // rates are zero/missing, we cannot distinguish a fallback from a rounded
  // zero public rate, so do not estimate at an unconfirmed rate.
  const long = price.longThreshold !== null && inputTokens > price.longThreshold;
  if (long && !(isRate(price.inputLong) && price.inputLong > 0 && isRate(price.outputLong) && price.outputLong > 0)) {
    return {status:'unpriced-long'};
  }
  const inputRate = long ? price.inputLong : price.input;
  const outputRate = long ? price.outputLong : price.output;
  const perRequest = isRate(price.perRequest) ? price.perRequest : null;
  const input = inputTokens / tokensPerMillion * inputRate;
  const output = outputTokens / tokensPerMillion * outputRate;
  const usd = (input + output + (perRequest ?? 0)) * requests;

  if (!Number.isFinite(usd)) return {status:'invalid-usage'};
  return {status:'calculated', usd, long, perRequest, costs:{
    input:input * requests, output:output * requests, fixed:perRequest === null ? null : perRequest * requests,
  }};
}

function mountEstimate(root, locale, paired, home) {
  if (!root) return null;
  const t = (hans,hant) => locale === 'zh-Hant' ? hant : hans;
  const find = (selector) => root.querySelector(selector);
  const usd = new Intl.NumberFormat(locale, {
    style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:6,
  });
  const belowPrecision = (amount) => amount > 0 && amount < 0.000001;
  const displayUsd = (amount) => belowPrecision(amount)
    ? `${t('少于','少於')} ${usd.format(0.000001)}` : usd.format(amount);
  const count = new Intl.NumberFormat(locale);
  const form = find('form');
  const name = find('[data-estimate-model]');
  const unavailable = find('[data-estimate-unavailable]');
  const help = find('.api-estimate__usage');
  const feedback = find('[data-estimate-error]');
  const output = find('[data-estimate-output]');
  const group = find('[data-estimate-results]');
  const results = [...root.querySelectorAll('[data-estimate-amount]')].map((amount)=>({
    amount,
    breakdown:amount.parentElement.querySelector('[data-estimate-breakdown]'),
    costs:amount.parentElement.querySelector('[data-estimate-costs]'),
    label:amount.parentElement.querySelector('[data-estimate-result-model]'),
    link:amount.parentElement.querySelector('[data-estimate-example]'),
    container:amount.parentElement,
  }));
  const fields = ['inputTokens','outputTokens','requests'].map((field) => form.elements.namedItem(field));
  let models = [];
  let invalidField;
  let hasEstimate = false;
  let revision = 0;

  function clearFeedback() {
    if (invalidField) {
      invalidField.setAttribute('aria-invalid','false');
      invalidField.setAttribute('aria-describedby',help.id);
    }
    invalidField = undefined;
    feedback.textContent = '';
  }
  function clearAmount() {
    results.forEach(({amount,breakdown,costs,label,link,container})=>{
      amount.textContent = '';
      breakdown.textContent = '';
      costs.hidden = true;
      for (const line of costs.querySelectorAll('[data-estimate-cost-amount]')) line.textContent = '';
      if (label) label.textContent = '';
      if (link) {
        link.hidden = true;
        link.removeAttribute('href');
        delete link.dataset.example;
        delete link.dataset.estimateRevision;
      }
      delete container.dataset.estimateState;
    });
    if (group) {
      group.hidden = true;
      output.textContent = '';
    }
    output.removeAttribute('data-estimate-ready');
    hasEstimate = false;
  }
  function showError(message, field, focus) {
    feedback.textContent = message;
    invalidField = field;
    if (field) {
      field.setAttribute('aria-invalid','true');
      field.setAttribute('aria-describedby',`${help.id} ${feedback.id}`);
      if (focus) field.focus();
    }
  }

  function showOutcome(index, title, detail, status, lines) {
    const {amount,breakdown,costs,label,link,container} = results[index];
    const model = models[index];
    if (label) label.textContent = model.label;
    if (link && home && model.formats?.some((format)=>Object.hasOwn(formatLabels,format))) {
      link.href = exampleLink(home,model.id);
      link.dataset.example = model.id;
      link.dataset.estimateRevision = String(revision);
      link.hidden = false;
    }
    amount.textContent = title;
    breakdown.textContent = detail;
    if (lines) {
      for (const row of costs.querySelectorAll('[data-estimate-cost]')) {
        const value = lines[row.dataset.estimateCost];
        row.hidden = value === null;
        row.querySelector('[data-estimate-cost-amount]').textContent = row.hidden ? '' : displayUsd(value);
      }
      costs.hidden = false;
    }
    container.dataset.estimateState = status;
  }

  function calculate(submitted) {
    clearFeedback();
    clearAmount();
    if (form.hidden) return;

    const invalid = fields.find((field) => !field.validity.valid);
    if (invalid) {
      const calls = invalid.name === 'requests';
      const integerHint = calls
        ? t('调用次数至少为 1，且必须是整数。','呼叫次數至少為 1，且必須是整數。')
        : t('Token 数量须为大于或等于 0 的整数。','Token 數量須為大於或等於 0 的整數。');
      const hint = invalid.validity.rangeOverflow
        ? t('数字太大，请输入更小的值。','數字太大，請輸入較小的值。')
        : invalid.validity.valueMissing && !invalid.validity.badInput
          ? calls ? t('请填写调用次数。','請填寫呼叫次數。') : t('请填写 Token 数量。','請填寫 Token 數量。')
          : integerHint;
      showError(hint,invalid,submitted);
      return;
    }
    const [inputTokens,outputTokens,requests] = fields.map(({valueAsNumber}) => valueAsNumber);
    const estimates = models.map(({price})=>estimateApiCost(price,{inputTokens,outputTokens,requests}));
    if (estimates.every(({status})=>status === 'invalid-usage')) {
      showError(t('无法估算这组用量，请检查输入。','無法估算這組用量，請檢查輸入。'));
      return;
    }
    if (paired) revision++;
    estimates.forEach((estimate,index)=>{
      if (estimate.status !== 'calculated') {
        let detail = t('目录未提供完整单价。','目錄未提供完整單價。');
        if (estimate.status === 'unpriced-long') {
          const threshold = count.format(models[index].price.longThreshold);
          detail = t(
            `每次输入超过 ${threshold} Token，适用长上下文价格。暂无法确认这一档的完整单价。`,
            `每次輸入超過 ${threshold} Token，適用長上下文價格。暫時無法確認這個級距的完整單價。`,
          );
        } else if (estimate.status === 'invalid-usage') {
          detail = t('用量太大，请输入更小的值。','用量太大，請輸入較小的值。');
        }
        showOutcome(index,t('暂不能估算','暫時無法估算'),detail,'unpriced');
        return;
      }
      const total = displayUsd(estimate.usd);
      const displayAmount = belowPrecision(estimate.usd) ? total : `${t('约','約')} ${total}`;
      const rate = estimate.long ? t('按长上下文价格估算','按長上下文價格估算') : t('按标准价格估算','按標準價格估算');
      const fee = estimate.perRequest === null
        ? t('。目录未提供固定请求费，未计入。','。目錄未提供固定請求費，未計入。')
        : '。';
      showOutcome(index,displayAmount,rate + fee,'calculated',estimate.costs);
    });
    hasEstimate = paired || estimates[0]?.status === 'calculated';
    if (group) {
      group.hidden = false;
      output.textContent = results.map(({label,amount,breakdown})=>
        `${label.textContent}：${amount.textContent}。${breakdown.textContent}`).join(' ');
    } else {
      output.dataset.estimateReady = estimates[0].status === 'calculated' ? 'calculated' : 'unpriced';
    }
    if (submitted) (group ?? output).scrollIntoView({block:'nearest'});
  }

  form.addEventListener('submit',(event) => {
    event.preventDefault();
    if (!root.closest('[data-catalog-rechecking]')) calculate(true);
  });
  form.addEventListener('input',(event) => {
    if (invalidField === event.target && invalidField.validity.valid) clearFeedback();
    clearAmount();
  });
  return {
    update(next) {
      if (models.length === next.length && models.every((model,index)=>model === next[index])) return;
      const recalculate = hasEstimate;
      models = next;
      clearFeedback();
      clearAmount();
      if (paired) {
        root.hidden = form.hidden = models.length !== 2;
        if (root.hidden) root.open = false;
      } else {
        const [model] = models;
        name.hidden = !model;
        name.textContent = model ? t(`当前模型：${model.label}`,`目前模型：${model.label}`) : '';
        form.hidden = !hasStandardRates(model?.price);
        unavailable.hidden = !form.hidden;
        unavailable.textContent = model
          ? t('暂无公开价格，不能估算。','目前無公開價格，無法估算。')
          : t('选好模型后才能估算。','選好模型後才能估算。');
      }
      if (recalculate && !form.hidden) calculate(false);
    },
  };
}

export function mountApiEstimate(root, locale) {
  const estimate = mountEstimate(root,locale,false);
  return estimate && {update:(model)=>estimate.update(model ? [model] : [])};
}

export function mountApiComparisonEstimate(root, locale, home) {
  return mountEstimate(root,locale,true,home);
}
