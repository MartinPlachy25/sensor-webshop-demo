/* Rental page: the two cameras come in, the rest rises into view. Reduced motion: no movement. */
(() => {
  'use strict';
  /* prices in the format of the chosen language: €1,099 · 1.099 € · € 1.099 · 1 099 € */
  const eur = () => {
    const l = (document.documentElement.lang || 'en').slice(0, 2);
    const loc = { de: 'de-DE', nl: 'nl-NL', fr: 'fr-FR' }[l] || 'en-IE';
    const f = new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
    document.querySelectorAll('[data-eur]').forEach((el) => { el.textContent = f.format(+el.dataset.eur).replace(/\u202f/g, '\u00a0'); });
  };
  /* HIKMICRO software links open the HIKMICRO site in the visitor's language */
  const hmLinks = () => {
    const l = (document.documentElement.lang || 'en').slice(0, 2);
    const seg = ['de', 'fr', 'nl'].includes(l) ? l : 'en';
    document.querySelectorAll('a[data-hm-link]').forEach((a) => { a.href = a.href.replace(/hikmicrotech\.com\/[a-z]{2}\//, 'hikmicrotech.com/' + seg + '/'); });
  };
  const eurAll = () => { eur(); hmLinks(); };
  eurAll();
  new MutationObserver(eurAll).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('lang:change', () => requestAnimationFrame(eurAll));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gs = typeof window.gsap !== 'undefined' && !reduce;
  if (gs) {
    gsap.from('.rt-hero-text > *', { y: 28, opacity: 0, duration: 1, stagger: 0.06, ease: 'expo.out', clearProps: 'all' });
    gsap.from('.rt-hero-m', { x: 80, rotate: 8, opacity: 0, duration: 1.4, ease: 'expo.out', delay: 0.1, clearProps: 'all' });
    gsap.from('.rt-hero-g', { x: 140, rotate: -6, opacity: 0, duration: 1.4, ease: 'expo.out', delay: 0.25, clearProps: 'all' });
    gsap.from('.rt-chip', { y: 20, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'expo.out', delay: 0.7, clearProps: 'all' });
  }
  const els = document.querySelectorAll('[data-reveal], .rt-ben-grid li, .rt-use-list li, .rt-dl > div, .rt-buy-big');
  if (!gs || !('IntersectionObserver' in window)) return;
  els.forEach((el) => el.classList.add('js-reveal'));
  const io = new IntersectionObserver((en) => en.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const sib = [...e.target.parentElement.children].indexOf(e.target);
    gsap.fromTo(e.target, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1, delay: Math.min(sib, 8) * 0.05, ease: 'expo.out', clearProps: 'all', onStart: () => e.target.classList.remove('js-reveal') });
  }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach((el) => io.observe(el));
})();
