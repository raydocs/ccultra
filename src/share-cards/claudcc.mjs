export function claudccShare({ t, brandMark }) {
  const stages = [
    t('选套餐', '選方案'),
    t('等开通', '等候開通'),
    t('开始使用', '開始使用'),
  ];
  return {
    css: `
      .share-claudcc {
        display: grid;
        grid-template-rows: auto 1fr auto;
        padding: 58px 84px 62px;
        color: #12274d;
        background: #edf4ff;
        background-image: radial-gradient(ellipse at 100% 0%, #dce9ff, transparent 68%), linear-gradient(145deg, #fafcff, #eaf3ff);
      }
      .share-claudcc .share-brand {
        display: flex;
        align-items: center;
        gap: 16px;
        font-size: 37px;
        font-weight: 740;
        line-height: 1.12;
        letter-spacing: -.043em;
      }
      .share-claudcc .wordmark-symbol {
        display: grid;
        place-items: center;
        inline-size: 54px;
        block-size: 54px;
        border-radius: 13px;
        color: #fff;
        background: #1749bc;
      }
      .share-claudcc .wordmark-symbol svg { inline-size: 38px; block-size: 38px; }
      .share-claudcc__intro { align-self: center; }
      .share-claudcc__intro h1 {
        display: flex;
        align-items: baseline;
        gap: 27px;
        margin: 0;
        font-weight: 770;
        font-size: 100px;
        line-height: 1.03;
      }
      .share-claudcc__intro h1 span[lang] { letter-spacing: -.052em; }
      .share-claudcc__intro h1 span:last-child { color: #1749bc; font-size: .92em; letter-spacing: -.015em; }
      .share-claudcc__intro p {
        margin: 19px 0 0;
        color: #334f7b;
        font-size: 45px;
        font-weight: 560;
        line-height: 1.28;
      }
      .share-claudcc__steps {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        margin: 0;
        padding: 26px 26px 24px;
        border: 2px solid #a9c2ea;
        border-top: 5px solid #3774ca;
        border-radius: 22px;
        background: #f8fbff;
        background-image: linear-gradient(#cbdbf47a 1px, transparent 1px), linear-gradient(90deg, #cbdbf47a 1px, transparent 1px);
        background-size: 26px 26px;
        background-position: center;
        list-style: none;
      }
      .share-claudcc__steps li {
        position: relative;
        display: grid;
        justify-items: center;
        gap: 13px;
        color: #253e65;
        font-size: 42px;
        font-weight: 710;
        line-height: 1.18;
      }
      .share-claudcc__steps li:not(:last-child)::after {
        content: '';
        position: absolute;
        inset-block-start: 28px;
        inset-inline: calc(50% + 43px) calc(-50% + 43px);
        border-block-start: 3px dashed #7e9fce;
      }
      .share-claudcc__node {
        display: grid;
        place-items: center;
        inline-size: 59px;
        block-size: 59px;
        border: 3px solid #6e92c6;
        border-radius: 50%;
        background: #fff;
      }
      .share-claudcc__steps li:first-child { color: #1749bc; }
      .share-claudcc__steps li:first-child .share-claudcc__node { border-color: #1749bc; }
      .share-claudcc__steps li:first-child .share-claudcc__node::after {
        content: '';
        inline-size: 27px;
        block-size: 27px;
        border-radius: 50%;
        background: #1749bc;
      }
    `,
    body: `<div class="share-brand">${brandMark}</div>
    <div class="share-claudcc__intro">
      <h1><span lang="en">Claude Code</span> <span>${t('套餐', '方案')}</span></h1>
      <p>${t('选套餐前，先看怎么开通。', '選方案前，先看怎麼開通。')}</p>
    </div>
    <ol class="share-claudcc__steps" role="list" aria-label="${t('开通流程', '開通流程')}">
      ${stages.map((stage) => `<li><span class="share-claudcc__node" aria-hidden="true"></span><span>${stage}</span></li>`).join('')}
    </ol>`,
  };
}
