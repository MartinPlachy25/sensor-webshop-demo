/* Customer reviews (home page and references.html).
   The glass buttons pick an area. On the left the thermal screen shows a real picture from
   that area; on the right a flip calendar on an easel shows the area's reviews, one per leaf,
   and turns its leaves up over the bar one after the other. Hover or focus pauses.
   Reduced motion: the leaves change without the turn. On the home page the visitor's area comes first. */
(() => {
  'use strict';
  const HOLD = 5000; // ms per leaf
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gs = typeof window.gsap !== 'undefined' && !reduce;

  document.querySelectorAll('[data-tv]').forEach((box) => {
    const $$ = (s) => [...box.querySelectorAll(s)];
    const pics = $$('[data-tv-pic]');
    const huds = $$('[data-tv-hud]');
    const btns = $$('[data-tv-go]');
    const sheetsAll = $$('[data-rv]');
    const cross = box.querySelector('.tv-cross');
    const countI = box.querySelector('[data-easel-i]');
    const countN = box.querySelector('[data-easel-n]');
    const easel = box.querySelector('[data-easel]');
    // home page: no buttons, the area comes from the visitor's choice (area:shown)
    let area = btns.length ? btns[0].dataset.tvGo : pics[0].dataset.tvPic;
    let turnTl = null;
    let sheets = [];
    let cur = 0;
    let elapsed = 0;
    let last = 0;
    let turning = false;
    let paused = false;
    let inView = false;

    /* stack the area's leaves: the current one on top */
    function stack() {
      const n = sheets.length;
      sheets.forEach((sh, i) => {
        const depth = (i - cur + n) % n;
        sh.style.zIndex = String(200 - depth);
        sh.setAttribute('aria-hidden', String(depth !== 0));
      });
      if (countI) countI.textContent = String(cur + 1);
      if (countN) countN.textContent = String(n);
    }

    /* turn the top leaf up over the bar; the next review lies beneath */
    function turn() {
      if (turning || sheets.length < 2) return;
      const top = sheets[cur];
      const next = (cur + 1) % sheets.length;
      elapsed = 0;
      if (!gs) { cur = next; stack(); return; }
      turning = true;
      if (countI) countI.textContent = String(next + 1);
      // the next leaf is already right beneath it
      sheets[next].style.zIndex = String(199);
      turnTl = gsap.timeline({
        onComplete: () => {
          cur = next;
          gsap.set(top, { clearProps: 'transform,opacity,filter' });
          stack();
          turning = false;
        },
      })
        .to(top, { rotateX: -18, y: -6, duration: 0.25, ease: 'power2.out' })
        .to(top, { rotateX: -180, y: -10, duration: 0.85, ease: 'power2.inOut' })
        .to(top, { opacity: 0, duration: 0.25, ease: 'power1.in' }, '-=0.3')
        .to(top, { filter: 'brightness(0.85)', duration: 0.4 }, 0.2);
    }

    /* pick an area */
    function setArea(k, { instant = false } = {}) {
      const prevArea = area;
      area = k;
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tvGo === k)));
      const smooth = gs && !instant && prevArea !== k;

      // the screen: the new picture fades in over the old one, which then goes
      const pic = pics.find((p) => p.dataset.tvPic === k);
      const old = pics.find((p) => !p.hidden && p !== pic);
      if (smooth && old) {
        gsap.killTweensOf([pic, old]);
        pic.hidden = false;
        pic.style.zIndex = 2; old.style.zIndex = 1;
        gsap.fromTo(pic, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1.1, ease: 'power3.out', clearProps: 'opacity,transform,zIndex' });
        gsap.to(old, { scale: 1.03, duration: 1.1, ease: 'power2.out', onComplete: () => { old.hidden = true; gsap.set(old, { clearProps: 'transform,zIndex' }); } });
      } else {
        pics.forEach((p) => { p.hidden = p !== pic; if (gs) gsap.set(p, { clearProps: 'opacity,transform,zIndex' }); });
      }
      huds.forEach((h) => {
        const on = h.dataset.tvHud === k;
        if (smooth && on) { h.hidden = false; gsap.fromTo(h, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.35, ease: 'power3.out', clearProps: 'all' }); }
        else h.hidden = !on;
      });
      if (cross && pic) {
        const to = { left: `${pic.dataset.x}%`, top: `${pic.dataset.y}%` };
        if (smooth) gsap.to(cross, { ...to, duration: 1.1, ease: 'expo.inOut' });
        else Object.assign(cross.style, to);
      }

      // the calendar: the current leaf turns up over the bar, the new area's first review lies beneath
      const topOld = smooth ? sheets[cur] : null;
      if (turnTl) { turnTl.kill(); turnTl = null; }
      sheets = sheetsAll.filter((sh) => sh.dataset.rv === k);
      cur = 0; elapsed = 0; turning = false;
      sheetsAll.forEach((sh) => {
        if (sh === topOld) return;
        sh.hidden = sh.dataset.rv !== k;
        if (gs) gsap.set(sh, { clearProps: 'transform,opacity,filter' });
      });
      stack();
      if (topOld && topOld.dataset.rv !== k) {
        turning = true;
        topOld.hidden = false;
        topOld.style.zIndex = '260';
        turnTl = gsap.timeline({
          onComplete: () => {
            topOld.hidden = true;
            gsap.set(topOld, { clearProps: 'transform,opacity,filter,zIndex' });
            turning = false; elapsed = 0;
          },
        })
          .to(topOld, { rotateX: -18, y: -6, duration: 0.22, ease: 'power2.out' })
          .to(topOld, { rotateX: -180, y: -10, duration: 0.8, ease: 'power2.inOut' })
          .to(topOld, { opacity: 0, duration: 0.25, ease: 'power1.in' }, '-=0.3');
      }
      setGlow(k);
    }

    /* glass buttons: the current thermal picture glows behind them */
    const foot = box.querySelector('.tv-foot');
    const glow = document.createElement('div');
    glow.className = 'tv-glow';
    glow.setAttribute('aria-hidden', 'true');
    const glowImg = document.createElement('img');
    glowImg.alt = '';
    glow.appendChild(glowImg);
    if (foot) foot.prepend(glow);
    function setGlow(k) {
      const pic = pics.find((p) => p.dataset.tvPic === k);
      if (!pic) return;
      const apply = () => {
        glowImg.src = pic.src;
        glowImg.style.filter = pic.classList.contains('tv-pic-ir') ? 'grayscale(1) invert(1) contrast(2.4) url(#ironbow) blur(70px) saturate(1.6)' : '';
      };
      if (!gs || !glowImg.src) { apply(); return; }
      gsap.to(glowImg, { opacity: 0, duration: 0.3, ease: 'power2.in', overwrite: true, onComplete: () => { apply(); gsap.to(glowImg, { opacity: 1, duration: 0.8, ease: 'power2.out' }); } });
    }

    btns.forEach((b) => b.addEventListener('click', () => { if (b.dataset.tvGo !== area) setArea(b.dataset.tvGo); }));
    // a click on the calendar turns the leaf at once
    if (easel) easel.addEventListener('click', () => turn());

    /* the leaves turn by themselves while the block is in view */
    const tick = (t) => {
      if (last && inView && !paused && !turning) {
        elapsed += Math.min(t - last, 100);
        btns.forEach((b) => b.style.setProperty('--p', b.dataset.tvGo === area ? Math.min(1, elapsed / HOLD).toFixed(3) : '0'));
        if (elapsed >= HOLD) turn();
      }
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { inView = en[0].isIntersecting; }, { threshold: 0.3 }).observe(box);
    else inView = true;
    if (easel) {
      easel.addEventListener('pointerenter', () => { paused = true; });
      easel.addEventListener('pointerleave', () => { paused = false; });
    }
    box.addEventListener('focusin', () => { paused = true; });
    box.addEventListener('focusout', () => { paused = false; });

    /* the sheen follows the pointer and the glass leans a little towards it (fine pointers only) */
    if (gs && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      btns.forEach((b) => {
        const mx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' });
        const my = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
        b.addEventListener('pointermove', (e) => {
          const r = b.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          b.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          b.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
          mx((px - 0.5) * 10);
          my((py - 0.5) * 8 - 3);
        });
        b.addEventListener('pointerleave', () => { mx(0); my(0); });
      });
    }

    setArea(area, { instant: true });
    // the visitor's area comes first on the home page
    document.addEventListener('area:shown', (e) => { if (pics.some((p) => p.dataset.tvPic === e.detail)) setArea(e.detail, { instant: true }); });

    /* first time in view: the title rises, the screen and the easel come in */
    if (gs && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        gsap.fromTo(box.querySelectorAll('.tv-title, .tv-note'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'all' });
        gsap.fromTo(box.querySelector('.tv-screen'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', delay: 0.1, clearProps: 'transform,opacity' });
        gsap.fromTo(easel, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', delay: 0.2, clearProps: 'transform,opacity' });
        gsap.fromTo(box.querySelectorAll('.tv-chapters li'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.07, ease: 'expo.out', delay: 0.4, clearProps: 'all' });
      }, { threshold: 0.15 });
      io.observe(box);
    }
  });
})();
