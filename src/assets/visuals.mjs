const moment = document.querySelector('[data-moment]');

if (moment && 'IntersectionObserver' in window) {
  const pointer = moment.dataset.moment === 'cursor-spotlight';
  const preference = matchMedia(pointer
    ? '(prefers-reduced-motion: no-preference) and (min-width: 640px) and (pointer: fine) and (hover: hover)'
    : '(prefers-reduced-motion: no-preference)');

  let observer;
  function observe() {
    observer?.disconnect();
    if (!preference.matches) return;
    observer = new IntersectionObserver((entries)=>{
      if (!preference.matches || !entries.some(({isIntersecting})=>isIntersecting)) return;
      observer.disconnect();
      preference.removeEventListener('change',observe);
      import('./taste-moments/moments.js').catch(()=>{
        // All decorative moments have a complete static state.
      });
    },{rootMargin:pointer ? '0px' : '240px 0px'});
    observer.observe(moment);
  }

  preference.addEventListener('change',observe);
  observe();
}
