/* Resolution guide, at the top of every camera range.
   The thermal picture of the chosen area (house, switchboard, deer) is shown at the
   resolution the visitor picks: what you can recognise, which cameras have it,
   and how much one pixel covers at 5 m. */
(() => {
  'use strict';
  const root = document.querySelector('[data-res]');
  if (!root || !window.HM_THERMAL) return;
  const { buildThermal, SCENES } = window.HM_THERMAL;
  const P = (window.HM_CATALOG && window.HM_CATALOG.products) || {};
  // fire service cameras are not in the catalog yet; they live in HM_DATA
  const Q = (window.HM_DATA && window.HM_DATA.PRODUCTS) || {};
  const prod = (id) => P[id] || Q[id];

  const TIERS = [
    { w: 96, h: 96, cams: ['eco', 'pockete'], ref: 'eco', good: 'Quick checks at home: a cold draught, a warm pipe, a radiator that stays cold. Not for reports.' },
    { w: 192, h: 144, cams: ['m11w', 'm11'], ref: 'm11w', good: 'Fast checks of fuse boxes, heating and motors for installers and electricians.' },
    { w: 256, h: 192, cams: ['pocket2', 'minix', 'm20w', 'm20', 'b20s'], ref: 'm20w', good: 'The sweet spot for trades: buildings, heating and electrics, sharp enough for customer reports.' },
    { w: 384, h: 288, cams: ['mini3', 'm31', 'g31'], ref: 'm31', good: 'Energy audits and maintenance where small details count, a few metres away.' },
    { w: 480, h: 360, cams: ['g41', 'g41h', 'sp40', 'sp40h'], ref: 'g41', good: 'Professional inspection with interchangeable lenses and more working distance.' },
    { w: 640, h: 480, cams: ['m60', 'g61', 'g61h', 'sp60', 'sp60h'], ref: 'g61', good: 'Full professional thermography: building reports, industry, small parts at a distance.' },
    { w: 1280, h: 1024, cams: ['sp100h', 'sp120h'], ref: 'sp120h', good: 'Research, R&D and long distances: more than four times the detail of 640 × 480. The SP100H has 1040 × 832.' },
  ];
  // what you can recognise at each step, per area
  const AREA = {
    building: {
      scene: 'building', src: 'assets/img/scene-building.jpg', zoom: 'Zoom on the window', cap: 'A house at dusk, heat escaping at the windows. Simulated.',
      see: ['You see that a window is warmer than the wall.', 'You find the window that loses heat.', 'Frames, sills and lintels show where heat escapes.', 'Small gaps and cold bridges become visible.', 'Sharp from the street, ready for a report.', 'Every joint and fixing in the facade.', 'Roof edges and seals, sharp from the ground.'],
    },
    industry: {
      scene: 'industry', src: 'assets/img/scene-industry.jpg', zoom: 'Zoom on the hot fuse', cap: 'Switchboard with a hot fuse holder. Simulated.',
      see: ['You see that something is warm, not which part.', 'You find the warm fuse holder.', 'You see which fuse is hot, from a metre or two.', 'Contacts and cables are clear, from further away.', 'Small parts stay sharp, even from a distance.', 'You see the detail of every terminal.', 'Every screw and wire, even across the hall.'],
    },
    // a real thermal picture from SENSOR (Heiner, 26 Nov 2026): already thermal, so it is only pixelated
    fire: {
      // fire service cameras go up to 384 × 288, so the slider stops there (top = tier index);
      // per step: the fire service cameras with that resolution, from the price list (FB21/FP21 256, FP31/FT31 384)
      tiers: {
        0: { cams: [], ref: null, good: 'No fire service camera works at this low resolution. Shown for comparison.' },
        1: { cams: [], ref: null, good: 'No fire service camera works at this low resolution. Shown for comparison.' },
        2: { cams: ['fb21', 'fp21'], ref: 'fp21', good: 'FB21 for every vehicle, FP21 on your gear: people, hot spots and exits in darkness and smoke.' },
        3: { cams: ['fp31', 'ft31'], ref: 'fp31', good: 'FP31 on your gear, FT31 for the attack team: more detail and more distance in smoke.' },
      },
      thermal: true, top: 3, subject: [0.16, 0.85], src: 'assets/img/field/fire/person-ceiling-fire.jpg', zoom: 'Zoom on the person', cap: 'Thermal picture: a person on the floor, fire under the ceiling.',
      see: ['You see that the ceiling is hot and something warm lies on the floor.', 'You find the fire under the ceiling and a warm shape on the floor.', 'You recognise a person on the floor and where the fire spreads.', 'Head, arms and legs are clear: you see how the person lies.', 'The person and the flames along the ceiling show in detail, from the door.', 'Face and hands are sharp, and you can follow the fire across the ceiling.', 'Every fold of the clothes and every tongue of flame, even from far away.'],
    },
    outdoor: {
      scene: 'outdoor', src: 'assets/img/scene-outdoor.jpg', zoom: 'Zoom on the deer', cap: 'A roe deer at the edge of the forest. Simulated.',
      see: ['You see that something warm is there.', 'You see an animal, not which one.', 'You recognise a deer at a short distance.', 'Head and legs are clear, further out.', 'You tell a roe deer from a fox at range.', 'Details stay sharp at long range.', 'Almost like daylight, but in thermal.'],
    },
  };

  const fmt = (n) => n.toLocaleString('en-US');
  const name = (id) => (prod(id) && prod(id).name) || id.toUpperCase();
  function pixelAt5m(id, resW) {
    const p = prod(id); const v = p && p.variants && p.variants[0];
    const fov = parseFloat((v && v.fov) || (p && p.fov));
    return fov ? (2 * 5000 * Math.tan((fov * Math.PI) / 360)) / resW : null;
  }

  const $ = (s) => root.querySelector(s);
  const canvas = $('[data-res-canvas]'); const zoom = $('[data-res-zoom]'); const range = $('[data-res-range]');
  const out = { value: $('[data-res-value]'), pixels: $('[data-res-pixels]'), good: $('[data-res-good]'), detail: $('[data-res-detail]'), cams: $('[data-res-cams]'), see: $('[data-res-see]') };
  // the slider only offers the resolutions this area's cameras really have
  function setTicks(top) {
    range.max = String(top);
    if (+range.value > top) range.value = String(top);
    $('[data-res-ticks]').innerHTML = TIERS.slice(0, top + 1).map((t) => `<span>${t.w}</span>`).join('');
  }
  setTicks(TIERS.length - 1);

  let area = 'industry';
  try { const c = JSON.parse(localStorage.getItem('hm-choice')) || {}; if (c.area) area = c.area; } catch { /* private mode */ }
  let source = null;
  const cache = {};
  const small = document.createElement('canvas');
  let noise = null; // fixed sensor noise pattern, the same every time

  function sensorNoise(w, h, amount) {
    // real sensors are slightly grainy; fewer, larger pixels show it more
    if (!noise) { noise = new Float32Array(1280 * 1024); for (let i = 0; i < noise.length; i++) noise[i] = Math.random() - 0.5; }
    const c = small.getContext('2d'); const img = c.getImageData(0, 0, w, h); const d = img.data;
    for (let i = 0, n = w * h; i < n; i++) { const k = noise[i] * amount; d[i * 4] += k; d[i * 4 + 1] += k; d[i * 4 + 2] += k; }
    c.putImageData(img, 0, 0);
  }

  // A square of squares: one square = 32 × 32 = 1,024 measuring points, so you see how many more points each step has
  const gridCanvas = $('[data-res-grid]'); const gridN = $('[data-res-grid-n]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gridAnim = 0;
  function drawGrid(t) {
    if (!gridCanvas) return;
    const cols = Math.max(1, Math.round(t.w / 32)); const rows = Math.max(1, Math.round(t.h / 32));
    const total = cols * rows;
    gridN.textContent = fmt(total);
    const g = gridCanvas.getContext('2d'); const S = gridCanvas.width;
    const cell = S / Math.max(cols, rows); const gap = Math.max(1, Math.min(6, cell * 0.12));
    const ox = (S - cols * cell) / 2; const oy = S - rows * cell; // sits on the bottom edge
    const start = performance.now(); const id = ++gridAnim;
    const paint = (now) => {
      if (id !== gridAnim) return;
      const p = reduceMotion ? 1 : Math.min(1, (now - start) / 420);
      g.clearRect(0, 0, S, S);
      g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2; g.strokeRect(1, 1, S - 2, S - 2);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        // cells fill in from the top left corner, like a sensor reading out
        const k = Math.min(1, Math.max(0, p * 1.6 - ((c + r) / (cols + rows)) * 0.6));
        if (k <= 0) continue;
        g.fillStyle = `rgba(255,255,255,${0.88 * k})`;
        const x = ox + c * cell + gap / 2; const y = oy + r * cell + gap / 2; const w = cell - gap;
        g.fillRect(x, y, w, w);
      }
      if (p < 1) requestAnimationFrame(paint);
    };
    requestAnimationFrame(paint);
  }

  function draw(i) {
    const A = AREA[area]; const t = { ...TIERS[i], ...((A.tiers && A.tiers[i]) || {}) };
    out.value.textContent = `${t.w} × ${t.h}`;
    out.pixels.textContent = `${fmt(t.w * t.h)} measuring points`;
    out.good.textContent = t.good;
    out.see.textContent = A.see[i];
    const mm = t.ref ? pixelAt5m(t.ref, t.w) : null;
    out.detail.textContent = mm ? `With the ${name(t.ref)}, one pixel covers ${mm < 10 ? mm.toFixed(1) : Math.round(mm)} mm at 5 m.` : '';
    const cams = t.cams.filter((id) => prod(id));
    out.cams.innerHTML = cams.length ? `Cameras: ${cams.map((id) => `<a href="product.html?id=${id}">${name(id)}</a>`).join(', ')}` : 'No camera in this range.';
    range.setAttribute('aria-valuetext', `${t.w} by ${t.h} pixels`);
    drawGrid(t);
    if (!source) return;
    // squeeze the picture into the camera's pixel grid, then show it without smoothing
    const sw = t.w; const sh = Math.round((t.w * 3) / 4);
    small.width = sw; small.height = sh;
    const sc = small.getContext('2d', { willReadFrequently: true });
    sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = 'high';
    sc.drawImage(source.canvas, source.sx, source.sy, source.sw, source.sh, 0, 0, sw, sh);
    sensorNoise(sw, sh, 9);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(small, 0, 0, canvas.width, canvas.height);
    const [su, sv] = A.subject || SCENES[A.scene].subject;
    const fu = (su * source.W - source.sx) / source.sw; const fv = (sv * source.H - source.sy) / source.sh;
    const zw = sw * 0.14;
    const z = zoom.getContext('2d');
    z.imageSmoothingEnabled = false;
    z.fillStyle = '#060312'; z.fillRect(0, 0, zoom.width, zoom.height);
    z.drawImage(small, fu * sw - zw / 2, fv * sh - zw / 2, zw, zw, 0, 0, zoom.width, zoom.height);
  }

  function load(a) {
    const A = AREA[a];
    if (cache[a]) return cache[a];
    cache[a] = new Promise((res) => {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // in the Shopify theme the pictures come from another address
      img.onload = () => {
        if (A.thermal) {
          const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
          c.getContext('2d').drawImage(img, 0, 0);
          const sw = Math.min(c.width, Math.round((c.height * 4) / 3));
          res({ canvas: c, W: c.width, H: c.height, sx: Math.round((c.width - sw) / 2), sy: 0, sw, sh: c.height });
          return;
        }
        // extra fine detail, so the highest resolutions really show more
        const th = buildThermal(img, { ...SCENES[A.scene], detail: 0.22, soft: 1 }, 1600);
        const sh = th.H; const sw = Math.min(th.W, Math.round((sh * 4) / 3));
        const [su] = SCENES[A.scene].subject;
        const sx = Math.round(Math.min(Math.max(su * th.W - sw * 0.55, 0), th.W - sw));
        res({ canvas: th.canvas, W: th.W, H: th.H, sx, sy: 0, sw, sh });
      };
      img.src = A.src;
    });
    return cache[a];
  }

  let visible = false;
  async function show(a) {
    area = AREA[a] ? a : 'industry';
    const A = AREA[area];
    root.dataset.area = area;
    setTicks(A.top ?? TIERS.length - 1);
    $('[data-res-zoomcap]').textContent = A.zoom;
    $('[data-res-cap]').textContent = A.cap;
    draw(+range.value);
    if (!visible) return;
    root.classList.remove('is-ready');
    const token = area;
    const s = await load(area);
    if (token !== area) return;
    source = s; root.classList.add('is-ready'); draw(+range.value);
  }
  window.HM_RES = { show };
  document.addEventListener('area:shown', (e) => show(e.detail));
  range.addEventListener('input', () => draw(+range.value));

  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect(); visible = true; show(area);
  }, { rootMargin: '300px' });
  io.observe(root);

  // link from the questions to the guide
  document.querySelectorAll('[data-go-res]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('resolution').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
})();
