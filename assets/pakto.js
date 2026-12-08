/* PAKTO v2 – správanie webu. Bez knižníc, bez cookies, bez sledovania. */
(() => {
'use strict';
const D = document, H = D.documentElement, B = D.body;
const KONTAKT = { email: 'info@pakto.sk', whatsapp: '421915288561' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const BUNDLE = H.dataset.bundle === '1';
const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
const eur = n => Math.round(n).toLocaleString('sk-SK') + ' €';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
H.classList.remove('no-js'); H.classList.add('js');

/* ---------- opona (dve polovice) ---------- */
const curtain = $('.curtain');
const setReady = () => { B.classList.remove('ready'); void B.offsetWidth; B.classList.add('ready'); };
function openCurtain(delay) {
  if (!curtain || reduce) { if (curtain) curtain.classList.add('off'); setReady(); return; }
  curtain.classList.remove('boot');
  setTimeout(() => { curtain.classList.remove('closed'); setTimeout(setReady, 280); }, delay);
}
function closeCurtain(cb) {
  if (!curtain || reduce) { cb(); return; }
  curtain.classList.remove('off'); curtain.classList.add('closed');
  setTimeout(cb, 780);
}
if (curtain) {
  const first = !store.get('pakto-seen'); store.set('pakto-seen', '1');
  if (first && !reduce) {
    const cs = $$('.count', curtain); let t0 = performance.now();
    const tick = now => { const p = clamp((now - t0) / 1000); const v = String(Math.round(p * 100)).padStart(3, '0'); cs.forEach(c => c.textContent = v); if (p < 1) requestAnimationFrame(tick); else openCurtain(120); };
    requestAnimationFrame(tick);
  } else { $$('.count', curtain).forEach(c => c.textContent = ''); openCurtain(60); }
} else setReady();
addEventListener('pageshow', e => { if (e.persisted && curtain) { curtain.classList.remove('closed'); setReady(); } });

/* ---------- farba divízie (logo, podsvietenie, pätička) ---------- */
const THEMES = ['p-home', 'p-electric', 'p-digital', 'p-build'];
const PAGE_THEME = { 'index.html': 'p-home', 'electric.html': 'p-electric', 'digital.html': 'p-digital', 'build.html': 'p-build' };
function setTheme(cls) { if (!cls) return; THEMES.forEach(t => B.classList.toggle(t, t === cls)); }

/* ---------- kontakt v náhľade (telefón / e-mail) ---------- */
function contactBox(a) {
  const href = a.getAttribute('href'), tel = href.startsWith('tel:'), val = href.replace(/^(tel:|mailto:)/, '');
  const nice = tel ? val.replace(/^\+421(\d{3})(\d{3})(\d{3})$/, '+421 $1 $2 $3') : val;
  const who = (a.textContent || '').replace(/\+?[\d\s]{9,}/, '').trim();
  const old = $('.pk-modal'); if (old) old.parentNode.removeChild(old);
  const m = D.createElement('div'); m.className = 'pk-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="pk-card"><span class="mono">${tel ? 'Zavolajte' : 'Napíšte'}${who && who !== nice ? ' · ' + who : ''}</span><b class="pk-val"></b><div class="pk-btns"><a class="btn btn-acc" href="${href}">${tel ? 'Zavolať' : 'Otvoriť e-mail'}</a><button class="btn btn-line pk-copy" type="button">Kopírovať</button></div><small>Toto je náhľad návrhu – ak sa ${tel ? 'hovor' : 'e-mail'} neotvorí sám, skopírujte si ${tel ? 'číslo' : 'adresu'}. Na webe pakto.sk to funguje jedným klikom.</small><button class="pk-x" type="button" aria-label="Zavrieť">×</button></div>`;
  $('.pk-val', m).textContent = nice;
  const close = () => { if (m.parentNode) m.parentNode.removeChild(m); };
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('.pk-x')) close(); });
  const sel = () => getSelection().selectAllChildren($('.pk-val', m));
  $('.pk-copy', m).addEventListener('click', e => { const b = e.currentTarget; try { navigator.clipboard.writeText(nice).then(() => { b.textContent = 'Skopírované ✓'; }, sel); } catch (err) { sel(); } });
  D.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); D.removeEventListener('keydown', esc); } });
  B.appendChild(m); $('.pk-copy', m).focus();
}

/* ---------- prechody medzi stránkami ---------- */
D.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const href = a.getAttribute('href');
  if (BUNDLE && /^(tel:|mailto:)/.test(href)) { e.preventDefault(); B.classList.remove('nav-open'); contactBox(a); return; }
  if (BUNDLE) { bundleClick(e, a, href); return; }
  if (/^[a-z0-9-]+\.html(#.*)?$/i.test(href) && !href.startsWith(location.pathname.split('/').pop() + '#')) {
    e.preventDefault(); B.classList.remove('nav-open');
    setTheme(PAGE_THEME[href.split('#')[0]]);
    closeCurtain(() => { location.href = href; });
  } else if (href.startsWith('#')) B.classList.remove('nav-open');
});

