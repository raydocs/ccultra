import { models } from './assets/catalog.mjs';
import { formatLabels } from './assets/examples.mjs';

function apiUsageExample({t, esc}) {
  const items = [
    {
      model:'GPT-6.2 Sol',
      modelId:'gpt-6.2-sol',
      result:t('已完成','已完成'),
      charge:t('示例不含金额','範例不含金額'),
      state:'completed',
      detail:t('正式记录会列出这次调用从 API 额度扣除的金额。','正式紀錄會列出這次呼叫從 API 額度扣除的金額。'),
      usage:['1,024','256'],
    },
    {
      model:'Claude Opus 5.5',
      modelId:'claude-opus-5-5',
      result:t('响应中断','回應中斷'),
      charge:t('扣费未确认','扣費尚未確認'),
      state:'interrupted',
      detail:t('响应中断不代表没有扣费。先核对扣费记录，再决定要不要重试。','回應中斷不代表沒有扣費。先核對扣費紀錄，再決定要不要重試。'),
      usage:null,
    },
  ];
  const modelLabel = t('模型','模型');
  const resultLabel = t('调用结果','呼叫結果');
  const costLabel = t('费用','費用');
  const detailLabel = t('查看详情','查看詳情');
  const keyNameLabel = t('API Key 名称','API 金鑰名稱');
  return `<div class="console-api-log-wrap">
    <table class="console-api-log" role="table">
      <caption class="sr-only">${t('两条调用记录示例','兩筆呼叫紀錄範例')}</caption>
      <thead role="rowgroup"><tr role="row">
        <th scope="col" role="columnheader">${modelLabel}</th>
        <th scope="col" role="columnheader">${resultLabel}</th>
        <th scope="col" role="columnheader">${costLabel}</th>
      </tr></thead>
      ${items.map(({model,modelId,result,charge,state,detail,usage})=>`<tbody role="rowgroup">
        <tr role="row" class="console-api-log__row">
          <th scope="row" role="rowheader"><strong>${esc(model)}</strong><code>${esc(modelId)}</code></th>
          <td role="cell"><span class="console-api-log__label" aria-hidden="true">${resultLabel}</span><span class="console-api-log__outcome" data-outcome="${esc(state)}">${result}</span></td>
          <td role="cell"><span class="console-api-log__label" aria-hidden="true">${costLabel}</span><span>${charge}</span></td>
        </tr>
        <tr role="row" class="console-api-log__details"><td role="cell" colspan="3">
          <details>
            <summary>${detailLabel}<span class="sr-only">：${esc(model)}，${result}</span></summary>
            <div class="console-api-log__detail-body">
              <dl class="console-api-log__facts">
                <div><dt>${keyNameLabel}</dt><dd>${t('终端示例','終端機範例')}</dd></div>
                ${usage ? `<div><dt>${t('输入 Token','輸入 Token')}</dt><dd>${usage[0]}</dd></div>
                <div><dt>${t('输出 Token','輸出 Token')}</dt><dd>${usage[1]}</dd></div>` :
                  `<div><dt>${t('Token 用量','Token 用量')}</dt><dd>${t('未确认','尚未確認')}</dd></div>`}
              </dl>
              <p>${detail}</p>
              ${state === 'interrupted' ? `<a class="console-api-log__billing-link" href="#billing">${t('查看扣费说明','查看扣費說明')}</a>` : ''}
            </div>
          </details>
        </td></tr>
      </tbody>`).join('')}
    </table>
  </div>`;
}

export function apiPanels(ctx, landingLink) {
  const {t,href,icon} = ctx;
  const knownModels = models.map(({id})=>id).join(' ');
  const knownFormats = Object.keys(formatLabels).join(' ');
  return [
    {
      id:'usage', icon:'code', title:t('调用记录','呼叫紀錄'),
      state:t('先看调用结果，再核对费用','先看呼叫結果，再核對費用'),
      body:t('以下两条是示例。展开可查看 API Key 名称、Token 用量和费用说明。','以下兩筆都是範例。展開後可查看 API 金鑰名稱、Token 用量和費用說明。'),
      tail:apiUsageExample(ctx) + landingLink(ctx, t('查看模型目录','查看模型目錄'), 'models'),
    },
    {
      id:'keys', icon:'key', title:t('API Key','API 金鑰'),
      state:t('用名称认出 API Key','用名稱辨認 API 金鑰'),
      body:t('「终端示例」只是名称，不是密钥。预览不会创建或展示真实密钥。','「終端機範例」只是名稱，不是金鑰。預覽不會建立或顯示真實金鑰。'),
      tail:`<a class="button button--quiet console-preview__action" href="${href('home','guide')}" data-api-guide-return data-models="${knownModels}" data-formats="${knownFormats}" data-return-label="${t('返回请求示例','返回請求範例')}"><span>${t('查看接入说明','查看串接說明')}</span>${icon('arrow')}</a>`,
    },
    {
      id:'billing', icon:'wallet', title:t('账单和额度','帳單與額度'), nav:t('账单','帳單'),
      state:t('两种金额分开显示','兩種金額分開顯示'),
      body:t('预览不显示账户余额。','預覽不顯示帳戶餘額。'),
      tail:`<dl class="console-api-balances">
        <div><dt>${t('人民币现金余额','人民幣現金餘額')}</dt><dd>${t('可兑换美元 API 额度。','可兌換美元 API 額度。')}</dd></div>
        <div><dt>${t('API 额度（美元）','API 額度（美元）')}</dt><dd>${t('调用费用从 API 额度扣除。','呼叫費用從 API 額度扣除。')}</dd></div>
      </dl>`,
    },
  ];
}

