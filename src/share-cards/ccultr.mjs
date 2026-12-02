import { quotaIllustration } from '../ccultr.mjs';

const css = `
.share-ccultr {
  --ink: #282019;
  --copper: #923b27;
  --paper-line: #b69e83;
  --roman: "Iowan Old Style", Georgia, serif;
  --song: "Songti SC", "Noto Serif CJK SC", "Noto Serif SC", SimSun, serif;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 25px;
  padding: 53px 66px 52px;
  background: radial-gradient(ellipse at 77% 8%, #efe2d0, transparent 75%), #f7f3ea;
  color: var(--ink);
}
.share-ccultr:lang(zh-Hant) {
  --song: "Songti TC", "Noto Serif CJK TC", "Noto Serif TC", PMingLiU, serif;
}
.share-ccultr .share-brand {
  display: flex;
  align-items: center;
  gap: 15px;
  font: 700 43px/1 var(--roman);
  letter-spacing: -.045em;
}
.share-ccultr .share-brand::after {
  content: "";
  flex: 1;
  margin-inline-start: 16px;
  border-block-start: 2px solid var(--paper-line);
}
.share-ccultr .wordmark-symbol {
  display: grid;
  place-items: center;
  inline-size: 45px;
  block-size: 45px;
  color: var(--copper);
}
.share-ccultr .wordmark-symbol svg { display: block; inline-size: 100%; block-size: 100%; }
.share-ccultr .cultr-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 350px;
  gap: 52px;
  padding-block-end: 22px;
  border-block-end: 2px solid var(--paper-line);
}
.share-ccultr .cultr-card__copy {
  align-self: center;
  min-inline-size: 0;
  padding-block-end: 14px;
}
.share-ccultr .cultr-card h1, .share-ccultr .cultr-card p { margin: 0; }
.share-ccultr .cultr-card h1 {
  display: grid;
  gap: 10px;
}
.share-ccultr .cultr-card__product {
  font: 700 104px/.98 var(--roman);
  letter-spacing: -.065em;
}
.share-ccultr .cultr-card__plans {
  font: 700 94px/1.12 var(--song);
  letter-spacing: -.025em;
}
.share-ccultr .cultr-card .cultr-card__lede {
  margin-block-start: 24px;
  color: #503b2f;
  font-size: 42px;
  font-weight: 560;
  line-height: 1.38;
  letter-spacing: -.016em;
}
.share-ccultr .cultr-card__plate {
  --ultr-medal-ground: #793e30;
  position: relative;
  isolation: isolate;
  border: 2px solid #74372b;
  background:
    linear-gradient(145deg, transparent 49.8%, #e5b49280 50%, transparent 50.35%),
    linear-gradient(134deg, #672c22df, #a05841ca 48%, #71382bed 76%),
    repeating-linear-gradient(134deg, #a26754 0 1px, #7d4433 1px 4px);
  color: #f8d6b5;
}
.share-ccultr .cultr-card__plate::before {
  content: "";
  position: absolute;
  inset: 14px;
  border: 1px solid #e5b4929e;
}
.share-ccultr .cultr-card__plate .ultr-medal {
  display: block;
  position: absolute;
  inline-size: 259px;
  block-size: auto;
}
.share-ccultr .cultr-card__plate .ultr-medal > :is(ellipse, path, circle) { stroke-width: 2.35; }
.share-ccultr .cultr-card__plate .ultr-medal:first-of-type { inset-block-start: 14px; inset-inline-end: 62px; }
.share-ccultr .cultr-card__plate .ultr-medal:last-of-type { inset-block-end: 14px; inset-inline-start: 68px; }
`;

export function ccultrShare({t, brandMark}) {
  return { css, body: `
    <div class="share-brand">${brandMark}</div>
    <div class="cultr-card">
      <div class="cultr-card__copy">
        <h1><span class="cultr-card__product" lang="en">Claude Code</span>
          <span class="cultr-card__plans">${t('共享与独享', '共享與獨享')}</span></h1>
        <p class="cultr-card__lede">${t('买的是使用权，不是账号。', '買的是使用權，不是帳號。')}</p>
      </div>
      <div class="cultr-card__plate" aria-hidden="true">
        ${quotaIllustration('shared')}
        ${quotaIllustration('dedicated')}
      </div>
    </div>` };
}