/* ---------- režim „jedna stránka“ (zdieľaný náhľad) ---------- */
const views = $$('.view');
function showView(name, anchor, animate) {
  const v = views.find(x => x.dataset.view === name) || views[0];
  setTheme(THEMES.find(t => v.classList.contains(t)));
  const go = () => {
    views.forEach(x => x.hidden = x !== v);
    $$('.nav ul a').forEach(l => l.toggleAttribute('aria-current', l.getAttribute('href') === '#' + v.dataset.view && !l.dataset.scroll));
    const t = anchor && D.getElementById(v.dataset.view + '-' + anchor);
    if (t) setTimeout(() => t.scrollIntoView({ behavior: 'auto' }), 30); else scrollTo(0, 0);
    dispatchEvent(new Event('scroll'));
  };
  if (animate) closeCurtain(() => { go(); openCurtain(80); }); else go();
}
function bundleClick(e, a, href) {
  if (!href.startsWith('#')) return;
  e.preventDefault(); B.classList.remove('nav-open');
  const sc = a.dataset.scroll;
  if (href === '#') { const cur = views.find(x => !x.hidden); const t = cur && D.getElementById(cur.dataset.view + '-' + sc); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return; }
  const name = href.slice(1), cur = views.find(x => !x.hidden);
  if (cur && cur.dataset.view === name) { const t = sc && D.getElementById(name + '-' + sc); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); else scrollTo({ top: 0, behavior: 'smooth' }); return; }
  try { history.pushState(null, '', href); } catch (err) {}
  showView(name, sc, true);
}
if (BUNDLE && views.length) {
  showView(location.hash.slice(1), null, false);
  addEventListener('popstate', () => showView(location.hash.slice(1), null, true));
}

/* ---------- kurzor + magnet ---------- */
if (fine && !reduce) {
  const c = $('.cursor'), d = $('.cursor-dot');
  if (c && d) {
    B.classList.add('has-cursor');
    let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; d.style.transform = `translate3d(${mx}px,${my}px,0)`; }, { passive: true });
    const loop = () => { cx += (mx - cx) * .18; cy += (my - cy) * .18; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop); }; loop();
    D.addEventListener('pointerover', e => { const t = e.target.closest('a,button,label,[data-cursor],summary,select'); c.classList.toggle('hover', !!t); c.textContent = t && t.dataset.cursor || ''; });
    D.addEventListener('pointerleave', () => c.classList.remove('hover'));
  }
  $$('.magnetic').forEach(m => {
    m.addEventListener('pointermove', e => { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
    m.addEventListener('pointerleave', () => { m.style.transform = ''; });
  });
}

/* ---------- hlavička, progress, mobilné menu ---------- */
const nav = $('.nav'), prog = $('.progress'), callbar = $('.callbar');
let lastY = 0;
function onScroll() {
  const y = scrollY, max = D.documentElement.scrollHeight - innerHeight;
  if (nav) { nav.classList.toggle('solid', y > 30); nav.classList.toggle('hide', y > 500 && y > lastY && !B.classList.contains('nav-open')); }
  if (prog) prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  if (callbar) callbar.classList.toggle('show', y > 500);
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const mb = $('.menu-btn');
if (mb) mb.addEventListener('click', () => { const o = B.classList.toggle('nav-open'); mb.setAttribute('aria-expanded', String(o)); });
addEventListener('keydown', e => { if (e.key === 'Escape') { B.classList.remove('nav-open'); mb && mb.setAttribute('aria-expanded', 'false'); } });

/* ---------- odkrývanie pri scrolle ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); if (e.target._in) e.target._in(); } }), { threshold: .14, rootMargin: '0px 0px -40px 0px' });
$$('.rv,.ring-c,[data-count]').forEach(el => io.observe(el));
const onVisible = (el, cb) => { const o = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { rootMargin: '100px' }); o.observe(el); };

/* svetlo za kurzorom */
$$('.tile,.pn').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));

/* ---------- živý čas a stav ---------- */
function nowSK() {
  const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Bratislava', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).forEach(x => p[x.type] = x.value);
  return { day: p.weekday, h: +p.hour, m: p.minute, txt: `${p.hour}:${p.minute}` };
}
function tickClock() {
  const n = nowSK(), work = !['Sat', 'Sun'].includes(n.day) && n.h >= 7 && n.h < 18;
  $$('[data-clock]').forEach(el => el.textContent = 'Slovensko ' + n.txt);
  $$('[data-status]').forEach(el => { el.classList.toggle('off', !work); el.textContent = work ? 'Práve pracujeme · ozveme sa dnes' : 'Mimo pracovného času · ozveme sa ráno'; });
}
tickClock(); setInterval(tickClock, 20000);

