/* About us page: the team photo opens up on load and drifts slowly while scrolling,
   the rest fades in as it comes into view. Nothing moves with reduced motion. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gs = typeof window.gsap !== 'undefined' && !reduce;

  const title = $('#about-title');
  const team = $('[data-about-team]');
  const frame = team && $('.about-team-frame', team);
  const img = team && $('img', team);

  if (gs) {
    // headline rises out of a blur, then the photo opens from a narrow band
    // (the headline stays one text, so the language switch can still translate it)
    if (title) {
      gsap.fromTo(title, { y: 40, opacity: 0, filter: 'blur(12px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.2, ease: 'expo.out', delay: 0.15, clearProps: 'filter,transform' });
    }
    if (frame && img) {
      const wide = window.matchMedia('(min-width: 901px)');
      const round = wide.matches ? 32 : 0; // phones show the photo edge to edge, without round corners
      gsap.fromTo(frame, { clipPath: `inset(18% 8% 18% 8% round ${round}px)` }, { clipPath: `inset(0% 0% 0% 0% round ${round}px)`, duration: 1.6, ease: 'expo.inOut', delay: 0.35, clearProps: 'clipPath' });
      gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 2.2, ease: 'expo.out', delay: 0.35 });
      // slow drift: the photo moves a little slower than the page (computers only)
      let ticking = false;
      const drift = () => {
        ticking = false;
        if (!wide.matches) { img.style.translate = ''; return; }
        const r = frame.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight + r.height)));
        img.style.translate = `0 ${(-p * 10).toFixed(2)}%`;
      };
      window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
      drift();
    }
  }

  // the rest fades in as it comes into view
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver((en) => {
      en.forEach((x) => {
        if (!x.isIntersecting) return;
        x.target.classList.add('is-in');
        io.unobserve(x.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('[data-reveal]').forEach((el) => io.observe(el));
  }
})();
