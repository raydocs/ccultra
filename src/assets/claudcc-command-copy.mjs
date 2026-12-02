const bindings = new Map();
const traditional = document.documentElement.lang === 'zh-Hant';
for (const button of document.querySelectorAll('[data-guide-copy]')) {
  const target = document.getElementById(button.getAttribute('commandfor'));
  const status = button.nextElementSibling;
  if (!target || !button.closest('.claudcc-command-line')?.contains(target) || !status) continue;
  bindings.set(button,{target,status});
  button.hidden = false;
}

async function copy(button) {
  const entry = bindings.get(button);
  const {target,status} = entry;
  const attempt = entry.attempt = Symbol();
  const focus = document.activeElement;
  const hash = location.hash;
  clearTimeout(entry.timer);
  status.textContent = '';
  button.removeAttribute('data-copied');
  const startY = scrollY;
  try {
    await navigator.clipboard.writeText(target.textContent);
  } catch {
    if (attempt !== entry.attempt) return;
    const selection = document.activeElement === focus && location.hash === hash &&
      Math.abs(scrollY - startY) < 1 ? getSelection() : null;
    if (selection) {
      target.focus({preventScroll:true});
      const range = document.createRange();
      range.selectNodeContents(target);
      selection.removeAllRanges();
      selection.addRange(range);
      // With enlarged text the button can be visible on the next line while the code is not.
      const text = range.getBoundingClientRect();
      const header = document.querySelector('.shared-header')?.getBoundingClientRect();
      const top = header?.top <= 0 ? Math.max(0,header.bottom) : 0;
      if (text.top < top || text.bottom > innerHeight) target.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    status.textContent = selection ? (traditional ? '已選取指令，可手動複製。' : '已选中命令，可手动复制。')
      : (traditional ? '請手動複製指令。' : '请手动复制命令。');
    return;
  }
  if (attempt !== entry.attempt) return;
  button.dataset.copied = '';
  status.textContent = traditional ? '已複製' : '已复制';
  entry.timer = setTimeout(()=>{
    button.removeAttribute('data-copied');
    status.textContent = '';
  },2400);
}

if ('commandForElement' in HTMLButtonElement.prototype && 'CommandEvent' in window) {
  document.addEventListener('command',(event)=>{
    if (event.command === '--copy-guide-command' && bindings.get(event.source)?.target === event.target) copy(event.source);
  },true);
} else {
  for (const button of bindings.keys()) button.addEventListener('click',()=>copy(button));
}