/* ---------- počítadlá ---------- */
$$('[data-count]').forEach(el => {
  const to = +el.dataset.count; if (reduce) return;
  el.textContent = '0';
  el._in = () => { const t0 = performance.now(); const f = n => { const p = clamp((n - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
});

/* ---------- text slovo po slove ---------- */
$$('.statement p').forEach(st => {
  const hl = (st.dataset.hl || '').split('|'), items = [];
  [...st.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = D.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(w => {
        if (!w) return; if (/^\s+$/.test(w)) { frag.appendChild(D.createTextNode(w)); return; }
        const s = D.createElement('span'); s.className = 'w' + (hl.includes(w.replace(/[.,]/g, '')) ? ' hl' : ''); s.textContent = w; frag.appendChild(s); items.push(s);
      });
      st.replaceChild(frag, n);
    } else if (n.classList && n.classList.contains('chip')) items.push(n);
  });
  const upd = () => { const r = st.getBoundingClientRect(); const p = reduce ? 1 : clamp((innerHeight * .8 - r.top) / (r.height + innerHeight * .3)); const k = Math.round(p * items.length); items.forEach((s, i) => s.classList.toggle('on', i < k)); };
  addEventListener('scroll', upd, { passive: true }); upd();
});

/* ---------- pripnuté sekcie (postup, skladanie webu, kábel) ---------- */
const progressOf = sec => { const r = sec.getBoundingClientRect(); const tot = sec.offsetHeight - innerHeight; return tot > 0 ? clamp(-r.top / tot) : 0; };
$$('.hs').forEach(sec => {
  const tr = $('.hs-track', sec), bar = $('.hs-bar i', sec);
  const upd = () => { if (innerWidth <= 860 || sec.offsetParent === null) return; const p = progressOf(sec); tr.style.transform = `translate3d(${-p * Math.max(0, tr.scrollWidth - innerWidth + 40)}px,0,0)`; if (bar) bar.style.transform = `scaleX(${p})`; };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
});
$$('.asm').forEach(sec => {
  const lis = $$('.asm-steps li', sec), ms = $$('.m', sec);
  const upd = () => { if (innerWidth <= 1060) { lis.forEach(l => l.classList.add('on')); ms.forEach(m => m.classList.add('on')); return; } const p = progressOf(sec); const i = Math.min(lis.length - 1, Math.floor(p * lis.length * 1.08)); lis.forEach((l, k) => l.classList.toggle('on', k === i)); ms.forEach(m => m.classList.toggle('on', +m.dataset.s <= i)); };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
});
$$('.cable').forEach(sec => {
  const ln = $('line.on', sec), nodes = $$('.node', sec);
  const upd = () => { const r = sec.getBoundingClientRect(); const p = clamp((innerHeight * .6 - r.top) / r.height); if (ln) ln.setAttribute('y2', (p * 100).toFixed(1) + '%'); nodes.forEach(n => n.classList.toggle('on', n.getBoundingClientRect().top < innerHeight * .6)); };
  addEventListener('scroll', upd, { passive: true }); upd();
});

/* ---------- častice loga na úvode ---------- */
$$('canvas[data-particles]').forEach(cv => {
  const ctx = cv.getContext('2d'), host = cv.closest('section') || cv;
  const A = new Path2D('M8,8 H74 V32 H32 V74 H8 Z'), Bp = new Path2D('M92,92 H26 V68 H68 V26 H92 Z');
  const probe = D.createElement('canvas').getContext('2d');
  let W = 0, Hh = 0, pts = [], gap = 8, run = false, mouse = { x: -1e4, y: -1e4 }, t = 0;
  function build() {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect(); if (!r.width) return;
    W = r.width; Hh = r.height; cv.width = W * dpr; cv.height = Hh * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mob = W < 860, S = mob ? Math.min(W * .62, 320) : Math.min(Hh * .55, W * .33), cx = mob ? W / 2 : W * .76, cy = mob ? Hh * .27 : Hh * .42;
    gap = Math.max(mob ? 7 : 6, Math.round(S / 56)); const st = gap * 100 / S; pts = [];
    for (let gy = st / 2; gy < 100; gy += st) for (let gx = st / 2; gx < 100; gx += st) {
      const a = probe.isPointInPath(A, gx, gy), b = !a && probe.isPointInPath(Bp, gx, gy); if (!a && !b) continue;
      const tx = cx - S / 2 + gx * S / 100, ty = cy - S / 2 + gy * S / 100;
      pts.push({ tx, ty, x: reduce ? tx : (a ? -Math.random() * W * .4 : W + Math.random() * W * .4), y: reduce ? ty : ty + (Math.random() - .5) * Hh * .6, vx: 0, vy: 0, c: a ? 0 : 1, ph: Math.random() * 6.28 });
    }
    draw();
  }
  function draw() {
    ctx.clearRect(0, 0, W, Hh); const s = gap * .62;
    ctx.fillStyle = 'rgba(245,243,238,.92)'; for (const p of pts) if (!p.c) ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    { const lg = ctx.createLinearGradient(0, 0, W, Hh); lg.addColorStop(0, '#9E0A12'); lg.addColorStop(.5, '#E10600'); lg.addColorStop(1, '#FF7A1A'); ctx.fillStyle = lg; } for (const p of pts) if (p.c) ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
  }
  function step() {
    if (!run) return; t += .016; const R = 110, R2 = R * R;
    for (const p of pts) {
      const tx = p.tx + Math.sin(t * 1.2 + p.ph) * .9, ty = p.ty + Math.cos(t + p.ph) * .9;
      p.vx += (tx - p.x) * .045; p.vy += (ty - p.y) * .045;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < R2) { const d = Math.sqrt(d2) || 1, f = (1 - d2 / R2) * 7; p.vx += dx / d * f; p.vy += dy / d * f; }
      p.vx *= .82; p.vy *= .82; p.x += p.vx; p.y += p.vy;
    }
    draw(); requestAnimationFrame(step);
  }
  host.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  cv.addEventListener('click', () => { for (const p of pts) { p.vx += (Math.random() - .5) * 60; p.vy += (Math.random() - .5) * 60; } });
  new ResizeObserver(build).observe(cv);
  if (!reduce) onVisible(cv, v => { if (v && !run) { run = true; requestAnimationFrame(step); } else if (!v) run = false; });
});

/* ---------- bodková mriežka (Digital) ---------- */
$$('canvas[data-dots]').forEach(cv => {
  const ctx = cv.getContext('2d'), host = cv.closest('section'); let W, Hh, run = false, mx = -1e4, my = -1e4, t = 0;
  const size = () => { const dpr = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect(); W = r.width; Hh = r.height; cv.width = W * dpr; cv.height = Hh * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); frame(); };
  function frame() {
    if (!W) return; ctx.clearRect(0, 0, W, Hh); const g = 26;
    for (let y = g / 2; y < Hh; y += g) for (let x = g / 2; x < W; x += g) {
      const d = Math.hypot(x - mx, y - my), k = Math.max(0, 1 - d / 200), w = .13 + .08 * Math.sin(t + x * .012 + y * .018);
      const a = Math.min(1, w + k * .9), s = 1.4 + k * 2.6;
      ctx.fillStyle = k > .15 ? `rgba(143,211,255,${a})` : `rgba(245,243,238,${a})`; ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }
  const loop = () => { if (!run) return; t += .03; frame(); requestAnimationFrame(loop); };
  host.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
  host.addEventListener('pointerleave', () => { mx = my = -1e4; });
  new ResizeObserver(size).observe(cv);
  if (!reduce) onVisible(cv, v => { if (v && !run) { run = true; loop(); } else if (!v) run = false; });
});

/* ---------- písací stroj ---------- */
$$('[data-rotate]').forEach(el => {
  const words = el.dataset.rotate.split('|'); if (reduce) { el.textContent = words[0]; return; }
  let i = 0, j = words[0].length, del = true;
  const f = () => { const w = words[i]; if (del) { j--; if (j <= 0) { del = false; i = (i + 1) % words.length; } } else { j++; if (j >= words[i].length) { del = true; el.textContent = words[i]; return setTimeout(f, 2200); } } el.textContent = words[i].slice(0, Math.max(0, j)); setTimeout(f, del ? 45 : 85); };
  setTimeout(f, 2600);
});

/* ---------- vypínač (Electric) ---------- */
$$('.switch').forEach(sw => {
  const room = sw.closest('.p-electric') || B; let touched = false;
  const set = on => { sw.setAttribute('aria-pressed', String(on)); room.classList.toggle('dark-room', !on); room.classList.toggle('lit', on); };
  set(false);
  sw.addEventListener('click', () => { touched = true; set(sw.getAttribute('aria-pressed') !== 'true'); });
  setTimeout(() => { if (!touched) set(true); }, reduce ? 0 : 3400);
});

/* ---------- záložky / ističe ---------- */
$$('[role="tablist"]').forEach(tl => {
  const tabs = $$('[role="tab"]', tl);
  tabs.forEach(b => b.addEventListener('click', () => {
    tabs.forEach(x => { x.setAttribute('aria-selected', 'false'); const p = D.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = true; });
    b.setAttribute('aria-selected', 'true'); const p = D.getElementById(b.getAttribute('aria-controls')); if (p) p.hidden = false;
    if (p && tl.classList.contains('breakers') && matchMedia('(max-width:1060px)').matches) p.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }));
  if (tl.classList.contains('breakers')) tabs.forEach(b => {
    const p = D.getElementById(b.getAttribute('aria-controls')), inn = p && $('.in', p); if (!inn) return;
    const bk = D.createElement('button'); bk.type = 'button'; bk.className = 'btn btn-line bk-back'; bk.textContent = '↑ Späť na ističe';
    bk.addEventListener('click', () => tl.closest('.panel-box').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
    inn.appendChild(bk);
  });
});

/* ---------- obhliadka – kalkulačka ---------- */
$$('[data-calc]').forEach(sel => {
  const box = sel.closest('.calc'), out = $('.price', box), sub = $('.sub', box);
  const upd = () => {
    const o = sel.selectedOptions[0], km = +sel.value, kraj = o.dataset.kraj === 'ZA';
    if (kraj) { out.textContent = '0 €'; sub.textContent = 'Obhliadka aj cenová ponuka zadarmo – ste v našom kraji.'; }
    else { const c = Math.round(km * 2 * .4); out.textContent = c + ' €'; sub.textContent = `Len doprava: ${km} km × 2 × 0,40 €. Ak si zákazku objednáte, odpočítame ju z ceny.`; }
  };
  sel.addEventListener('change', upd); upd();
});

/* ---------- ťahanie galérie ---------- */
$$('.rail').forEach(r => {
  let down = false, sx = 0, sl = 0, moved = false;
  r.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = r.scrollLeft; r.classList.add('drag'); });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; r.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { down = false; r.classList.remove('drag'); });
  r.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
});

