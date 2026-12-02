export function claudccPlanDetails({ t, localizedHref }) {
  return `<dl class="claudcc-console-plans">
    <div><dt>${t('独享','獨享')}</dt><dd>${t('单人使用','單人使用')}</dd></div>
    <div><dt>${t('共享','共享')}</dt><dd>${t('多人共用同一个账号的额度','多人共用同一個帳號的額度')}</dd></div>
  </dl>
  <p>${t('两种套餐都只提供使用权，不转让账号，也不含 API 额度。','兩種方案都只提供使用權，不轉讓帳號，也不含 API 額度。')}</p>
  <a class="claudcc-console-plans__link" href="${localizedHref('home','plans')}">${t('查看套餐说明','查看方案說明')}</a>`;
}

// The process is illustrative; none of these steps report the state of an order.
export function claudccOrderProgress({t, href, localizedHref, icon, fellsSupport}) {
  const support = fellsSupport === true;
  const steps = [
    ['quote', t('确认报价', '確認報價'), t('核对套餐、应付金额和使用期限。', '核對方案、應付金額和使用期限。')],
    ['opening', t('等待开通', '等候開通'), support
      ? t('客服核实到账后开通，进度在客服工单里查看。', '客服確認款項入帳後開通，可在客服工單中查看進度。')
      : t('在订单里查看是否已开通。', '在訂單中查看是否已開通。')],
    support
      ? ['setup', t('先试用，再确认', '先試用，再確認'), t('按工单里的开通说明设置。确认能用后，再回工单验收。', '依工單中的開通說明設定。確認能用後，再回工單驗收。')]
      : ['setup', t('按说明设置', '依說明設定'), t('开通后，按订单里的说明设置 Claude Code。', '開通後，依訂單中的說明設定 Claude Code。')],
  ];
  return `<div class="claudcc-order-progress">
    <div class="claudcc-order-progress__sheet">
      <h4 class="claudcc-order-progress__title">${icon('terminal')}${support ? t('客服开通示例', '客服開通範例') : t('开通步骤', '開通步驟')}</h4>
      <ol class="claudcc-order-progress__steps" role="list">
        ${steps.map(([stage, name, description], i)=>`<li class="claudcc-order-progress__step"${stage === 'opening' ? ' data-claudcc-opening-stage' : ''}>
          <span class="claudcc-order-progress__number" aria-hidden="true">0${i+1}</span>
          <div class="claudcc-order-progress__copy">
            <strong>${name}</strong>
            <p>${description}</p>
          </div>
        </li>`).join('')}
      </ol>
    </div>
    <div class="claudcc-order-progress__actions">
      <a class="button button--primary" data-claudcc-order-return href="${href('home','plans')}" hidden></a>
      <a class="button button--quiet claudcc-order-progress__guide" href="${localizedHref('home','claudcc-guide-opened')}">${t('查看开通后的设置', '查看開通後的設定')}</a>
    </div>
  </div>`;
}
