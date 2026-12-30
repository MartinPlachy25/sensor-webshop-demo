/* Rental page, free software block: a working mini "Analyzer".
   Every pixel of the thermal picture gets a temperature (from its brightness), the box shows max/min/average,
   the cursor reads the temperature live, a click sets a measuring point, palettes recolour the picture.
   The laptop lid opens when the block comes into view. Reduced motion: no lid animation, no live flicker. */
(() => {
  'use strict';
  const root = document.querySelector('[data-sw]');
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const view = $('[data-sw-view]'), img = $('[data-sw-img]'), cv = $('[data-sw-canvas]');
  const cross = $('[data-sw-cross]'), read = $('[data-sw-read]'), pins = $('[data-sw-pins]'), list = $('[data-sw-list]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T_LO = 21.4, T_HI = 171.6; // scene range in °C
  let lum = null, W = 0, H = 0, n = 0;

  const lang = () => (document.documentElement.lang || 'en').slice(0, 2);
  const fmt = (t) => (lang() === 'en' ? t.toFixed(1) : t.toFixed(1).replace('.', ',')) + ' °C';
  const T = (en) => (window.HM_T ? window.HM_T(en) : en);

  /* brightness of each pixel, stretched to 0..1 */
  function analyse() {
    W = img.naturalWidth; H = img.naturalHeight;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, W, H).data;
    lum = new Float32Array(W * H);
    let lo = 1, hi = 0;
    for (let i = 0; i < W * H; i++) {
      const v = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
      lum[i] = v; if (v < lo) lo = v; if (v > hi) hi = v;
    }
    for (let i = 0; i < lum.length; i++) lum[i] = (lum[i] - lo) / (hi - lo || 1);
    $('[data-sw-lo]').textContent = fmt(T_LO);
    $('[data-sw-hi]').textContent = fmt(T_HI);
    boxStats();
  }
  const temp = (v) => T_LO + (T_HI - T_LO) * Math.pow(v, 1.35);
  const at = (px, py) => temp(lum[Math.min(H - 1, Math.max(0, py | 0)) * W + Math.min(W - 1, Math.max(0, px | 0))]);

  /* the picture is shown with object-fit: cover, so map screen points to image pixels */
  function toImg(cx, cy) {
    const r = view.getBoundingClientRect();
    const s = Math.max(r.width / W, r.height / H);
    const ox = (r.width - W * s) / 2, oy = (r.height - H * s) / 2;
    return { x: (cx - r.left - ox) / s, y: (cy - r.top - oy) / s, rx: cx - r.left, ry: cy - r.top, r };
  }

  function boxStats() {
    const b = $('[data-sw-box]').getBoundingClientRect();
    if (!b.width) return;
    const a = toImg(b.left, b.top), z = toImg(b.right, b.bottom);
    let mx = -1e9, mn = 1e9, sum = 0, k = 0;
    for (let y = Math.max(0, a.y | 0); y < Math.min(H, z.y); y += 2) {
      for (let x = Math.max(0, a.x | 0); x < Math.min(W, z.x); x += 2) {
        const t = temp(lum[y * W + x]); if (t > mx) mx = t; if (t < mn) mn = t; sum += t; k++;
      }
    }
    if (!k) return;
    $('[data-sw-boxval]').textContent = 'Max ' + fmt(mx);
    $('[data-sw-boxmax]').textContent = fmt(mx);
    $('[data-sw-boxmin]').textContent = fmt(mn);
    $('[data-sw-boxavg]').textContent = fmt(sum / k);
  }

  /* palettes: recolour by brightness */
  const stops = {
    rain: [[27, 27, 179], [0, 183, 255], [25, 210, 107], [247, 225, 27], [255, 59, 31], [255, 255, 255]],
    white: [[0, 0, 0], [255, 255, 255]],
  };
  const grad = { iron: 'linear-gradient(90deg, #08001f, #5a0a8c, #c8237a, #f46a1c, #fcd34d, #fff8e0)', rain: 'linear-gradient(90deg, #1b1bb3, #00b7ff, #19d26b, #f7e11b, #ff3b1f, #fff)', white: 'linear-gradient(90deg, #000, #fff)' };
  function paint(name) {
    const p = stops[name];
    cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); const out = x.createImageData(W, H);
    for (let i = 0; i < lum.length; i++) {
      const f = lum[i] * (p.length - 1), j = Math.min(p.length - 2, f | 0), u = f - j;
      out.data[i * 4] = p[j][0] + (p[j + 1][0] - p[j][0]) * u;
      out.data[i * 4 + 1] = p[j][1] + (p[j + 1][1] - p[j][1]) * u;
      out.data[i * 4 + 2] = p[j][2] + (p[j + 1][2] - p[j][2]) * u;
      out.data[i * 4 + 3] = 255;
    }
    x.putImageData(out, 0, 0);
  }
  root.querySelectorAll('[data-sw-pal]').forEach((b) => b.addEventListener('click', () => {
    const name = b.dataset.swPal;
    root.querySelectorAll('[data-sw-pal]').forEach((o) => { o.classList.toggle('is-on', o === b); o.setAttribute('aria-pressed', o === b); });
    if (name !== 'iron' && lum) paint(name);
    view.classList.toggle('is-alt', name !== 'iron');
    $('[data-sw-scale]').style.background = grad[name];
  }));

  /* live readout under the cursor */
  function move(e) {
    if (!lum) return;
    const p = toImg(e.clientX, e.clientY);
    if (p.x < 0 || p.y < 0 || p.x >= W || p.y >= H) { cross.hidden = true; return; }
    cross.hidden = false;
    cross.style.left = p.rx + 'px'; cross.style.top = p.ry + 'px';
    read.textContent = fmt(at(p.x, p.y));
  }
  view.addEventListener('pointermove', move);
  view.addEventListener('pointerdown', move);
  view.addEventListener('pointerleave', () => { cross.hidden = true; });

  /* click sets a measuring point (up to 4) */
  view.addEventListener('click', (e) => {
    if (!lum) return;
    const p = toImg(e.clientX, e.clientY);
    if (p.x < 0 || p.y < 0 || p.x >= W || p.y >= H) return;
    if (n >= 4) { pins.firstElementChild?.remove(); list.querySelector('[data-pin]')?.remove(); }
    n++;
    const t = fmt(at(p.x, p.y));
    const pin = document.createElement('span');
    pin.className = 'sw-pin';
    pin.style.left = (p.rx / p.r.width) * 100 + '%'; pin.style.top = (p.ry / p.r.height) * 100 + '%';
    pin.innerHTML = `<span class="sw-tag">P${n} ${t}</span>`;
    pins.appendChild(pin);
    const li = document.createElement('li');
    li.dataset.pin = ''; li.className = 'is-new';
    li.innerHTML = `<b>P${n}</b><span>${T('Spot')}</span><em>${t}</em>`;
    list.appendChild(li);
  });
  $('[data-sw-clear]').addEventListener('click', () => { pins.innerHTML = ''; list.querySelectorAll('[data-pin]').forEach((l) => l.remove()); n = 0; });

  if (img.complete && img.naturalWidth) analyse(); else img.addEventListener('load', analyse);
  window.addEventListener('resize', () => lum && boxStats());
  const refmt = () => { if (lum) { analyse(); } };
  document.addEventListener('lang:change', () => requestAnimationFrame(refmt));

  /* phone: the live value breathes a little */
  const live = root.querySelector('[data-sw-live]');
  if (live && !reduce) {
    let base = 96.4;
    setInterval(() => { if (!document.hidden) live.textContent = fmt(base + (Math.random() - 0.5) * 0.6); }, 1100);
  }

  /* laptop lid opens and the phone slides in when the block comes into view */
  const lid = root.querySelector('[data-sw-lid]'), phone = root.querySelector('.sw-phone');
  if (reduce || typeof window.gsap === 'undefined' || !('IntersectionObserver' in window)) return;
  gsap.set(lid, { rotateX: -88, opacity: 0.35 });
  gsap.set(phone, { y: 120, opacity: 0, rotate: 6 });
  const io = new IntersectionObserver((en) => {
    if (!en[0].isIntersecting) return;
    io.disconnect();
    gsap.to(lid, { rotateX: 0, opacity: 1, duration: 1.8, ease: 'expo.out', clearProps: 'transform,opacity', onComplete: boxStats });
    gsap.to(phone, { y: 0, opacity: 1, rotate: 0, duration: 1.4, delay: 0.55, ease: 'expo.out', clearProps: 'all' });
  }, { rootMargin: '0px 0px -20% 0px' });
  io.observe(root);
})();