/* ---------- skóre (Digital) ---------- */
$$('.ring-c').forEach(rc => { const v = $('.v', rc); rc._in = () => { if (reduce) { v.textContent = '100'; return; } const t0 = performance.now(); const f = n => { const p = clamp((n - t0) / 1800); v.textContent = Math.round(100 * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }; });

/* ---------- skladačka webu (Digital) ---------- */
$$('form.cfg-in:not(.ecalc):not(.plan):not(.ledcalc)').forEach(f => {
  const box = f.closest('.cfg'), sum = $('.sum', box), mo = $('.mo', box), list = $('ul', box), btn = $('[data-send-cfg]', box);
  let text = '';
  const upd = () => {
    let one = 0, mon = 0; const lines = [];
    $$('input:checked', f).forEach(i => { const p = +i.dataset.price, n = i.dataset.name; if (i.dataset.monthly) { mon += p; lines.push([n, eur(p) + '/mes.']); } else { one += p; lines.push([n, eur(p)]); } });
    sum.textContent = 'od ' + eur(one); mo.textContent = mon ? '+ ' + eur(mon) + ' mesačne' : 'bez mesačných poplatkov';
    list.replaceChildren(...lines.map(([a, b]) => { const li = D.createElement('li'); const x = D.createElement('span'); x.textContent = a; const y = D.createElement('span'); y.textContent = b; li.append(x, y); return li; }));
    text = 'Skladačka webu z pakto.sk:\n' + lines.map(([a, b]) => `- ${a}: ${b}`).join('\n') + `\nSpolu jednorazovo od ${eur(one)}` + (mon ? `, mesačne ${eur(mon)}` : '');
  };
  f.addEventListener('change', upd); upd();
  if (btn) btn.addEventListener('click', () => {
    const scope = box.closest('.view') || D, form = $('form.form', scope); if (!form) return;
    const ta = $('textarea', form); ta.value = text + '\n\nO firme: '; const chip = $('input[value="Web / e-shop"]', form); if (chip) chip.checked = true;
    form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); setTimeout(() => ta.focus({ preventScroll: true }), 700);
  });
});

/* ---------- výkres domu (Build) ---------- */
$$('.bp-house .d').forEach(p => { try { p.style.setProperty('--len', Math.ceil(p.getTotalLength())); } catch (e) {} });

/* ---------- formulár dopytu ---------- */
$$('form.form').forEach(f => {
  const err = $('.err', f);
  const build = () => {
    if ($('[name=web]', f).value) return null;
    const d = new FormData(f), meno = String(d.get('meno') || '').trim().slice(0, 80), tel = String(d.get('tel') || '').trim().slice(0, 30), sprava = String(d.get('sprava') || '').trim().slice(0, 2000), sl = d.getAll('sluzba').join(', ');
    err.classList.remove('ok');
    if (!meno || !sprava) { err.textContent = 'Napíšte prosím meno a pár slov o tom, čo potrebujete.'; return null; }
    if (!d.get('suhlas')) { err.textContent = 'Potvrďte prosím súhlas so spracovaním údajov.'; return null; }
    err.textContent = ''; return { sl, t: `Dobrý deň, Pakto,\n\nmám záujem o: ${sl || 'neuvedené'}\n\n${sprava}\n\n${meno}${tel ? '\nTel.: ' + tel : ''}` };
  };
  const preview = m => { err.classList.add('ok'); err.textContent = m; };
  f.addEventListener('submit', e => { e.preventDefault(); const r = build(); if (!r) return; if (BUNDLE) return preview('Toto je náhľad návrhu – na hotovom webe sa tu otvorí e-mail s pripravenou správou.'); location.href = `mailto:${KONTAKT.email}?subject=${encodeURIComponent('Dopyt z webu – ' + (r.sl || 'Pakto'))}&body=${encodeURIComponent(r.t)}`; });
  const wa = $('[data-wa]', f);
  if (wa) wa.addEventListener('click', () => { const r = build(); if (!r) return; if (BUNDLE) return preview('Toto je náhľad návrhu – na hotovom webe sa tu otvorí WhatsApp s pripravenou správou.'); window.open(`https://wa.me/${KONTAKT.whatsapp}?text=${encodeURIComponent(r.t)}`, '_blank', 'noopener'); });
});

/* ---------- spoločné: poslať text do formulára divízie ---------- */
function sendToForm(from, text, chipVal) {
  const scope = from.closest('.view') || D, form = $('form.form', scope); if (!form) return;
  const ta = $('textarea', form); ta.value = text; if (chipVal) { const c = $(`input[value="${chipVal}"]`, form); if (c) c.checked = true; }
  form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); setTimeout(() => ta.focus({ preventScroll: true }), 700);
}
const li2 = (a, b) => { const li = D.createElement('li'), x = D.createElement('span'), y = D.createElement('span'); x.textContent = a; y.textContent = b; li.append(x, y); return li; };
$$('.range input[type=range]').forEach(r => { const o = $('output b', r.parentNode); const u = () => { if (o) o.textContent = r.value; r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }; r.addEventListener('input', u); u(); });

