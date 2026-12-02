const fields = [
  ['first','第一步做了什么'],['steps','用了几步'],['answer','当时怎么说的'],
  ['result','结果'],['stuck','卡在哪里'],
];
const sources = new Map([
  ['fixture','本地测试目录（不代表实际价格或可用情况）'],
  ['reference','公开对照站'],
]);
export const studyBlockingOutcomes = Object.freeze(['网站打不开','没能切到简体','不可比']);
export const studyStepRule = '从首页开始。点链接、打开菜单、展开说明、切换选项或返回上一页，每次算一步。只滚动、等加载或切换浏览器标签页不计。无需操作就能回答，记 0 步。';
const blocksPreference = (results) => results.some((result)=>studyBlockingOutcomes.includes(result));

export function formatStudyRecord(title, session, preference, wording, websites, {device='',visual='',visualDetail=''} = {}) {
  const rows = [`任务：${title}`,'本场要求：两站都用简体中文',
    '记录范围：只看公开页面。不验证实际价格，也不测试付款、扣费或开通。',
    `步数怎么算：${studyStepRule}`,`场次编号：${session}`,`测试设备：${device}`,''];
  websites.forEach(({site,source,values},i)=>{
    rows.push(`第 ${i + 1} 个网站：${site}`);
    if (sources.has(source)) rows.push(`页面来源：${sources.get(source)}`);
    rows.push(...fields.map(([key,label])=>`${label}：${values[key] ?? ''}`),'');
  });
  const blocked = blocksPreference(websites.map(({values})=>values.result));
  const comparable = (value)=>!blocked || value === '不可比' ? value : '';
  rows.push(`哪家更好用：${comparable(preference)}`,`哪句话需要读两遍：${wording}`,
    `只看界面，哪家更精致：${comparable(visual)}`,`具体是哪一处：${visualDetail}`,'');
  return rows.join('\n');
}

const sheet = typeof document === 'undefined' ? null : document.querySelector('[data-study-sheet]');
if (sheet) {
  const read = (root,key)=>root.querySelector(`[data-record="${key}"]`).value.trim();
  const button = sheet.querySelector('[data-study-download]');
  const counts = [...sheet.querySelectorAll('[data-record="steps"]')];
  const outcomes = [...sheet.querySelectorAll('[data-record="result"]')];
  const preferences = [...sheet.querySelectorAll('[data-study-preference]')];
  const preferenceNote = sheet.querySelector('#study-preference-note');
  function syncPreference() {
    const blocked = blocksPreference(outcomes.map(({value})=>value));
    for (const preference of preferences) {
      for (const option of preference.options) {
        if (option.value && option.value !== '不可比') option.disabled = blocked;
      }
      if (blocked && preference.value !== '不可比') preference.value = '';
    }
    const note = blocked ? '这场没法对照，记下原因就行。' : '没法对照时，只需记下原因。';
    if (preferenceNote.textContent !== note) preferenceNote.textContent = note;
  }
  outcomes.forEach((input)=>input.addEventListener('change',syncPreference));
  window.addEventListener('pageshow',syncPreference);
  syncPreference();
  counts.forEach((input)=>input.addEventListener('input',()=>{
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
  }));
  button.hidden = false;
  button.addEventListener('click',()=>{
    const invalid = counts.find((input)=>!input.validity.valid);
    if (invalid) {
      invalid.setCustomValidity('步数填 0 到 999 的整数；没数清也可以留空。');
      invalid.setAttribute('aria-invalid','true');
      invalid.reportValidity();
      return;
    }
    const sites = [...sheet.querySelectorAll('[data-study-leg]')].map((leg)=>({site:leg.dataset.site,source:leg.dataset.studySource,
      values:Object.fromEntries(fields.map(([key])=>[key,read(leg,key)])),
    }));
    const contents = formatStudyRecord(document.querySelector('#study-title').textContent.trim(),read(sheet,'session'),
      read(sheet,'prefer'),read(sheet,'wording'),sites,{device:read(sheet,'device'),visual:read(sheet,'visual'),visualDetail:read(sheet,'visualDetail')});
    const url = URL.createObjectURL(new Blob([contents],{type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = '同题对照记录.txt';
    sheet.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
