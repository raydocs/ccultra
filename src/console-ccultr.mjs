export function ccultrPlanDetails({ t, href }) {
  return `<div class="console-ccultr-rights">
    <p class="console-ccultr-rights__note">${t('这是套餐说明，不代表当前账号已开通。', '這是方案說明，不代表目前的帳號已開通。')}</p>
    <table class="console-ccultr-rights__table">
      <caption>${t('额度怎么用', '額度怎麼用')}</caption>
      <thead>
        <tr>
          <th scope="col">${t('共享套餐', '共享方案')}</th>
          <th scope="col">${t('独享套餐', '獨享方案')}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${t('多人共用额度', '多人共用額度')}</td>
          <td>${t('单人使用', '單人使用')}</td>
        </tr>
      </tbody>
    </table>
    <dl class="console-ccultr-rights__terms">
      <div>
        <dt>${t('适用工具', '適用工具')}</dt>
        <dd><span lang="en">Claude Code</span>${t('，不含 API 额度。', '，不含 API 額度。')}</dd>
      </div>
      <div>
        <dt>${t('设备上限和有效期', '裝置數量上限與有效期限')}</dt>
        <dd>${t('本页未列出，开通前请确认。', '本頁未列出，開通前請確認。')}</dd>
      </div>
    </dl>
    <a class="button button--quiet console-ccultr-rights__action" href="${href('home', 'plans')}">${t('查看套餐页', '查看方案頁')}</a>
  </div>`;
}

export function ccultrOrderReceipt({ t, localizedHref }) {
  return `<div class="console-ccultr-order-receipt">
    <ol role="list">
      <li>${t('确认报价','確認報價')}</li>
      <li>${t('等待确认付款','等待確認付款')}</li>
      <li>${t('查看开通结果','查看開通結果')}</li>
    </ol>
  </div>
  <a class="button button--quiet console-preview__action" data-return-to-plan href="${localizedHref('home','plans')}">${t('返回套餐对比','返回方案比較')}</a>`;
}