/* ---------- kalkulačka elektroinštalácie ---------- */
const RATES = { byt: [45, 65, 55, 80], dom: [42, 62, 52, 75], kancelaria: [45, 65, 55, 80], obchod: [50, 72, 60, 88], dielna: [55, 85, 68, 100], gastro: [65, 95, 80, 115] };
const DEF_M2 = { byt: 65, dom: 130, firma: 180 };
$$('form.ecalc').forEach(f => {
  const box = f.closest('.cfg'), sum = $('.sum', box), per = $('.per', box), days = $('.d', box), list = $('ul', box), btn = $('[data-send-calc]', box), m2 = $('[name=m2]', f), sub = $('.sub-opts', f);
  let text = '', lastObj = '';
  const upd = () => {
    const obj = $('[name=obj]:checked', f), proj = $('[name=proj]:checked', f), lvl = $('[name=lvl]:checked', f), mat = $('[name=mat]', f).checked;
    if (obj.value !== lastObj) { if (lastObj) { m2.value = DEF_M2[obj.value]; m2.dispatchEvent(new Event('input')); } lastObj = obj.value; }
    const firma = obj.value === 'firma'; sub.hidden = !firma;
    const prev = firma ? $('[name=prev]:checked', f) : null, key = firma ? prev.value : obj.value, rek = proj.value === 'rek';
    $$('[data-only],[data-not]', f).forEach(i => { const off = (i.dataset.only && i.dataset.only !== proj.value) || (i.dataset.not && i.dataset.not === obj.value); i.disabled = off; if (off) i.checked = false; i.closest('.opt').classList.toggle('off', off); });
    const r = RATES[key], a = +m2.value, k = +lvl.value * (mat ? 1 : .55);
    let lo = a * r[rek ? 2 : 0] * k, hi = a * r[rek ? 3 : 1] * k;
    const lines = [[obj.dataset.name + (prev ? ' · ' + prev.dataset.name : ''), a + ' m²'], [proj.dataset.name, lvl.dataset.name], ['Elektroinštalácia', eur(lo) + ' – ' + eur(hi)]];
    $$('[name=x]:checked', f).forEach(x => { lo += +x.dataset.lo; hi += +x.dataset.hi; lines.push([x.dataset.name, '+' + eur(x.dataset.lo) + ' – ' + eur(x.dataset.hi)]); });
    lo = Math.max(900, Math.round(lo / 50) * 50); hi = Math.max(1300, Math.round(hi / 50) * 50);
    if (!mat) lines.push(['Materiál', 'váš vlastný']);
    const d1 = Math.max(2, Math.ceil(a / (rek ? 18 : 25))), d2 = Math.ceil(d1 * 1.4) + 1;
    sum.textContent = eur(lo) + ' – ' + eur(hi).replace(' €', '') + ' €'; per.textContent = `≈ ${eur(lo / a)} – ${eur(hi / a)} za m²`; days.textContent = `${d1} – ${d2} pracovných dní`;
    list.replaceChildren(...lines.map(([x, y]) => li2(x, y)));
    text = 'Odhad z kalkulačky na pakto.sk:\n' + lines.map(([x, y]) => `- ${x}: ${y}`).join('\n') + `\nOrientačne spolu: ${eur(lo)} – ${eur(hi)}, realizácia ${d1}–${d2} dní\n\nMiesto (mesto/obec): \nKedy by ste chceli začať: `;
  };
  f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
  if (btn) btn.addEventListener('click', () => sendToForm(box, text, 'Elektro'));
});

