/* Общо поведение за трите концепции: галерия, lightbox, контакти, меню, музика. Без библиотеки. */
(() => {
  const ROOT = document.documentElement.dataset.root || '../../';
  const SHARED = document.documentElement.dataset.shared || '../shared/';
  const P = (window.MK_PHOTOS || []).map(([name, w, h, tw], i) => ({ i, name, w, h, tw }));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  const src = {
    t400: p => `${SHARED}img/t400/${p.name}.webp`,
    thumb: p => `${ROOT}images/portraits-2026/thumbs/${p.name}.webp`,
    l1400: p => `${SHARED}img/l1400/${p.name}.webp`,
    full: p => `${ROOT}images/portraits-2026/full/${p.name}.webp`,
  };
  const thumbSrcset = p => `${src.t400(p)} 400w, ${src.thumb(p)} ${p.tw}w`;
  const fullSrcset = p => `${src.l1400(p)} 1400w, ${src.full(p)} ${p.w}w`;

  const img = (p, sizes, eager) => {
    const el = document.createElement('img');
    el.src = src.t400(p);
    el.srcset = thumbSrcset(p);
    el.sizes = sizes || '(max-width: 700px) 50vw, 33vw';
    el.width = 400; el.height = Math.round(400 * p.h / p.w);
    el.alt = `Портрет — кадър ${String(p.i + 1).padStart(3, '0')}`;
    el.decoding = 'async';
    el.loading = eager ? 'eager' : 'lazy';
    return el;
  };
  window.MK = { photos: P, src, img, thumbSrcset, fullSrcset };

  /* ---------- Lightbox ---------- */
  const lb = document.createElement('dialog');
  lb.className = 'mk-lightbox';
  lb.setAttribute('aria-label', 'Преглед на снимка');
  lb.innerHTML = `
    <div class="mk-lb-top"><span class="mk-lb-count" aria-live="polite"></span>
      <div><button type="button" class="mk-lb-share">Сподели</button><button type="button" class="mk-lb-close" aria-label="Затвори">✕</button></div></div>
    <button type="button" class="mk-lb-nav prev" aria-label="Предишна снимка">‹</button>
    <img class="mk-lb-img" alt="" sizes="100vw">
    <button type="button" class="mk-lb-nav next" aria-label="Следваща снимка">›</button>
    <p class="mk-lb-status" aria-live="polite"></p>`;
  document.body.append(lb);
  const lbImg = $('.mk-lb-img', lb), lbCount = $('.mk-lb-count', lb), lbStatus = $('.mk-lb-status', lb);
  let cur = 0;
  const show = i => {
    cur = (i + P.length) % P.length;
    const p = P[cur];
    lbImg.removeAttribute('src');
    lbImg.srcset = fullSrcset(p);
    lbImg.src = src.l1400(p);
    lbImg.alt = `Портрет — кадър ${String(p.i + 1).padStart(3, '0')}`;
    lbCount.textContent = `${cur + 1} / ${P.length}`;
    lbStatus.textContent = '';
    // предварително зареждане на съседните
    [cur + 1, cur - 1].forEach(j => { const q = P[(j + P.length) % P.length]; const im = new Image(); im.sizes = '100vw'; im.srcset = fullSrcset(q); });
  };
  const open = i => { show(i); if (!lb.open) lb.showModal(); };
  $('.mk-lb-close', lb).onclick = () => lb.close();
  $('.mk-lb-nav.prev', lb).onclick = () => show(cur - 1);
  $('.mk-lb-nav.next', lb).onclick = () => show(cur + 1);
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let tx = null;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 45) show(cur + (dx < 0 ? 1 : -1)); tx = null; });
  $('.mk-lb-share', lb).onclick = async () => {
    const url = new URL(location.href); url.searchParams.set('photo', P[cur].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')); url.hash = 'portfolio';
    try {
      if (navigator.share) { await navigator.share({ title: 'Kuzmanov Photography', url: url.toString() }); return; }
      await navigator.clipboard.writeText(url.toString()); lbStatus.textContent = 'Линкът е копиран.';
    } catch { lbStatus.textContent = url.toString(); }
  };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-photo]');
    if (t) { e.preventDefault(); open(+t.dataset.photo); }
  });
  // съвместимост с вече споделени линкове ?photo=...
  const deep = new URLSearchParams(location.search).get('photo');
  if (deep) { const k = P.findIndex(p => p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === deep); if (k >= 0) addEventListener('load', () => open(k)); }

  /* ---------- Галерии ---------- */
  $$('[data-gallery]').forEach(g => {
    const list = g.dataset.pick ? g.dataset.pick.split(',').map(Number) : P.map(p => p.i);
    const step = +g.dataset.step || 12;
    let shown = 0;
    const more = g.dataset.more ? $(g.dataset.more) : null;
    const count = g.dataset.count ? $(g.dataset.count) : null;
    const render = n => {
      const frag = document.createDocumentFragment();
      list.slice(shown, shown + n).forEach((idx, k) => {
        const p = P[idx];
        const a = document.createElement('a');
        a.href = src.full(p); a.className = 'mk-shot'; a.dataset.photo = idx;
        a.style.setProperty('--ar', `${p.w}/${p.h}`);
        a.append(img(p, g.dataset.sizes, shown === 0 && k < 4));
        frag.append(a);
      });
      g.append(frag);
      shown = Math.min(list.length, shown + n);
      if (more) more.hidden = shown >= list.length;
      if (count) count.textContent = `Показани ${shown} от ${list.length}`;
    };
    render(+g.dataset.limit || list.length);
    if (more) more.addEventListener('click', () => render(step));
  });

  /* ---------- Диалози (контакти, сертификат) ---------- */
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); const d = document.getElementById(o.dataset.open); d && d.showModal(); return; }
    const c = e.target.closest('[data-close]');
    if (c) { c.closest('dialog').close(); return; }
    if (e.target.tagName === 'DIALOG' && !e.target.classList.contains('mk-lightbox')) e.target.close();
  });

  /* ---------- Меню ---------- */
  const menuBtn = $('[data-menu]');
  if (menuBtn) {
    const nav = $('[data-nav]');
    menuBtn.addEventListener('click', () => { const on = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', on); document.body.classList.toggle('menu-open', on); });
    $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); document.body.classList.remove('menu-open'); }));
  }

  /* ---------- Плавно появяване ---------- */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  }

  /* ---------- Музика: зарежда се чак при първо действие (не тежи на първото зареждане) ---------- */
  const mBtn = $('[data-music]');
  if (mBtn) {
    let audio = null;
    const label = $('[data-music-label]', mBtn);
    const sync = () => { const on = audio && !audio.paused; mBtn.setAttribute('aria-pressed', on); mBtn.classList.toggle('playing', !!on); if (label) label.textContent = on ? 'Спри музика' : 'Пусни музика'; };
    const get = () => { if (!audio) { audio = new Audio(`${ROOT}audio/inspiring-cinematic-ambient.mp3`); audio.loop = true; audio.volume = .2; audio.addEventListener('play', sync); audio.addEventListener('pause', sync); } return audio; };
    const auto = e => { if (e.target.closest('[data-music]')) return; if (e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; stopAuto(); get().play().catch(() => {}); };
    const stopAuto = () => { document.removeEventListener('click', auto); document.removeEventListener('keydown', auto); };
    document.addEventListener('click', auto); document.addEventListener('keydown', auto);
    mBtn.addEventListener('click', () => { stopAuto(); const a = get(); a.paused ? a.play().catch(() => {}) : a.pause(); });
    sync();
  }

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* хедър, който се сгъстява при скрол */
  const head = $('[data-head]');
  if (head) { const f = () => head.classList.toggle('scrolled', scrollY > 40); addEventListener('scroll', f, { passive: true }); f(); }
})();
