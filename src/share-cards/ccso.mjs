import { routingIllustration } from '../ccso.mjs';
import { icon } from '../layout.mjs';

export function ccsoShare({t, brandMark}) {
  return {
    css: `
      .share-ccso {
        display:grid;
        grid-template-rows:auto 1fr;
        padding:56px 76px 70px;
        color:#f1f5eb;
        background:radial-gradient(ellipse at 79% 48%,#223c2a 0%,#17261d 31%,#101613 69%);
      }
      .share-ccso .share-brand { display:flex; align-items:center; gap:16px; font-size:42px; font-weight:750; line-height:1; letter-spacing:-.05em; }
      .share-ccso .wordmark-symbol { width:49px; height:49px; color:#d7fa8f; }
      .share-ccso .wordmark-symbol svg { width:100%; height:100%; }
      .share-ccso .api-card { position:relative; isolation:isolate; display:grid; align-items:center; grid-template-columns:minmax(0,1fr) 443px; gap:46px; }
      .share-ccso .api-orbit { position:absolute; width:625px; height:490px; inset:8px -92px auto auto; z-index:-1; }
      .share-ccso h1 { margin:22px 0 0; font-size:88px; line-height:1.08; letter-spacing:-.02em; font-weight:740; white-space:nowrap; }
      .share-ccso h1 [lang="en"] { letter-spacing:-.075em; }
      .share-ccso .api-rate { color:#d7fa8f; }
      .share-ccso .api-vendors { color:#c1d3c3; font-size:43px; line-height:1.2; font-weight:620; letter-spacing:-.035em; }
      .share-ccso .api-window { margin-top:38px; border:3px solid #658071; border-radius:18px; overflow:hidden; background:#101713; box-shadow:0 24px 68px #070c08b8; }
      .share-ccso .api-window__cap { display:flex; align-items:center; gap:13px; padding:22px 25px; color:#d9e6d7; font-size:34px; font-weight:680; background:#1d2e24; border-bottom:2px solid #52695b; }
      .share-ccso .api-window__cap svg { width:42px; height:42px; color:#d7fa8f; }
      .share-ccso .api-window__request { padding:27px 25px 36px; color:#eaf3e5; font:650 39px/1.35 ui-monospace,monospace; letter-spacing:-.047em; }
      .share-ccso .api-window__request strong { display:block; color:#d7fa8f; font-size:37px; margin-bottom:6px; }
    `,
    body: `
      <div class="share-brand">${brandMark}</div>
      <div class="api-card">
        ${routingIllustration()}
        <div>
          <div class="api-vendors" lang="en">Claude · GPT · Gemini</div>
          <h1>多模型 <span lang="en">API</span><br><span class="api-rate">${t('按量计费','按用量計費')}</span></h1>
        </div>
        <div class="api-window">
          <div class="api-window__cap">
            ${icon('terminal')}
            ${t('请求示例','請求範例')}
          </div>
          <div class="api-window__request" lang="en"><strong>POST</strong><code>/v1/messages</code></div>
        </div>
      </div>`,
  };
}