/* ---------- LED úspora (Electric) ---------- */
$$('form.ledcalc').forEach(f => {
  const box = f.closest('.cfg'), sum = $('.led-sum', box), kwh = $('.led-kwh', box), back = $('.led-back', box), list = $('ul', box), btn = $('[data-send-led]', box); let text = '';
  const upd = () => {
    const t = $('[name=typ]:checked', f), ks = +$('[name=ks]', f).value, h = +$('[name=hod]', f).value, dni = +$('[name=dni]:checked', f).value;
    const oldW = +t.value, newW = +t.dataset.new, save = (oldW - newW) * ks * h * dni / 1000, eurY = save * .2;
    const inv = [+t.dataset.lo * ks, +t.dataset.hi * ks], mo = inv.map(v => Math.max(1, Math.round(v / (eurY / 12))));
    sum.textContent = eur(Math.round(eurY / 10) * 10); kwh.textContent = `≈ ${Math.round(save).toLocaleString('sk-SK')} kWh ročne · ${Math.round((1 - newW / oldW) * 100)} % menej energie`;
    back.textContent = mo[0] === mo[1] ? `${mo[0]} mes.` : `${mo[0]} – ${mo[1]} mesiacov`;
    const lines = [[t.dataset.name, ks + ' ks'], ['Svieti', `${h} h denne, ${dni} dní ročne`], ['Investícia s montážou', eur(inv[0]) + ' – ' + eur(inv[1])], ['Za 5 rokov ušetríte', eur(Math.round(eurY * 5 / 100) * 100)]];
    list.replaceChildren(...lines.map(([a, b]) => li2(a, b)));
    text = 'LED kalkulačka z pakto.sk:\n' + lines.map(([a, b]) => `- ${a}: ${b}`).join('\n') + `\nOdhad úspory: ${eur(eurY)} ročne, návratnosť ${back.textContent}\n\nFirma a miesto: `;
  };
  f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
  if (btn) btn.addEventListener('click', () => sendToForm(box, text, 'Elektro'));
});

