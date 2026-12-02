import { enhanceCcultrOrderReturn } from './ccultr-order-reference.mjs';

function connectReturn() {
  const link = document.querySelector('[data-return-to-plan]');
  if (!link) return;
  const hans = document.documentElement.lang === 'zh-Hans';
  enhanceCcultrOrderReturn(link,new URL(location.href),(a,b)=>hans ? a : b);
}

// Parsing is sufficient; DOMContentLoaded can wait for the larger site module.
if (document.readyState === 'loading') document.addEventListener('readystatechange',connectReturn,{once:true});
else connectReturn();
