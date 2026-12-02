import { fetchPublicCatalog, models, modelSearchMatcher } from './catalog.mjs';
import { exampleFormats, exampleLanguage, exampleLink, exampleSelection, formatLabels, pendingKeyPreviewSearch, pythonExample, pythonTokens, recoveryFormatIntent, requestExample, requestParameters, requestTokens, responseExample, sdkConfiguration, sdkLabels } from './examples.mjs';
import { mountApiEstimate } from './api-estimate.mjs';

const html = document.documentElement;
const hans = html.lang === 'zh-Hans';
const t = (simplified, traditional) => hans ? simplified : traditional;
const select = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const liveCatalog = html.dataset.catalog === 'sluice';
const usd = new Intl.NumberFormat(html.lang, {style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:6});

const directory = select('[data-market-models]');
if (directory) {
  const modelFilterTransferKey = directory.dataset.modelFilterKey;
  const estimator = mountApiEstimate(select('[data-api-estimate]'),html.lang);
  const compareRoot = select('[data-api-compare]',directory);
  let comparison;
  const rows = all('[data-model-id]',directory);
  const modelGroups = all('[data-model-family]',directory).map((body)=>({
    body, heading:select('.model-family-band',body), count:select('[data-model-family-count]',body),
  }));
  const modelCount = new Intl.NumberFormat(html.lang);
  let listings = liveCatalog ? [] : models;
  const formatIntentKey = 'ccsoProtocolIntent';
  const guideOriginKey = 'ccsoGuideOrigin';
  // Native fragment links may create a history entry without copying state.
  // Only remember intents for normalized model/format pairs in this document.
  const rememberedFormats = new Map();
  let catalogState = liveCatalog ? 'loading' : 'ready';
  let catalogPending = false;
  let recheckQueued = false;
  let catalogRechecking = false;
  let vendor = 'all';
  const search = select('[data-model-search]',directory);
  const guideReturn = select('#guide .api-guide-heading .api-local-return');
  let guideOrigin;
  const catalogNote = select('[data-catalog-note]',directory);
  const catalogKeyScope = select('[data-catalog-key-scope]',directory);
  const table = select('[data-model-table]',directory);
  const resetFilter = select('[data-model-reset]',directory);
  const vendorButtons = all('[data-vendor-filter]',directory);
  const retryButtons = all('[data-catalog-retry]');
  const previewNote = catalogNote.textContent;
  const menu = select('[data-example-model]');
  const formatMenu = select('[data-example-format-select]');
  const heroMenu = select('[data-hero-model]');
  const heroFormat = select('[data-hero-format-select]');
  const heroPrice = select('[data-hero-price]');
  const heroPriceDefault = heroPrice?.textContent;
  let heroPriceIntent;
  let heroPriceResult;
  let heroPriceHeaderObserver;
  const exampleCode = select('[data-example-code]');
  const sampleInputs = all('[data-example-sample]');
  const pythonRun = select('[data-example-python-run]');
  const setupShell = select('[data-setup-shell]');
  const setupShellKey = 'ccultra.setup-shell.ccso';
  const setupPanels = all('[data-setup-shell-panel]');
  const runPanels = all('[data-python-run-shell]',pythonRun);
  let guideExample;
  const parameterPanel = select('[data-example-parameters]');
  const requestAddress = select('#guide-request-address',parameterPanel);
  const requestModel = select('#guide-model-id',parameterPanel);
  const sdkParameters = select('[data-sdk-parameters]',parameterPanel);
  const sdkBase = select('#guide-sdk-base',sdkParameters);
  const sdkName = select('[data-sdk-name]',sdkParameters);
  const sdkVersion = select('[data-sdk-version]',sdkParameters);
  const sdkNote = select('[data-sdk-note]',sdkParameters);
  const parameterTargets = new Set([requestAddress,requestModel,sdkBase]);
  const parameterIds = new Set([...parameterTargets].map(({id})=>id));
  const parameterStatus = select('[data-parameter-status]',parameterPanel);
  const parameterPathNote = select('[data-parameter-path-note]',parameterPanel);
  const responsePanel = select('[data-example-response]');
  const responsePath = select('[data-response-path]',responsePanel);
  const responseBody = select('[data-response-body]',responsePanel);
  const responseRawNote = select('[data-response-raw-note]',responsePanel);
  const heroCode = select('[data-hero-code]');
  const heroRoute = select('[data-hero-route]');
  const heroRequestPath = heroRoute?.querySelector('[data-hero-request-path]');
  const heroResponse = select('[data-hero-response]');
  const heroResponsePath = heroResponse?.querySelector('[data-hero-response-path]');
  const heroResponseText = heroResponse?.querySelector('[data-hero-response-text]');
  const heroCatalogStatus = select('[data-hero-catalog-status]');
  const heroNote = select('[data-hero-example-note]');
  const heroDefaultNote = heroNote.textContent;
  const shareAddress = select('#example-share-address');
  const keyPreview = select('[data-api-key-preview]');
  const keyPreviewBase = new URL(keyPreview.href);
  const shareGroup = shareAddress.closest('.api-share');
  const exampleNote = select('[data-example-note]');
  const copyButtons = all('button[command="--copy"]');
  const catalogActions = [...copyButtons.filter((button)=>!button.closest('[data-setup-shell-panel]')),
    ...all('.api-estimate__action button[type="submit"]')];
  const guideCopy = select('button[commandfor="guide-request-command"]');
  const shareCopy = select('button[commandfor="example-share-address"]');
  const endpoint = html.hasAttribute('data-catalog-fixture') ? location.origin : `https://${select('.footer-meta span').textContent}`;
  const stateLabel = (model) => {
    return ({available:t('可调用','可呼叫'),temporarily_unavailable:t('暂不可用','暫時無法使用'),
      not_configured:t('暂未开放','暫未開放'),unverified:t('状态待确认','狀態待確認')})[model.availability];
  };
  function selectedHeroPriceRow() {
    if (!heroPrice || !heroPriceIntent || heroMenu.value !== heroPriceIntent || table.hidden || catalogRechecking) return null;
    const model = listings.find(({id})=>id === heroPriceIntent);
    if (model?.availability !== 'available' || !model.price) return null;
    return rows.find((row)=>row.dataset.modelId === model.id && !row.hidden) ?? null;
  }
  function renderHeroPrice() {
    if (!heroPrice) return;
    const row = selectedHeroPriceRow();
    if (heroPriceResult && heroPriceResult !== row) {
      heroPriceResult.removeAttribute('data-hero-price-result');
      heroPriceResult.removeAttribute('data-hero-price-labels');
      heroPriceResult.removeAttribute('aria-describedby');
      heroPriceHeaderObserver?.disconnect();
      heroPriceHeaderObserver = null;
      heroPriceResult = null;
    }
    const label = row ? t('查看所选模型的价格','查看所選模型的價格') : heroPriceDefault;
    if (heroPrice.textContent !== label) heroPrice.textContent = label;
  }
  function showHeroPriceLabels(row) {
    const headers = all('thead th',table).slice(1,3);
    const siteHeader = select('.shared-header');
    const headerInset = ()=>Math.max(0,siteHeader?.getBoundingClientRect().bottom ?? 0);
    const update = ()=>{
      if (heroPriceResult !== row) return;
      const inset = headerInset();
      row.toggleAttribute('data-hero-price-labels',headers.some((header)=>{
        const box = header.getBoundingClientRect();
        return box.top < inset || box.bottom > innerHeight || box.left < 0 || box.right > innerWidth;
      }));
    };
    update();
    heroPriceHeaderObserver?.disconnect();
    if ('IntersectionObserver' in window) {
      heroPriceHeaderObserver = new IntersectionObserver(update,{rootMargin:`-${headerInset()}px 0px 0px 0px`,threshold:1});
      headers.forEach((header)=>heroPriceHeaderObserver.observe(header));
    }
  }
  function filter() {
    search.disabled = listings.length === 0;
    for (const button of vendorButtons) button.disabled = search.disabled;
    const query = search.value.trim();
    const matchesQuery = modelSearchMatcher(query);
    const allowed = new Map(listings.map((item)=>[item.id,item]));
    const visibleGroups = new Map();
    let visible = 0;
    for (const row of rows) {
      const item = allowed.get(row.dataset.modelId);
      row.hidden = !item || (vendor !== 'all' && item.vendor !== vendor) ||
        !matchesQuery(item);
      row.toggleAttribute('data-family-start',!modelGroups.length && !row.hidden && !visibleGroups.has(item.vendor));
      if (!row.hidden) {
        visible += 1;
        visibleGroups.set(item.vendor,(visibleGroups.get(item.vendor) ?? 0)+1);
      }
    }
    for (const {body,heading,count} of modelGroups) {
      const total = visibleGroups.get(body.dataset.modelFamily) ?? 0;
      body.hidden = heading.hidden = !total;
      count.textContent = total ? `${modelCount.format(total)} 款` : '';
    }
    table.hidden = !visible;
    resetFilter.hidden = !listings.length || Boolean(visible);
    let status;
    if (catalogState === 'loading') status = t('正在读取模型目录。','正在讀取模型目錄。');
    else if (catalogState === 'failed') status = t('暂时无法读取模型目录。','暫時無法讀取模型目錄。');
    else if (!listings.length) status = t('暂无可展示的模型。','目前沒有可供查看的模型。');
    else if (!visible) status = t('没有符合筛选条件的模型。','沒有符合篩選條件的模型。');
    else if (query || vendor !== 'all') status = `找到 ${modelCount.format(visible)} 款模型。`;
    else status = liveCatalog ? t('模型示例会列出已公布的缓存和长上下文单价。','模型範例會列出已公布的快取與長上下文單價。') : previewNote;
    if (catalogNote.textContent !== status) catalogNote.textContent = status;
    if (catalogKeyScope) catalogKeyScope.hidden = catalogState !== 'ready' || !visible;
    renderHeroPrice();
  }
  function setVendor(next) {
    vendor = next;
    vendorButtons.forEach((button)=>button.setAttribute('aria-pressed',String(button.dataset.vendorFilter === vendor)));
  }
  function renderDirectoryExamples(row, model) {
    const formatText = select('[data-model-formats]',row);
    const fallback = select('.model-actions > a',row);
    const choices = select('[data-model-example-options]',row);
    const links = select('[data-model-option-links]',choices);
    const multiple = model.formats.length > 1;
    row.toggleAttribute('data-model-multi-example',multiple);
    fallback.hidden = formatText.hidden = multiple;
    choices.hidden = !multiple;
    formatText.textContent = multiple ? '' : formatLabels[model.formats[0]];
    const signature = multiple ? model.formats.join(' ') : '';
    if (links.dataset.formats === signature) return;
    links.dataset.formats = signature;
    const home = new URL(fallback.href);
    const locale = new URLSearchParams(location.search).getAll('lang');
    links.replaceChildren(...(multiple ? model.formats.map((format)=>{
      const label = formatLabels[format];
      const link = document.createElement('a');
      link.className = 'api-example-link';
      link.dataset.example = model.id;
      link.dataset.modelExampleFormat = format;
      const target = new URL(exampleLink(home.pathname,model.id,format),home);
      if (locale.length === 1 && locale[0] === html.lang) target.searchParams.set('lang',html.lang);
      link.href = target.href;
      link.setAttribute('aria-label',t(`${label}：${model.label} 的请求示例`,`${label}：${model.label} 的請求範例`));
      const name = document.createElement('span');
      name.lang = 'en';
      name.textContent = label;
      link.append(name);
      return link;
    }) : []));
  }
  function isEstimateLocaleNavigation() {
    if (!document.referrer || performance.getEntriesByType?.('navigation')[0]?.type !== 'navigate') return false;
    const previousLocale = hans ? 'zh-Hant' : 'zh-Hans';
    const previousHome = select(`a[data-language][hreflang="${previousLocale}"]`);
    if (!previousHome) return false;
    const expected = new URL(previousHome.href);
    const source = new URL(document.referrer);
    return expected.origin === location.origin && source.origin === expected.origin && source.pathname === expected.pathname;
  }
  function restoreTransferredDirectory() {
    try {
      const stored = sessionStorage.getItem(modelFilterTransferKey);
      if (!stored) return;
      sessionStorage.removeItem(modelFilterTransferKey);
      const transfer = JSON.parse(stored);
      if (transfer?.href !== location.href || transfer.locale !== html.lang) return;
      const estimateHandoff = Object.hasOwn(transfer.comparison ?? {},'fromEstimate');
      if (!estimateHandoff && typeof transfer.query === 'string' && vendorButtons.some((button)=>button.dataset.vendorFilter === transfer.vendor)) {
        search.value = transfer.query;
        setVendor(transfer.vendor);
      }
      if (!liveCatalog) return;
      if (['#models','#api-model-title'].includes(location.hash)) {
        if (!estimateHandoff) return {snapshot:transfer.comparison};
        return;
      }
      if (estimateHandoff && location.hash === '#guide-title' && isEstimateLocaleNavigation()) {
        const requested = new URLSearchParams(location.search).getAll('model');
        if (requested.length === 1 && models.some(({id})=>id === requested[0])) {
          return {snapshot:transfer.comparison,guideModel:requested[0]};
        }
      }
    } catch { /* Direct links and blocked storage start without filters. */ }
  }
  function renderRates(model) {
    const rates = select('[data-example-rates]');
    const list = select('[data-rate-list]',rates);
    const threshold = select('[data-rate-threshold]',rates);
    const price = model?.price;
    list.replaceChildren();
    rates.hidden = !price;
    if (!price) return;
    const labels = [
      ['input',t('输入','輸入')],['output',t('输出','輸出')],
      ['cacheRead',t('缓存读取','讀取快取')],['cacheWrite',t('缓存写入','寫入快取')],['cacheWrite1h',t('缓存写入（1 小时）','寫入快取（1 小時）')],
      ['cacheWrite30m',t('缓存写入（30 分钟）','寫入快取（30 分鐘）')],['cacheWrite12h',t('缓存写入（12 小时）','寫入快取（12 小時）')],
      ['inputLong',t('长上下文输入','長上下文輸入')],['outputLong',t('长上下文输出','長上下文輸出')],
      ['cacheReadLong',t('长上下文缓存读取','長上下文讀取快取')],['cacheWriteLong',t('长上下文缓存写入','長上下文寫入快取')],
      ['cacheWrite1hLong',t('长上下文缓存写入（1 小时）','長上下文寫入快取（1 小時）')],['cacheWrite30mLong',t('长上下文缓存写入（30 分钟）','長上下文寫入快取（30 分鐘）')],
      ['cacheWrite12hLong',t('长上下文缓存写入（12 小时）','長上下文寫入快取（12 小時）')],['perRequest',t('每次请求','每次請求')],
    ];
    for (const [key,label] of labels) {
      const amount = price[key];
      if (amount == null || (amount === 0 && !['input','output','inputLong','outputLong'].includes(key))) continue;
      // A zero projected long rate does not confirm a separate selling price:
      // Sluice can inherit the base rate, and the projection can round to zero.
      const longPriceUnconfirmed = amount === 0 && (key === 'inputLong' || key === 'outputLong');
      const item = document.createElement('div');
      const term = document.createElement('dt');
      const value = document.createElement('dd');
      term.textContent = label;
      const unit = key === 'perRequest' ? '' : t(' / 百万 Token','／百萬 Token');
      value.textContent = longPriceUnconfirmed ? t('单价待确认','單價待確認') : `${usd.format(amount)}${unit}`;
      item.append(term,value);
      list.append(item);
    }
    threshold.hidden = price.longThreshold === null;
    const tokens = price.longThreshold?.toLocaleString(html.lang);
    threshold.textContent = threshold.hidden ? '' : t(`单次请求的输入超过 ${tokens} Token 时，适用长上下文档位。`,`單次請求的輸入超過 ${tokens} Token 時，適用長上下文級距。`);
  }
  function syncSampleSelected(control) {
    const view = select('[data-sample-selected]',control.parentElement);
    const label = control.selectedOptions[0]?.label || '—';
    if (view.textContent !== label) view.textContent = label;
  }
  function updateFormat(control, label, formats, format) {
    if (formats.join() !== [...control.options].map((option)=>option.value).join()) {
      control.replaceChildren(...formats.map((available)=>new Option(formatLabels[available],available)));
    }
    control.value = format ?? '';
    control.hidden = formats.length <= 1;
    label.hidden = !control.hidden;
    label.textContent = formatLabels[format] ?? '—';
    syncSampleSelected(control);
  }
  function renderCommand(target, value, tokenize = requestTokens) {
    if (target.textContent === value) return;
    const fragment = document.createDocumentFragment();
    for (const {text,kind} of tokenize(value)) {
      if (!kind) {
        fragment.append(text);
        continue;
      }
      const mark = document.createElement('span');
      mark.className = `api-shell-${kind}`;
      mark.textContent = text;
      fragment.append(mark);
    }
    target.replaceChildren(fragment);
    target.parentElement.scrollTo({top:0,left:0,behavior:'instant'});
  }
  function renderGuideSample() {
    if (!guideExample) return;
    const {model,format,curl,placeholder,canCopy} = guideExample;
    const params = new URLSearchParams(location.search);
    const language = exampleLanguage(params);
    const python = language === 'python';
    const code = python ? pythonExample(model,endpoint,hans,format) : curl;
    for (const input of sampleInputs) input.checked = input.value === language;
    renderCommand(exampleCode,code || placeholder,code && python ? pythonTokens : requestTokens);
    guideCopy.disabled = !code || !canCopy;
    pythonRun.hidden = !python || guideCopy.disabled;
    shareAddress.value = model ? exampleLink(location.origin+location.pathname,model.id,format,language) : '';
    const preview = new URL(keyPreviewBase);
    if (model && format) preview.search = new URL(shareAddress.value).search;
    else if (liveCatalog && (catalogState === 'loading' || catalogState === 'failed')) {
      const pending = pendingKeyPreviewSearch(params,models);
      if (pending) preview.search = pending.toString();
    }
    const locale = params.getAll('lang');
    if (locale.length === 1 && locale[0] === html.lang && ['zh-Hans','zh-Hant'].includes(html.lang)) {
      preview.searchParams.set('lang',html.lang);
    }
    if (keyPreview.href !== preview.href) keyPreview.href = preview.href;
    shareAddress.hidden = true;
    shareGroup.hidden = !shareAddress.value;
    shareCopy.disabled = !shareAddress.value;
    resetCopy(guideCopy);
    resetCopy(shareCopy);
  }
  function renderHeroCatalogStatus(code, fallback, preserveFocus = false) {
    if (!heroCatalogStatus) return;
    if (!preserveFocus) heroCode.parentElement.inert = !code;
    heroCatalogStatus.hidden = Boolean(code);
    if (code) return;
    const [title,hint] = catalogState === 'loading'
      ? [t('正在读取模型目录','正在讀取模型目錄'),t('目录加载后会显示可选模型。','目錄載入後會顯示可選模型。')]
      : catalogState === 'failed'
        ? [t('暂时读不到模型目录','暫時讀不到模型目錄'),t('可以先查看 API Key 的设置步骤。','可以先查看 API 金鑰的設定步驟。')]
        : !listings.length
          ? [t('没有可显示的模型','沒有可顯示的模型'),t('暂无请求示例。','暫無請求範例。')]
          : [fallback,''];
    const titleNode = select('strong',heroCatalogStatus);
    const hintNode = select('p',heroCatalogStatus);
    if (titleNode.textContent !== title) titleNode.textContent = title;
    if (hintNode.textContent !== hint) hintNode.textContent = hint;
    hintNode.hidden = !hint;
  }
  function showExample({model,format,issue}) {
    const formats = exampleFormats(model);
    const snippetNote = catalogState === 'loading' ? t('正在读取模型目录…','正在讀取模型目錄…') :
      catalogState === 'failed' ? t('暂时读不到模型目录。','暫時無法讀取模型目錄。') :
      liveCatalog && !listings.length ? t('模型目录暂时没有内容。','模型目錄目前沒有內容。') :
      issue === 'model' ? t('当前目录没有这个模型，请重新选择。','目前的目錄沒有這個模型，請重新選擇。') :
      t('暂无请求示例。','暫無請求範例。');
    menu.value = model?.id ?? '';
    menu.disabled = listings.length === 0;
    syncSampleSelected(menu);
    updateFormat(formatMenu,select('[data-example-format]'),formats,format);
    updateFormat(heroFormat,select('[data-hero-format]'),formats,format);
    const code = requestExample(model,endpoint,hans,format);
    const parameters = requestParameters(model,endpoint,format);
    const sdk = parameters ? sdkConfiguration(model,endpoint,format) : null;
    const canCopyExample = Boolean(code && (!liveCatalog || (!catalogRechecking && model.availability === 'available')));
    const display = code || snippetNote;
    guideExample = {model,format,curl:code,placeholder:snippetNote,canCopy:canCopyExample};
    renderGuideSample();
    renderCommand(heroCode,display);
    renderHeroCatalogStatus(catalogRechecking ? '' : code,snippetNote,catalogRechecking);
    const response = responseExample(format,hans);
    if (heroRequestPath) {
      heroRoute.hidden = !parameters;
      heroRequestPath.textContent = parameters ? new URL(parameters.address).pathname : '';
    }
    if (heroResponsePath && heroResponseText) {
      heroResponse.hidden = !code || !response;
      heroResponsePath.textContent = response?.textPath ?? '';
      heroResponseText.textContent = response?.text ?? '';
    }
    responsePanel.hidden = !response;
    responsePath.textContent = response?.textPath ?? '';
    responseBody.textContent = response ? JSON.stringify(response.body,null,2) : '';
    responseRawNote.hidden = !response || format !== 'openai-responses';
    parameterPanel.hidden = !parameters;
    requestAddress.textContent = parameters?.address ?? '';
    requestModel.textContent = parameters?.modelId ?? '';
    sdkParameters.hidden = !sdk;
    sdkBase.textContent = sdk?.baseUrl ?? '';
    sdkName.textContent = sdkLabels[sdk?.sdk] ?? '';
    sdkNote.hidden = !sdk?.version;
    sdkVersion.textContent = sdk?.version ?? '';
    parameterPathNote.hidden = !parameters?.modelInAddress;
    parameterStatus.hidden = !parameters || canCopyExample;
    parameterStatus.textContent = parameterStatus.hidden ? '' : t('这个模型目前不可用。以下参数仅供参考。','這個模型目前無法使用。以下參數僅供參考。');
    copyButtons.forEach((button)=>{
      const target = button.getAttribute('commandfor');
      if (target === heroCode.id || parameterIds.has(target)) {
        button.disabled = !canCopyExample || (target === sdkBase.id && !sdk);
      } else return;
      resetCopy(button);
    });
    heroMenu.value = model?.id ?? '';
    heroMenu.disabled = menu.disabled;
    renderHeroPrice();
    syncSampleSelected(heroMenu);
    renderRates(model);
    estimator?.update(model);
    const modelStatus = model && liveCatalog && model.availability !== 'available' ?
      t(`模型状态：${stateLabel(model)}。命令仅供参考。`,`模型狀態：${stateLabel(model)}。指令僅供參考。`) : '';
    const formatChange = issue === 'previous-format' ? t(`这款模型不支持先前选的接口，示例改用 ${formatLabels[format]}。`,`這款模型不支援先前選的介面，範例改用 ${formatLabels[format]}。`) : '';
    heroNote.textContent = formatChange ? [formatChange,modelStatus].filter(Boolean).join(' ')
      : modelStatus || heroDefaultNote;
    const notices = [];
    if (issue === 'format') notices.push(t(`这个模型不支持链接指定的接口。示例改用 ${formatLabels[format]}。`,`這個模型不支援連結指定的介面。範例改用 ${formatLabels[format]}。`));
    if (formatChange) notices.push(formatChange);
    if (model) {
      if (!liveCatalog) notices.push(t('这是请求示例，网页不会发送请求。','這是請求範例，網頁不會送出請求。'));
      else if (model.availability === 'available') notices.push(t('能否调用此模型，以你的 API Key 权限为准。','能否呼叫這個模型，以你的 API 金鑰權限為準。'));
      else notices.push(modelStatus);
    }
    exampleNote.hidden = notices.length === 0;
    exampleNote.textContent = notices.join(' ');
    if (catalogRechecking) showGuideRecheckNote();
  }
  const knownFormat = (format)=>typeof format === 'string' && Object.hasOwn(formatLabels,format) ? format : null;
  const formatPair = ({model,format})=>`${model?.id ?? ''}:${format ?? ''}`;
  const entryHasIntent = ()=>Object.hasOwn(history.state ?? {},formatIntentKey);
  function currentFormatIntent() {
    if (entryHasIntent()) return knownFormat(history.state[formatIntentKey]);
    const current = exampleSelection(location.search,listings);
    const params = new URLSearchParams(location.search);
    // The named model can disappear without invalidating a visitor's explicit protocol choice.
    if (current.issue === 'model') return recoveryFormatIntent(params,models);
    const pair = formatPair(current);
    const requested = params.get('format');
    if (requested === current.format && rememberedFormats.has(pair)) return rememberedFormats.get(pair);
    return current.model && requested === current.format ? knownFormat(requested) : null;
  }
  function restoreExample() {
    const current = exampleSelection(location.search,listings);
    if (current.model && entryHasIntent()) rememberedFormats.set(formatPair(current),knownFormat(history.state[formatIntentKey]));
    showExample(current);
  }
  function chooseExample(id, format, fromDirectory = false) {
    const target = new URL(location.href);
    target.searchParams.set('model',id);
    const intent = knownFormat(format) ?? currentFormatIntent();
    if (intent) target.searchParams.set('format',intent);
    else target.searchParams.delete('format');
    const next = exampleSelection(target.search,listings);
    if (!next.model) return;
    if (heroPriceIntent !== id) heroPriceIntent = null;
    if (next.format) target.searchParams.set('format',next.format);
    if (fromDirectory) target.hash = 'guide-title';
    const state = {...history.state,[formatIntentKey]:intent};
    if (fromDirectory && guideOrigin) state[guideOriginKey] = guideOrigin.entry;
    if (target.href !== location.href) {
      if (fromDirectory) history.pushState(state,'',target);
      else history.replaceState(state,'',target);
    } else if (!entryHasIntent() || history.state[formatIntentKey] !== intent || history.state[guideOriginKey] !== state[guideOriginKey]) {
      history.replaceState(state,'',target);
    }
    rememberedFormats.set(formatPair(next),intent);
    showExample(next.issue === 'format' ? {...next,issue:'previous-format'} : next);
  }
  search.addEventListener('input', filter);
  select('.api-filters',directory).addEventListener('click',(event)=>{
    const button = event.target.closest('[data-vendor-filter]');
    if (!button) return;
    setVendor(button.dataset.vendorFilter);
    filter();
  });
  resetFilter.addEventListener('click',()=>{
    search.value = '';
    setVendor('all');
    if (document.activeElement === resetFilter) search.focus({preventScroll:true});
    filter();
  });
  const localActivation = (event)=>!event.defaultPrevented && event.button === 0 &&
    !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  function focusDirectoryTarget(link,target,region = target) {
    // Retain the existing public directory fragment and the locale transfer it supports.
    const state = {...history.state};
    delete state[guideOriginKey];
    if (location.hash !== link.hash) history.pushState(state,'',link.hash);
    target.focus({preventScroll:true});
    region.scrollIntoView({block:'start'});
  }
  directory.addEventListener('click',(event)=>{
    const link = event.target.closest('a[data-example]');
    if (!link || !localActivation(event)) return;
    event.preventDefault();
    const format = link.dataset.modelExampleFormat;
    if (format && (catalogState !== 'ready' ||
      !listings.some((model)=>model.id === link.dataset.example && model.formats.includes(format)))) return;
    guideOrigin = {link,model:link.dataset.example,estimateRevision:link.dataset.estimateRevision,entry:(guideOrigin?.entry ?? 0) + 1};
    chooseExample(link.dataset.example,format,true);
    const target = select('#guide-title');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  });
  function activeGuideSource() {
    if (!guideOrigin || history.state?.[guideOriginKey] !== guideOrigin.entry) return null;
    const {link} = guideOrigin;
    return link?.isConnected && guideOrigin.model === menu.value && link.dataset.example === guideOrigin.model &&
      link.getClientRects().length ? link : null;
  }
  const currentEstimateSource = (link)=>guideOrigin.estimateRevision && guideOrigin.estimateRevision === link.dataset.estimateRevision &&
    link.closest('[data-compare-estimate]')?.open;
  directory.addEventListener('ccso:estimate-comparison-handoff',({detail})=>{
    if (!detail || typeof detail !== 'object' || catalogState !== 'ready' || location.hash !== '#guide-title' || !compareRoot?.open) return;
    const link = activeGuideSource();
    if (!link || !compareRoot.contains(link) || !link.hasAttribute('data-estimate-example') || !currentEstimateSource(link)) return;
    const ids = all('[data-compare-model]:enabled',compareRoot).map((control)=>control.value);
    if (ids.length !== 2 || ids[0] === ids[1] || !ids.includes(menu.value) ||
      !ids.every((id)=>listings.some((model)=>model.id === id))) return;
    detail.comparison = {open:true,ids,fromEstimate:menu.value};
  });
  guideReturn?.addEventListener('click',(event)=>{
    if (!localActivation(event)) return;
    const link = activeGuideSource();
    if (!link) return;
    const fromCompare = compareRoot?.contains(link);
    if (fromCompare && !compareRoot.open) return;
    if (link.hasAttribute('data-estimate-example')) {
      if (!currentEstimateSource(link)) return;
      event.preventDefault();
      focusDirectoryTarget(guideReturn,link,link.closest('[data-estimate-result]'));
      return;
    }
    const target = fromCompare ? select('[data-compare-table] caption',compareRoot) : link.closest('[data-model-id]');
    if (!target) return;
    event.preventDefault();
    focusDirectoryTarget(guideReturn,target);
  });
  heroPrice?.addEventListener('click',(event)=>{
    if (!localActivation(event)) return;
    const row = selectedHeroPriceRow();
    if (!row) return;
    event.preventDefault();
    heroPriceResult = row;
    row.setAttribute('data-hero-price-result','');
    row.setAttribute('aria-describedby','api-model-price-unit');
    focusDirectoryTarget(heroPrice,row);
    showHeroPriceLabels(row);
  });
  menu.addEventListener('change',()=>chooseExample(menu.value));
  heroMenu.addEventListener('change',()=>{
    if (heroPrice) heroPriceIntent = heroMenu.value;
    chooseExample(heroMenu.value);
  });
  formatMenu.addEventListener('change',()=>chooseExample(menu.value,formatMenu.value));
  heroFormat.addEventListener('change',()=>chooseExample(heroMenu.value,heroFormat.value));
  function selectSample(language) {
    const url = new URL(location.href);
    if (language === 'python') url.searchParams.set('sample','python');
    else url.searchParams.delete('sample');
    if (url.href !== location.href) history.replaceState(history.state,'',url);
    renderGuideSample();
  }
  for (const input of sampleInputs) {
    input.disabled = false;
    input.addEventListener('change',()=>{
      if (input.checked) selectSample(input.value);
    });
  }
  function renderShell() {
    const shell = setupShell.value === 'powershell' ? 'powershell' : 'posix';
    syncSampleSelected(setupShell);
    for (const panel of setupPanels) panel.hidden = panel.dataset.setupShellPanel !== shell;
    for (const panel of runPanels) panel.hidden = panel.dataset.pythonRunShell !== shell;
  }
  const knownShell = (shell)=>shell === 'posix' || shell === 'powershell';
  function restoreShell() {
    try {
      const saved = sessionStorage.getItem(setupShellKey);
      if (knownShell(saved)) setupShell.value = saved;
    } catch { /* The native selection still works without storage. */ }
    renderShell();
  }
  setupShell.disabled = false;
  setupShell.closest('[data-setup-picker]').hidden = false;
  setupShell.addEventListener('change',()=>{
    const shell = setupShell.value;
    if (knownShell(shell)) {
      try { sessionStorage.setItem(setupShellKey,shell); } catch { /* Apply the choice even without storage. */ }
    }
    renderShell();
  });
  restoreShell();
  window.addEventListener('pageshow',(event)=>{ if (event.persisted) restoreShell(); });
  select('[data-setup-open-python]').addEventListener('click',()=>{
    selectSample('python');
    const title = select('#api-request-title');
    title.focus({preventScroll:true});
    title.parentElement.scrollIntoView({block:'start',inline:'nearest'});
  });
  window.addEventListener('popstate',restoreExample);
  const copyTimers = new WeakMap();
  const copyAttempts = new WeakMap();
  let lastMessage = '';
  function resetCopy(button) {
    clearTimeout(copyTimers.get(button));
    copyAttempts.delete(button);
    button.removeAttribute('data-copied');
    button.nextElementSibling.textContent = '';
  }
  async function copyValue(button, target) {
    if (!target || button.disabled || (catalogRechecking && catalogActions.includes(button))) return;
    const isLink = target === shareAddress;
    const isParameter = parameterTargets.has(target);
    resetCopy(button);
    const attempt = Symbol();
    copyAttempts.set(button,attempt);
    let message;
    try {
      await navigator.clipboard.writeText(isLink ? shareAddress.value : target.textContent);
      if (copyAttempts.get(button) !== attempt) return;
      button.dataset.copied = '';
      message = t('已复制','已複製');
    } catch {
      if (copyAttempts.get(button) !== attempt) return;
      if (isLink) {
        shareAddress.hidden = false;
        shareAddress.focus();
        shareAddress.select();
        message = t('已选中链接，请手动复制','已選取連結，請手動複製');
      } else {
        const selection = getSelection();
        const range = document.createRange();
        // The guide's code can be below the viewport. Selecting it doesn't require
        // moving focus away from the Copy button and its manual-copy instructions.
        if (target !== exampleCode) (isParameter ? target : target.parentElement).focus();
        range.selectNodeContents(target);
        selection.removeAllRanges();
        selection.addRange(range);
        message = isParameter ? t('已选中文本，请手动复制','已選取文字，請手動複製') :
          target === exampleCode ? t('已选中示例，请手动复制','已選取範例，請手動複製') :
          t('已选中命令，请手动复制','已選取指令，請手動複製');
      }
    }
    if (message === lastMessage) message += '\u00a0';
    button.nextElementSibling.textContent = lastMessage = message;
    copyTimers.set(button,setTimeout(()=>resetCopy(button),2500));
  }
  if ('commandForElement' in HTMLButtonElement.prototype && 'CommandEvent' in window) {
    document.addEventListener('command',(event)=>{
      if (event.command === '--copy' && copyButtons.includes(event.source)) copyValue(event.source,event.target);
    },true);
  } else {
    copyButtons.forEach((button)=>button.addEventListener('click',()=>{
      copyValue(button,document.getElementById(button.getAttribute('commandfor')));
    }));
  }
  function syncRetryButtons({preventScroll = false} = {}) {
    for (const button of retryButtons) {
      if (catalogState === 'loading') {
        if (!button.hidden) button.setAttribute('aria-disabled','true');
        continue;
      }
      button.removeAttribute('aria-disabled');
      if (catalogState === 'ready' && document.activeElement === button) {
        const returnTarget = directory.contains(button) ? (search.disabled ? select('#api-model-title') : search)
          : (menu.disabled ? select('#guide-title') : menu);
        returnTarget.focus({preventScroll});
      }
      button.hidden = catalogState !== 'failed';
    }
  }
  function keepGuidePosition(commit) {
    // The catalogue can grow while the guide or a setup control already has focus.
    const focus = document.activeElement;
    const fragment = location.hash;
    const title = (fragment === '#guide-title' && focus?.id === 'guide-title') ||
      (fragment === '#guide' && focus?.id === 'guide') ? select('#api-guide-title',focus) : null;
    const faqTitle = fragment === '#faq' && focus?.id === 'faq' ? select('#api-faq-title',focus) : null;
    const control = !title && (fragment === '#guide' || fragment === '#guide-title') && focus?.isConnected &&
      focus.matches('a[href],button,input,select,summary,textarea') && focus.closest('#guide') ? focus : null;
    const anchor = title ?? control ?? faqTitle;
    if (catalogState !== 'ready' || !anchor) return commit();
    const before = anchor.getBoundingClientRect();
    const beforeScroll = window.scrollY;
    const viewportTop = window.visualViewport?.offsetTop ?? 0;
    const headerBottom = select('.shared-header')?.getBoundingClientRect().bottom ?? 0;
    const visible = before.top >= Math.max(viewportTop,headerBottom) &&
      before.bottom <= viewportTop + (window.visualViewport?.height ?? innerHeight);
    commit();
    if (!visible || document.activeElement !== focus) return;
    if ((control || faqTitle) && (!anchor.isConnected || !anchor.getClientRects().length || window.scrollY !== beforeScroll)) return;
    const displacement = anchor.getBoundingClientRect().top - before.top;
    if (displacement > 1) window.scrollBy(0,displacement);
  }
  function showGuideRecheckNote() {
    exampleNote.hidden = false;
    exampleNote.textContent = catalogState === 'failed'
      ? t('暂时无法读取模型目录，请重试。','暫時無法讀取模型目錄，請重試。')
      : t('正在重新读取模型目录。','正在重新讀取模型目錄。');
  }
  function updateCatalogueProgress() {
    if (!catalogRechecking) restoreExample();
    else {
      renderHeroCatalogStatus('','',true);
      showGuideRecheckNote();
    }
    filter();
  }
  function setCatalogRechecking(checked) {
    if (catalogRechecking === checked) return;
    catalogRechecking = checked;
    html.toggleAttribute('data-catalog-rechecking',checked);
    for (const button of catalogActions) {
      if (checked) {
        button.setAttribute('aria-disabled','true');
        if (copyButtons.includes(button)) resetCopy(button);
      } else button.removeAttribute('aria-disabled');
    }
  }
  function recheckRestoredCatalog() {
    // Keep model choices and input drafts while unverified data is withheld.
    if (listings.length) setCatalogRechecking(true);
    if (catalogPending) {
      recheckQueued = true;
      return;
    }
    loadCatalog();
  }
  async function loadCatalog() {
    if (catalogPending) return;
    catalogPending = true;
    catalogState = 'loading';
    syncRetryButtons();
    updateCatalogueProgress();
    let retryWasOffscreen = false;
    try {
      const catalog = await fetchPublicCatalog();
      if (recheckQueued) return;
      // Check before inserting rows: growth can move the button even if the reader stayed put.
      const active = document.activeElement;
      if (retryButtons.includes(active)) {
        const {top,bottom} = active.getBoundingClientRect();
        const viewportTop = window.visualViewport?.offsetTop ?? 0;
        const viewportBottom = viewportTop + (window.visualViewport?.height ?? innerHeight);
        retryWasOffscreen = bottom <= viewportTop || top >= viewportBottom;
      }
      listings = catalog.models;
      catalogState = 'ready';
      const lookup = new Map(listings.map((model)=>[model.id,model]));
      for (const row of rows) {
        const model = lookup.get(row.dataset.modelId);
        if (!model) continue;
        row.toggleAttribute('data-model-priced',Boolean(model.price));
        select('[data-model-input]',row).textContent = model.price ? usd.format(model.price.input) : t('待公布','待公布');
        select('[data-model-output]',row).textContent = model.price ? usd.format(model.price.output) : t('待公布','待公布');
        select('[data-model-price-unit]',row).hidden = !model.price;
        const state = select('[data-model-state]',row);
        state.textContent = stateLabel(model);
        state.dataset.availability = model.availability;
        renderDirectoryExamples(row,model);
      }
      menu.replaceChildren(...listings.map((row)=>new Option(row.label,row.id)));
      heroMenu.replaceChildren(...listings.map((row)=>new Option(row.label,row.id)));
    } catch {
      if (!recheckQueued) catalogState = 'failed';
    } finally {
      catalogPending = false;
      if (recheckQueued) {
        recheckQueued = false;
        loadCatalog();
      }
    }
    if (catalogPending) return;
    keepGuidePosition(()=>{
      if (catalogState === 'ready') setCatalogRechecking(false);
      updateCatalogueProgress();
    });
    syncRetryButtons({preventScroll:retryWasOffscreen});
    if (comparison && !catalogRechecking) keepGuidePosition(()=>comparison.update(catalogState === 'ready' ? listings : []));
    else if (compareRoot && catalogState === 'ready' && listings.length > 1) {
      import('./api-compare.mjs').then(({mountApiCompare,readEstimateComparison})=>{
        comparison = mountApiCompare(compareRoot,{locale:html.lang,stateLabel,usd});
        const {snapshot,guideModel} = transferredComparison ?? {};
        const selection = guideModel ? readEstimateComparison(snapshot,guideModel,models) : snapshot;
        keepGuidePosition(()=>comparison.update(listings,selection));
        transferredComparison = undefined;
      }).catch(()=>{ /* The model directory remains usable without the optional comparison. */ });
    }
  }
  // These controls need a mounted guide; the static example is still readable without it.
  for (const link of all('.api-table [data-example]',directory)) link.hidden = false;
  for (const panel of setupPanels) {
    for (const button of all('button[command="--copy"]',panel)) button.disabled = false;
  }
  // Consume the handoff once, but keep the selection through a failed first read.
  let transferredComparison = restoreTransferredDirectory();
  if (liveCatalog) {
    retryButtons.forEach((button)=>button.addEventListener('click',loadCatalog));
    window.addEventListener('pageshow',(event)=>{ if (event.persisted) recheckRestoredCatalog(); });
    loadCatalog();
  } else {
    restoreExample();
    filter();
  }
}