/* ---------- plánovač (Build) ---------- */
$$('form.plan').forEach(f => {
  const box = f.closest('.cfg'), list = $('ul', box), btn = $('[data-send-plan]', box); let text = '';
  const sum = $('.plan-sum', box), r50 = n => Math.round(n / 50) * 50;
  const upd = () => {
    const lines = $$('.cfg-group', f).map(g => [$('p', g).textContent.replace(/^\d+ · /, ''), $$('input[type=checkbox]:checked,input[type=radio]:checked', g).map(i => i.dataset.name).join(', ') || '–']);
    let lo = 0, hi = 0; const est = [];
    $$('input[data-lo]', f).forEach(i => {
      const row = $(`.qty[data-for="${i.id}"]`, f); if (row) row.hidden = !i.checked;
      const q = i.dataset.q && D.getElementById(i.dataset.q); if (!q) return;
      const out = $('output b', q.closest('.range')); if (out) out.textContent = q.value;
      if (!i.checked) return;
      const a = r50(+i.dataset.lo * q.value), b = r50(+i.dataset.hi * q.value); lo += a; hi += b; est.push([`${i.dataset.name} (${q.value} m²)`, `${eur(a)} – ${eur(b)}`]);
    });
    if (sum && f.classList.contains('bcalc')) sum.textContent = hi ? `${eur(lo)} – ${eur(hi)}` : '– €';
    const rows = est.length ? est.concat(lines.slice(1)) : lines;
    list.replaceChildren(...rows.map(([a, b]) => li2(a, b)));
    text = f.dataset.title + ':\n' + lines.map(([a, b]) => `- ${a}: ${b}`).join('\n') + (est.length ? '\n' + est.map(([a, b]) => `- ${a}: ${b}`).join('\n') + `\nOrientačne spolu: ${eur(lo)} – ${eur(hi)}` : '') + '\n\nMiesto a pár slov o projekte: ';
  };
  f.addEventListener('input', upd);
  f.addEventListener('change', upd); upd();
  if (btn) btn.addEventListener('click', () => sendToForm(box, text, f.dataset.chip));
});

/* ---------- Pakto Work: filter ponúk (ukážkové dáta) ---------- */
const JOBS = [
  ['Elektrikár', 'DE', 'Mníchov', 'živnosť', 24, 30, 1, 1, 0, 1], ['Elektrikár', 'AT', 'Viedeň', 'TPP', 17, 21, 1, 1, 0, 0], ['Elektrikár', 'NL', 'Rotterdam', 'TPP', 19, 24, 3, 1, 1, 1],
  ['Elektrikár', 'SK', 'Bratislava', 'TPP', 9, 12, 0, 0, 0, 0], ['Elektrikár', 'NO', 'Oslo', 'TPP', 24, 29, 3, 1, 0, 0], ['Elektrikár', 'CZ', 'Plzeň', 'živnosť', 12, 15, 0, 1, 1, 1],
  ['Inštalatér / kúrenár', 'DE', 'Stuttgart', 'živnosť', 25, 32, 1, 1, 1, 0], ['Inštalatér / kúrenár', 'CH', 'Zürich', 'TPP', 32, 40, 2, 1, 0, 0], ['Inštalatér / kúrenár', 'CZ', 'Praha', 'živnosť', 12, 16, 0, 0, 0, 0],
  ['Sadrokartonár', 'DE', 'Berlín', 'živnosť', 20, 26, 0, 1, 0, 1], ['Sadrokartonár', 'NL', 'Utrecht', 'TPP', 18, 22, 0, 1, 1, 1], ['Zvárač', 'NL', 'Eindhoven', 'TPP', 21, 27, 3, 1, 1, 0],
  ['Zvárač', 'NO', 'Stavanger', 'TPP', 26, 32, 3, 1, 0, 0], ['Zvárač', 'CZ', 'Ostrava', 'TPP', 10, 13, 0, 1, 0, 0], ['Murár', 'AT', 'Graz', 'TPP', 16, 19, 1, 1, 0, 1],
  ['Murár', 'SK', 'Žilina', 'TPP', 9, 12, 0, 0, 1, 1], ['Tesár / pokrývač', 'CH', 'Bern', 'TPP', 30, 36, 2, 1, 0, 1], ['Obkladač', 'DE', 'Hamburg', 'živnosť', 22, 28, 0, 1, 0, 1],
  ['Montážnik FVE / tepelných čerpadiel', 'DE', 'Bavorsko', 'TPP', 17, 21, 0, 1, 1, 1], ['Montážnik FVE / tepelných čerpadiel', 'AT', 'Linz', 'TPP', 18, 22, 1, 1, 1, 0],
  ['Vodič C+E', 'DE', 'Norimberg', 'TPP', 16, 19, 1, 0, 0, 0], ['CNC operátor', 'CZ', 'Brno', 'TPP', 11, 14, 0, 1, 0, 0]
].map(j => ({ p: j[0], cc: j[1], city: j[2], f: j[3], lo: j[4], hi: j[5], lang: j[6], acc: j[7], car: j[8], team: j[9] }));
const LANGS = ['bez jazyka', 'nemčina základ', 'nemčina B1', 'angličtina'];
$$('form.jf').forEach(f => {
  const box = f.closest('.jobs'), list = $('.jr-list', box), cnt = $('.jr-count', box), empty = $('.jr-empty', box);
  const langOk = (req, me) => req === 0 || (req === 3 ? me === 3 : me >= req && me < 3);
  const upd = () => {
    const d = new FormData(f), prof = d.get('prof'), ccs = d.getAll('cc'), forma = d.get('forma'), rate = +d.get('rate'), me = +d.get('lang'), need = d.getAll('need');
    const res = JOBS.filter(j => (!prof || j.p === prof) && (!ccs.length || ccs.includes(j.cc)) && (!forma || j.f === forma) && j.hi >= rate).map(j => {
      let m = 100; if (!langOk(j.lang, me)) m -= 30; need.forEach(n => { if (!j[n]) m -= 15; }); if (j.lo < rate) m -= 8; return { j, m: Math.max(20, m) };
    }).sort((a, b) => b.m - a.m || b.j.hi - a.j.hi);
    cnt.textContent = res.length ? `${res.length} ${res.length === 1 ? 'ponuka' : res.length < 5 ? 'ponuky' : 'ponúk'}` : '0 ponúk';
    empty.hidden = res.length > 0;
    list.replaceChildren(...res.slice(0, 6).map(({ j, m }, i) => {
      const c = D.createElement('article'); c.className = 'job'; c.style.setProperty('--m', m + '%'); c.style.animationDelay = (i * 60) + 'ms';
      const tags = [j.f === 'TPP' ? 'zamestnanie' : 'živnosť', LANGS[j.lang], j.acc && 'ubytovanie', j.car && 'auto firmy', j.team && 'aj partia'].filter(Boolean);
      c.innerHTML = '<span class="cc"></span><div class="jb"><b></b><small></small><div class="tg"></div></div><div class="jm"><em></em><span class="mt-bar"><i></i></span><span class="mono pc"></span><button type="button" class="btn btn-sm btn-line">Mám záujem</button></div>';
      $('.cc', c).textContent = j.cc; $('b', c).textContent = j.p; $('small', c).textContent = j.city;
      $('.tg', c).replaceChildren(...tags.map(t => { const s = D.createElement('span'); s.textContent = t; return s; }));
      $('em', c).textContent = `${j.lo}–${j.hi} €/h`; $('.pc', c).textContent = `zhoda ${m} %`;
      $('button', c).addEventListener('click', () => sendToForm(box, `Mám záujem o ponuku (ukážka z webu): ${j.p} · ${j.cc} ${j.city} · ${j.lo}–${j.hi} €/h\n\nO mne (remeslo, prax, osvedčenia, odkedy môžem nastúpiť): `, 'Práca / nábor'));
      return c;
    }));
  };
  f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
});

