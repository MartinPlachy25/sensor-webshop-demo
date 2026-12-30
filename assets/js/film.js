/* HIKMICRO brand film on About us.
   Nothing loads until the visitor presses play (61 MB, so no autoplay and no
   download on phones). Play starts from the beginning with sound; the chapters
   jump to a scene; the film pauses when it scrolls out of view. On scroll the
   frame opens from a card to the full width (not with reduced motion). */
(() => {
  const root = document.querySelector('[data-film]');
  if (!root) return;
  const video = root.querySelector('[data-film-video]');
  const source = video.querySelector('source');
  const playBtn = root.querySelector('[data-film-play]');
  const soundBtn = root.querySelector('[data-film-sound]');
  const soundLabel = root.querySelector('[data-film-sound-label]');
  const fullBtn = root.querySelector('[data-film-full]');
  const progress = root.querySelector('[data-film-progress]');
  const chapters = [...root.querySelectorAll('[data-film-jump]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (s) => (window.HM_T ? window.HM_T(s) : s);

  const load = () => {
    if (source.src) return;
    source.src = source.dataset.src;
    video.load();
  };

  const setSound = (on) => {
    video.muted = !on;
    soundBtn.setAttribute('aria-pressed', String(on));
    root.classList.toggle('is-sound', on);
    soundLabel.textContent = on ? T('Sound on') : T('Sound off');
  };

  // start (or jump) with sound; the first press comes from the visitor, so sound is allowed
  const start = (t = null) => {
    load();
    root.classList.add('is-started');
    setSound(true);
    const go = () => { if (t !== null) video.currentTime = t; video.play().catch(() => {}); };
    if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
  };

  playBtn.addEventListener('click', () => start(video.currentTime > 0 && !video.ended ? null : 0));
  soundBtn.addEventListener('click', () => setSound(video.muted));
  video.addEventListener('click', () => {
    if (!root.classList.contains('is-started')) return start(0);
    if (video.paused) video.play().catch(() => {}); else video.pause();
  });
  video.addEventListener('play', () => root.classList.add('is-playing'));
  video.addEventListener('pause', () => root.classList.remove('is-playing'));
  video.addEventListener('ended', () => { root.classList.remove('is-started'); video.currentTime = 0; video.load(); });

  fullBtn.addEventListener('click', () => {
    start();
    (video.requestFullscreen || video.webkitEnterFullscreen || (() => {})).call(video);
  });
  chapters.forEach((b) => b.addEventListener('click', () => start(Number(b.dataset.filmJump))));

  // pause when it leaves the screen, so sound never plays from somewhere unseen
  new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) video.pause(); }), { threshold: 0.2 }).observe(video);

  // progress line and the chapter that is playing
  const starts = chapters.map((b) => Number(b.dataset.filmJump)).sort((a, b) => a - b);
  video.addEventListener('timeupdate', () => {
    if (!video.duration) return;
    progress.style.transform = `scaleX(${video.currentTime / video.duration})`;
    const cur = starts.filter((s) => s <= video.currentTime).pop();
    chapters.forEach((b) => b.classList.toggle('is-on', Number(b.dataset.filmJump) === cur));
  });

  document.addEventListener('lang:change', () => setSound(!video.muted));

  // the frame opens up as it scrolls in
  if (!reduce && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.fromTo(root.querySelector('.film-frame'),
      { clipPath: 'inset(6% 9% 6% 9% round 28px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 18px)', ease: 'none',
        scrollTrigger: { trigger: root.querySelector('[data-film-stage]'), start: 'top 95%', end: 'top 25%', scrub: true } });
    gsap.from(root.querySelectorAll('.film-kicker, .film-title, .film-lead'), {
      y: 30, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.08,
      scrollTrigger: { trigger: root, start: 'top 80%' },
    });
  }
})();
