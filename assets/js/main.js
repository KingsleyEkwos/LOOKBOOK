(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Nav: mobile menu + shadow on scroll */
  const nav = $('.nav');
  if (nav) {
    $('.menu-btn', nav)?.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      $('.menu-btn', nav).setAttribute('aria-expanded', open);
    });
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Calm reveal-on-scroll */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
  $$('.rv, .rv-left, .rv-right, .rv-up, .closing').forEach((el) => io.observe(el));

  /* Hero headline rises in */
  const hero = $('.hero');
  if (hero) requestAnimationFrame(() => setTimeout(() => hero.classList.add('ready'), 150));

  /* Ethan card: tap to show photo on touch screens */
  const wide = $('.mc-wide');
  if (wide) $('.ethan', wide).addEventListener('click', () => wide.classList.toggle('show-ethan'));

  /* ---------- Hero video: muted preview, click opens modal player ---------- */
  const card = $('.hero-video');
  const modal = $('.vmodal');
  if (card && modal) {
    const preview = $('video', card);
    const v = $('video', modal);
    const playBtn = $('.c-play', modal);
    const muteBtn = $('.c-mute', modal);
    const seek = $('.seek', modal);
    const vol = $('.vol', modal);
    const time = $('.time', modal);
    const hints = { l: $('.skip-hint.left', modal), r: $('.skip-hint.right', modal) };
    const ICON = {
      play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
      pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
      on: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
      off: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'
    };
    const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const paint = (r) => r.style.setProperty('--p', `${(r.value - r.min) / (r.max - r.min) * 100}%`);
    const sync = () => {
      playBtn.innerHTML = v.paused ? ICON.play : ICON.pause;
      playBtn.setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
      muteBtn.innerHTML = (v.muted || v.volume === 0) ? ICON.off : ICON.on;
      muteBtn.setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute');
      vol.value = v.muted ? 0 : v.volume; paint(vol);
    };
    let dragging = false;
    const tick = () => {
      if (!dragging && v.duration) { seek.value = (v.currentTime / v.duration) * 1000; paint(seek); }
      time.textContent = `${fmt(v.currentTime)} / ${fmt(v.duration)}`;
    };

    const open = () => {
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      preview.pause();
      v.muted = false; v.volume = Number(vol.value) || 0.8;
      v.play().catch(() => { v.muted = true; v.play(); });
      sync();
      $('.close', modal).focus();
    };
    const close = () => {
      modal.classList.remove('open');
      document.body.style.overflow = '';
      v.pause();
      preview.play().catch(() => {});
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    $('.close', modal).addEventListener('click', close);
    $('.backdrop', modal).addEventListener('click', close);

    const toggle = () => (v.paused ? v.play() : v.pause());
    playBtn.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    muteBtn.addEventListener('click', () => { v.muted = !v.muted; if (!v.muted && v.volume === 0) v.volume = .6; sync(); });
    vol.addEventListener('input', () => { v.volume = Number(vol.value); v.muted = v.volume === 0; sync(); });
    seek.addEventListener('input', () => { dragging = true; paint(seek); if (v.duration) { v.currentTime = seek.value / 1000 * v.duration; tick(); } });
    seek.addEventListener('change', () => { dragging = false; });
    ['play', 'pause', 'volumechange'].forEach((ev) => v.addEventListener(ev, sync));
    ['timeupdate', 'loadedmetadata', 'seeked'].forEach((ev) => v.addEventListener(ev, tick));

    const skip = (d) => {
      if (!v.duration) return;
      v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + d));
      const h = d < 0 ? hints.l : hints.r;
      h.classList.add('show'); clearTimeout(h._t); h._t = setTimeout(() => h.classList.remove('show'), 500);
    };
    $('.c-back', modal).addEventListener('click', () => skip(-10));
    $('.c-fwd', modal).addEventListener('click', () => skip(10));
    v.addEventListener('dblclick', (e) => { const r = v.getBoundingClientRect(); skip(e.clientX - r.left < r.width / 2 ? -10 : 10); });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') { e.preventDefault(); skip(-5); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); skip(5); }
      else if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
      else if (e.key === 'm') { v.muted = !v.muted; }
    });
    paint(vol); sync();
  }

  /* ---------- Forms: friendly demo submit ---------- */
  const toast = $('.toast');
  $$('form[data-demo]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!toast) return;
    toast.textContent = f.dataset.demo;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3200);
    f.reset();
    $$('.upl', f).forEach((u) => { u.classList.remove('has'); $('img', u)?.remove(); });
  }));
  $$('.upl input').forEach((inp) => inp.addEventListener('change', () => {
    const u = inp.closest('.upl'); const file = inp.files[0];
    $('img', u)?.remove();
    if (!file) { u.classList.remove('has'); return; }
    const img = new Image(); img.alt = ''; img.src = URL.createObjectURL(file);
    u.prepend(img); u.classList.add('has');
  }));

  /* ---------- Model profile: tabs + slider ---------- */
  const prof = $('.profile');
  if (prof) {
    const views = $$('.pview', prof);
    const tabs = $$('[data-view]', prof);
    const show = (name) => {
      views.forEach((v) => v.classList.toggle('on', v.dataset.name === name));
      tabs.forEach((t) => t.classList.toggle('on', t.dataset.view === name));
      history.replaceState(null, '', `#${name}`);
    };
    tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.view)));

    const slides = $$('.track img', prof);
    const track = $('.track', prof);
    const dots = $$('.dots i', prof);
    const prev = $('.arrow.prev', prof), next = $('.arrow.next', prof);
    let i = 0;
    const go = (n) => {
      i = Math.max(0, Math.min(slides.length - 1, n));
      track.style.transform = `translateX(calc(${-i} * (100% + 18px)))`;
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      prev.disabled = i === 0; next.disabled = i === slides.length - 1;
    };
    prev.addEventListener('click', () => go(i - 1));
    next.addEventListener('click', () => go(i + 1));
    let x0 = null;
    const st = $('.slides', prof);
    st.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    st.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
    document.addEventListener('keydown', (e) => {
      if (!$('.pview.on[data-name="portfolio"]', prof)) return;
      if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1);
    });
    $$('.gallery button', prof).forEach((b, k) => b.addEventListener('click', () => { go(k); show('portfolio'); }));
    go(0);
    const start = location.hash.slice(1);
    show(['portfolio', 'gallery', 'social'].includes(start) ? start : 'portfolio');
  }
})();