/* ---------- Pakto Work: ukážka testu ---------- */
$$('.quiz').forEach(q => {
  const form = $('.q-form', q), res = $('.q-res', q);
  const show = () => { const t = $('[name=qt]:checked', q).value; $$('fieldset', form).forEach(fs => { fs.hidden = fs.dataset.t !== t; fs.classList.remove('good', 'bad'); }); res.textContent = ''; };
  $$('[name=qt]', q).forEach(r => r.addEventListener('change', show)); show();
  form.addEventListener('submit', e => {
    e.preventDefault(); const fs = $$('fieldset:not([hidden])', form); let ok = 0;
    fs.forEach(x => { const s = $('input:checked', x), good = s && s.hasAttribute('data-ok'); x.classList.toggle('good', !!good); x.classList.toggle('bad', !good); if (good) ok++; });
    res.textContent = ok === fs.length ? `${ok}/${fs.length} – výborne! Na skutočnom profile by vám skóre stúplo na 75.` : `${ok}/${fs.length} – správne odpovede sú zvýraznené. Test sa dá zopakovať.`;
  });
});
$$('.ladder').forEach(l => { const m = $('.meter i', l), lv = $$('.lv', l); l._in = () => lv.forEach((x, i) => setTimeout(() => { x.classList.add('on'); if (m) m.style.transform = `scaleY(${(i + 1) / lv.length})`; }, reduce ? 0 : 350 * i)); io.observe(l); });

/* ---------- smart home ukážka (TapHome) ---------- */
$$('.sw-t').forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }));

/* ---------- Akadémia: filter a „dať vedieť“ ---------- */
$$('.book-f').forEach(g => {
  const shelf = g.parentNode.querySelector('.shelf');
  g.addEventListener('change', () => { const v = $('input:checked', g).value; $$('.book', shelf).forEach(b => { b.hidden = !!v && b.dataset.cat !== v; }); });
});
$$('[data-book]').forEach(b => b.addEventListener('click', () => sendToForm(b, `Dajte mi prosím vedieť, keď vyjde e-book: ${b.dataset.book}\n\nMôj e-mail: `, 'Iné')));
$$('[data-preset]').forEach(a => a.addEventListener('click', () => {
  const scope = a.closest('.view') || D, ta = $('form.form textarea', scope); if (ta) ta.value = `Mám záujem o: ${a.dataset.preset}\n\n`;
}));

/* ---------- drobnosti ---------- */
$$('[data-year]').forEach(y => y.textContent = new Date().getFullYear());
$$('.totop').forEach(b => b.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })));
const CH = 'ABCDEFGHIJKLMNOPRSTUVZ0123456789§';
$$('[data-scramble]').forEach(el => {
  const orig = el.textContent; let busy = false;
  el.addEventListener('pointerenter', () => { if (busy || reduce) return; busy = true; let k = 0; const f = () => { el.textContent = orig.split('').map((ch, i) => i < k || ch === ' ' ? ch : CH[Math.random() * CH.length | 0]).join(''); k += .6; if (k < orig.length) requestAnimationFrame(f); else { el.textContent = orig; busy = false; } }; f(); });
});
})();

/* albumy realizácií */
(function(){
  var init=function(){document.querySelectorAll('.alb').forEach(function(a){
    var b=a.querySelector('.alb-open'),d=a.querySelector('dialog');
    b.addEventListener('click',function(){d.showModal();d.scrollTop=0});
    d.querySelector('.alb-x').addEventListener('click',function(){d.close()});
    d.addEventListener('click',function(e){if(e.target===d)d.close();else if(e.target.matches('.alb-grid img'))e.target.classList.toggle('big')});
    d.addEventListener('close',function(){d.querySelectorAll('.big').forEach(function(i){i.classList.remove('big')})});
  })};
  if(document.readyState==='complete')init();else window.addEventListener('load',init);
})();
