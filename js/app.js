/* Our Week (built 1796278831). Edit src/*.js, then run sh build.sh */
(() => {
/* Our Week v2 — core: helpers, game engine, celebrations, layout. Concatenated by build.sh into js/app.js. */
'use strict';
const S = window.Store;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lkr = n => 'LKR ' + Math.round(+n || 0).toLocaleString('en-LK');
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const NAME = { akmal: 'Akmal', jumana: 'Jumana', both: 'Both' };
const iso = d => d.toLocaleDateString('en-CA');
const today = () => iso(new Date());
const dow = d => (d.getDay() + 6) % 7; // Mon=0
const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const daysUntil = s => Math.round((parseD(s) - parseD(today())) / 864e5);
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const mins = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const hrs = m => (Math.round(m / 6) / 10) + 'h';
const month = () => today().slice(0, 7);
const other = me => me === 'akmal' ? 'jumana' : 'akmal';
const KINDS = { work: 'Work', study: 'Study', tutor: 'Tutoring', cook: 'Cooking', exercise: 'Exercise', side: 'Side income', intern: 'Internship', us: 'Us time', rest: 'Rest', other: 'Other' };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const pickDay = (arr, salt) => arr[hash(today() + salt) % arr.length];
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const fmtDate = s => parseD(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

let view = '';
function toast(msg) { const box = $('#toasts') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'toasts' })); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; box.appendChild(t); setTimeout(() => t.remove(), 2400); }
function go(h) { location.hash = h; }
function reload() { render(); }
function on(root, ev, sel, fn) { root.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); }); }
function formData(f) { const o = {}; new FormData(f).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; }

// ---------- sound + haptics (synthesised with WebAudio: offline, free, no files) ----------
let actx = null, combo = 0, comboT = 0;
function ac() { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
function tone(f, t, d, { type = 'triangle', vol = .14, slide = 0, attack = .008 } = {}) {
  const c = ac(), o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05);
}
function noise(t, d, vol = .08, hp = 3000) {
  const c = ac(), b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.buffer = b; s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96]; // C major pentatonic climbing
function sfx(kind) {
  const vol = localStorage.getItem('ow.mute') === '1' ? 0 : +(localStorage.getItem('ow.vol') || 1);
  if (navigator.vibrate && localStorage.getItem('ow.haptic') !== '0') navigator.vibrate({ level: [25, 40, 70], fanfare: [30, 50, 30, 50, 90], chest: [30, 40, 60], boom: [80, 40, 120], cash: [15, 30, 15] }[kind] || 14);
  if (!vol) return;
  try {
    const c = ac(), t = c.currentTime, v = .14 * vol;
    const now = Date.now(); if (now - comboT > 4000) combo = 0; comboT = now;
    switch (kind) {
      case 'tick': { // task done: sparkle "ka-ching" chord that climbs higher with every quick completion
        const n = SCALE[Math.min(combo, SCALE.length - 1)]; combo++;
        tone(NOTE(n), t, .12, { type: 'square', vol: v * .35 });
        tone(NOTE(n + 4), t + .06, .14, { type: 'square', vol: v * .35 });
        tone(NOTE(n + 7), t + .12, .16, { type: 'square', vol: v * .35 });
        tone(NOTE(n + 12), t + .18, .5, { type: 'triangle', vol: v * .9 });
        tone(NOTE(n + 19), t + .18, .45, { type: 'sine', vol: v * .45 });
        noise(t + .18, .25, v * .25, 7000); // sparkle
        for (let k = 0; k < 4; k++) tone(NOTE(n + 24 + k * 2), t + .26 + k * .05, .09, { type: 'sine', vol: v * .22 });
        if (combo === 3 || combo === 5 || combo === 8 || combo === 12) setTimeout(() => sfx('combo'), 380);
        break; }
      case 'combo': [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => { tone(NOTE(n), t + i * .05, .22, { type: 'square', vol: v * .3 }); tone(NOTE(n - 12), t + i * .05, .22, { type: 'triangle', vol: v * .3 }); }); tone(NOTE(96), t + .38, .8, { type: 'sine', vol: v * .6 }); noise(t + .35, .5, v * .35, 5000); break;
      case 'coin': tone(NOTE(88), t, .07, { type: 'square', vol: v * .5 }); tone(NOTE(95), t + .07, .32, { type: 'square', vol: v * .5 }); noise(t + .02, .12, v * .25, 6000); break;
      case 'cash': noise(t, .06, v * .5, 4000); tone(NOTE(91), t + .03, .09, { type: 'square', vol: v * .35 }); tone(NOTE(96), t + .1, .25, { type: 'triangle', vol: v * .6 }); noise(t + .12, .2, v * .3, 7000); break;
      case 'level': [72, 76, 79, 84].forEach((n, i) => { tone(NOTE(n), t + i * .11, .28, { type: 'triangle', vol: v }); tone(NOTE(n - 12), t + i * .11, .28, { type: 'sine', vol: v * .5 }); }); tone(NOTE(88), t + .48, .6, { type: 'sine', vol: v * .8 }); break;
      case 'fanfare': [[67, 0], [72, .12], [76, .24], [79, .36], [84, .5]].forEach(([n, d]) => { tone(NOTE(n), t + d, .3, { type: 'sawtooth', vol: v * .35 }); tone(NOTE(n + 4), t + d, .3, { type: 'triangle', vol: v * .35 }); }); [72, 76, 79, 84].forEach(n => tone(NOTE(n), t + .66, 1, { type: 'triangle', vol: v * .45 })); noise(t + .66, .5, v * .3, 5000); break;
      case 'chest': [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(NOTE(n), t + i * .06, .25, { type: 'triangle', vol: v * .8 })); noise(t + .42, .35, v * .4, 6000); tone(NOTE(96), t + .45, .7, { type: 'sine', vol: v * .6 }); break;
      case 'boom': tone(120, t, .5, { type: 'sine', vol: v * 1.6, slide: .3 }); noise(t, .35, v * .8, 200); [72, 79, 84].forEach((n, i) => tone(NOTE(n), t + .25 + i * .08, .4, { type: 'square', vol: v * .3 })); break;
      case 'love': [[74, 0], [78, .12], [81, .24], [86, .4]].forEach(([n, d]) => tone(NOTE(n), t + d, .45, { type: 'sine', vol: v * .9 })); tone(NOTE(62), t, .9, { type: 'triangle', vol: v * .3 }); break;
      case 'water': for (let i = 0; i < 3; i++) tone(900 + i * 300, t + i * .07, .12, { type: 'sine', vol: v * .6, slide: 1.8 }); break;
      case 'sprout': tone(NOTE(67), t, .3, { type: 'sine', vol: v, slide: 2 }); tone(NOTE(84), t + .12, .25, { type: 'triangle', vol: v * .5 }); break;
      case 'pop': tone(600, t, .08, { type: 'sine', vol: v, slide: 2.2 }); break;
      case 'undo': tone(NOTE(67), t, .1, { type: 'triangle', vol: v * .6 }); tone(NOTE(60), t + .08, .14, { type: 'triangle', vol: v * .5 }); combo = 0; break;
      default: tone(660, t, .1, { vol: v });
    }
  } catch (e) {}
}
// ---------- celebrations ----------
function miniBurst(x, y) { // little firework where you tapped
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  x = x == null ? innerWidth / 2 : x; y = y == null ? innerHeight * .4 : y + 30;
  const cols = ['#ffc800', '#58cc02', '#ce82ff', '#1cb0f6', '#ff6b9a'];
  for (let i = 0; i < 14; i++) {
    const p = document.createElement('i'); p.className = 'spark';
    const a = i / 14 * Math.PI * 2, d = 40 + Math.random() * 40;
    p.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % cols.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
    document.body.appendChild(p); setTimeout(() => p.remove(), 650);
  }
}
const COMBO_WORDS = { 3: 'Triple! 🔥', 5: 'On fire! 🔥🔥', 8: 'Unstoppable! ⚡', 12: 'LEGENDARY 👑' };
function comboBanner(n) {
  const w = COMBO_WORDS[n] || (n > 3 ? `×${n} combo!` : ''); if (!w) return;
  const d = document.createElement('div'); d.className = 'combo-ban'; d.textContent = w; document.body.appendChild(d);
  if (COMBO_WORDS[n]) burst(30 + n * 4);
  setTimeout(() => d.remove(), 1100);
}
function floatText(txt, x, y) {
  const f = document.createElement('div'); f.className = 'floatxp'; f.textContent = txt;
  f.style.left = (x == null ? innerWidth / 2 : x) + 'px'; f.style.top = (y == null ? innerHeight * .2 : y) + 'px';
  document.body.appendChild(f); setTimeout(() => f.remove(), 1300);
}
function burst(n = 40) {
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const g = c.getContext('2d'), cols = ['#8b5cf6', '#c084fc', '#f0abfc', '#ffb000', '#ff6b9a', '#a78bfa'];
  const ps = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .45, vx: (Math.random() - .5) * 9, vy: -Math.random() * 11 - 4, s: 6 + Math.random() * 8, c: cols[Math.random() * cols.length | 0], r: Math.random() * 6, h: Math.random() < .5 }));
  let f = 0;
  (function step() {
    g.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += .35; p.r += .1; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
      if (p.h) { const s = p.s / 10; g.scale(s, s); g.beginPath(); g.moveTo(0, -3); g.bezierCurveTo(-5, -9, -12, -2, 0, 8); g.bezierCurveTo(12, -2, 5, -9, 0, -3); g.fill(); } else g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      g.restore();
    });
    if (++f < 90) requestAnimationFrame(step); else c.remove();
  })();
}
function modal(html, cls = '') {
  closeModal();
  const m = document.createElement('div'); m.className = 'modal ' + cls; m.id = 'modal';
  m.innerHTML = `<div class="sheet">${html}<button class="btn wide" data-close>Lovely</button></div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); });
  document.body.appendChild(m); return m;
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); }

// ---------- game engine ----------
// Ledger items live in each person's doc, collection 'xp', id = unique reason key, so a reward can never be paid twice.
const LV = (xp, k = 40) => Math.floor(Math.sqrt(Math.max(0, xp) / k)) + 1;
const lvFloor = (l, k = 40) => k * (l - 1) * (l - 1);
const TITLES = ['Newlyweds', 'Sweethearts', 'Lovebirds', 'Dream Team', 'Power Couple', 'Soulmates', 'Forever Team', 'Legends of Love'];
const coupleTitle = l => TITLES[Math.min(TITLES.length - 1, Math.floor((l - 1) / 2))];
function xpOf(who) { return S.list(who, 'xp').reduce((a, x) => a + (+x.xp || 0), 0); }
function heartsOf(who) {
  const earned = S.list(who, 'xp').reduce((a, x) => a + (+x.h || 0), 0);
  const spent = S.list('shared', 'redeems').filter(r => r.by === who).reduce((a, r) => a + (+r.cost || 0), 0);
  return earned - spent;
}
function coupleXP() { return xpOf('akmal') + xpOf('jumana'); }
function hudPulse(gain) { // roll the hearts/level in the header without a re-render
  const p = document.querySelector('.hud .pill.gold'), lv = document.querySelector('.lvl');
  if (p) { p.classList.remove('pulse'); void p.offsetWidth; p.classList.add('pulse'); }
  if (lv) { lv.classList.remove('pulse'); void lv.offsetWidth; lv.classList.add('pulse'); }
}
function award(who, key, xp, h, why, opts = {}) {
  if (S.item(who, 'xp', key)) return false;
  const before = LV(xpOf(who)), cBefore = LV(coupleXP(), 150);
  S.put(who, 'xp', { id: key, xp, h, why, date: today() });
  if (who === S.me && !opts.quiet && !opts.noBonus) { // every 5th reward today = bonus chest (shown on Today as "next chest in N")
    const n = S.list(who, 'xp').filter(x => x.date === today() && !/^bonus\|/.test(x.id)).length;
    if (n > 0 && n % 5 === 0) setTimeout(() => { if (award(who, 'bonus|' + today() + '|' + n, 15, 4, 'Bonus chest', { quiet: true })) { sfx('chest'); burst(60); toastBig('🎁 Bonus chest! +15 XP +4 💗'); } }, 650);
  }
  if (who === S.me && !opts.quiet) {
    sfx(h >= 10 ? 'coin' : 'tick'); if (!opts.noPop) { miniBurst(opts.x, opts.y); if (combo >= 3) comboBanner(combo); } floatText(`+${xp} XP${h ? '  +' + h + ' 💗' : ''}${combo >= 3 ? '  ×' + combo + ' combo!' : ''}`, opts.x, opts.y);
    setTimeout(() => checkOvertake(who), 700); hudPulse(xp);
    const after = LV(xpOf(who)), cAfter = LV(coupleXP(), 150);
    if (cAfter > cBefore) setTimeout(() => levelUp(cAfter, true), 500);
    else if (after > before) setTimeout(() => levelUp(after, false), 500);
  }
  return true;
}
function unaward(who, key) { if (S.item(who, 'xp', key)) { S.del(who, 'xp', key); sfx('undo'); } }
function levelUp(l, couple) {
  burst(90); sfx('level');
  modal(`<div class="big-emoji">${couple ? '🌸' : '⭐'}</div><h2 class="display">${couple ? 'Our love plant grew!' : 'Level up!'}</h2>
  <p>${couple ? `You're now <b>${coupleTitle(l)}</b> · couple level ${l}` : `You reached level ${l}`}</p>${couple ? plantSVG(l, 150) : ''}`);
}
function activeDays(who) { return new Set(S.list(who, 'xp').map(x => x.date)); }
// streak with a free rest day: one missed day in any 7 is forgiven automatically, so a busy day never breaks it
function streakOf(has) {
  const d = new Date(); if (!has(iso(d))) d.setDate(d.getDate() - 1);
  let n = 0, sinceSkip = 7;
  for (let i = 0; i < 2000; i++) {
    if (has(iso(d))) { n++; sinceSkip++; }
    else if (sinceSkip >= 7) sinceSkip = 0;
    else break;
    d.setDate(d.getDate() - 1);
  }
  return { n };
}
function myStreak(who) { const s = activeDays(who); return streakOf(x => s.has(x)).n; }
function coupleStreak() { const a = activeDays('akmal'), j = activeDays('jumana'); return streakOf(x => a.has(x) && j.has(x)).n; }

// ---------- love plant (grows with couple level, never wilts) ----------
function plantSVG(l, size = 120) {
  const st = Math.min(8, l);
  const top = 92 - st * 8;
  let leaves = '', flowers = '';
  for (let i = 0; i < Math.min(st * 2, 12); i++) { const y = 88 - (i + 1) * (88 - top) / (Math.min(st * 2, 12) + 1), s = i % 2 ? 1 : -1; leaves += `<ellipse cx="${60 + s * 9}" cy="${y}" rx="9" ry="4.5" transform="rotate(${s * -30} ${60 + s * 9} ${y})" fill="#5fbf77"/>`; }
  const fl = Math.max(0, st - 2);
  for (let i = 0; i < fl; i++) { const a = (i / Math.max(1, fl)) * Math.PI * 2, r = fl > 1 ? 12 + st : 0, x = 60 + Math.cos(a) * r, y = top + Math.sin(a) * r * .6; flowers += `<path d="M0,-3 C-5,-9 -12,-2 0,8 C12,-2 5,-9 0,-3Z" transform="translate(${x} ${y}) scale(1.1)" fill="${['#c026d3', '#a78bfa', '#ffb000'][i % 3]}"/>`; }
  return `<svg class="plant" viewBox="0 0 120 130" width="${size}" height="${size * 130 / 120}" aria-label="Love plant, stage ${st}">
  <path d="M60 104 C60 ${top + 20} 58 ${top + 10} 60 ${top}" stroke="#3f9a5a" stroke-width="3.5" fill="none" stroke-linecap="round"/>${leaves}${flowers}
  ${st < 3 ? `<circle cx="60" cy="${top}" r="4" fill="#5fbf77"/>` : ''}
  <path d="M36 102 H84 L78 126 H42 Z" fill="#c8664a"/><rect x="32" y="98" width="56" height="9" rx="3" fill="#e07a5f"/></svg>`;
}

// ---------- avatars ----------
const avatar = (who, sz = 34) => `<span class="av av-${who}" style="width:${sz}px;height:${sz}px;font-size:${sz * .45}px">${who === 'akmal' ? 'A' : 'J'}</span>`;

// ---------- layout ----------
const TABS = [['home', '☀️', 'Today'], ['plan', '✅', 'Tasks'], ['her', '💝', 'Jumana'], ['chat', '💬', 'Chat'], ['money', '💰', 'Money'], ['more', '☰', 'More']];
function nav() {
  const cur = { week: 'plan', habits: 'more', us: 'more', feedback: 'more', shop: 'more', tutor: 'more', career: 'more', income: 'more', settings: 'more', plants: 'more' }[view] || view;
  const badge = S.me === 'akmal' ? openNeeds().length : 0;
  const chatBadge = S.list('shared', 'chat').filter(m => m.to === S.me && !m.seen).length;
  return '<nav class="tabs">' + TABS.map(([h, i, l]) => `<a href="#${h}" class="${cur === h ? 'on' : ''}"><span class="ti">${i}${h === 'her' && badge ? `<em class="nbadge">${badge}</em>` : ''}${h === 'chat' && chatBadge ? `<em class="nbadge">${chatBadge}</em>` : ''}</span><span>${l}</span></a>`).join('') + '</nav>' + (view === 'coach' || view === 'chat' ? '' : '<a href="#coach" class="fab" aria-label="Ask the coach">✨</a>');
}
function syncLine() {
  if (S.error) return `<span class="warn">${esc(S.error)}</span>`;
  if (S.pending) return 'Saving…';
  return '';
}
function hud(me) {
  const x = xpOf(me), l = LV(x), p = Math.round((x - lvFloor(l)) / (lvFloor(l + 1) - lvFloor(l)) * 100);
  return `<a href="#more" class="lvl"><b>Lv ${l}</b><span class="bar"><i style="width:${p}%"></i></span></a><a href="#us?t=rewards" class="pill gold" title="Your hearts">💗 ${heartsOf(me)}</a><a href="#more" class="pill" aria-label="More">☰</a>`;
}
const BACK = { tutor: '#more', career: '#more', income: '#more', shop: '#more', settings: '#more', plants: '#more', habits: '#more', us: '#more', feedback: '#more', week: '#plan', coach: '#home' };
function frame(title, body, me, opts = {}) {
  opts.back = opts.back || BACK[view];
  const fresh = document.createElement('div'); fresh.id = 'app';
  fresh.innerHTML = `<header class="top"><div class="tl">${opts.back ? `<a href="${opts.back}" class="back" aria-label="Back">‹</a>` : ''}<h1>${esc(title)}</h1></div><div class="hud">${hud(me)}</div><div class="sync">${syncLine()}</div></header><main>${body}</main>${nav()}`;
  $('#app').replaceWith(fresh);
  if (!opts.keepScroll) window.scrollTo(0, 0);
  return fresh;
}
function seg(items, cur) { return `<div class="seg">${items.map(([h, l]) => `<a href="${h}" class="${cur === h ? 'on' : ''}">${l}</a>`).join('')}</div>`; }
function param(k) { const q = (location.hash.split('?')[1] || ''); const m = q.match(new RegExp('(?:^|&)' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : null; }
function empty(icon, text) { return `<div class="empty"><div class="big-emoji">${icon}</div><p>${text}</p></div>`; }

// ---------- login ----------
function login() {
  const el = document.createElement('div'); el.id = 'app';
  el.innerHTML = `<main class="login"><div class="center">${plantSVG(5, 110)}</div><h1 class="display">Our Week</h1><p class="muted">Akmal &amp; Jumana's little world: plans, habits and love.</p>
  <form id="lf" class="stack card"><label>Email<input name="email" type="email" autocomplete="username" required></label>
  <label>Password<input name="pw" type="password" autocomplete="current-password" required></label>
  <button class="btn wide">Log in</button></form>
  <details id="first"><summary>First time? Sign up</summary>
  <form id="sf" class="stack card"><label>Email<input name="email" type="email" autocomplete="username" required></label>
  <label>Choose a password (8+ characters)<input name="pw" type="password" autocomplete="new-password" minlength="8" required></label><button class="btn wide">Sign up</button></form></details>
  <p id="msg" class="warn"></p></main>`;
  $('#app').replaceWith(el);
  const msg = t => { $('#msg').textContent = t; };
  $('#lf').onsubmit = async e => { e.preventDefault(); const f = formData(e.target); msg(''); try { await S.logIn(f.email, f.pw); start(); } catch (er) { msg(er.message); } };
  $('#sf').onsubmit = async e => { e.preventDefault(); const f = formData(e.target); msg(''); try { await S.signUp(f.email, f.pw); start(); } catch (er) { msg(er.message); } };
}

// ---------- first-run seed + migrations ----------
function seed() {
  if (!S.get('shared', 'seeded', false)) {
    for (let d = 0; d < 5; d++) S.put('shared', 'blocks', { who: 'jumana', day: d, start: '08:30', end: '17:30', title: 'Work', kind: 'work' });
    S.put('shared', 'blocks', { who: 'jumana', day: 5, start: '08:30', end: '13:00', title: 'Work (half day)', kind: 'work' });
    for (let d = 0; d < 5; d++) S.put('shared', 'blocks', { who: 'akmal', day: d, start: '09:00', end: '18:00', title: 'Terminus', kind: 'work' });
    S.set('shared', 'seeded', true);
  }
  // v2: Akmal's old exercise log becomes a habit
  if (!S.get('shared', 'migr2', false)) {
    const old = S.list('akmal', 'gymlog');
    if (old.length || S.list('shared', 'blocks').some(b => b.title === '10-min workout')) {
      const h = S.put('shared', 'habits', { who: 'akmal', name: '10-min workout', emoji: '💪', days: [0, 1, 2, 3, 4, 5, 6] });
      old.forEach(g => S.put('shared', 'hlog', { id: h.id + '|' + g.id, hid: h.id, who: 'akmal', date: g.id }));
    }
    S.set('shared', 'migr2', true);
  }
  // free AI key: move a key saved on this device into the private shared doc so both phones get it
  const lk = localStorage.getItem('ow.groq');
  if (lk && !S.get('shared', 'groqKey', '')) S.set('shared', 'groqKey', lk);
  if (lk) localStorage.removeItem('ow.groq');
}

// ---------- RIVALRY: Akmal vs Jumana weekly XP race ----------
function weekStart(d) { const x = parseD(d || today()); x.setDate(x.getDate() - dow(x)); return iso(x); }
function xpBetween(who, from, to) { return S.list(who, 'xp').filter(x => x.date >= from && x.date <= to).reduce((a, x) => a + (+x.xp || 0), 0); }
function weekXP(who, ws) { ws = ws || weekStart(); return xpBetween(who, ws, addDays(ws, 6)); }
function todayXP(who) { return xpBetween(who, today(), today()); }
function race() {
  const a = weekXP('akmal'), j = weekXP('jumana'), tot = a + j;
  const lead = a === j ? null : a > j ? 'akmal' : 'jumana';
  return { a, j, lead, gap: Math.abs(a - j), pctA: tot ? Math.round(a / tot * 100) : 50 };
}
// past weeks → trophies (computed, so nothing to claim or lose)
function trophies() {
  const out = { akmal: 0, jumana: 0, tie: 0, weeks: [] };
  let ws = addDays(weekStart(), -7);
  for (let i = 0; i < 52; i++) {
    const a = weekXP('akmal', ws), j = weekXP('jumana', ws);
    if (a + j === 0) { if (i > 4) break; ws = addDays(ws, -7); continue; }
    const w = a === j ? 'tie' : a > j ? 'akmal' : 'jumana'; out[w]++; out.weeks.push({ ws, a, j, w });
    ws = addDays(ws, -7);
  }
  return out;
}
function raceCard(me) {
  const r = race(), you = other(me), t = trophies();
  const mine = me === 'akmal' ? r.a : r.j, theirs = me === 'akmal' ? r.j : r.a;
  const msg = !r.lead ? (mine ? "Neck and neck! 🤝" : 'New week, fresh race 🏁')
    : r.lead === me ? pickDay([`You're ahead by ${r.gap} XP 😎`, `Leading by ${r.gap}! Keep it up 🔥`, `${NAME[you]} is ${r.gap} XP behind 👀`], 'lead' + r.gap)
    : pickDay([`${NAME[you]} leads by ${r.gap}. Catch up! 💪`, `Only ${r.gap} XP to take the lead 🏃`, `${r.gap} XP behind. One task flips it?`], 'behind' + r.gap);
  const daysLeft = 6 - dow(new Date());
  return `<section class="card race">
  <div class="row-between"><h2 style="margin:0">⚔️ This week's race</h2><span class="tag">${daysLeft ? daysLeft + ' days left' : 'Final day!'}</span></div>
  <div class="vs"><div class="side ${r.lead === 'akmal' ? 'win' : ''}">${avatar('akmal', 44)}<b>${r.a}</b><span class="muted small">Akmal ${r.lead === 'akmal' ? '👑' : ''}</span></div>
  <div class="vsmid">VS</div>
  <div class="side ${r.lead === 'jumana' ? 'win' : ''}">${avatar('jumana', 44)}<b>${r.j}</b><span class="muted small">Jumana ${r.lead === 'jumana' ? '👑' : ''}</span></div></div>
  <div class="tug"><i class="ta" style="width:${r.pctA}%"></i><i class="tj" style="width:${100 - r.pctA}%"></i><span class="knot" style="left:${r.pctA}%">💗</span></div>
  <p class="center"><b>${msg}</b></p>
  <div class="row-between small muted"><span>Today: you +${todayXP(me)} · ${NAME[you]} +${todayXP(you)}</span><span>🏆 ${t.akmal} – ${t.jumana}</span></div>
  </section>`;
}
// overtake / lead-change moment (fires once per change, for the person who took the lead)
function checkOvertake(me) {
  const r = race(), key = 'ow.lead.' + weekStart();
  const prev = localStorage.getItem(key);
  if (r.lead && prev && prev !== r.lead && r.lead === me) { burst(80); sfx('fanfare'); toastBig(`👑 You overtook ${NAME[other(me)]}!`); notifyPartner(`👀 ${NAME[me]} just overtook you!`, `${r.gap} XP behind this week. One task flips it back 😏`); }
  if (r.lead) localStorage.setItem(key, r.lead);
}
function toastBig(t) { const d = document.createElement('div'); d.className = 'bigtoast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
// week result shown once on the first open of a new week
function checkWeekResult(me) {
  const last = addDays(weekStart(), -7), key = 'ow.wres.' + last;
  if (localStorage.getItem(key)) return;
  const a = weekXP('akmal', last), j = weekXP('jumana', last);
  localStorage.setItem(key, '1');
  if (a + j === 0) return;
  const w = a === j ? null : a > j ? 'akmal' : 'jumana';
  if (w === me) { award(me, 'trophy|' + last, 50, 15, 'Won the weekly race', { quiet: true }); burst(110); sfx('fanfare'); }
  else sfx('love');
  modal(`<div class="chest">${w === me ? '🏆' : w ? '🥈' : '🤝'}</div><h2 class="display">${w === me ? 'You won the week!' : w ? NAME[w] + ' won the week' : "It's a tie!"}</h2>
  <p>Akmal <b>${a}</b> · Jumana <b>${j}</b> XP</p><p>${w === me ? '+50 XP · +15 💗 winner\'s bonus. Ask for a victory coupon 😏' : w ? 'New week, new race. You\'ve got this 💪' : 'Perfect team. Both of you crushed it 💞'}</p>`);
}
// ---------- shared helpers for plans ----------
function blocksFor(who, day) { return S.list('shared', 'blocks').filter(b => (b.who === who || b.who === 'both') && +b.day === day).sort((a, b) => mins(a.start) - mins(b.start)); }
function awake(who) { return S.get(who, 'awake', { from: '06:00', to: '22:30' }); }
function load(who, extra = 0) {
  const a = awake(who), per = Math.max(0, mins(a.to) - mins(a.from));
  let work = 0, planned = 0, restDays = 0;
  for (let d = 0; d < 7; d++) {
    let w = 0, p = 0;
    blocksFor(who, d).forEach(b => { const m = Math.max(0, mins(b.end) - mins(b.start)); if (b.kind === 'work') w += m; else if (b.kind !== 'rest') p += m; });
    work += w; planned += p; if (w + p < 120) restDays++;
  }
  const free = per * 7 - work, used = planned + extra;
  const pct = free > 0 ? Math.round(used / free * 100) : 100;
  return { free, used, pct, work, restDays, left: free - used };
}
function meter(l) {
  const cls = l.pct > 90 ? 'bad' : l.pct > 70 ? 'mid' : 'ok';
  const say = l.pct > 90 ? 'Overloaded. Move something to next week.' : l.pct > 70 ? 'Full week. Protect your rest time.' : 'Manageable.';
  return `<div class="meter ${cls}"><div class="bar"><i style="width:${Math.min(100, l.pct)}%"></i></div>
  <p><b>${l.pct}%</b> of free time planned · ${hrs(l.left)} left this week · ${l.restDays ? l.restDays + ' light day' + (l.restDays > 1 ? 's' : '') : '<span class="warn">no rest day</span>'}</p><p class="muted small">${say}</p></div>`;
}

// ---------- TUTORING (Jumana) ----------
function tutor(me) {
  const rate = +S.get('jumana', 'rate', 700);
  const studs = S.list('jumana', 'students').sort((a, b) => a.name.localeCompare(b.name));
  const ses = S.list('jumana', 'sessions').sort((a, b) => b.date.localeCompare(a.date) || b.u - a.u);
  const m = month(), mm = ses.filter(s => s.date.startsWith(m));
  const total = mm.reduce((a, s) => a + (+s.amount || 0), 0), got = mm.filter(s => s.paid).reduce((a, s) => a + (+s.amount || 0), 0);
  const months = {}; ses.forEach(s => { const k = s.date.slice(0, 7); months[k] = (months[k] || 0) + (+s.amount || 0); });
  const el = frame('Tutoring', `
  <section><h2>${new Date().toLocaleDateString('en-GB', { month: 'long' })}</h2><p class="big">${lkr(total)}</p><p class="muted">${mm.length} sessions · ${lkr(got)} received from the company · ${lkr(total - got)} still to come</p></section>
  <section><h2>Students</h2><ul class="list">${studs.map(s => `<li class="stud"><div><b>${esc(s.name)}</b> <span class="muted small">${esc(s.subject || '')} · ${lkr(s.rate || rate)}</span>${s.next ? `<div class="small">Next: ${esc(s.next)}</div>` : ''}</div><button class="btn sm" data-log="${s.id}">+ Session</button><button class="x" data-edit="${s.id}" aria-label="Edit">Edit</button></li>`).join('') || '<li class="muted">Add your students below.</li>'}</ul>
  <form id="sf" class="grid"><input type="hidden" name="id"><label>Name<input name="name" required></label><label>Subject / grade<input name="subject"></label>
  <label>Rate per session (blank = default)<input name="rate" type="number" min="0" step="50"></label><label>Where we stopped / next topic<input name="next"></label><button class="btn">Save student</button></form></section>
  <section><h2>Sessions</h2><ul class="list">${ses.slice(0, 40).map(s => `<li><span class="t">${esc(s.date.slice(5))}</span> ${esc((S.item('jumana', 'students', s.sid) || {}).name || 'Student')} · ${lkr(s.amount)} <label class="chk small"><input type="checkbox" data-paid="${s.id}" ${s.paid ? 'checked' : ''}> paid</label><button class="x" data-rm="${s.id}">×</button></li>`).join('') || '<li class="muted">No sessions yet.</li>'}</ul></section>
  <section><h2>By month</h2><ul class="list">${Object.keys(months).sort().reverse().slice(0, 12).map(k => `<li>${k} <b>${lkr(months[k])}</b></li>`).join('') || '<li class="muted">—</li>'}</ul></section>
  <section><h2>Default rate</h2><form id="rf" class="inline"><input name="rate" type="number" min="0" step="50" value="${rate}"><button class="btn sm ghost">Save</button></form><p class="muted small">Used for every new session unless a student has their own rate. Old sessions keep the amount they were logged with.</p></section>`, me);
  on(el, 'click', '[data-log]', (e, t) => {
    const s = S.item('jumana', 'students', t.dataset.log);
    const m = modal(`<h2 class="display">Session with ${esc(s.name)}</h2><form id="ls" class="stack"><label>Date<input type="date" name="date" value="${today()}" required></label><label>Where did you stop?<input name="next" value="${esc(s.next || '')}"></label><button class="btn wide">Log ${lkr(s.rate || rate)}</button></form>`, 'form');
    $('[data-close]', m).remove();
    $('#ls', m).onsubmit = ev => { ev.preventDefault(); const f = formData(ev.target); const x = S.put('jumana', 'sessions', { sid: s.id, date: f.date, amount: +(s.rate || rate), paid: false }); S.put('jumana', 'students', Object.assign(s, { next: f.next })); award(me, 'sess|' + x.id, 10, 2, 'Tutoring session'); closeModal(); toast('Logged ' + lkr(s.rate || rate)); reload(); };
  });
  on(el, 'click', '[data-edit]', (e, t) => { const s = S.item('jumana', 'students', t.dataset.edit), f = $('#sf', el); ['id', 'name', 'subject', 'rate', 'next'].forEach(k => { f.elements[k].value = s[k] || ''; }); f.scrollIntoView({ behavior: 'smooth' }); });
  on(el, 'change', '[data-paid]', (e, t) => { const s = S.item('jumana', 'sessions', t.dataset.paid); S.put('jumana', 'sessions', Object.assign(s, { paid: t.checked })); reload(); });
  on(el, 'click', '[data-rm]', (e, t) => { S.del('jumana', 'sessions', t.dataset.rm); toast('Session deleted'); reload(); });
  $('#sf', el).onsubmit = e => { e.preventDefault(); const f = formData(e.target); if (!f.id) delete f.id; f.rate = f.rate ? +f.rate : ''; S.put('jumana', 'students', f); reload(); };
  $('#rf', el).onsubmit = e => { e.preventDefault(); const v = +formData(e.target).rate; if (v > 0) { S.set('jumana', 'rate', v); toast('Default rate ' + lkr(v)); reload(); } };
}

// ---------- CAREER (simple): 3 honest questions → a clear answer ----------
const CAREER_Q = [
  ['time', 'Can she free up Sundays for 3 months without dropping rest, cooking or study?', 'Sunday at BioLoom = 7 working days a week.'],
  ['money', 'Is the fee (once known) affordable without stress?', 'Fee isn\'t published. Ask BioLoom.'],
  ['want', 'Does she actually want hands-on lab experience now?', 'Lab skills + a mentor reference help for lab jobs later.']
];
function career(me) {
  const a = S.get('jumana', 'career2', {});
  const yes = CAREER_Q.filter(([k]) => a[k] === 'y').length, answered = CAREER_Q.filter(([k]) => a[k]).length;
  const verdict = answered < 3 ? null : yes === 3 ? ['🟢', 'Go for it', 'All three are a yes. Apply, and block Sundays in the Week plan.'] : yes === 2 ? ['🟡', 'Maybe later', 'Close. Fix the "no" first, or wait for the next intake after exams.'] : ['🔵', 'Not now', 'Keep Sundays free for rest. Your degree comes first. The door stays open.'];
  const el = frame('Career', `
  <section class="card hero"><div class="big-emoji">🧪</div><h2 class="display" style="font-size:20px;text-transform:none;letter-spacing:0;color:var(--fg)">BioLoom Sunday internship?</h2>
  <p class="small">Molecular Diagnostics lab: every Sunday for 3 months (PCR, cloning, lab QC). <a href="https://internships.bioloomislands.com/#sunday-pathway" target="_blank" rel="noopener">Details</a></p></section>
  ${CAREER_Q.map(([k, q, hint]) => `<section class="card"><p><b>${q}</b></p><p class="muted small">${hint}</p><div class="row2"><button class="btn ${a[k] === 'y' ? '' : 'ghost'}" data-c="${k}|y">Yes</button><button class="btn ${a[k] === 'n' ? '' : 'ghost'}" data-c="${k}|n">No</button></div></section>`).join('')}
  ${verdict ? `<section class="card center verdict"><div class="big-emoji">${verdict[0]}</div><div class="display big">${verdict[1]}</div><p>${verdict[2]}</p></section>` : `<p class="muted small center">Answer all 3 to see the answer.</p>`}
  <button class="btn ghost wide" data-cask>✨ Talk it through with the coach</button>`, me);
  on(el, 'click', '[data-c]', (e, b) => { const [k, v] = b.dataset.c.split('|'); const n = Object.assign({}, S.get('jumana', 'career2', {}), { [k]: v }); S.set('jumana', 'career2', n); sfx('tick'); if (CAREER_Q.every(([q]) => n[q])) { award(me, 'career|decided', 20, 5, 'Made a career decision', { quiet: true }); burst(40); } reloadKeep(); });
  on(el, 'click', '[data-cask]', () => coachSend('Help me think through the BioLoom Sunday internship decision in a few simple questions.'));
}
function reloadKeep() { const y = window.scrollY; render(); window.scrollTo(0, y); }

// ---------- INCOME (Akmal) ----------
const STAGES = [['lead', 'Contacted'], ['quoted', 'Quoted'], ['won', 'Won'], ['paid', 'Paid'], ['lost', 'Lost']];
function income(me) {
  const leads = S.list('akmal', 'leads');
  const target = +S.get('akmal', 'target', 0);
  const paid = leads.filter(x => x.stage === 'paid' && (x.paidOn || '').startsWith(month())).reduce((a, x) => a + (+x.value || 0), 0);
  const open = leads.filter(x => ['lead', 'quoted', 'won'].includes(x.stage)).reduce((a, x) => a + (+x.value || 0), 0);
  const el = frame('Income', `
  <section><h2>This month</h2><p class="big">${lkr(paid)}</p>${target ? `<div class="meter ${paid >= target ? 'ok' : 'mid'}"><div class="bar"><i style="width:${Math.min(100, paid / target * 100)}%"></i></div><p class="muted small">Target ${lkr(target)} · ${lkr(Math.max(0, target - paid))} to go · ${lkr(open)} in open deals</p></div>` : ''}
  <form id="tg" class="inline"><input name="t" type="number" min="0" step="1000" placeholder="Monthly target (LKR)" value="${target || ''}"><button class="btn sm ghost">Set target</button></form></section>
  ${STAGES.map(([k, n]) => { const xs = leads.filter(x => x.stage === k).sort((a, b) => (a.next || '9').localeCompare(b.next || '9')); return xs.length || k !== 'lost' ? `<section><h2>${n} <span class="muted small">${xs.length}</span></h2><ul class="list">${xs.map(x => `<li class="stud"><div><b>${esc(x.name)}</b> <span class="muted small">${esc(x.what || '')} · ${lkr(x.value)}</span>${x.next ? `<div class="small ${daysUntil(x.next) < 0 ? 'warn' : ''}">Follow up ${esc(x.next)}</div>` : ''}</div><select data-stage="${x.id}">${STAGES.map(([s, l]) => `<option value="${s}" ${s === k ? 'selected' : ''}>${l}</option>`).join('')}</select></li>`).join('') || '<li class="muted">—</li>'}</ul></section>` : ''; }).join('')}
  <section><h2>Add a lead</h2><form id="lf2" class="grid"><label>Who<input name="name" required placeholder="e.g. Dental clinic, Dehiwala"></label><label>What<input name="what" placeholder="Website + monthly social media"></label>
  <label>Value (LKR)<input name="value" type="number" min="0" step="1000"></label><label>Follow up on<input name="next" type="date"></label><button class="btn">Add</button></form></section>
  <section><h2>Ideas that use what you already do</h2><ul class="list small"><li>Websites / PWAs for local clinics, tutors, salons and shops: build fee + monthly hosting and care.</li><li>Monthly social media management for the same businesses.</li><li>Sell this planner to other tutors on Jumana's matching platform once she's used it for a month.</li><li>Ask Terminus about commission on clients you bring in.</li></ul></section>`, me);
  $('#tg', el).onsubmit = e => { e.preventDefault(); S.set('akmal', 'target', +formData(e.target).t || 0); reload(); };
  $('#lf2', el).onsubmit = e => { e.preventDefault(); const f = formData(e.target); f.value = +f.value || 0; f.stage = 'lead'; S.put('akmal', 'leads', f); reload(); };
  on(el, 'change', '[data-stage]', (e, t) => { const x = S.item('akmal', 'leads', t.dataset.stage); x.stage = t.value; if (t.value === 'paid' && !x.paidOn) x.paidOn = today(); S.put('akmal', 'leads', x); reload(); });
}

// ---------- SHOP + MEALS (shared) ----------
function shop(me) {
  const items = S.list('shared', 'shop').sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || a.u - b.u);
  const meals = S.get('shared', 'meals', {});
  const el = frame('Shopping and meals', `
  <section><form id="sh" class="inline"><input name="text" placeholder="Add an item" required autocomplete="off"><button class="btn sm">Add</button></form>
  <ul class="list">${items.map(x => `<li class="${x.done ? 'done' : ''}"><label class="chk"><input type="checkbox" data-t="${x.id}" ${x.done ? 'checked' : ''}> ${esc(x.text)}</label><span class="muted small">${NAME[x.by] || ''}</span></li>`).join('') || '<li class="muted">List is empty.</li>'}</ul>
  ${items.some(x => x.done) ? '<button class="btn sm ghost" data-clear>Clear ticked items</button>' : ''}</section>
  <section><h2>This week's dinners</h2><p class="muted small">Cook once on Sunday, eat twice. Whoever is free cooks.</p>
  <form id="ml" class="grid">${DAYS.map((n, i) => `<label>${n}<input name="d${i}" value="${esc(meals['d' + i] || '')}" placeholder="—"></label>`).join('')}</form></section>`, me);
  $('#sh', el).onsubmit = e => { e.preventDefault(); S.put('shared', 'shop', { text: formData(e.target).text, by: me, done: false }); reload(); setTimeout(() => { const i = $('#sh input'); if (i) i.focus(); }, 0); };
  on(el, 'change', '[data-t]', (e, t) => { const x = S.item('shared', 'shop', t.dataset.t); S.put('shared', 'shop', Object.assign(x, { done: t.checked })); reload(); });
  on(el, 'click', '[data-clear]', () => { items.filter(x => x.done).forEach(x => S.del('shared', 'shop', x.id)); reload(); });
  $('#ml', el).addEventListener('change', e => S.set('shared', 'meals', formData(e.currentTarget)));
}


// ---------- WEEK: one day at a time, both of you side by side, gamified ----------
const KIND_STYLE = { work: ['💼', '#3a3270'], study: ['📚', '#2b6cff'], tutor: ['🎓', '#1cb0f6'], cook: ['🍳', '#ff9600'], exercise: ['💪', '#16a37f'], side: ['🚀', '#7c3aed'], intern: ['🧪', '#16a37f'], us: ['💞', '#e0457b'], rest: ['😴', '#5b4fa8'], other: ['📌', '#5b4fa8'] };
const FULL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dur = b => { const s = mins(b.start), e = mins(b.end); return e > s ? e - s : e + 1440 - s; }; // overnight-safe
const blkEnd = b => mins(b.end) > mins(b.start) ? mins(b.end) : 1440;
// guess the type from the title, so "Date night" is 💞 not 📚
function guessKind(t) {
  t = (t || '').toLowerCase();
  const m = [[/date|us time|together|movie/, 'us'], [/gym|run|workout|walk|exercise|yoga|swim/, 'exercise'], [/study|revise|revision|exam|lecture|assignment|read/, 'study'], [/tutor|student|lesson/, 'tutor'], [/cook|meal|lunch|dinner|breakfast|prep/, 'cook'], [/work|office|terminus|shift|meeting/, 'work'], [/sleep|nap|rest|relax/, 'rest'], [/intern|lab|bioloom/, 'intern'], [/side|freelance|client|app|build/, 'side']];
  for (const [re, k] of m) if (re.test(t)) return k;
  return null;
}
function dayBlocks(d) { return S.list('shared', 'blocks').filter(b => +b.day === d).sort((a, b) => mins(a.start) - mins(b.start)); }
function forWho(who, d) { return dayBlocks(d).filter(b => b.who === who || b.who === 'both'); }
function overlaps(who, d, start, end, skipId) {
  const s = mins(start), e = mins(end) > mins(start) ? mins(end) : 1440;
  const pool = who === 'both' ? dayBlocks(d) : forWho(who, d);
  return pool.find(b => b.id !== skipId && mins(b.start) < e && blkEnd(b) > s);
}
// gamification: 3 weekly planning quests, a perfect-week bonus
function plannedDays(who) { return [0, 1, 2, 3, 4, 5, 6].filter(d => forWho(who, d).some(b => b.kind !== 'work')).length; }
function usMinutes() { return S.list('shared', 'blocks').filter(b => b.who === 'both' || b.kind === 'us').reduce((a, b) => a + dur(b), 0); }
function weekQuests(me) {
  const pd = plannedDays(me), us = usMinutes(), rest = [0, 1, 2, 3, 4, 5, 6].some(d => forWho(me, d).some(b => b.kind === 'rest'));
  return [
    { k: 'plan5', label: 'Plan 5 days', p: Math.min(5, pd), of: 5, xp: 30, h: 6 },
    { k: 'us2', label: '2h us-time', p: Math.min(120, us), of: 120, xp: 30, h: 8, fmt: v => Math.round(v / 6) / 10 + 'h' },
    { k: 'rest', label: 'Plan rest', p: rest ? 1 : 0, of: 1, xp: 15, h: 3 }
  ];
}
function weekRewards(me) {
  const wk = weekKey();
  weekQuests(me).forEach(q => { if (q.p >= q.of && award(me, 'wq|' + q.k + '|' + wk, q.xp, q.h, 'Week quest: ' + q.label, { quiet: true })) { burst(70); sfx('fanfare'); toastBig(`✅ ${q.label}! +${q.xp} XP`); } });
  if (weekQuests(me).every(q => q.p >= q.of) && award(me, 'wqall|' + wk, 50, 15, 'Perfect week plan', { quiet: true })) setTimeout(() => { burst(140); sfx('chest'); modal(`<div class="chest">🗓️</div><h2 class="display">Perfect week planned!</h2><p>Planned, balanced, with time for each other. <b>+50 XP · +15 💗</b></p>`); }, 900);
}
function week(me) {
  const d = param('d') != null ? Math.max(0, Math.min(6, +param('d') || 0)) : dow(new Date());
  const isToday = d === dow(new Date());
  const both = dayBlocks(d).filter(b => b.who === 'both');
  const nowM = mins(nowHM());
  const block = b => { const [e, c] = KIND_STYLE[b.kind] || KIND_STYLE.other; const live = isToday && mins(b.start) <= nowM && nowM < blkEnd(b); return `<button class="blk ${live ? 'live' : ''}" style="--k:${c}" data-blk="${b.id}"><span class="be">${e}</span><span class="bt"><b>${esc(b.title)}</b><small>${esc(b.start)}–${esc(b.end)}${live ? ' · now' : ''}</small></span></button>`; };
  const col = who => { const xs = dayBlocks(d).filter(b => b.who === who); return `<div class="wcol"><div class="whead">${avatar(who, 26)} <b>${who === me ? 'Me' : NAME[who]}</b></div>${xs.map(block).join('') || `<button class="free" data-quick="${who}">Free 🌿<small>tap to plan</small></button>`}</div>`; };
  const wq = weekQuests(me), qdone = wq.filter(q => q.p >= q.of).length;
  const dots = DAYS.map((n, i) => forWho(me, i).some(b => b.kind !== 'work'));
  const el = frame('Week', `
  ${seg([['#plan', '✅ Tasks'], ['#week', '🗓️ Week']], '#week')}
  <section class="card wq"><div class="row-between"><h2 style="margin:0">🎯 Week quests</h2><span class="tag">${qdone}/3 done</span></div>
  <div class="quests">${wq.map(q => `<div class="quest ${q.p >= q.of ? 'done' : ''}">${ring(q.p, q.of, q.label)}<span>${q.p >= q.of ? '✓ ' : ''}${esc(q.label)}</span><small class="muted">${q.fmt ? q.fmt(q.p) : q.p}/${q.fmt ? q.fmt(q.of) : q.of} · +${q.xp} XP</small></div>`).join('')}</div></section>
  <div class="daypick">${DAYS.map((n, i) => `<a href="#week?d=${i}" class="${i === d ? 'on' : ''} ${i === dow(new Date()) ? 'now' : ''}"><b>${n}</b><i class="${dots[i] ? 'dot' : ''}"></i></a>`).join('')}</div>
  <div class="row-between"><h2 class="dayname">${isToday ? 'Today' : FULL_DAYS[d]}</h2><button class="chip" data-copy>📋 Copy day</button></div>
  ${both.length ? `<div class="both-row"><div class="whead">💞 <b>Together</b></div>${both.map(block).join('')}</div>` : ''}
  <div class="wgrid">${col(me)}${col(other(me))}</div>
  <button class="btn wide" data-addblk>+ Plan ${isToday ? 'today' : FULL_DAYS[d]} · +5 XP</button>
  <p class="muted small center">💬 Or tell ✨ "Jumana studies 7–9pm every weekday"</p>`, me);
  on(el, 'click', '[data-addblk]', () => blockSheet(me, d));
  on(el, 'click', '[data-quick]', (e, b) => blockSheet(me, d, null, b.dataset.quick));
  on(el, 'click', '[data-blk]', (e, b) => blockSheet(me, d, b.dataset.blk));
  on(el, 'click', '[data-copy]', () => {
    const src = dayBlocks(d).filter(b => b.kind !== 'work'); if (!src.length) return toast('Nothing to copy on this day');
    const m = modal(`<h2 class="display">Copy ${FULL_DAYS[d]} to…</h2><div class="chips wrap" id="cp">${DAYS.map((n, i) => i === d ? '' : `<button class="chip" data-v="${i}">${n}</button>`).join('')}</div><button class="btn wide" data-go>Copy ${src.length} block${src.length > 1 ? 's' : ''}</button>`, 'form');
    $('[data-close]', m).remove(); on(m, 'click', '#cp .chip', (e2, c) => c.classList.toggle('on'));
    $('[data-go]', m).onclick = () => { const to = $$('#cp .chip.on', m).map(c => +c.dataset.v); if (!to.length) return toast('Pick a day'); to.forEach(t => src.forEach(b => { if (!dayBlocks(t).some(x => x.title === b.title && x.start === b.start && x.who === b.who)) S.put('shared', 'blocks', { who: b.who, kind: b.kind, title: b.title, start: b.start, end: b.end, day: t }); })); closeModal(); sfx('coin'); burst(30); toast(`📋 Copied to ${to.length} day${to.length > 1 ? 's' : ''}`); weekRewards(me); reloadKeep(); };
  });
}
function blockSheet(me, d, id, forWhoDefault) {
  const b = id ? S.item('shared', 'blocks', id) : { who: forWhoDefault || me, kind: '', start: '19:00', end: '20:00', title: '' };
  if (!b) return;
  let who = b.who, kind = b.kind, rep = 'one', kindTouched = !!id;
  const m = modal(`<h2 class="display">${id ? 'Edit' : 'Plan'} · ${FULL_DAYS[d]}</h2><form id="bk" class="stack">
  <input name="title" value="${esc(b.title)}" placeholder="What? e.g. Study, Gym, Date night" required autocomplete="off">
  ${id ? '' : `<div class="chips" data-g="sugg">${['📚 Study', '💪 Gym', '💞 Date night', '🍳 Cook', '🎓 Tutoring', '😴 Rest'].map(s => `<button type="button" class="chip" data-v="${s.slice(s.indexOf(' ') + 1)}">${s}</button>`).join('')}</div>`}
  <div class="chips" data-g="who">${[[me, 'Me'], [other(me), NAME[other(me)]], ['both', 'Together 💞']].map(([w, l]) => `<button type="button" class="chip ${w === who ? 'on' : ''}" data-v="${w}">${l}</button>`).join('')}</div>
  <div class="chips wrap" data-g="kind">${Object.entries(KIND_STYLE).map(([k, [e]]) => `<button type="button" class="chip ${k === kind ? 'on' : ''}" data-v="${k}">${e} ${KINDS[k]}</button>`).join('')}</div>
  <div class="row2"><label>From<input name="start" type="time" value="${b.start}" required></label><label>To<input name="end" type="time" value="${b.end}" required></label></div>
  <div id="bwarn" class="small warn"></div>
  ${id ? '' : `<div class="chips" data-g="rep">${[['one', 'Just ' + DAYS[d]], ['wk', 'Mon–Fri'], ['all', 'Every day']].map(([k, l]) => `<button type="button" class="chip ${k === 'one' ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>`}
  <button class="btn wide">${id ? 'Save' : 'Add it ✨'}</button>${id ? '<button type="button" class="btn ghost wide" data-rm>Delete</button>' : ''}</form>`, 'form');
  $('[data-close]', m).remove();
  const f = $('#bk', m);
  const setKind = k => { kind = k; $$('[data-g=kind] .chip', m).forEach(x => x.classList.toggle('on', x.dataset.v === k)); };
  const setWho = w => { who = w; $$('[data-g=who] .chip', m).forEach(x => x.classList.toggle('on', x.dataset.v === w)); };
  const check = () => { const o = overlaps(who, d, f.start.value, f.end.value, id); $('#bwarn', m).textContent = o ? `⚠️ Overlaps "${o.title}" (${o.start}–${o.end}). You can still add it.` : ''; };
  on(m, 'click', '[data-g] .chip', (e, c) => {
    const g = c.parentNode.dataset.g, v = c.dataset.v;
    if (g === 'sugg') { f.title.value = v; const k = guessKind(v); if (k) setKind(k); if (k === 'us') setWho('both'); return check(); }
    if (g === 'who') { setWho(v); if (v === 'both' && !kindTouched) setKind('us'); }
    if (g === 'kind') { kindTouched = true; setKind(v); }
    if (g === 'rep') { rep = v; $$('.chip', c.parentNode).forEach(x => x.classList.toggle('on', x === c)); }
    check();
  });
  f.title.addEventListener('input', () => { if (!kindTouched) { const k = guessKind(f.title.value); if (k) setKind(k); } });
  f.start.addEventListener('change', check); f.end.addEventListener('change', check);
  check();
  f.onsubmit = e => {
    e.preventDefault(); const x = formData(f);
    if (x.end === x.start) return toast('Start and end are the same');
    const k = kind || guessKind(x.title) || 'other';
    if (id) { S.put('shared', 'blocks', Object.assign(b, { who, kind: k, title: x.title, start: x.start, end: x.end })); sfx('tick'); }
    else {
      const days = rep === 'wk' ? [0, 1, 2, 3, 4] : rep === 'all' ? [0, 1, 2, 3, 4, 5, 6] : [d];
      days.forEach(dd => S.put('shared', 'blocks', { who, kind: k, title: x.title, start: x.start, end: x.end, day: dd }));
      const n = S.list(me, 'xp').filter(y => y.id.startsWith('wblk|' + today() + '|')).length;
      if (n < 6) award(me, 'wblk|' + today() + '|' + n, 5, 1, 'Planned ' + x.title, { x: innerWidth / 2, y: innerHeight * .5 }); else sfx('tick');
      if (who === 'both' || k === 'us') { sfx('love'); burst(40); notifyPartner(`💞 ${NAME[me]} planned: ${x.title}`, `${DAYS[d]} ${x.start}–${x.end}`, '#week?d=' + d); }
      else if (who !== me) notifyPartner(`🗓️ ${NAME[me]} added to your week`, `${x.title} · ${DAYS[d]} ${x.start}`, '#week?d=' + d);
    }
    closeModal(); weekRewards(me); reloadKeep();
  };
  const rm = $('[data-rm]', m); if (rm) rm.onclick = () => { S.del('shared', 'blocks', id); sfx('undo'); closeModal(); reloadKeep(); };
  setTimeout(() => { if (!id) f.title.focus(); }, 60);
}
/* Our Week v2: features (home, plan, habits, us, coach, more, settings, router). */

// ---------- tasks ----------
const PRI_XP = t => t.pri ? [15, 3] : [10, 2];
function tasks() { return S.list('shared', 'tasks'); }
function openTasks(filter) { return tasks().filter(t => !t.done && (!filter || filter(t))); }
function bucket(t) {
  if (!t.due) return 'Someday';
  const n = daysUntil(t.due);
  return n < 0 ? 'Overdue' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 7 ? 'This week' : 'Later';
}
const BUCKETS = ['Overdue', 'Today', 'Tomorrow', 'This week', 'Later', 'Someday'];
function sortTasks(a, b) { return (a.due || '9999').localeCompare(b.due || '9999') || (b.pri ? 1 : 0) - (a.pri ? 1 : 0) || (a.time || '99').localeCompare(b.time || '99') || a.u - b.u; }
function addTask(t) {
  if (t.who && S.me && t.who !== S.me) notifyPartner(`📝 New task from ${NAME[S.me]}`, t.title + (t.due === today() ? ' (today)' : ''), '#plan');
  return S.put('shared', 'tasks', { title: t.title, who: t.who || S.me, due: t.due || '', time: t.time || '', pri: !!t.pri, repeat: t.repeat || '', notes: t.notes || '', done: false, by: S.me });
}
function completeTask(id, me, ev) {
  const t = S.item('shared', 'tasks', id); if (!t || t.done) return;
  S.put('shared', 'tasks', Object.assign(t, { done: true, doneBy: me, doneAt: today() }));
  const [x, h] = PRI_XP(t);
  award(me, 'task|' + id, x, h, 'Done: ' + t.title, ev ? { x: ev.clientX, y: ev.clientY - 30 } : {});
  setTimeout(() => dayCompleteCheck(me), 450);
  if (t.repeat && t.due) addTask(Object.assign({}, t, { id: undefined, due: addDays(t.due, t.repeat === 'daily' ? 1 : t.repeat === 'weekly' ? 7 : 30) }));
  checkQuests(me);
}
function uncompleteTask(id, me) { const t = S.item('shared', 'tasks', id); if (!t) return; S.put('shared', 'tasks', Object.assign(t, { done: false })); unaward(t.doneBy || me, 'task|' + id); }
function taskRow(t, me) {
  const late = t.due && daysUntil(t.due) < 0;
  return `<li class="task ${t.done ? 'done' : ''} ${t.pri ? 'pri' : ''}" data-id="${t.id}">
  <button class="tick" data-tick="${t.id}" aria-label="${t.done ? 'Undo' : 'Done'}">${t.done ? '✓' : ''}</button>
  <div class="tb" data-open="${t.id}"><div class="tt">${t.pri ? '⭐ ' : ''}${esc(t.title)}</div>
  <div class="tm">${t.who === 'both' ? '<span class="who both">Both</span>' : t.who !== me ? `<span class="who ${t.who}">${NAME[t.who]}</span>` : ''}${t.due ? `<span class="${late ? 'warn' : ''}">${bucket(t) === 'Today' ? 'Today' : bucket(t) === 'Tomorrow' ? 'Tomorrow' : fmtDate(t.due)}${t.time ? ' · ' + esc(t.time) : ''}</span>` : ''}${t.repeat ? `<span>🔁 ${t.repeat}</span>` : ''}</div></div></li>`;
}
function bindTasks(el, me) {
  on(el, 'click', '[data-tick]', (e, b) => {
    const t = S.item('shared', 'tasks', b.dataset.tick); if (!t || b.dataset.busy) return;
    b.dataset.busy = '1';
    const shownDone = b.closest('.task').classList.contains('done'); // act on what the user sees, so a double tap never undoes
    if (shownDone && t.done) uncompleteTask(t.id, me); else if (!shownDone && !t.done) { b.classList.add('pop'); completeTask(t.id, me, e); }
    setTimeout(reloadKeep, 260);
  });
  on(el, 'click', '[data-open]', (e, b) => editTask(b.dataset.open, me));
}
function editTask(id, me) {
  const t = id ? S.item('shared', 'tasks', id) : { who: me, due: today() };
  const m = modal(`<h2 class="display">${id ? 'Edit task' : 'New task'}</h2><form id="tk" class="stack">
  <input name="title" value="${esc(t.title || '')}" placeholder="What needs doing?" required>
  <div class="chips" data-group="who">${['akmal', 'jumana', 'both'].map(w => `<button type="button" class="chip ${t.who === w ? 'on' : ''}" data-v="${w}">${w === me ? 'Me' : NAME[w]}</button>`).join('')}</div>
  <div class="row2"><label>Date<input name="due" type="date" value="${esc(t.due || '')}"></label><label>Time<input name="time" type="time" value="${esc(t.time || '')}"></label></div>
  <div class="row2"><label>Repeat<select name="repeat">${[['', 'No'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']].map(([v, l]) => `<option value="${v}" ${t.repeat === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <label class="chk"><input type="checkbox" name="pri" ${t.pri ? 'checked' : ''}> ⭐ Priority</label></div>
  <textarea name="notes" rows="2" placeholder="Notes">${esc(t.notes || '')}</textarea>
  <button class="btn wide">Save</button>${id ? '<button type="button" class="btn ghost wide" data-del>Delete</button>' : ''}</form>`, 'form');
  $('[data-close]', m).remove();
  let who = t.who || me;
  on(m, 'click', '[data-group=who] .chip', (e, b) => { who = b.dataset.v; $$('[data-group=who] .chip', m).forEach(x => x.classList.toggle('on', x === b)); });
  $('#tk', m).onsubmit = e => { e.preventDefault(); const f = formData(e.target); const o = { title: f.title, who, due: f.due, time: f.time, repeat: f.repeat, pri: !!f.pri, notes: f.notes }; if (id) S.put('shared', 'tasks', Object.assign(t, o)); else addTask(o); closeModal(); reloadKeep(); };
  const d = $('[data-del]', m); if (d) d.onclick = () => { S.del('shared', 'tasks', id); closeModal(); reloadKeep(); };
  setTimeout(() => { if (!id) $('#tk input', m).focus(); }, 50);
}
function quickAdd(el, me, defaultDue) {
  const f = $('.qa', el); if (!f) return;
  let who = me, due = defaultDue;
  on(f, 'click', '[data-who]', (e, b) => { who = b.dataset.who; $$('[data-who]', f).forEach(x => x.classList.toggle('on', x === b)); });
  on(f, 'click', '[data-due]', (e, b) => { due = b.dataset.due === 'none' ? '' : addDays(today(), +b.dataset.due); $$('[data-due]', f).forEach(x => x.classList.toggle('on', x === b)); });
  f.onsubmit = e => { e.preventDefault(); const t = $('input', f).value.trim(); if (!t) return; addTask({ title: t, who, due }); sfx('tick'); reloadKeep(); setTimeout(() => { const i = $('.qa input'); if (i) i.focus(); }, 30); };
}
function qaForm(me, compact) {
  return `<form class="qa card"><div class="qrow"><input placeholder="Add a task…" autocomplete="off" enterkeyhint="done"><button class="btn round" aria-label="Add">+</button></div>
  ${compact ? '' : `<div class="chips small"><button type="button" class="chip on" data-who="${me}">Me</button><button type="button" class="chip" data-who="${other(me)}">${NAME[other(me)]}</button><button type="button" class="chip" data-who="both">Both</button><span class="sep"></span><button type="button" class="chip on" data-due="0">Today</button><button type="button" class="chip" data-due="1">Tomorrow</button><button type="button" class="chip" data-due="none">Someday</button></div>`}</form>`;
}

// ---------- habits ----------
const HABIT_IDEAS = [['💧', 'Drink 8 glasses of water'], ['💪', '10-min workout'], ['📖', 'Study 30 minutes'], ['🕌', 'Pray on time'], ['📿', 'Read 1 page of Quran'], ['😴', 'Sleep by 11pm'], ['🚶', 'Walk 20 minutes'], ['📵', 'No phone in bed'], ['💸', 'No impulse spending'], ['🥗', 'Eat a fruit or veg'], ['🙏', 'Say one thing I\'m grateful for'], ['💌', 'Send a sweet message']];
function habits(who) { return S.list('shared', 'habits').filter(h => !who || h.who === who || h.who === 'both').sort((a, b) => a.u - b.u); }
const dueOn = (h, d) => !h.days || !h.days.length || h.days.includes(dow(parseD(d)));
const hlogKey = (h, who, d) => h.id + '|' + (h.who === 'both' ? who + '|' : '') + d;
function hDone(h, who, d) { return !!S.item('shared', 'hlog', hlogKey(h, who, d)); }
function hStreak(h, who) {
  const d = new Date(); if (!hDone(h, who, iso(d))) d.setDate(d.getDate() - 1);
  let n = 0, sinceSkip = 7;
  for (let i = 0; i < 1000; i++) {
    const s = iso(d);
    if (dueOn(h, s)) { if (hDone(h, who, s)) { n++; sinceSkip++; } else if (sinceSkip >= 7) sinceSkip = 0; else break; }
    d.setDate(d.getDate() - 1);
    if (h.u && d.getTime() < h.u - 864e5) break;
  }
  return n;
}
function todaysHabits(who) { return habits(who).filter(h => dueOn(h, today())); }
function toggleHabit(hid, me, ev) {
  const h = S.item('shared', 'habits', hid); if (!h) return;
  const k = hlogKey(h, me, today());
  if (S.item('shared', 'hlog', k)) { S.del('shared', 'hlog', k); unaward(me, 'hab|' + k); return; }
  S.put('shared', 'hlog', { id: k, hid, who: me, date: today() });
  award(me, 'hab|' + k, 5, 1, h.name, ev ? { x: ev.clientX, y: ev.clientY - 30 } : {});
  const all = todaysHabits(me);
  if (all.length > 1 && all.every(x => hDone(x, me, today()))) setTimeout(() => { if (award(me, 'perfect|' + today(), 15, 3, 'All habits done', { quiet: true })) { burst(50); sfx('coin'); toast('Perfect habit day! +15 XP +3 💗'); } }, 350);
  checkQuests(me);
  setTimeout(() => dayCompleteCheck(me), 450);
}
function habitRing(h, me, big) {
  const done = hDone(h, me, today()), st = hStreak(h, me);
  return `<button class="hab ${done ? 'done' : ''} ${big ? 'big' : ''}" data-hab="${h.id}" title="${esc(h.name)}"><span class="he">${esc(h.emoji || '⭐')}</span>${st > 1 ? `<span class="hs">🔥${st}</span>` : ''}${big ? `<span class="hn">${esc(h.name)}</span>` : ''}</button>`;
}

// ---------- daily quests (auto-claimed, nothing to remember) ----------
function questState(me) {
  const d = today();
  const doneToday = tasks().filter(t => t.done && t.doneBy === me && t.doneAt === d).length;
  const hs = todaysHabits(me), hd = hs.filter(h => hDone(h, me, d)).length;
  const third = hash(d + me) % 2 === 0
    ? { label: "Answer today's question", done: !!S.item('shared', 'answers', d + '|' + me), go: '#us' }
    : { label: 'Send a love note', done: S.list('shared', 'love').some(n => n.from === me && n.date === d), go: '#us?t=notes' };
  return [
    { label: 'Finish 3 tasks', p: Math.min(3, doneToday), of: 3, done: doneToday >= 3, go: '#plan' },
    { label: hs.length ? 'Tick all your habits' : 'Add your first habit', p: hs.length ? hd : 0, of: hs.length || 1, done: hs.length > 0 && hd === hs.length, go: '#habits' },
    Object.assign({ p: third.done ? 1 : 0, of: 1 }, third)
  ];
}
function checkQuests(me) {
  setTimeout(() => {
    const q = questState(me);
    if (q.every(x => x.done)) {
      const h = 10 + hash(today() + me + 'chest') % 16;
      if (award(me, 'chest|' + today(), 20, h, 'Daily chest', { quiet: true })) {
        burst(80); sfx('chest');
        modal(`<div class="chest">🎁</div><h2 class="display">Daily chest!</h2><p>All 3 quests done. You found <b>${h} 💗</b> and <b>20 XP</b>.</p><p class="muted small">Spend hearts on love coupons in Us → Rewards.</p>`);
      }
    }
  }, 500);
}
function ring(p, of, label) {
  const r = 16, c = 2 * Math.PI * r, f = of ? Math.min(1, p / of) : 0;
  return `<svg viewBox="0 0 40 40" class="ring" aria-label="${esc(label)}"><circle cx="20" cy="20" r="${r}" class="rbg"/><circle cx="20" cy="20" r="${r}" class="rfg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}"/></svg>`;
}

// ---------- special dates ----------
function nextOccur(d) {
  if (!d.yearly) return d.date;
  const [, m, day] = d.date.split('-'); let y = +today().slice(0, 4);
  let s = `${y}-${m}-${day}`; if (daysUntil(s) < 0) s = `${y + 1}-${m}-${day}`; return s;
}
function upcomingDates() { return S.list('shared', 'dates').map(d => Object.assign({}, d, { next: nextOccur(d) })).filter(d => daysUntil(d.next) >= 0).sort((a, b) => a.next.localeCompare(b.next)); }
function wedding() { return S.list('shared', 'dates').find(d => d.kind === 'wedding'); }
function daysTogether() { const w = wedding(); return w ? -daysUntil(w.date) : null; }

// ---------- daily question ----------
const QUESTIONS = [
  'What is one small thing I do that makes you feel loved?', 'What was your favourite moment from our first year of marriage?', 'If we had a free weekend with no plans, what would you want to do?',
  'What is a dream you have never told anyone?', 'What did you want to be when you were 10?', 'Which food reminds you of home the most?', 'What is one habit of mine you secretly find cute?',
  'Where would you love to travel together one day?', 'What is something you want us to get better at as a team?', 'What song reminds you of us?', 'What makes you feel calm after a long day?',
  'What is one thing you are proud of this month?', 'If you could relive one day of your life, which would it be?', 'What is your favourite way to spend a rainy day?', 'Which three words describe our marriage?',
  'What is one thing you would love more help with this week?', 'What did your family do that you want us to do too?', 'What do you want our home to feel like in 5 years?', 'What is your love language, and how can I speak it better?',
  'What is something new you want to learn this year?', 'What is the best gift you have ever received?', 'What scares you a little about the future, and how can I help?', 'When did you first feel sure about us?',
  'What is your comfort movie or show?', 'What would your perfect breakfast be?', 'Which friend has influenced you the most?', 'What is something you would like us to start doing every week?',
  'What is one money goal you want us to reach together?', 'What was the hardest part of this year for you?', 'What is a small win from today?', 'What tradition do you want us to start?',
  'What is one thing about me you would never change?', 'What makes you laugh the hardest?', 'What is a place that feels like "us"?', 'If you wrote a book, what would it be about?',
  'What do you need from me when you are stressed?', 'What is your favourite thing about our weekends?', 'Which dua or prayer means the most to you right now?', 'What is your favourite memory from your childhood?',
  'What would you do with an extra hour every day?', 'What do you admire most about your mother or father?', 'What is one thing you want to stop worrying about?', 'What is the kindest thing someone did for you?',
  'If we opened a small business together, what would it be?', 'What is your favourite smell?', 'What is a skill you wish you had?', 'How do you like to be cheered up?',
  'What is one thing we should celebrate more?', 'What is something you are looking forward to this month?', 'What is the best advice you have ever been given?', 'What is your ideal date night?',
  'Which season do you love most and why?', 'What is something you want to do before our 5th anniversary?', 'What made you smile this week?', 'What should our family motto be?',
  'What chore do you secretly not mind doing?', 'What does a perfect Sunday look like to you?', 'What do you want to remember about this year forever?', 'What is a little luxury you love?', 'What is one way I could make your mornings easier?'
];
function questionFor(d) { const start = parseD('2026-01-01'); const n = Math.round((parseD(d) - start) / 864e5); return QUESTIONS[((n % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length]; }

// ---------- rewards / coupons ----------
const COUPONS = [['☕', 'Breakfast in bed', 40], ['💆', '15-minute massage', 50], ['🍳', 'I cook tonight', 60], ['🧹', 'I do one chore of your choice', 40], ['🎬', 'Movie night, you pick', 30], ['🍦', 'Dessert run', 35], ['🌙', 'Late lie-in, I handle the morning', 50], ['💐', 'Surprise flowers', 80], ['🚗', 'Date night, your choice', 120], ['🛍️', 'Shopping trip, I carry the bags', 90]];

// ---------- HOME ----------
function home(me) {
  const you = other(me), d = today();
  const mine = openTasks(t => (t.who === me || t.who === 'both') && t.due && daysUntil(t.due) <= 0).sort(sortTasks);
  const doneToday = tasks().filter(t => t.done && t.doneAt === d && (t.who === me || t.who === 'both' || t.doneBy === me));
  const yourOpen = openTasks(t => t.who === you && t.due && daysUntil(t.due) <= 0).length;
  const yourDone = tasks().filter(t => t.done && t.doneAt === d && t.doneBy === you).length;
  const yourHab = todaysHabits(you), yourHabDone = yourHab.filter(h => hDone(h, you, d)).length;
  const q = questState(me), cx = coupleXP(), cl = LV(cx, 150), pct = Math.round((cx - lvFloor(cl, 150)) / (lvFloor(cl + 1, 150) - lvFloor(cl, 150)) * 100);
  const unseen = S.list('shared', 'love').filter(n => n.to === me && !n.seen).sort((a, b) => b.u - a.u);
  const fbNew = S.list('shared', 'feedback').filter(f => f.to === me && !f.react).length + S.list('shared', 'fbask').filter(a => a.to === me && !a.done).length;
  const up = upcomingDates()[0], dt = daysTogether();
  const hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const hs = todaysHabits(me);
  const el = frame('Hi ' + NAME[me] + ' 👋', `
  <p class="muted small greet">${greet}! ${pickDay(['Small steps, big love.', 'One thing at a time today.', 'You two make a great team.', 'Done is better than perfect.', 'Rest is productive too.'], 'tag')}</p>
  ${unseen.length ? `<button class="card note-in" data-seen>💌 <b>${NAME[you]} left you ${unseen.length > 1 ? unseen.length + ' love notes' : 'a love note'}</b><span class="muted small">Tap to open</span></button>` : ''}
  ${fbNew ? `<a href="#feedback" class="card countdown"><span class="big-emoji sm">🕊️</span><div><b>${NAME[you]} shared something kind &amp; honest</b><div class="muted small">Tap to read and reply</div></div></a>` : ''}
  <section class="card couple"><div class="cp">${plantSVG(cl, 92)}</div><div class="ci"><div class="ct">${avatar('akmal', 28)}${avatar('jumana', 28)} <b>${coupleTitle(cl)}</b></div>
  <div class="muted small">Couple level ${cl}${dt != null ? ` · ${dt} days married` : ''} · 🔥 ${coupleStreak()}-day team streak</div>
  <div class="xpbar"><i style="width:${pct}%"></i></div><div class="muted small">${lvFloor(cl + 1, 150) - cx} XP until your plant grows</div></div></section>
  <section class="card"><h2>Today's quests</h2><div class="quests">${q.map(x => `<a href="${x.go}" class="quest ${x.done ? 'done' : ''}">${ring(x.p, x.of, x.label)}<span>${x.done ? '✓ ' : ''}${esc(x.label)}</span></a>`).join('')}</div>
  <p class="muted small">${q.every(x => x.done) ? '🎁 Chest opened. See you tomorrow!' : 'Finish all 3 to open a 🎁 chest.'}</p></section>
  ${hs.length ? `<section class="card"><h2>My habits <a href="#habits" class="more">all</a></h2><div class="habrow">${hs.map(h => habitRing(h, me)).join('')}</div></section>` : ''}
  <section class="card"><h2>Focus for today <a href="#plan" class="more">plan</a></h2>
  <ul class="tasks">${mine.slice(0, 5).map(t => taskRow(t, me)).join('') || `<li class="muted">${doneToday.length ? '🎉 All clear for today.' : 'Nothing due. Add something below or ask the ✨ Coach to plan your day.'}</li>`}</ul>
  ${mine.length > 5 ? `<a href="#plan" class="muted small">+ ${mine.length - 5} more</a>` : ''}${doneToday.length ? `<p class="muted small">✓ ${doneToday.length} done today</p>` : ''}
  ${qaForm(me, true)}</section>
  ${raceCard(me)}
  ${(() => { const th = S.list('shared', 'plants').filter(p => plantDue(p) <= 0).length, bs = babySteps().cur; return `<div class="duo"><a href="#money" class="card mini-card"><span class="big-emoji sm">${bs.icon}</span><div><b>Baby Step ${bs.n}</b><div class="muted small">${bs.forever ? 'Build wealth' : Math.round(bs.pct * 100) + '% there'}</div></div></a><a href="#plants" class="card mini-card"><span class="big-emoji sm">🌿</span><div><b>Plants</b><div class="muted small">${th ? '💧 ' + th + ' thirsty' : 'All happy'}</div></div></a></div>`; })()}
  <section class="card partner"><div>${avatar(you, 40)}</div><div><b>${NAME[you]} today</b><div class="muted small">✓ ${yourDone} tasks done · ${yourOpen} left · ${yourHab.length ? `${yourHabDone}/${yourHab.length} habits` : 'no habits yet'}</div></div>
  <div class="stack" style="gap:6px"><button class="btn sm" data-cheer>💗 Cheer</button><button class="btn sm ghost" data-tease>😏 Tease</button></div></section>
  ${up ? `<a href="#us?t=dates" class="card countdown"><span class="big-emoji">${esc(up.emoji || '📅')}</span><div><b>${esc(up.title)}</b><div class="muted small">${daysUntil(up.next) === 0 ? 'Today! 🎉' : `in ${daysUntil(up.next)} days · ${fmtDate(up.next)}`}</div></div></a>`
    : `<a href="#us?t=dates" class="card countdown"><span class="big-emoji">💍</span><div><b>Add your wedding anniversary</b><div class="muted small">So we never miss it</div></div></a>`}
  `, me);
  bindTasks(el, me); quickAdd(el, me, today());
  on(el, 'click', '[data-hab]', (e, b) => { if (b.dataset.busy) return; b.dataset.busy = '1'; b.classList.add('pop'); toggleHabit(b.dataset.hab, me, e); setTimeout(reloadKeep, 260); });
  on(el, 'click', '[data-cheer]', () => { S.put('shared', 'love', { from: me, to: you, text: pickDay(['You\'re doing amazing today 💗', 'Proud of you! 🌸', 'Sending you a big hug 🤗', 'Keep going, my love ✨', 'You make every day better 💕'], me + Date.now()), date: today(), seen: false }); award(me, 'cheer|' + today(), 3, 1, 'Cheered ' + NAME[you]); burst(25); toast('Cheer sent to ' + NAME[you] + ' 💗'); notifyPartner(`💗 ${NAME[me]} is cheering you on`, 'Keep going!'); });
  on(el, 'click', '[data-tease]', () => { const r = race(); const msg = r.lead === me ? pickDay([`👑 Still winning. Just saying.`, `Catch me if you can 😏`, `${r.gap} XP lead. Your move 💅`], 'tz' + Date.now()) : pickDay([`I'm coming for that crown 👀`, `Enjoy the lead while it lasts 😏`, `Watch me tick off everything today 💪`], 'tz' + Date.now()); S.put('shared', 'love', { from: me, to: you, text: msg, date: today(), seen: false }); sfx('pop'); toast('Tease sent 😏'); });
  on(el, 'click', '[data-seen]', () => {
    sfx('love'); burst(40);
    modal(`<div class="big-emoji">💌</div>${unseen.map(n => `<div class="lovenote"><p>${esc(n.text)}</p><div class="muted small">— ${NAME[n.from]}, ${fmtDate(n.date)}</div></div>`).join('')}`, 'love');
    unseen.forEach(n => S.put('shared', 'love', Object.assign(n, { seen: true })));
    setTimeout(reloadKeep, 100);
  });
}

// ---------- PLAN (tasks + week) ----------
function plan(me) {
  const f = param('f') || 'mine';
  const filt = { mine: t => t.who === me || t.who === 'both', partner: t => t.who === other(me) || t.who === 'both', all: () => true }[f] || (() => true);
  const open = openTasks(filt).sort(sortTasks);
  const done = tasks().filter(t => t.done && filt(t) && daysUntil(t.doneAt || '2000-01-01') > -3).sort((a, b) => b.u - a.u).slice(0, 8);
  const groups = BUCKETS.map(b => [b, open.filter(t => bucket(t) === b)]).filter(([, xs]) => xs.length);
  const el = frame('Tasks', `
  ${seg([['#plan', 'Tasks'], ['#week', 'Week']], '#plan')}
  ${qaForm(me)}
  <div class="seg small">${[['mine', 'Mine'], ['partner', NAME[other(me)] + "'s"], ['all', 'Everything']].map(([k, l]) => `<a href="#plan?f=${k}" class="${f === k ? 'on' : ''}">${l}</a>`).join('')}</div>
  ${groups.map(([b, xs]) => `<section><h2 class="${b === 'Overdue' ? 'warn' : ''}">${b} <span class="muted">${xs.length}</span></h2><ul class="tasks">${xs.map(t => taskRow(t, me)).join('')}</ul></section>`).join('') || empty('🌤️', 'No open tasks. Enjoy it, or brain-dump below.')}
  <section class="card dump"><h2>🧠 Brain dump</h2><p class="muted small">Type everything on your mind, messy is fine. The coach turns it into tasks with dates and who does what.</p>
  <textarea id="dump" rows="3" placeholder="e.g. pay CEB bill, buy gift for Umma's birthday, finish haematology notes by Friday, call plumber"></textarea><button class="btn wide" data-dump>✨ Sort it for me</button></section>
  <button class="btn ghost wide" data-weekplan>✨ Plan our week with the coach</button>
  ${done.length ? `<section><h2>Recently done</h2><ul class="tasks">${done.map(t => taskRow(t, me)).join('')}</ul></section>` : ''}`, me);
  bindTasks(el, me); quickAdd(el, me, today());
  on(el, 'click', '[data-dump]', () => { const t = $('#dump', el).value.trim(); if (!t) return toast('Type a few things first'); coachSend('Brain dump. Turn this into tasks with sensible dates (today is ' + today() + '), owner and priority. Then give me a 2-line summary:\n' + t); });
  on(el, 'click', '[data-weekplan]', () => coachSend('Plan our week. Look at our tasks, deadlines, habits and work hours. Suggest a realistic plan that protects rest and us-time, add the key time blocks and give each of us a short top-3 for the week.'));
}

// ---------- HABITS ----------
function habitsView(me) {
  const you = other(me);
  const mine = habits(me), yours = habits(you).filter(h => h.who !== 'both');
  const cells = h => { const out = []; for (let i = 27; i >= 0; i--) { const d = addDays(today(), -i); out.push(`<i class="${hDone(h, me, d) ? 'on' : dueOn(h, d) ? '' : 'off'}"></i>`); } return out.join(''); };
  const el = frame('Habits', `
  <section class="card"><h2>Today</h2>${mine.length ? `<div class="habgrid">${todaysHabits(me).map(h => habitRing(h, me, true)).join('') || '<p class="muted">Nothing scheduled today. Rest day 🌙</p>'}</div>` : empty('🌱', 'Start with one tiny habit. Small and daily beats big and rare.')}
  <p class="muted small">Tap to tick. Miss a day? One free rest day each week keeps your 🔥 streak alive.</p></section>
  ${mine.length ? `<section><h2>Last 4 weeks</h2>${mine.map(h => `<div class="hrow" data-edit="${h.id}"><div class="hname">${esc(h.emoji)} ${esc(h.name)} ${h.who === 'both' ? '<span class="who both">Both</span>' : ''}<span class="muted small">🔥 ${hStreak(h, me)}</span></div><div class="cal">${cells(h)}</div></div>`).join('')}</section>` : ''}
  <section class="card"><h2>Add a habit</h2><div class="chips wrap">${HABIT_IDEAS.filter(([, n]) => !mine.some(h => h.name === n)).map(([e, n]) => `<button class="chip" data-idea="${esc(e)}|${esc(n)}">${e} ${esc(n)}</button>`).join('')}</div>
  <form id="hf" class="qrow"><input name="emoji" class="emo" value="⭐" maxlength="4" aria-label="Emoji"><input name="name" placeholder="Or your own…" required><button class="btn round">+</button></form>
  <label class="chk small"><input type="checkbox" id="hboth"> Do it together (both of us)</label></section>
  <section><h2>${NAME[you]}'s habits</h2>${yours.length ? `<div class="habrow">${yours.map(h => `<span class="hab mini ${hDone(h, you, today()) ? 'done' : ''}" title="${esc(h.name)}"><span class="he">${esc(h.emoji)}</span><span class="hs">🔥${hStreak(h, you)}</span></span>`).join('')}</div><p class="muted small">${yours.filter(h => dueOn(h, today()) && hDone(h, you, today())).length} of ${yours.filter(h => dueOn(h, today())).length} done today</p>` : `<p class="muted">${NAME[you]} hasn't added habits yet.</p>`}</section>`, me);
  on(el, 'click', '[data-hab]', (e, b) => { if (b.dataset.busy) return; b.dataset.busy = '1'; b.classList.add('pop'); toggleHabit(b.dataset.hab, me, e); setTimeout(reloadKeep, 260); });
  const both = () => $('#hboth', el).checked;
  on(el, 'click', '[data-idea]', (e, b) => { const [em, n] = b.dataset.idea.split('|'); S.put('shared', 'habits', { who: both() ? 'both' : me, name: n, emoji: em, days: [0, 1, 2, 3, 4, 5, 6] }); sfx('tick'); reloadKeep(); });
  $('#hf', el).onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put('shared', 'habits', { who: both() ? 'both' : me, name: f.name, emoji: f.emoji || '⭐', days: [0, 1, 2, 3, 4, 5, 6] }); reloadKeep(); };
  on(el, 'click', '[data-edit]', (e, r) => {
    const h = S.item('shared', 'habits', r.dataset.edit);
    const m = modal(`<h2 class="display">${esc(h.emoji)} ${esc(h.name)}</h2><p class="muted small">Which days?</p><div class="chips" id="dd">${DAYS.map((n, i) => `<button class="chip ${(h.days || []).includes(i) ? 'on' : ''}" data-d="${i}">${n}</button>`).join('')}</div>
    <input id="hn" value="${esc(h.name)}"><button class="btn wide" data-save>Save</button><button class="btn ghost wide" data-rm>Delete habit</button>`, 'form');
    $('[data-close]', m).remove();
    on(m, 'click', '[data-d]', (e2, b) => b.classList.toggle('on'));
    $('[data-save]', m).onclick = () => { h.days = $$('[data-d].on', m).map(b => +b.dataset.d); h.name = $('#hn', m).value.trim() || h.name; S.put('shared', 'habits', h); closeModal(); reloadKeep(); };
    $('[data-rm]', m).onclick = () => { S.del('shared', 'habits', h.id); closeModal(); reloadKeep(); };
  });
}

// ---------- US (romance) ----------
const MEM_CATS = [['fav', '💖 Favourites'], ['dislike', '🙅 Dislikes'], ['dream', '🌠 Dreams'], ['love', '💞 How they feel loved'], ['gift', '🎁 Gift ideas'], ['size', '📏 Sizes'], ['little', '✨ Little things'], ['memory', '📸 Our memories']];
function us(me) {
  const t = param('t') || 'today', you = other(me);
  const tabs = usSeg(t === 'today' ? '#us' : '#us?t=' + t);
  let body = '';
  if (t === 'today') {
    const d = today(), qn = questionFor(d), a1 = S.item('shared', 'answers', d + '|' + me), a2 = S.item('shared', 'answers', d + '|' + you);
    const past = S.list('shared', 'answers').filter(a => a.date !== d).sort((a, b) => b.date.localeCompare(a.date));
    const pastDays = [...new Set(past.map(a => a.date))].slice(0, 5);
    const ck = S.item('shared', 'checkin', weekKey() + '|' + me), ckY = S.item('shared', 'checkin', weekKey() + '|' + you);
    body = `<section class="card qcard"><h2>Question of the day</h2><p class="q display">${esc(qn)}</p>
    ${a1 ? `<div class="ans mine">${avatar(me, 24)} ${esc(a1.text)}</div>${a2 ? `<div class="ans">${avatar(you, 24)} ${esc(a2.text)}</div>` : `<p class="muted small">🔒 ${NAME[you]}'s answer unlocks when they answer too.</p>`}`
      : `<form id="af" class="stack"><textarea name="a" rows="2" placeholder="Your answer…" required></textarea><button class="btn wide">Answer +10 XP 💗3</button></form>${a2 ? `<p class="muted small">🔒 ${NAME[you]} already answered. Answer to see it!</p>` : ''}`}</section>
    <section class="card checkin"><h2>Weekly check-in ${dow(new Date()) >= 5 ? '<span class="tag hot">this weekend</span>' : ''}</h2>
    ${ck ? `<p>✓ You checked in this week. ${ckY ? '' : `Waiting for ${NAME[you]}.`}</p>${ckY ? `<div class="ans">${avatar(you, 24)} Felt loved: ${'💗'.repeat(ckY.score)}<br>Appreciated: ${esc(ckY.thanks)}<br>Would love more of: ${esc(ckY.more)}</div>` : ''}`
      : `<form id="ck" class="stack"><label>How loved did you feel this week?<div class="chips" id="sc">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="chip" data-s="${i}">${'💗'.repeat(i)}</button>`).join('')}</div></label>
    <input name="thanks" placeholder="I appreciated…" required><input name="more" placeholder="I'd love more of…"><button class="btn wide">Share +20 XP 💗5</button></form>`}</section>
    ${pastDays.length ? `<section><h2>Past answers</h2>${pastDays.map(dd => `<div class="past"><div class="muted small">${fmtDate(dd)} · ${esc(questionFor(dd))}</div>${['akmal', 'jumana'].map(w => { const a = S.item('shared', 'answers', dd + '|' + w); return a ? `<div class="ans">${avatar(w, 20)} ${esc(a.text)}</div>` : ''; }).join('')}</div>`).join('')}</section>` : ''}`;
  } else if (t === 'notes') {
    const notes = S.list('shared', 'love').sort((a, b) => b.u - a.u).slice(0, 40);
    body = `<section class="card"><h2>Leave ${NAME[you]} a love note</h2><form id="nf" class="stack"><textarea name="text" rows="3" placeholder="Something sweet, a thank-you, a memory…" required></textarea>
    <div class="chips wrap">${['Thank you for today 💗', 'I\'m proud of you', 'Can\'t wait to see you tonight', 'You looked beautiful today', 'Jazakallah khair for everything'].map(s => `<button type="button" class="chip" data-fill="${esc(s)}">${esc(s)}</button>`).join('')}</div><button class="btn wide">Send 💌</button></form></section>
    <section><h2>Our notes</h2>${notes.map(n => `<div class="lovenote ${n.from === me ? 'mine' : ''}"><p>${esc(n.text)}</p><div class="muted small">${NAME[n.from]} → ${NAME[n.to]} · ${fmtDate(n.date)}</div></div>`).join('') || empty('💌', 'No notes yet. Be the first!')}</section>`;
  } else if (t === 'know') {
    const facts = S.list('shared', 'memories').filter(m => m.about === you);
    const myFacts = S.list('shared', 'memories').filter(m => m.about === me);
    const quizPool = S.list('shared', 'answers').filter(a => a.who === you && a.date !== today());
    const qz = quizPool.length ? quizPool[hash(today() + me + 'quiz') % quizPool.length] : null;
    const qDone = qz && S.item(me, 'xp', 'quiz|' + qz.id);
    body = `<section class="card"><h2>Remember about ${NAME[you]}</h2><p class="muted small">Favourites, sizes, gift ideas, little things. Never forget again.</p>
    <form id="mf" class="stack"><select name="cat">${MEM_CATS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><div class="qrow"><input name="text" placeholder="e.g. Loves white roses" required><button class="btn round">+</button></div></form></section>
    ${MEM_CATS.map(([k, l]) => { const xs = facts.filter(m => m.cat === k); return xs.length ? `<section><h2>${l}</h2><ul class="list">${xs.map(m => `<li>${esc(m.text)}<button class="x" data-mdel="${m.id}">×</button></li>`).join('')}</ul></section>` : ''; }).join('')}
    ${qz ? `<section class="card quiz"><h2>🎯 How well do you know ${NAME[you]}?</h2><p class="muted small">${fmtDate(qz.date)}: ${esc(questionFor(qz.date))}</p>
    ${qDone ? `<div class="ans">${avatar(you, 22)} ${esc(qz.text)}</div><p class="muted small">Done for today. New quiz tomorrow.</p>` : `<input id="guess" placeholder="Your guess of ${NAME[you]}'s answer"><button class="btn wide" data-reveal>Reveal</button><div id="rev"></div>`}</section>` : ''}
    ${myFacts.length ? `<section><h2>What ${NAME[you]} remembers about you</h2><p class="muted small">${myFacts.length} things 💗</p></section>` : ''}`;
  } else if (t === 'dates') {
    const ds = S.list('shared', 'dates').map(d => Object.assign({}, d, { next: nextOccur(d) })).sort((a, b) => (daysUntil(a.next) < 0) - (daysUntil(b.next) < 0) || a.next.localeCompare(b.next));
    const w = wedding();
    body = `${w ? `<section class="card center"><div class="big-emoji">💍</div><p class="display big">${daysTogether()} days married</p><p class="muted">Since ${parseD(w.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p></section>`
      : `<section class="card"><h2>💍 When did you get married?</h2><form id="wf" class="qrow"><input type="date" name="date" required><button class="btn">Save</button></form></section>`}
    <section class="card"><h2>Add a special day</h2><form id="df" class="stack"><div class="qrow"><input name="emoji" class="emo" value="🎂" maxlength="4"><input name="title" placeholder="e.g. First date" required></div>
    <div class="row2"><input type="date" name="date" required><label class="chk"><input type="checkbox" name="yearly" checked> Every year</label></div><input name="note" placeholder="Note or gift idea (optional)"><button class="btn wide">Save</button></form></section>
    <section><h2>Our special days</h2><ul class="list">${ds.map(d => { const n = daysUntil(d.next); return `<li class="sd"><span class="big-emoji sm">${esc(d.emoji || '📅')}</span><div><b>${esc(d.title)}</b><div class="muted small">${fmtDate(d.date)}${d.yearly ? ' · yearly' : ''}${d.note ? ' · ' + esc(d.note) : ''}</div></div><span class="tag ${n >= 0 && n <= 14 ? 'hot' : ''}">${n === 0 ? 'Today!' : n > 0 ? n + 'd' : 'past'}</span><button class="x" data-ddel="${d.id}">×</button></li>`; }).join('') || '<li class="muted">Birthdays, first meeting, nikah, first trip…</li>'}</ul></section>`;
  } else if (t === 'rewards') {
    const reds = S.list('shared', 'redeems').sort((a, b) => b.u - a.u);
    const custom = S.list('shared', 'coupons');
    const all = COUPONS.map(([e, n, c]) => ({ e, n, c })).concat(custom.map(x => ({ e: x.emoji, n: x.name, c: +x.cost, id: x.id })));
    body = `<section class="card center"><p class="display big">💗 ${heartsOf(me)}</p><p class="muted small">Earn hearts by finishing tasks, habits and quests. Spend them on love coupons that ${NAME[you]} makes happen.</p></section>
    ${reds.filter(r => !r.done).length ? `<section><h2>Waiting to happen</h2><ul class="list">${reds.filter(r => !r.done).map(r => `<li>${esc(r.emoji)} <div><b>${esc(r.name)}</b><div class="muted small">${NAME[r.by]} redeemed · ${fmtDate(r.date)}</div></div>${r.by !== me ? `<button class="btn sm" data-fulfil="${r.id}">Done ✓</button>` : '<span class="tag">waiting</span>'}</li>`).join('')}</ul></section>` : ''}
    <section><h2>Love coupons</h2><div class="coupons">${all.map((c, i) => `<button class="coupon ${heartsOf(me) < c.c ? 'locked' : ''}" data-redeem="${i}"><span class="ce">${esc(c.e)}</span><span class="cn">${esc(c.n)}</span><span class="cc">💗 ${c.c}</span></button>`).join('')}</div></section>
    <section class="card"><h2>Make your own coupon</h2><form id="cf2" class="qrow"><input name="emoji" class="emo" value="🎟️" maxlength="4"><input name="name" placeholder="e.g. Kottu night" required><input name="cost" type="number" class="num" value="50" min="5" step="5"><button class="btn round">+</button></form></section>
    ${reds.filter(r => r.done).length ? `<section><h2>Happened 💞</h2><ul class="list small">${reds.filter(r => r.done).slice(0, 15).map(r => `<li>${esc(r.emoji)} ${esc(r.name)} <span class="muted">for ${NAME[r.by]}, ${fmtDate(r.doneAt || r.date)}</span></li>`).join('')}</ul></section>` : ''}`;
    window.__coupons = all;
  }
  const el = frame('Us', tabs + body, me);
  const af = $('#af', el); if (af) af.onsubmit = e => { e.preventDefault(); S.put('shared', 'answers', { id: today() + '|' + me, who: me, date: today(), text: formData(e.target).a }); award(me, 'ans|' + today(), 10, 3, 'Answered the daily question'); checkQuests(me); sfx('love'); reloadKeep(); };
  let score = 0; on(el, 'click', '#sc [data-s]', (e, b) => { score = +b.dataset.s; $$('#sc .chip', el).forEach(x => x.classList.toggle('on', +x.dataset.s <= score)); });
  const ck = $('#ck', el); if (ck) ck.onsubmit = e => { e.preventDefault(); if (!score) return toast('Pick some hearts first'); const f = formData(e.target); S.put('shared', 'checkin', { id: weekKey() + '|' + me, who: me, score, thanks: f.thanks, more: f.more, date: today() }); award(me, 'ck|' + weekKey(), 20, 5, 'Weekly check-in'); burst(40); reloadKeep(); };
  const nf = $('#nf', el); if (nf) { nf.onsubmit = e => { e.preventDefault(); S.put('shared', 'love', { from: me, to: you, text: formData(e.target).text, date: today(), seen: false }); notifyPartner(`💌 Love note from ${NAME[me]}`, formData(e.target).text.slice(0, 120)); award(me, 'note|' + today(), 5, 2, 'Love note'); checkQuests(me); sfx('love'); burst(30); toast('Sent to ' + NAME[you] + ' 💌'); reloadKeep(); }; on(nf, 'click', '[data-fill]', (e, b) => { $('textarea', nf).value = b.dataset.fill; }); }
  const mf = $('#mf', el); if (mf) mf.onsubmit = e => { e.preventDefault(); const f = formData(e.target); const m = S.put('shared', 'memories', { about: you, by: me, cat: f.cat, text: f.text }); award(me, 'mem|' + m.id, 5, 1, 'Remembered something'); reloadKeep(); };
  on(el, 'click', '[data-mdel]', (e, b) => { S.del('shared', 'memories', b.dataset.mdel); reloadKeep(); });
  on(el, 'click', '[data-reveal]', () => {
    const pool = S.list('shared', 'answers').filter(a => a.who === you && a.date !== today()); const qz = pool[hash(today() + me + 'quiz') % pool.length];
    $('#rev', el).innerHTML = `<div class="ans">${avatar(you, 22)} ${esc(qz.text)}</div><div class="row2"><button class="btn" data-got="1">I knew it! 🎯</button><button class="btn ghost" data-got="0">Not quite</button></div>`;
  });
  on(el, 'click', '[data-got]', (e, b) => { const pool = S.list('shared', 'answers').filter(a => a.who === you && a.date !== today()); const qz = pool[hash(today() + me + 'quiz') % pool.length]; award(me, 'quiz|' + qz.id, b.dataset.got === '1' ? 15 : 5, b.dataset.got === '1' ? 3 : 1, 'Know-me quiz'); if (b.dataset.got === '1') burst(40); reloadKeep(); });
  const wf = $('#wf', el); if (wf) wf.onsubmit = e => { e.preventDefault(); S.put('shared', 'dates', { title: 'Our wedding anniversary', date: formData(e.target).date, yearly: true, emoji: '💍', kind: 'wedding' }); burst(60); sfx('love'); reloadKeep(); };
  const df = $('#df', el); if (df) df.onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put('shared', 'dates', { title: f.title, date: f.date, yearly: !!f.yearly, emoji: f.emoji || '📅', note: f.note }); award(me, 'date|' + f.title, 5, 1, 'Special day saved'); reloadKeep(); };
  on(el, 'click', '[data-ddel]', (e, b) => { S.del('shared', 'dates', b.dataset.ddel); reloadKeep(); });
  on(el, 'click', '[data-redeem]', (e, b) => {
    const c = window.__coupons[+b.dataset.redeem]; if (heartsOf(me) < c.c) return toast(`You need ${c.c - heartsOf(me)} more 💗`);
    S.put('shared', 'redeems', { by: me, name: c.n, emoji: c.e, cost: c.c, date: today(), done: false });
    S.put('shared', 'love', { from: me, to: you, text: `🎟️ I redeemed a love coupon: ${c.e} ${c.n}`, date: today(), seen: false });
    burst(60); sfx('chest'); toast('Redeemed! ' + NAME[you] + ' will see it 💞'); notifyPartner(`🎟️ ${NAME[me]} redeemed a love coupon`, c.e + ' ' + c.n); reloadKeep();
  });
  on(el, 'click', '[data-fulfil]', (e, b) => { const r = S.item('shared', 'redeems', b.dataset.fulfil); S.put('shared', 'redeems', Object.assign(r, { done: true, doneAt: today() })); award(me, 'ful|' + r.id, 15, 3, 'Made a coupon happen'); burst(40); reloadKeep(); });
  const cf2 = $('#cf2', el); if (cf2) cf2.onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put('shared', 'coupons', { emoji: f.emoji || '🎟️', name: f.name, cost: Math.max(5, +f.cost || 50) }); reloadKeep(); };
}
function usSeg(cur) { return seg([['#us', 'Today'], ['#feedback', '🕊️ Kind & honest'], ['#us?t=notes', 'Notes'], ['#us?t=know', 'Know'], ['#us?t=dates', 'Dates'], ['#us?t=rewards', 'Rewards']], cur); }
function weekKey() { const d = parseD(today()); d.setDate(d.getDate() - dow(d)); return iso(d); }

// ---------- MORE ----------
function more(me) {
  const you = other(me), mx = xpOf(me), lv = LV(mx), yx = xpOf(you);
  const log = S.list(me, 'xp').sort((a, b) => b.u - a.u).slice(0, 8);
  const el = frame('More', `
  <section class="card stats"><div>${avatar(me, 44)}<b>${NAME[me]}</b><span class="muted small">Level ${lv} · ${mx} XP · 🔥 ${myStreak(me)}</span></div><div>${avatar(you, 44)}<b>${NAME[you]}</b><span class="muted small">Level ${LV(yx)} · ${yx} XP · 🔥 ${myStreak(you)}</span></div></section>
  ${(() => { const t = trophies(); return `<section class="card center"><h2 style="justify-content:center">🏆 Trophy cabinet</h2><div class="vs"><div class="side">${avatar('akmal', 36)}<b>${t.akmal}</b></div><div class="vsmid">weeks won</div><div class="side">${avatar('jumana', 36)}<b>${t.jumana}</b></div></div>${t.weeks.slice(0, 6).map(w => `<div class="small muted">${fmtDate(w.ws)}: Akmal ${w.a} · Jumana ${w.j} ${w.w === 'tie' ? '🤝' : w.w === 'akmal' ? '→ 🏆 A' : '→ 🏆 J'}</div>`).join('') || '<p class="muted small">Your first trophy is won on Sunday night.</p>'}</section>`; })()}
  <ul class="list menu">
  <li><a href="#plants">🌿 Plants (grow anything)</a></li><li><a href="#money">💰 Money &amp; Baby Steps</a></li><li><a href="#shop">🛒 Shopping &amp; meals</a></li><li><a href="#week">🗓️ Week timetable</a></li>
  <li><a href="#tutor">🎓 Tutoring (Jumana)</a></li><li><a href="#career">🧪 Career: BioLoom internship?</a></li>
  <li><a href="#income">💰 Income pipeline (Akmal)</a></li><li><a href="#settings">⚙️ Settings</a></li></ul>
  ${log.length ? `<section><h2>Recent rewards</h2><ul class="list small">${log.map(x => `<li>${esc(x.why || '')}<span class="tag">+${x.xp} XP${x.h ? ' · ' + x.h + '💗' : ''}</span></li>`).join('')}</ul></section>` : ''}`, me);
}

// ---------- SETTINGS ----------
function settings(me) {
  const key = S.get('shared', 'groqKey', '');
  const el = frame('Settings', `
  <section><p>Logged in as <b>${NAME[me]}</b> (${esc(S.email)})</p><p class="muted small">${syncLine() || (S.syncedAt ? 'Synced ' + new Date(S.syncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')}</p>
  <button class="btn ghost" data-sync>Sync now</button> <button class="btn ghost" data-export>Download a backup</button></section>
  ${pushSettingsHTML()}
  <section><h2>✨ Free AI coach (Groq)</h2><p class="muted small">${key ? '✓ A free Groq key is saved for both of you. The coach is free.' : 'Paste a free key from console.groq.com → API Keys. It is shared privately with ' + NAME[other(me)] + ' so the coach is free for both of you.'}</p>
  <form id="gk" class="qrow"><input name="k" type="password" autocomplete="off" placeholder="${key ? 'Replace key (gsk_…)' : 'gsk_…'}" required><button class="btn sm">Save</button></form>${key ? '<p class="small"><a href="#settings" data-gkdel>Remove key</a></p>' : ''}</section>
  <section><h2>Theme</h2><div class="seg">${[['game', '🎮 Game (dark)'], ['light', '☀️ Light']].map(([t, l]) => `<button data-theme="${t}" class="${(localStorage.getItem('ow.theme') || 'game') === t ? 'on' : ''}">${l}</button>`).join('')}</div>
  <label class="chk"><input type="checkbox" id="mute" ${localStorage.getItem('ow.mute') === '1' ? 'checked' : ''}> Mute sounds</label>
  <label>Sound volume<input type="range" id="vol" min="0.2" max="1.6" step="0.1" value="${localStorage.getItem('ow.vol') || 1}"></label>
  <label class="chk"><input type="checkbox" id="hap" ${localStorage.getItem('ow.haptic') === '0' ? '' : 'checked'}> Vibration</label>
  <div class="chips wrap">${['tick', 'coin', 'cash', 'level', 'chest', 'fanfare', 'boom', 'love', 'water'].map(k => `<button class="chip" data-try="${k}">▶ ${k}</button>`).join('')}</div></section>
  <section><button class="btn ghost" data-out>Log out</button></section>`, me, { back: '#more' });
  bindPushSettings(el);
  on(el, 'click', '[data-sync]', async () => { await S.flush(); await S.pull(); reload(); });
  on(el, 'click', '[data-export]', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.exportAll()], { type: 'application/json' })); a.download = 'our-week-backup-' + today() + '.json'; a.click(); });
  on(el, 'click', '[data-theme]', (e, t) => { localStorage.setItem('ow.theme', t.dataset.theme); theme(); reload(); });
  $('#mute', el).onchange = e => localStorage.setItem('ow.mute', e.target.checked ? '1' : '0');
  $('#vol', el).onchange = e => { localStorage.setItem('ow.vol', e.target.value); sfx('coin'); };
  $('#hap', el).onchange = e => localStorage.setItem('ow.haptic', e.target.checked ? '1' : '0');
  on(el, 'click', '[data-try]', (e, b) => sfx(b.dataset.try));
  $('#gk', el).onsubmit = async e => {
    e.preventDefault(); const k = formData(e.target).k;
    const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + k } }).catch(() => null);
    if (!r) return toast("You're offline"); if (!r.ok) return toast('That key did not work');
    S.set('shared', 'groqKey', k); toast('Saved. The coach is free for both of you.'); reload();
  };
  on(el, 'click', '[data-gkdel]', e => { e.preventDefault(); S.set('shared', 'groqKey', ''); reload(); });
  on(el, 'click', '[data-out]', async () => { await S.logOut(); login(); });
}
// ---------- MONEY: Dave Ramsey's 7 Baby Steps, adapted to Sri Lanka (LKR) ----------
// Two ledgers: M = Akmal's (household/provider), HM = Jumana's own (hers to keep). Same engine, different doc.
const M = 'money';
const HM = 'jumana';
const EXP_CATS = [['housing', '🏠', 'Rent & housing'], ['food', '🍛', 'Food & groceries'], ['transport', '🛺', 'Transport & fuel'], ['utils', '💡', 'Bills (CEB, water, gas)'], ['phone', '📱', 'Phone & internet'], ['health', '💊', 'Health'], ['edu', '🎓', 'Education & fees'], ['family', '👪', 'Family support'], ['give', '🤲', 'Charity & sadaqah'], ['clothes', '👗', 'Clothing'], ['personal', '🧴', 'Personal care'], ['fun', '🎉', 'Fun & dates'], ['gifts', '🎁', 'Gifts'], ['debt', '💳', 'Debt payments'], ['other', '📦', 'Other']];
const INC_CATS = [['salary', '💼', 'Salary'], ['tutor', '🎓', 'Tutoring'], ['side', '🚀', 'Side income'], ['gift', '🎁', 'Gift'], ['other', '💰', 'Other']];
const ACC_KINDS = { cash: '💵 Cash / wallet', bank: '🏦 Bank account', emergency: '🛟 Emergency fund', education: '🎓 Children\'s education fund', home: '🏡 Home fund', sinking: '🎯 Saving for something' };
const INV_TYPES = ['Fixed deposit', 'Treasury bill / bond', 'Unit trust', 'Shares (CSE)', 'Gold', 'EPF / ETF', 'Property', 'Business', 'Crypto', 'Other'];
const DEBT_KINDS = { card: '💳 Credit card', personal: '🏦 Personal loan', leasing: '🚗 Leasing / vehicle', family: '👪 Borrowed from family', study: '🎓 Study loan', other: '📄 Other', home: '🏠 Home loan / mortgage' };
const MSET_DEF = { starter: 100000, months: 3, retire: 0, eduTarget: 0, homeTarget: 0, kids: false };
const mset = (k, doc = M) => { const o = Object.assign({}, MSET_DEF, S.get(doc, 'settings', {})); return o[k]; };
const catOf = (type, k) => (type === 'income' ? INC_CATS : EXP_CATS).find(c => c[0] === k) || ['other', '📦', 'Other'];
const lakh = n => { n = +n || 0; const a = Math.abs(n); return a >= 1e7 ? (n / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' crore' : a >= 1e5 ? (n / 1e5).toFixed(1).replace(/\.0$/, '') + ' lakh' : Math.round(n).toLocaleString('en-LK'); };
function txs(m, doc = M) { return S.list(doc, 'tx').filter(t => !m || (t.date || '').startsWith(m)); }
function monthSum(m, type, cat, doc = M) { return txs(m, doc).filter(t => t.type === type && (!cat || t.cat === cat)).reduce((a, t) => a + (+t.amt || 0), 0); }
function prevMonth(m, n = 1) { const d = parseD(m + '-01'); d.setMonth(d.getMonth() - n); return iso(d).slice(0, 7); }
function monthName(m) { return parseD(m + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
function budgetOf(m, doc = M) { return S.get(doc, 'budget|' + m, null); }
function avgOver(type, doc = M) {
  const ms = [0, 1, 2].map(i => prevMonth(month(), i)).filter(m => monthSum(m, type, null, doc) > 0);
  if (!ms.length) { if (type === 'expense') { const b = budgetOf(month(), doc) || {}; return Object.keys(b).filter(k => k !== '_income').reduce((a, k) => a + (+b[k] || 0), 0); } return +((budgetOf(month(), doc) || {})._income) || 0; }
  return ms.reduce((a, m) => a + monthSum(m, type, null, doc), 0) / ms.length;
}
const accts = (k, doc = M) => S.list(doc, 'accounts').filter(a => !k || a.kind === k);
const sumBal = xs => xs.reduce((a, x) => a + (+x.bal || 0), 0);
const signedTx = t => t.type === 'income' || t.type === 'transfer_in' ? (+t.amt || 0) : t.type === 'expense' || t.type === 'transfer_out' ? -(+t.amt || 0) : 0;
const accountDelta = (id, doc = M) => txs(null, doc).filter(t => t.account === id).reduce((a, t) => a + signedTx(t), 0);
const accountBal = (a, doc = M) => (+a.opening || 0) + accountDelta(a.id, doc);
const accountSum = (xs, doc = M) => xs.reduce((a, x) => a + accountBal(x, doc), 0);
const liquidBal = (doc = M) => accountSum(accts(null, doc).filter(a => a.kind === 'bank' || a.kind === 'cash'), doc);
function ensureMoneyLedger(doc = M) {
  if (+S.get(doc, 'ledgerVersion', 0) >= 2) return;
  let as = accts(null, doc);
  if (!as.length) {
    S.put(doc, 'accounts', { name: 'Wallet cash', kind: 'cash', opening: 0, bal: 0, upd: today() });
    const bank = S.put(doc, 'accounts', { name: 'Bank account', kind: 'bank', opening: 0, bal: 0, upd: today() });
    txs(null, doc).filter(t => !t.account).forEach(t => S.put(doc, 'tx', Object.assign(t, { account: bank.id })));
  } else {
    const def = as.find(a => a.kind === 'bank') || as.find(a => a.kind === 'cash') || as[0];
    txs(null, doc).filter(t => !t.account).forEach(t => S.put(doc, 'tx', Object.assign(t, { account: def.id })));
    as = accts(null, doc);
    as.forEach(a => {
      if (a.opening == null) S.put(doc, 'accounts', Object.assign(a, { opening: (+a.bal || 0) - accountDelta(a.id, doc) }));
    });
  }
  S.set(doc, 'ledgerVersion', 2);
}
const debtsOf = (home, doc = M) => S.list(doc, 'debts').filter(d => home === undefined ? true : home ? d.kind === 'home' : d.kind !== 'home');
const invs = (doc = M) => S.list(doc, 'invest');
const invValue = (doc = M) => invs(doc).reduce((a, i) => a + (+i.value || 0), 0);
function netWorth(doc = M) { return accountSum(accts(null, doc), doc) + invValue(doc) - sumBal(debtsOf(undefined, doc)); }

function babySteps(doc = M) {
  const E = accountSum(accts('emergency', doc), doc), exp = avgOver('expense', doc), inc = avgOver('income', doc);
  const cons = debtsOf(false, doc), cLeft = sumBal(cons), cStart = cons.reduce((a, d) => a + Math.max(+d.start || 0, +d.bal || 0), 0);
  const starter = +mset('starter', doc) || 100000, full = Math.round(exp * (+mset('months', doc) || 3));
  const retire = +mset('retire', doc) || 0, need15 = inc * .15;
  const homeD = debtsOf(true, doc), hLeft = sumBal(homeD), hStart = homeD.reduce((a, d) => a + Math.max(+d.start || 0, +d.bal || 0), 0);
  const homeFund = accountSum(accts('home', doc), doc), homeT = +mset('homeTarget', doc) || 0;
  const edu = accountSum(accts('education', doc), doc), eduT = +mset('eduTarget', doc) || 0;
  const pc = (h, t) => t > 0 ? Math.max(0, Math.min(1, h / t)) : 0;
  const s = [
    { n: 1, icon: '🛟', title: 'Starter emergency fund', sub: `Save ${lkr(starter)} for surprises`, have: E, target: starter, pct: pc(E, starter), done: E >= starter,
      tip: 'Ramsey\'s $1,000 starter fund, adjusted for Sri Lanka. Keep it in a separate savings account you don\'t touch, so a hospital bill or a broken phone doesn\'t become debt.' },
    { n: 2, icon: '⛄', title: 'Debt snowball', sub: cons.length ? `${lkr(cLeft)} left on ${cons.filter(d => +d.bal > 0).length} debt(s)` : 'No debts added (add any you have)', have: cStart - cLeft, target: cStart, pct: cStart ? pc(cStart - cLeft, cStart) : (cons.length ? 1 : 1), done: cLeft <= 0,
      tip: 'List every debt except a home loan, smallest balance first. Pay minimums on all of them, then throw every spare rupee at the smallest. When it dies, roll its payment into the next one. The quick wins keep you going.' },
    { n: 3, icon: '🏰', title: 'Full emergency fund', sub: exp ? `${mset('months', doc)} months of expenses = ${lkr(full)}` : 'Log a month of spending to set the target', have: E, target: full, pct: full ? pc(E, full) : 0, done: full > 0 && E >= full,
      tip: '3 to 6 months of expenses in your emergency fund. This is what lets you breathe if a job ends or someone gets sick.' },
    { n: 4, icon: '🌱', title: 'Invest 15% for retirement', sub: inc ? `${lkr(retire)} of ${lkr(need15)} a month` : 'Add your income to see 15%', have: retire, target: need15, pct: need15 ? pc(retire, need15) : 0, done: need15 > 0 && retire >= need15,
      tip: 'Aim for 15% of household income into long-term investing. EPF (8% from you + 12% from your employer) and ETF (3%) already count, so add those and any extra you put into unit trusts, shares or other long-term investments.' },
    { n: 5, icon: '🎓', title: 'Children\'s education fund', sub: !mset('kids', doc) ? 'Not needed yet (tap to change)' : eduT ? `${lkr(edu)} of ${lkr(eduT)}` : 'Set a target', have: edu, target: eduT, pct: pc(edu, eduT), done: mset('kids', doc) && eduT > 0 && edu >= eduT, na: !mset('kids', doc),
      tip: 'When you have children, save for their education alongside retirement. Until then this step stays paused, which is not a fail.' },
    { n: 6, icon: '🏡', title: 'Pay off the home early', sub: homeD.length ? `${lkr(hLeft)} left on the home loan` : homeT ? `Home fund ${lkr(homeFund)} of ${lkr(homeT)}` : 'No home loan (set a home-fund goal if you\'re saving for one)', have: homeD.length ? hStart - hLeft : homeFund, target: homeD.length ? hStart : homeT, pct: homeD.length ? pc(hStart - hLeft, hStart) : pc(homeFund, homeT), done: homeD.length ? hLeft <= 0 : homeT > 0 && homeFund >= homeT, na: !homeD.length && !homeT,
      tip: 'Extra payments on a home loan save a lot of interest. If you rent, a home fund gets you closer to buying with less (or no) borrowing.' },
    { n: 7, icon: '👑', title: 'Build wealth and give', sub: `Net worth ${lkr(netWorth(doc))} · gave ${lkr(monthSum(month(), 'expense', 'give', doc))} this month`, have: netWorth(doc), target: 0, pct: 0, done: false, forever: true,
      tip: 'Keep investing, live generously and give: sadaqah, family, causes you love. There is no finish line here, only growing.' }
  ];
  const cur = s.find(x => x.n <= 3 && !x.done) || s.find(x => x.n >= 4 && x.n <= 6 && !x.done && !x.na) || s[6];
  return { steps: s, cur, exp, inc };
}
function nwHistory(doc = M) { return S.list(doc, 'nwhist').sort((a, b) => a.id.localeCompare(b.id)); }
function snapNW(doc = M) { const m = month(), v = Math.round(netWorth(doc)), h = S.item(doc, 'nwhist', m); if (!h || h.v !== v) S.put(doc, 'nwhist', { id: m, v }); }
function spark(vals, w = 120, h = 32) {
  if (!vals || vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / r * (h - 6)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function moneyBadges(doc = M) { return [
  ['first', '📝', 'First rupee logged', () => S.list(doc, 'tx').length > 0],
  ['budget', '🧮', 'Every rupee has a job', () => Object.keys(S.get(doc, 'zbb', {})).length > 0],
  ['under', '🎯', 'Under budget month', () => Object.keys(S.get(doc, 'under', {})).length > 0],
  ['s1', '🛟', 'Starter fund done', () => babySteps(doc).steps[0].done],
  ['slayer', '💥', 'Debt destroyer', () => S.list(doc, 'debts').some(d => d.killed)],
  ['debtfree', '🕊️', 'Debt-free (except home)', () => babySteps(doc).steps[1].done && S.list(doc, 'debts').length > 0],
  ['fortress', '🏰', 'Fortress fund', () => babySteps(doc).steps[2].done],
  ['investor', '📈', 'Investor', () => invs(doc).length > 0],
  ['giver', '🤲', 'Generous heart', () => monthSum(month(), 'expense', 'give', doc) > 0],
  ['positive', '➕', 'Net worth positive', () => netWorth(doc) > 0],
  ['lakh10', '💎', '10 lakh net worth', () => netWorth(doc) >= 1e6],
  ['crore', '👑', '1 crore net worth', () => netWorth(doc) >= 1e7]
]; }
// one-time celebrations for steps, killed debts and badges (ledger keys make them impossible to repeat)
function moneyCheck(me, doc = M) {
  const bs = babySteps(doc);
  bs.steps.forEach(s => { if (s.done && award(me, 'bs|' + s.n, 120, 30, 'Baby Step ' + s.n + ' complete', { quiet: true })) celebrate(`${s.icon}`, `Baby Step ${s.n} complete!`, `<b>${esc(s.title)}</b> is done. That's huge. +120 XP · +30 💗`, 'fanfare'); });
  S.list(doc, 'debts').filter(d => d.killed).forEach(d => { if (award(me, 'debt|' + d.id, 60, 15, 'Destroyed ' + d.name, { quiet: true })) celebrate('💥', 'DEBT DESTROYED', `<b>${esc(d.name)}</b> is gone forever. Roll its payment into the next debt. ⛄ +60 XP · +15 💗`, 'boom'); });
  moneyBadges(doc).forEach(([k, e, n, f]) => { let ok = false; try { ok = f(); } catch (x) {} if (ok && award(me, 'mbadge|' + k, 25, 5, 'Badge: ' + n, { quiet: true })) toast(`${e} Badge unlocked: ${n}`); });
  const pm = prevMonth(month()), pb = budgetOf(pm, doc);
  if (pb && txs(pm, doc).length) { const tb = Object.keys(pb).filter(k => k !== '_income').reduce((a, k) => a + (+pb[k] || 0), 0); if (tb > 0 && monthSum(pm, 'expense', null, doc) <= tb) { const u = S.get(doc, 'under', {}); if (!u[pm]) { u[pm] = true; S.set(doc, 'under', u); } } }
}
function celebrate(icon, title, html, snd) { setTimeout(() => { burst(90); sfx(snd || 'fanfare'); modal(`<div class="chest">${icon}</div><h2 class="display">${title}</h2><p>${html}</p>`); }, 400); }
function logTx(me, t, doc = M) {
  const account = t.account || (accts('bank', doc)[0] || accts('cash', doc)[0] || accts(null, doc)[0] || {}).id;
  const x = S.put(doc, 'tx', { type: t.type, amt: Math.abs(+t.amt || 0), cat: t.cat || 'other', note: t.note || '', date: t.date || today(), who: t.who || me, account });
  const n = txs(null, doc).filter(y => y.who === me && y.date === today()).length;
  if (n <= 5) award(me, 'tx|' + today() + '|' + n, 3, 1, 'Logged money', { quiet: true });
  sfx('cash'); floatText(t.type === 'income' ? '+ ' + lkr(x.amt) : '− ' + lkr(x.amt));
  return x;
}
function editTx(me, id, doc = M) {
  const t = S.item(doc, 'tx', id); if (!t) return;
  const opts = accts(null, doc).map(a => `<option value="${a.id}" ${a.id === t.account ? 'selected' : ''}>${esc(a.name)} · ${lkr(accountBal(a, doc))}</option>`).join('');
  const m = modal(`<h2 class="display">Edit transaction</h2><form id="etx" class="stack">
    <div class="row2"><label>Type<select name="type"><option value="expense" ${t.type === 'expense' ? 'selected' : ''}>Spent</option><option value="income" ${t.type === 'income' ? 'selected' : ''}>Earned</option></select></label><label>Amount (LKR)<input name="amt" type="number" inputmode="decimal" step="any" min="0" value="${+t.amt || 0}" required></label></div>
    <label>Account<select name="account">${opts}</select></label><label>What for?<input name="note" value="${esc(t.note || '')}"></label><label>Date<input name="date" type="date" value="${t.date || today()}"></label>
    <button class="btn wide">Save changes</button></form>`, 'form');
  $('[data-close]', m).remove();
  $('#etx', m).onsubmit = e => { e.preventDefault(); const f = formData(e.target); if (!(+f.amt > 0)) return toast('Enter an amount'); S.put(doc, 'tx', Object.assign(t, { type: f.type, amt: +f.amt, account: f.account, note: f.note, date: f.date })); closeModal(); sfx('cash'); reloadKeep(); };
}
function transferMoney(me, doc = M) {
  const as = accts(null, doc); if (as.length < 2) return toast('Add at least two accounts first');
  const options = as.map(a => `<option value="${a.id}">${esc(a.name)} · ${lkr(accountBal(a, doc))}</option>`).join('');
  const m = modal(`<h2 class="display">Transfer money</h2><form id="trf" class="stack"><label>From<select name="from">${options}</select></label><label>To<select name="to">${options}</select></label><label>Amount (LKR)<input name="amt" type="number" inputmode="decimal" min="0" step="any" required></label><button class="btn wide">Transfer</button><p class="muted small">Transfers move money between accounts but never change net worth.</p></form>`, 'form');
  $('[data-close]', m).remove();
  $('#trf', m).onsubmit = e => { e.preventDefault(); const f = formData(e.target), amt = +f.amt || 0; if (f.from === f.to) return toast('Choose two different accounts'); if (!(amt > 0)) return toast('Enter an amount'); const from = as.find(a => a.id === f.from); if (!from || amt > accountBal(from, doc)) return toast('Not enough in that account'); const k = 'tr|' + Date.now().toString(36); S.put(doc, 'tx', { type: 'transfer_out', amt, account: f.from, pair: k, date: today(), who: me, note: 'Transfer' }); S.put(doc, 'tx', { type: 'transfer_in', amt, account: f.to, pair: k, date: today(), who: me, note: 'Transfer' }); closeModal(); sfx('cash'); floatText('Moved ' + lkr(amt)); reloadKeep(); };
}
function payDebt(me, id, amt, account, doc = M) {
  const d = S.item(doc, 'debts', id); if (!d) return 'No such debt';
  amt = Math.min(+amt || 0, +d.bal || 0); if (!(amt > 0)) return 'Nothing to pay';
  d.start = Math.max(+d.start || 0, +d.bal || 0); d.bal = Math.max(0, (+d.bal || 0) - amt); if (d.bal === 0) d.killed = today();
  account = account || (accts('bank', doc)[0] || accts('cash', doc)[0] || accts(null, doc)[0] || {}).id;
  S.put(doc, 'debts', d); S.put(doc, 'tx', { type: 'expense', amt, cat: 'debt', note: 'Paid ' + d.name, date: today(), who: me, account });
  award(me, 'dpay|' + d.id + '|' + today(), 8, 2, 'Debt payment', { quiet: true }); sfx('cash');
  return d.bal === 0 ? `${d.name} is paid off! 💥` : `Paid ${lkr(amt)} on ${d.name}. ${lkr(d.bal)} left.`;
}
function numModal(title, label, val, cb, extra = '') {
  const m = modal(`<h2 class="display">${title}</h2><form id="nm" class="stack"><label>${label}<input name="v" type="number" inputmode="decimal" step="any" min="0" value="${val == null ? '' : val}" required></label>${extra}<button class="btn wide">Save</button></form>`, 'form');
  $('[data-close]', m).remove();
  $('#nm', m).onsubmit = e => { e.preventDefault(); const f = formData(e.target); closeModal(); cb(+f.v, f); };
  setTimeout(() => { const i = $('#nm input', m); if (i) i.select(); }, 60);
}

// ---------- Jumana's own full money (earnings, spending, net worth) ----------
function herMoneyFull(me) {
  ensureMoneyLedger(HM);
  const m = month(), isHer = me === 'jumana';
  const inc = monthSum(m, 'income', null, HM), spent = monthSum(m, 'expense', null, HM), nw = netWorth(HM);
  const acc = accts(null, HM), hist = nwHistory(HM);
  const list = txs(m, HM).filter(x => x.type === 'income' || x.type === 'expense').sort((a, x) => x.date.localeCompare(a.date) || x.u - a.u);
  return `<p class="muted small center" style="margin:2px 0 6px">${isHer ? 'Your own money. Yours to keep — Akmal provides for the home (nafaqah), so this is extra, only if you want 💜' : "Jumana's own money. Hers to keep — encourage, never pressure."}</p>
  <section class="card hero center"><div class="muted small">${isHer ? 'Your' : "Jumana's"} net worth</div><div class="display big ${nw >= 0 ? 'pos' : 'neg'}">${lkr(nw)}</div><div class="muted small">${lakh(nw)}</div>${spark(hist.map(h => h.v), 240, 46)}</section>
  <section class="card"><div class="tri"><div><span class="muted small">Earned</span><b class="pos">${lkr(inc)}</b></div><div><span class="muted small">Spent</span><b>${lkr(spent)}</b></div><div><span class="muted small">Kept</span><b class="${inc - spent >= 0 ? 'pos' : 'neg'}">${lkr(inc - spent)}</b></div></div></section>
  <section class="card"><h2>➕ Log money</h2><form id="htx" class="stack">
    <div class="seg small" id="httype"><a data-ty="expense" class="on">Spent</a><a data-ty="income">Earned</a></div>
    <div class="qrow"><input name="amt" type="number" inputmode="decimal" step="any" min="0" placeholder="Amount (LKR)" required class="amt"><input name="note" placeholder="What for?"></div>
    <div class="chips wrap" id="htcats">${EXP_CATS.map(([k, e, n], i) => `<button type="button" class="chip ${i === 1 ? 'on' : ''}" data-cat="${k}">${e} ${n}</button>`).join('')}</div>
    <div class="row2"><label>Account<select name="account">${acc.map(a => `<option value="${a.id}" ${a.kind === 'bank' ? 'selected' : ''}>${esc(a.name)} · ${lkr(accountBal(a, HM))}</option>`).join('')}</select></label><label>Date<input type="date" name="date" value="${today()}"></label></div>
    <button class="btn wide">Log it 💸</button></form></section>
  <section><h2>🏦 Accounts <span class="muted">${lkr(accountSum(acc, HM))}</span></h2><ul class="list">${acc.map(a => `<li data-hacc="${a.id}"><div class="cb"><b>${esc(a.name)}</b><div class="muted small">${ACC_KINDS[a.kind] || ''} · updates from transactions</div></div><b>${lkr(accountBal(a, HM))}</b></li>`).join('') || '<li class="muted">Add your bank account, cash and savings.</li>'}</ul>
  <form id="haf" class="qrow add"><select name="kind" class="kind">${Object.entries(ACC_KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input name="name" placeholder="Name" required><input name="bal" type="number" inputmode="decimal" placeholder="LKR" class="num" required><button class="btn round">+</button></form></section>
  <section><h2>Transactions <span class="muted">${list.length}</span></h2><ul class="list">${list.slice(0, 60).map(x => { const c = catOf(x.type, x.cat), a = S.item(HM, 'accounts', x.account); return `<li><span class="ce">${c[1]}</span><button class="cb txedit" data-htxedit="${x.id}"><b>${esc(x.note || c[2])}</b><div class="muted small">${fmtDate(x.date)} · ${a ? esc(a.name) : 'No account'} · ${c[2]}</div></button><b class="${x.type === 'income' ? 'pos' : ''}">${x.type === 'income' ? '+' : '−'}${lkr(x.amt)}</b><button class="x" data-htxdel="${x.id}">×</button></li>`; }).join('') || '<li class="muted">Nothing logged yet. Log your tutoring income and spending here.</li>'}</ul></section>
  ${herMoney(me)}`;
}
// ---------- combined net worth (Akmal + Jumana) ----------
function combinedMoney(me) {
  const a = netWorth(M), j = netWorth(HM), total = a + j;
  const ha = nwHistory(M), hj = nwHistory(HM);
  const months = [...new Set([...ha.map(h => h.id), ...hj.map(h => h.id)])].sort();
  const vals = months.map(m => (ha.find(h => h.id === m)?.v || 0) + (hj.find(h => h.id === m)?.v || 0));
  return `<section class="card hero center"><div class="muted small">Combined net worth</div><div class="display big ${total >= 0 ? 'pos' : 'neg'}">${lkr(total)}</div><div class="muted small">${lakh(total)}</div>${spark(vals, 240, 46)}</section>
  <section class="card"><h2>Breakdown</h2><div class="tri"><div><span class="muted small">Akmal</span><b class="${a >= 0 ? 'pos' : 'neg'}">${lkr(a)}</b></div><div><span class="muted small">Jumana</span><b class="${j >= 0 ? 'pos' : 'neg'}">${lkr(j)}</b></div><div><span class="muted small">Together</span><b class="${total >= 0 ? 'pos' : 'neg'}">${lkr(total)}</b></div></div></section>
  <section class="card"><h2>💜 What this means</h2><p class="muted small">Akmal's money (household + provider plan) plus Jumana's own money. Jumana's is hers to keep — this is just a shared picture of where you both stand, never a claim on it.</p></section>`;
}

function money(me) {
  ensureMoneyLedger();
  const t = param('t') || 'steps';
  const tabs = seg([['#money', '🪜 Plan'], ['#money?t=month', '📅 Budget'], ['#money?t=worth', '📈 Worth'], ['#money?t=her', '💜 Jumana'], ['#money?t=both', '🤝 Together']], t === 'steps' ? '#money' : '#money?t=' + t);
  snapNW(); if (t === 'her') snapNW(HM);
  let body = '';
  if (t === 'her') {
    body = herMoneyFull(me);
  } else if (t === 'both') {
    body = combinedMoney(me);
  } else if (t === 'steps') {
    const { steps, cur } = babySteps();
    const doneN = steps.filter(s => s.done).length;
    body = `<p class="muted small center" style="margin:2px 0 6px">${me === 'akmal' ? 'Your plan as the provider. Jumana sees it too, for accountability 🤝' : "Akmal's plan as the provider. You can cheer him on 💜"}</p><section class="card hero"><div class="row-between"><div><div class="muted small">${me === 'akmal' ? "You're on" : 'Akmal is on'}</div><div class="display big">Baby Step ${cur.n}</div><div><b>${cur.icon} ${esc(cur.title)}</b></div></div><div class="nwbox"><div class="muted small">Net worth</div><b class="${netWorth() >= 0 ? 'pos' : 'neg'}">${lkr(netWorth())}</b><div class="muted small">${lakh(netWorth())}</div></div></div>
    ${cur.forever ? '' : `<div class="xpbar big"><i style="width:${Math.round(cur.pct * 100)}%"></i></div><div class="muted small">${cur.target ? `${lkr(cur.have)} of ${lkr(cur.target)} · ${Math.round(cur.pct * 100)}%` : esc(cur.sub)}</div>`}
    <p class="small">${esc(cur.tip)}</p>${quickMoneyBtns(cur)}</section>
    ${moneyCheckin(me)}
    <section><h2>The 7 Baby Steps <span class="muted">${doneN} done</span></h2><div class="path">${steps.map(s => `<button class="node ${s.done ? 'done' : ''} ${s === cur ? 'cur' : ''} ${s.na ? 'na' : ''}" data-step="${s.n}"><span class="nb">${s.done ? '✓' : s.icon}</span><span class="nt"><b>${s.n}. ${esc(s.title)}</b><span class="muted small">${esc(s.sub)}</span>${!s.done && !s.na && !s.forever && s.target ? `<span class="mini-bar"><i style="width:${Math.round(s.pct * 100)}%"></i></span>` : ''}</span></button>`).join('')}</div>
    <p class="muted small">Based on Dave Ramsey's 7 Baby Steps, adapted to Sri Lanka. Targets are editable in ⚙️ below. This is a plan to follow, not financial advice.</p></section>
    <section class="card"><h2>🏅 Money badges</h2><div class="badges">${moneyBadges().map(([k, e, n, f]) => { let ok = false; try { ok = f(); } catch (x) {} return `<div class="badge ${ok ? 'on' : ''}" title="${esc(n)}"><span>${ok ? e : '🔒'}</span><small>${esc(n)}</small></div>`; }).join('')}</div></section>
    <section class="card"><h2>⚙️ Step targets</h2><form id="ms" class="grid">
    <label>Starter fund (LKR)<input name="starter" type="number" inputmode="decimal" value="${mset('starter')}"></label>
    <label>Emergency months<select name="months">${[3, 4, 5, 6].map(n => `<option ${+mset('months') === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Monthly retirement investing (LKR)<input name="retire" type="number" inputmode="decimal" value="${mset('retire') || ''}" placeholder="EPF + ETF + extra"></label>
    <label>Home-fund target (LKR)<input name="homeTarget" type="number" inputmode="decimal" value="${mset('homeTarget') || ''}" placeholder="optional"></label>
    <label class="chk"><input type="checkbox" name="kids" ${mset('kids') ? 'checked' : ''}> We have children (turns on step 5)</label>
    <label>Education fund target (LKR)<input name="eduTarget" type="number" inputmode="decimal" value="${mset('eduTarget') || ''}" placeholder="optional"></label>
    <button class="btn">Save targets</button></form></section>`;
  } else if (t === 'month') {
    const m = param('m') || month(), b = budgetOf(m), prevB = budgetOf(prevMonth(m));
    const inc = monthSum(m, 'income'), spent = monthSum(m, 'expense');
    const planInc = b ? +b._income || 0 : 0, planned = b ? Object.keys(b).filter(k => k !== '_income').reduce((a, k) => a + (+b[k] || 0), 0) : 0;
    const left = planInc - planned;
    const rate = inc > 0 ? Math.round((inc - spent) / inc * 100) : null;
    const list = txs(m).filter(x => x.type === 'income' || x.type === 'expense').sort((a, x) => x.date.localeCompare(a.date) || x.u - a.u);
    body = `<div class="row-between monthnav"><a href="#money?t=month&m=${prevMonth(m)}" class="chip">‹</a><b>${monthName(m)}</b><a href="#money?t=month&m=${prevMonth(m, -1)}" class="chip">›</a></div>
    <section class="card"><div class="tri"><div><span class="muted small">Earned</span><b class="pos">${lkr(inc)}</b></div><div><span class="muted small">Spent</span><b>${lkr(spent)}</b></div><div><span class="muted small">Kept</span><b class="${inc - spent >= 0 ? 'pos' : 'neg'}">${lkr(inc - spent)}</b></div></div>
    ${rate != null ? `<div class="muted small center">Savings rate <b>${rate}%</b> ${rate >= 20 ? '🔥 great' : rate >= 10 ? '👍 good' : rate >= 0 ? '🌱 a start' : '⚠️ spent more than earned'}</div>` : ''}</section>
    <section class="card"><h2>➕ Log money</h2><form id="tx" class="stack">
    <div class="seg small" id="ttype"><a data-ty="expense" class="on">Spent</a><a data-ty="income">Earned</a></div>
    <div class="qrow"><input name="amt" type="number" inputmode="decimal" step="any" min="0" placeholder="Amount (LKR)" required class="amt"><input name="note" placeholder="What for?"></div>
    <div class="chips wrap" id="tcats">${EXP_CATS.map(([k, e, n], i) => `<button type="button" class="chip ${i === 1 ? 'on' : ''}" data-cat="${k}">${e} ${n}</button>`).join('')}</div>
    <div class="row2"><label>Account<select name="account">${accts().map(a => `<option value="${a.id}" ${a.kind === 'bank' ? 'selected' : ''}>${esc(a.name)} · ${lkr(accountBal(a))}</option>`).join('')}</select></label><label>Date<input type="date" name="date" value="${m === month() ? today() : m + '-01'}"></label></div><div class="chips">${[['akmal', 'Household'], ['jumana', 'Jumana (own)']].map(([w, l]) => `<button type="button" class="chip ${w === 'akmal' ? 'on' : ''}" data-twho="${w}">${l}</button>`).join('')}</div>
    <button class="btn wide">Log it 💸</button></form></section>
    <section class="card"><h2>🧮 Zero-based budget</h2>
    ${b ? `<div class="tri"><div><span class="muted small">Planned income</span><b>${lkr(planInc)}</b></div><div><span class="muted small">Given a job</span><b>${lkr(planned)}</b></div><div><span class="muted small">Left to assign</span><b class="${left === 0 ? 'pos' : left < 0 ? 'neg' : ''}">${lkr(left)}</b></div></div>
    <p class="muted small center">${left === 0 && planInc > 0 ? '✅ Every rupee has a job!' : left > 0 ? 'Give the rest a job, e.g. savings or the current Baby Step.' : left < 0 ? 'Planned more than you earn. Trim a category.' : ''}</p>
    <ul class="list cats">${EXP_CATS.filter(([k]) => +b[k] > 0 || monthSum(m, 'expense', k) > 0).map(([k, e, n]) => { const bud = +b[k] || 0, sp = monthSum(m, 'expense', k), p = bud ? sp / bud : sp ? 1.01 : 0; return `<li data-bud="${k}"><span class="ce">${e}</span><div class="cb"><div class="row-between"><b>${n}</b><span class="small">${lkr(sp)} <span class="muted">/ ${lkr(bud)}</span></span></div><span class="mini-bar ${p > 1 ? 'over' : p > .85 ? 'near' : ''}"><i style="width:${Math.min(100, Math.round(p * 100))}%"></i></span></div></li>`; }).join('')}</ul>
    <div class="chips wrap">${EXP_CATS.filter(([k]) => !(+b[k] > 0)).map(([k, e, n]) => `<button class="chip" data-bud="${k}">+ ${e} ${n}</button>`).join('')}</div>
    <button class="btn ghost wide" data-planinc>Set planned income</button>`
    : `<p>Plan the month before it starts: give every rupee of income a job (spending, saving or the current Baby Step).</p>${prevB ? '<button class="btn wide" data-copyb>Copy last month\'s budget</button>' : ''}<button class="btn ${prevB ? 'ghost ' : ''}wide" data-newb>Start this month's budget</button>`}</section>
    <section><h2>Transactions <span class="muted">${list.length}</span></h2><ul class="list">${list.slice(0, 60).map(x => { const c = catOf(x.type, x.cat), a = S.item(M, 'accounts', x.account); return `<li><span class="ce">${c[1]}</span><button class="cb txedit" data-txedit="${x.id}"><b>${esc(x.note || c[2])}</b><div class="muted small">${fmtDate(x.date)} · ${a ? esc(a.name) : 'No account'} · ${c[2]}</div></button><b class="${x.type === 'income' ? 'pos' : ''}">${x.type === 'income' ? '+' : '−'}${lkr(x.amt)}</b><button class="x" data-txdel="${x.id}">×</button></li>`; }).join('') || '<li class="muted">Nothing logged this month yet. Tip: tell the ✨ Coach "spent 2400 on groceries".</li>'}</ul></section>`;
  } else {
    const hist = nwHistory(), acc = accts(), ds = debtsOf().sort((a, b) => (a.kind === 'home') - (b.kind === 'home') || (+a.bal || 0) - (+b.bal || 0)), iv = invs();
    const ivIn = iv.reduce((a, i) => a + (+i.invested || 0), 0), ivV = invValue(), gain = ivV - ivIn;
    const firstOpen = ds.find(d => d.kind !== 'home' && +d.bal > 0);
    body = `<section class="card hero center"><div class="muted small">Live net worth</div><div class="display big ${netWorth() >= 0 ? 'pos' : 'neg'}">${lkr(netWorth())}</div><div class="muted small">Bank + wallet ${lkr(liquidBal())} · investments ${lkr(ivV)} · debts −${lkr(sumBal(ds))}</div>${spark(hist.map(h => h.v), 240, 46)}</section>
    <section><div class="row-between"><h2>🏦 Accounts & savings <span class="muted">${lkr(accountSum(acc))}</span></h2><button class="chip" data-transfer>↔ Transfer</button></div><ul class="list">${acc.map(a => `<li data-acc="${a.id}"><div class="cb"><b>${esc(a.name)}</b><div class="muted small">${ACC_KINDS[a.kind] || ''} · updates from transactions</div></div><b>${lkr(accountBal(a))}</b></li>`).join('') || '<li class="muted">Add your bank accounts, cash and your emergency fund.</li>'}</ul>
    <form id="af2" class="qrow add"><select name="kind" class="kind">${Object.entries(ACC_KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input name="name" placeholder="Name" required><input name="bal" type="number" inputmode="decimal" placeholder="LKR" class="num" required><button class="btn round">+</button></form></section>
    <section><h2>⛄ Debt snowball <span class="muted">${lkr(sumBal(ds))}</span></h2><ul class="list">${ds.map(d => `<li class="${+d.bal <= 0 ? 'done' : ''}"><div class="cb"><b>${d === firstOpen ? '🎯 ' : ''}${esc(d.name)}</b><div class="muted small">${DEBT_KINDS[d.kind] || ''}${d.min ? ' · min ' + lkr(d.min) : ''}${d.rate ? ' · ' + d.rate + '%' : ''}</div>${+d.start ? `<span class="mini-bar"><i style="width:${Math.round((1 - (+d.bal || 0) / (+d.start || 1)) * 100)}%"></i></span>` : ''}</div><b>${+d.bal > 0 ? lkr(d.bal) : '💥 Paid'}</b>${+d.bal > 0 ? `<button class="btn sm" data-pay="${d.id}">Pay</button>` : ''}<button class="x" data-ddel2="${d.id}">×</button></li>`).join('') || '<li class="muted">No debts. Add any loans or cards, or enjoy being debt-free 🕊️</li>'}</ul>
    ${firstOpen ? `<p class="muted small">🎯 = attack this one first (smallest balance). Pay minimums on the rest.</p>` : ''}
    <form id="df2" class="stack add"><div class="qrow"><select name="kind" class="kind">${Object.entries(DEBT_KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input name="name" placeholder="e.g. Credit card" required></div><div class="qrow"><input name="bal" type="number" inputmode="decimal" placeholder="Balance LKR" required><input name="min" type="number" inputmode="decimal" placeholder="Min/month"><input name="rate" type="number" step="any" placeholder="Rate %" class="num"><button class="btn round">+</button></div></form></section>
    <section><h2>📈 Investments <span class="muted">${lkr(ivV)}</span></h2>
    ${iv.length ? `<div class="tri"><div><span class="muted small">Put in</span><b>${lkr(ivIn)}</b></div><div><span class="muted small">Worth now</span><b>${lkr(ivV)}</b></div><div><span class="muted small">Growth</span><b class="${gain >= 0 ? 'pos' : 'neg'}">${gain >= 0 ? '+' : ''}${ivIn ? Math.round(gain / ivIn * 1000) / 10 : 0}%</b></div></div>` : ''}
    <ul class="list">${iv.map(i => { const g = (+i.value || 0) - (+i.invested || 0), p = +i.invested ? g / i.invested * 100 : 0; return `<li><div class="cb"><b>${esc(i.name)}</b><div class="muted small">${esc(i.type || '')}${i.upd ? ' · ' + fmtDate(i.upd) : ''}</div>${spark((i.hist || []).map(h => h[1]), 90, 22)}</div><div class="right"><b>${lkr(i.value)}</b><div class="small ${g >= 0 ? 'pos' : 'neg'}">${g >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(p * 10) / 10)}%</div></div><button class="btn sm ghost" data-ival="${i.id}">Update</button><button class="btn sm" data-iadd="${i.id}">+</button></li>`; }).join('') || '<li class="muted">Track FDs, T-bills, unit trusts, CSE shares, gold, EPF…</li>'}</ul>
    <form id="if2" class="stack add"><div class="qrow"><select name="type" class="kind">${INV_TYPES.map(x => `<option>${x}</option>`).join('')}</select><input name="name" placeholder="e.g. NDB unit trust" required></div><div class="qrow"><input name="invested" type="number" inputmode="decimal" placeholder="Put in (LKR)" required><input name="value" type="number" inputmode="decimal" placeholder="Worth now (LKR)"><button class="btn round">+</button></div></form></section>`;
  }
  const el = frame('Money', tabs + body, me);
  if (me === 'akmal') moneyCheck(me);
  bindHerMoney(el, me); bindCheckin(el, me);
  on(el, 'click', '[data-step]', (e, b) => { const s = babySteps().steps[+b.dataset.step - 1]; modal(`<div class="big-emoji">${s.icon}</div><h2 class="display">Step ${s.n}: ${esc(s.title)}</h2><p>${esc(s.sub)}</p>${s.target && !s.forever ? `<div class="xpbar big"><i style="width:${Math.round(s.pct * 100)}%"></i></div>` : ''}<p class="small left">${esc(s.tip)}</p>${s.n === 5 ? '<button class="btn ghost wide" data-kids>Toggle "we have children"</button>' : ''}`); const k = $('[data-kids]'); if (k) k.onclick = () => { S.set(M, 'settings', Object.assign({}, S.get(M, 'settings', {}), { kids: !mset('kids') })); closeModal(); reloadKeep(); }; });
  on(el, 'click', '[data-qm]', (e, b) => { const a = b.dataset.qm; if (a === 'efund') addToKind('emergency', 'Emergency fund'); else if (a === 'debts') go('#money?t=worth'); else if (a === 'log') go('#money?t=month'); else if (a === 'retire') numModal('Monthly retirement investing', 'EPF (8% + 12%) + ETF (3%) + any extra, per month', mset('retire') || '', v => { S.set(M, 'settings', Object.assign({}, S.get(M, 'settings', {}), { retire: v })); reloadKeep(); }); });
  const ms = $('#ms', el); if (ms) ms.onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.set(M, 'settings', { starter: +f.starter || 100000, months: +f.months || 3, retire: +f.retire || 0, homeTarget: +f.homeTarget || 0, eduTarget: +f.eduTarget || 0, kids: !!f.kids }); toast('Targets saved'); reloadKeep(); };
  // month view
  let ty = 'expense', cat = 'food', twho = 'akmal';
  const tx = $('#tx', el);
  if (tx) {
    const drawCats = () => { $('#tcats', el).innerHTML = (ty === 'income' ? INC_CATS : EXP_CATS).map(([k, e2, n], i) => `<button type="button" class="chip ${k === cat ? 'on' : ''}" data-cat="${k}">${e2} ${n}</button>`).join(''); };
    on(tx, 'click', '[data-ty]', (e, b) => { ty = b.dataset.ty; cat = ty === 'income' ? 'salary' : 'food'; $$('[data-ty]', tx).forEach(x => x.classList.toggle('on', x === b)); drawCats(); });
    on(tx, 'click', '[data-cat]', (e, b) => { cat = b.dataset.cat; $$('[data-cat]', tx).forEach(x => x.classList.toggle('on', x === b)); });
    on(tx, 'click', '[data-twho]', (e, b) => { twho = b.dataset.twho; $$('[data-twho]', tx).forEach(x => x.classList.toggle('on', x === b)); });
    tx.onsubmit = e => { e.preventDefault(); const f = formData(e.target); if (!(+f.amt > 0)) return toast('Enter an amount'); logTx(me, { type: ty, amt: +f.amt, cat, note: f.note, date: f.date, who: twho, account: f.account }); setTimeout(reloadKeep, 350); };
  }
  on(el, 'click', '[data-txedit]', (e, b) => editTx(me, b.dataset.txedit));
  on(el, 'click', '[data-txdel]', (e, b) => { S.del(M, 'tx', b.dataset.txdel); toast('Deleted'); reloadKeep(); });
  const curM = param('m') || month();
  on(el, 'click', '[data-newb]', () => { S.set(M, 'budget|' + curM, { _income: Math.round(avgOver('income')) || 0 }); reloadKeep(); });
  on(el, 'click', '[data-copyb]', () => { S.set(M, 'budget|' + curM, Object.assign({}, budgetOf(prevMonth(curM)))); sfx('tick'); reloadKeep(); });
  on(el, 'click', '[data-planinc]', () => numModal('Planned income', 'Total expected income this month (LKR)', (budgetOf(curM) || {})._income || '', v => setBud(me, curM, '_income', v)));
  on(el, 'click', '[data-bud]', (e, b) => { const k = b.dataset.bud, c = catOf('expense', k); numModal(`${c[1]} ${c[2]}`, 'Budget for ' + monthName(curM) + ' (LKR)', (budgetOf(curM) || {})[k] || '', v => setBud(me, curM, k, v)); });
  // worth view
  const af2 = $('#af2', el); if (af2) af2.onsubmit = e => { e.preventDefault(); const f = formData(e.target), v = +f.bal || 0; S.put(M, 'accounts', { name: f.name, kind: f.kind, opening: v, bal: v, upd: today() }); sfx('cash'); reloadKeep(); };
  on(el, 'click', '[data-transfer]', () => transferMoney(me));
  on(el, 'click', '[data-acc]', (e, b) => { const a = S.item(M, 'accounts', b.dataset.acc), old = accountBal(a); numModal(esc(a.name), 'Current balance (LKR)', old, (v, f) => { if (f.del) { if (txs().some(t => t.account === a.id)) return toast('Move or delete this account’s transactions first'); S.del(M, 'accounts', a.id); } else { const up = v > old; S.put(M, 'accounts', Object.assign(a, { opening: v - accountDelta(a.id), bal: v, upd: today() })); if (up) { sfx('cash'); award(me, 'acc|' + a.id + '|' + today(), 5, 1, 'Updated savings', { quiet: true }); } } reloadKeep(); }, '<label class="chk"><input type="checkbox" name="del"> Delete this account</label>'); });
  const df2 = $('#df2', el); if (df2) df2.onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put(M, 'debts', { name: f.name, kind: f.kind, bal: +f.bal || 0, start: +f.bal || 0, min: +f.min || 0, rate: +f.rate || 0 }); reloadKeep(); };
  on(el, 'click', '[data-pay]', (e, b) => { const d = S.item(M, 'debts', b.dataset.pay); numModal('Pay ' + esc(d.name), `Amount paid (balance ${lkr(d.bal)})`, d.min || '', v => { toast(payDebt(me, d.id, v)); reloadKeep(); }); });
  on(el, 'click', '[data-ddel2]', (e, b) => { S.del(M, 'debts', b.dataset.ddel2); reloadKeep(); });
  const if2 = $('#if2', el); if (if2) if2.onsubmit = e => { e.preventDefault(); const f = formData(e.target); const v = +f.value || +f.invested || 0; S.put(M, 'invest', { name: f.name, type: f.type, invested: +f.invested || 0, value: v, upd: today(), hist: [[today(), v]] }); sfx('coin'); reloadKeep(); };
  on(el, 'click', '[data-ival]', (e, b) => { const i = S.item(M, 'invest', b.dataset.ival); numModal('Update ' + esc(i.name), 'What is it worth today? (LKR)', i.value, (v, f) => { if (f.del) S.del(M, 'invest', i.id); else { const up = v > (+i.value || 0); S.put(M, 'invest', Object.assign(i, { value: v, upd: today(), hist: (i.hist || []).concat([[today(), v]]).slice(-24) })); sfx(up ? 'coin' : 'tick'); } reloadKeep(); }, '<label class="chk"><input type="checkbox" name="del"> Delete this investment</label>'); });
  on(el, 'click', '[data-iadd]', (e, b) => { const i = S.item(M, 'invest', b.dataset.iadd); numModal('Add money to ' + esc(i.name), 'Amount added from your bank (LKR)', '', v => { const nv = (+i.value || 0) + v, a = accts('bank')[0] || accts('cash')[0]; S.put(M, 'invest', Object.assign(i, { invested: (+i.invested || 0) + v, value: nv, upd: today(), hist: (i.hist || []).concat([[today(), nv]]).slice(-24) })); if (a) S.put(M, 'tx', { type: 'transfer_out', amt: v, account: a.id, pair: 'inv|' + i.id + '|' + Date.now().toString(36), date: today(), who: me, note: 'Invested in ' + i.name }); award(me, 'inv|' + i.id + '|' + today(), 10, 3, 'Invested', { quiet: true }); sfx('coin'); floatText('📈 +' + lkr(v)); reloadKeep(); }); });
  // Jumana's own money view
  if (t === 'her') {
    let hty = 'expense', hcat = 'food';
    const htx = $('#htx', el);
    if (htx) {
      const drawCats = () => { $('#htcats', el).innerHTML = (hty === 'income' ? INC_CATS : EXP_CATS).map(([k, e2, n], i) => `<button type="button" class="chip ${k === hcat ? 'on' : ''}" data-cat="${k}">${e2} ${n}</button>`).join(''); };
      on(htx, 'click', '[data-ty]', (e, b) => { hty = b.dataset.ty; hcat = hty === 'income' ? 'salary' : 'food'; $$('[data-ty]', htx).forEach(x => x.classList.toggle('on', x === b)); drawCats(); });
      on(htx, 'click', '[data-cat]', (e, b) => { hcat = b.dataset.cat; $$('[data-cat]', htx).forEach(x => x.classList.toggle('on', x === b)); });
      htx.onsubmit = e => { e.preventDefault(); const f = formData(e.target); if (!(+f.amt > 0)) return toast('Enter an amount'); logTx(me, { type: hty, amt: +f.amt, cat: hcat, note: f.note, date: f.date, who: 'jumana', account: f.account }, HM); setTimeout(reloadKeep, 350); };
    }
    on(el, 'click', '[data-htxedit]', (e, b) => editTx(me, b.dataset.htxedit, HM));
    on(el, 'click', '[data-htxdel]', (e, b) => { S.del(HM, 'tx', b.dataset.htxdel); toast('Deleted'); reloadKeep(); });
    const haf = $('#haf', el); if (haf) haf.onsubmit = e => { e.preventDefault(); const f = formData(e.target), v = +f.bal || 0; S.put(HM, 'accounts', { name: f.name, kind: f.kind, opening: v, bal: v, upd: today() }); sfx('cash'); reloadKeep(); };
    on(el, 'click', '[data-hacc]', (e, b) => { const a = S.item(HM, 'accounts', b.dataset.hacc), old = accountBal(a, HM); numModal(esc(a.name), 'Current balance (LKR)', old, (v, f) => { if (f.del) { if (txs(null, HM).some(t => t.account === a.id)) return toast('Move or delete this account’s transactions first'); S.del(HM, 'accounts', a.id); } else S.put(HM, 'accounts', Object.assign(a, { opening: v - accountDelta(a.id, HM), bal: v, upd: today() })); reloadKeep(); }, '<label class="chk"><input type="checkbox" name="del"> Delete this account</label>'); });
  }
}
function quickMoneyBtns(cur) {
  const b = { 1: [['efund', '🛟 Add to emergency fund'], ['log', '📝 Log spending']], 2: [['debts', '⛄ Pay a debt'], ['log', '📝 Log spending']], 3: [['efund', '🛟 Add to emergency fund']], 4: [['retire', '🌱 Set retirement investing']], 5: [['log', '📝 Log spending']], 6: [['debts', '🏡 Home loan / fund']], 7: [['log', '📝 Log giving']] }[cur.n] || [];
  return `<div class="chips wrap">${b.map(([k, l]) => `<button class="chip on" data-qm="${k}">${l}</button>`).join('')}</div>`;
}
function addToKind(kind, defName, doc = M) {
  const old = accts(kind, doc)[0];
  numModal(old ? 'Add to ' + esc(old.name) : 'Start your ' + defName, old ? `Move from bank/wallet (now ${lkr(accountBal(old, doc))})` : 'Move from bank/wallet (LKR)', '', v => {
    const me = S.me, dest = old || S.put(doc, 'accounts', { name: defName, kind, opening: 0, bal: 0, upd: today() });
    const src = accts(null, doc).find(x => x.id !== dest.id && (x.kind === 'bank' || x.kind === 'cash'));
    if (src) { const k = 'save|' + kind + '|' + Date.now().toString(36); S.put(doc, 'tx', { type: 'transfer_out', amt: v, account: src.id, pair: k, date: today(), who: me, note: 'To ' + defName }); S.put(doc, 'tx', { type: 'transfer_in', amt: v, account: dest.id, pair: k, date: today(), who: me, note: 'From ' + src.name }); }
    else S.put(doc, 'accounts', Object.assign(dest, { opening: (+dest.opening || 0) + v, bal: accountBal(dest, doc) + v, upd: today() }));
    award(me, 'save|' + kind + '|' + today(), 8, 2, 'Saved money', { quiet: true }); sfx('coin'); floatText('🛟 +' + lkr(v)); reloadKeep();
  });
}
function setBud(me, m, k, v, doc = M) {
  const b = Object.assign({}, budgetOf(m, doc) || {}); b[k] = Math.max(0, +v || 0); S.set(doc, 'budget|' + m, b);
  const planned = Object.keys(b).filter(x => x !== '_income').reduce((a, x) => a + (+b[x] || 0), 0);
  if (+b._income > 0 && planned === +b._income) { const z = S.get(doc, 'zbb', {}); if (!z[m]) { z[m] = true; S.set(doc, 'zbb', z); } if (award(me, 'zbb|' + m, 40, 10, 'Every rupee has a job', { quiet: true })) celebrate('🧮', 'Every rupee has a job!', 'Your whole income is planned for the month. Budget boss. +40 XP · +10 💗', 'fanfare'); }
  sfx('tick'); reloadKeep();
}
// ---------- HER MONEY (optional): Jumana's own savings, hers to keep; investing for our future only if she wants ----------
// Islamic note shown in-app: the husband provides (nafaqah); a wife's earnings are her own. Nothing here is required of her.
const HER = 'jumana';
function herPots() { return S.list(HER, 'pots'); }
function herTotal() { return herPots().reduce((a, p) => a + (+p.bal || 0), 0); }
function herMoney(me) {
  const isHer = me === 'jumana', pots = herPots(), shown = S.get(HER, 'shareMoney', true);
  const ideas = [['🌱', 'My savings'], ['🕌', 'Hajj / Umrah fund'], ['🎓', 'My studies'], ['🪙', 'Gold'], ['🏡', 'Our future home (my share)'], ['🤲', 'Sadaqah jar']];
  if (!isHer && !shown) return `<section class="card center"><div class="big-emoji">🔒</div><p>Jumana keeps her money private. That's her right 💜</p></section>`;
  return `<section class="card hero"><div class="row-between"><div><div class="display h-title">${isHer ? 'My money' : "Jumana's money"} 💜</div><div class="muted small">${isHer ? 'Yours to keep. Akmal provides for the home (nafaqah), so this is extra, only if you want.' : 'Hers to keep. Encourage, never pressure.'}</div></div><div class="nwbox"><div class="muted small">Total</div><b>${lkr(herTotal())}</b></div></div></section>
  <div class="needs">${pots.map(p => `<div class="need" data-pot="${p.id}"><span class="ne">${esc(p.emoji)}</span><div class="nb2"><b>${esc(p.name)}</b>${+p.goal ? `<span class="mini-bar"><i style="width:${Math.min(100, Math.round((+p.bal || 0) / p.goal * 100))}%"></i></span><span class="muted small">${lkr(p.bal)} of ${lkr(p.goal)}</span>` : `<span class="muted small">${lkr(p.bal)}</span>`}</div>${isHer ? `<button class="btn sm" data-potadd="${p.id}">+ Add</button>` : ''}</div>`).join('') || `<div class="empty"><div class="big-emoji">🌱</div><p>${isHer ? 'Start a pot if you like. No pressure at all.' : 'Nothing here yet.'}</p></div>`}</div>
  ${isHer ? `<section><h2>Start a pot</h2><div class="chips wrap">${ideas.filter(([, n]) => !pots.some(p => p.name === n)).map(([e, n]) => `<button class="chip" data-potnew="${esc(e)}|${esc(n)}">${e} ${esc(n)}</button>`).join('')}</div>
  <label class="chk small" style="margin-top:12px"><input type="checkbox" id="share" ${shown ? 'checked' : ''}> Let Akmal see my totals</label></section>` : ''}`;
}
function bindHerMoney(el, me) {
  on(el, 'click', '[data-potnew]', (e, b) => { const [em, n] = b.dataset.potnew.split('|'); numModal(em + ' ' + n, 'Goal (optional, LKR)', '', v => { S.put(HER, 'pots', { name: n, emoji: em, bal: 0, goal: v || 0 }); sfx('sprout'); reloadKeep(); }); });
  on(el, 'click', '[data-potadd]', (e, b) => { e.stopPropagation(); const p = S.item(HER, 'pots', b.dataset.potadd); numModal('Add to ' + esc(p.name), 'Amount (LKR)', '', v => { const nb = (+p.bal || 0) + v; S.put(HER, 'pots', Object.assign(p, { bal: nb })); award(me, 'pot|' + p.id + '|' + today(), 8, 2, 'Saved for ' + p.name, { quiet: true }); sfx('coin'); floatText('💜 +' + lkr(v)); if (+p.goal && nb >= +p.goal && (+p.bal - v) < +p.goal) celebrate(p.emoji, 'Goal reached!', `<b>${esc(p.name)}</b> is fully funded. Masha'Allah! 🎉`, 'fanfare'); reloadKeep(); }); });
  on(el, 'click', '[data-pot]', (e, b) => { if (me !== 'jumana') return; const p = S.item(HER, 'pots', b.dataset.pot); numModal(esc(p.name), 'Balance now (LKR)', p.bal, (v, f) => { if (f.del) S.del(HER, 'pots', p.id); else S.put(HER, 'pots', Object.assign(p, { bal: v })); reloadKeep(); }, '<label class="chk"><input type="checkbox" name="del"> Delete this pot</label>'); });
  const sh = $('#share', el); if (sh) sh.onchange = e => S.set(HER, 'shareMoney', e.target.checked);
}

// ---------- weekly money check-in: accountability for both, Akmal leads ----------
function moneyCheckin(me) {
  const wk = weekKey(), mine = S.item(M, 'mcheck', wk + '|akmal'), herNote = S.item(M, 'mcheck', wk + '|jumana');
  const spent = txs().filter(t => t.type === 'expense' && t.date >= wk).reduce((a, t) => a + (+t.amt || 0), 0);
  const bs = babySteps().cur;
  if (me === 'akmal') return `<section class="card"><h2>🤝 Weekly money check-in</h2>${mine ? `<p>✓ Done this week: <b>${esc(mine.did)}</b>${mine.next ? ` · Next: ${esc(mine.next)}` : ''}</p>${herNote ? `<div class="ans">${avatar('jumana', 22)} ${esc(herNote.text)}</div>` : '<p class="muted small">Jumana can leave a note or encouragement.</p>'}`
    : `<p class="muted small">Spent ${lkr(spent)} since Monday · on Baby Step ${bs.n}. One minute, keeps you honest 💪</p><form id="mc" class="stack"><input name="did" placeholder="What did I do for our money this week?" required><input name="next" placeholder="One step for next week"><button class="btn wide">Check in +25 XP</button></form>`}</section>`;
  return `<section class="card"><h2>🤝 Akmal's weekly money check-in</h2>${mine ? `<div class="ans">${avatar('akmal', 22)} ${esc(mine.did)}${mine.next ? ` → next: ${esc(mine.next)}` : ''}</div>` : `<p class="muted small">Akmal hasn't checked in this week yet.</p><button class="btn sm ghost" data-nudge>👋 Nudge him gently</button>`}
  ${herNote ? `<p class="muted small">Your note: ${esc(herNote.text)}</p>` : `<form id="mcj" class="qrow"><input name="t" placeholder="Encourage him or share a thought"><button class="btn round">➤</button></form>`}</section>`;
}
function bindCheckin(el, me) {
  const wk = weekKey();
  const f = $('#mc', el); if (f) f.onsubmit = e => { e.preventDefault(); const x = formData(f); S.put(M, 'mcheck', { id: wk + '|akmal', did: x.did, next: x.next, date: today() }); award(me, 'mcheck|' + wk, 25, 6, 'Money check-in'); burst(40); sfx('fanfare'); notifyPartner('🤝 Akmal checked in on our money', x.did.slice(0, 120), '#money'); reloadKeep(); };
  const g = $('#mcj', el); if (g) g.onsubmit = e => { e.preventDefault(); const t = formData(g).t; if (!t) return; S.put(M, 'mcheck', { id: wk + '|jumana', text: t, date: today() }); award(me, 'mnote|' + wk, 5, 2, 'Money encouragement'); notifyPartner('💜 Jumana on our money', t.slice(0, 120), '#money'); sfx('love'); reloadKeep(); };
  const n = $('[data-nudge]', el); if (n) n.onclick = () => { notifyPartner('👋 Money check-in time', 'Jumana would love a 1-minute update on our money 💜', '#money'); toast('Gentle nudge sent 💜'); n.disabled = true; };
}
// ---------- PLANTS: grow anything, with an AI plant expert ----------
const P = 'shared';
const LIGHT = { full: '☀️ Full sun (6h+)', part: '⛅ Part sun', bright: '🪟 Bright indirect', low: '🌥️ Low light' };
const PLANT_STAGES = ['🌰', '🌱', '🌿', '🪴', '🌳', '🌸'];
let plantAns = '', plantBusy = false;
function plantsList() { return S.list(P, 'plants').sort((a, b) => plantDue(a) - plantDue(b) || a.u - b.u); }
function lastOf(p, kind) { const xs = (p.log || []).filter(l => l[1] === kind).map(l => l[0]).sort(); return xs[xs.length - 1] || p.since || today(); }
function plantDue(p) { const ev = +p.water || 0; return ev ? ev - -daysUntil(lastOf(p, 'water')) : 99; }
function plantStage(p) { const n = (p.log || []).length; return Math.min(PLANT_STAGES.length - 1, Math.floor(Math.sqrt(n))); }
async function askPlantExpert(prompt, sys) {
  const msgs = [{ role: 'system', content: sys || `You are a world-class horticulturist and friendly plant coach for Jumana, who lives in Sri Lanka (tropical: wet/dry zones, monsoons May–Sep SW and Oct–Jan NE, hot humid lowlands, cool hill country). Give practical, specific, accurate advice for growing ANY plant on Earth (houseplants, herbs, vegetables, fruit trees, flowers, succulents, orchids, bonsai, aquatic). Say plainly if a plant struggles in Sri Lanka's climate and how to adapt (shade cloth, hill-country, AC room, potting mix). Use locally available materials (coir dust, cow dung compost, Albert's solution, neem oil). If something is toxic to pets or children, mention it. Be concise: short "- " bullets, no markdown headings, no tables.` }, { role: 'user', content: prompt }];
  const m = await askCoachRaw(msgs);
  return m.content || '';
}
async function askCoachRaw(messages) {
  const gk = S.get('shared', 'groqKey', '') || localStorage.getItem('ow.groq');
  if (gk) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + gk, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openai/gpt-oss-120b', messages, max_tokens: 1400, temperature: 0.3 }) }).catch(() => { throw new Error("You're offline. The plant expert needs internet."); });
    const j = await r.json().catch(() => ({}));
    if (r.status === 429) { await new Promise(res => setTimeout(res, 8000)); return askCoachRaw(messages); }
    if (!r.ok || !j.choices) throw new Error((j.error && j.error.message) || 'The plant expert is unavailable. Try again.');
    return j.choices[0].message || {};
  }
  const r = await fetch(S.fnUrl + 'ourweek-coach', { method: 'POST', headers: { apikey: S.key, Authorization: 'Bearer ' + await S.token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) }).catch(() => { throw new Error("You're offline."); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Unavailable. Try again.');
  return j.message;
}
async function plantCarePlan(name, where) {
  const sys = 'You are a horticulture expert for Sri Lanka. Reply ONLY with compact JSON, no prose.';
  const txt = await askPlantExpert(`Plant: "${name}". Grown: ${where || 'at home in Sri Lanka (Colombo area unless stated)'}.
Return JSON: {"common":"","latin":"","emoji":"one emoji","water_days":number (how often to water in Sri Lanka's climate),"feed_days":number,"light":"full|part|bright|low","difficulty":"easy|medium|hard","sl_fit":"great|ok|tricky","care":["5-7 short specific care tips for growing it in Sri Lanka"],"watch_for":["2-3 common problems + fix"],"toxic_pets":true|false}`, sys);
  const s = txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1);
  return JSON.parse(s);
}
function plantsView(me) {
  const ps = plantsList(), due = ps.filter(p => plantDue(p) <= 0);
  const xp = S.list(me, 'xp').filter(x => /^plant\|/.test(x.id)).length;
  const el = frame('Plants', `
  <section class="card hero"><div class="row-between"><div><div class="display big">🌿 ${ps.length} plant${ps.length === 1 ? '' : 's'}</div><div class="muted small">${due.length ? `💧 ${due.length} thirsty today` : ps.length ? 'Everyone is happy 😌' : 'Your garden starts here'}</div></div><div class="nwbox"><div class="muted small">Plant parent level</div><b>${Math.floor(Math.sqrt(xp)) + 1}</b><div class="muted small">${xp} care actions</div></div></div>
  ${due.length > 1 ? '<button class="btn wide" data-waterall>💧 Water all thirsty plants</button>' : ''}</section>
  <section class="card"><h2>➕ Add a plant (any plant in the world)</h2><form id="pf" class="stack"><div class="qrow"><input name="name" placeholder="Plant name, e.g. curry leaf" required><button class="btn round">+</button></div>
  <input name="where" placeholder="Where? (balcony, garden…)"><p class="muted small">The plant expert writes a care plan for Sri Lanka's climate: watering, light, feeding and what to watch for.</p></form></section>
  <section><h2>My garden</h2><div class="plants">${ps.map(p => { const d = plantDue(p); return `<div class="pcard ${d <= 0 ? 'thirsty' : ''}" data-p="${p.id}"><div class="pe">${esc(p.emoji || '🪴')}<span class="pst">${PLANT_STAGES[plantStage(p)]}</span></div><b>${esc(p.nick || p.common || p.name)}</b><span class="muted small">${d <= 0 ? '💧 Water today' : d === 99 ? 'Set a schedule' : `💧 in ${d}d`}</span><button class="btn sm ${d <= 0 ? '' : 'ghost'}" data-water="${p.id}">💧 Water</button></div>`; }).join('') || empty('🪴', 'Add your first plant above.')}</div></section>
  <section class="card"><h2>🧑‍🌾 Ask the plant expert</h2><form id="pq" class="stack"><textarea name="q" rows="2" placeholder="e.g. Why are my money plant's leaves yellow?" required></textarea><button class="btn wide">Ask 🌱</button></form><div id="pans">${plantBusy ? '<div class="msg ai typing"><i></i><i></i><i></i></div>' : plantAns ? `<div class="msg ai">${esc(plantAns).replace(/\n/g, '<br>')}</div>` : ''}</div></section>`, me, { back: '#more' });
  const pf = $('#pf', el);
  pf.onsubmit = async e => {
    e.preventDefault(); const f = formData(e.target); const btn = $('button', pf); btn.disabled = true; btn.textContent = '…';
    toast('🧑‍🌾 Writing a care plan…');
    let plan = {};
    try { plan = await plantCarePlan(f.name, f.where); } catch (er) { toast('Added. Care plan needs internet/AI: ' + er.message.slice(0, 50)); }
    const p = S.put(P, 'plants', { name: f.name, where: f.where, since: today(), common: plan.common || f.name, latin: plan.latin || '', emoji: plan.emoji || '🪴', water: +plan.water_days || 3, feed: +plan.feed_days || 30, light: plan.light || '', diff: plan.difficulty || '', fit: plan.sl_fit || '', care: plan.care || [], watch: plan.watch_for || [], toxic: !!plan.toxic_pets, log: [] });
    award(me, 'plant|new|' + p.id, 10, 2, 'New plant', { quiet: true }); sfx('sprout'); burst(30); reloadKeep(); setTimeout(() => openPlant(p.id, me), 400);
  };
  on(el, 'click', '[data-water]', (e, b) => { e.stopPropagation(); careAct(me, b.dataset.water, 'water', e); setTimeout(reloadKeep, 300); });
  on(el, 'click', '[data-waterall]', () => { due.forEach(p => careAct(me, p.id, 'water')); sfx('water'); burst(30); toast(`💧 Watered ${due.length} plants`); setTimeout(reloadKeep, 300); });
  on(el, 'click', '[data-p]', (e, b) => openPlant(b.dataset.p, me));
  $('#pq', el).onsubmit = async e => {
    e.preventDefault(); const q = formData(e.target).q;
    const ctx = ps.length ? `\n(My plants: ${ps.map(p => p.common || p.name).join(', ')})` : '';
    plantBusy = true; plantAns = ''; reloadKeep();
    try { plantAns = await askPlantExpert(q + ctx); award(me, 'plant|ask|' + today(), 5, 1, 'Asked the plant expert', { quiet: true }); } catch (er) { plantAns = er.message; }
    plantBusy = false; if (view === 'plants') reloadKeep();
  };
}
function careAct(me, id, kind, ev) {
  const p = S.item(P, 'plants', id); if (!p) return;
  const log = (p.log || []).filter(l => !(l[0] === today() && l[1] === kind)).concat([[today(), kind, me]]).slice(-200);
  S.put(P, 'plants', Object.assign(p, { log }));
  award(me, 'plant|' + kind + '|' + id + '|' + today(), kind === 'water' ? 3 : 5, 1, (kind === 'water' ? 'Watered ' : 'Cared for ') + (p.nick || p.common || p.name), ev ? { x: ev.clientX, y: ev.clientY - 30 } : { quiet: true });
  if (kind === 'water') sfx('water'); else sfx('sprout');
}
function openPlant(id, me) {
  const p = S.item(P, 'plants', id); if (!p) return;
  const d = plantDue(p);
  const m = modal(`<div class="big-emoji">${esc(p.emoji || '🪴')}</div><h2 class="display">${esc(p.nick || p.common || p.name)}</h2>
  <p class="muted small">${p.latin ? '<i>' + esc(p.latin) + '</i> · ' : ''}${p.light ? LIGHT[p.light] || esc(p.light) : ''}${p.diff ? ' · ' + esc(p.diff) : ''}${p.fit ? ' · Sri Lanka fit: ' + esc(p.fit) : ''}${p.toxic ? ' · ⚠️ toxic to pets' : ''}</p>
  <div class="chips wrap center-chips"><button class="chip on" data-act="water">💧 Water</button><button class="chip" data-act="feed">🧪 Feed</button><button class="chip" data-act="prune">✂️ Prune</button><button class="chip" data-act="repot">🪴 Repot</button><button class="chip" data-act="new">🌱 New leaf!</button><button class="chip" data-act="flower">🌸 Flowered!</button></div>
  <p class="small">${d === 99 ? '' : d <= 0 ? '💧 Water today' : `💧 Next water in ${d} days`} · every <input class="num inl" type="number" min="1" id="pw" value="${p.water || 3}"> days</p>
  ${(p.care || []).length ? `<div class="left"><h2>How to grow it</h2><ul class="tips">${p.care.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
  ${(p.watch || []).length ? `<div class="left"><h2>Watch for</h2><ul class="tips">${p.watch.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
  <div class="left"><h2>Diary</h2><p class="small muted">${(p.log || []).slice(-8).reverse().map(l => `${fmtDate(l[0])} ${({ water: '💧', feed: '🧪', prune: '✂️', repot: '🪴', new: '🌱', flower: '🌸' })[l[1]] || ''}`).join(' · ') || 'No care logged yet.'}</p></div>
  <div class="qrow"><input id="pnick" placeholder="Give it a nickname" value="${esc(p.nick || '')}"><button class="btn sm ghost" data-nick>Save</button></div>
  <div class="row2"><button class="btn ghost" data-replan>🧑‍🌾 Refresh care plan</button><button class="btn ghost" data-pdel>🗑️ Remove</button></div>`);
  on(m, 'click', '[data-act]', (e, b) => { careAct(me, id, b.dataset.act, e); if (b.dataset.act === 'flower' || b.dataset.act === 'new') burst(30); b.classList.add('pop'); setTimeout(() => { closeModal(); reloadKeep(); }, 500); });
  $('#pw', m).onchange = e => { S.put(P, 'plants', Object.assign(S.item(P, 'plants', id), { water: Math.max(1, +e.target.value || 3) })); };
  $('[data-nick]', m).onclick = () => { S.put(P, 'plants', Object.assign(S.item(P, 'plants', id), { nick: $('#pnick', m).value.trim() })); closeModal(); reloadKeep(); };
  $('[data-pdel]', m).onclick = () => { S.del(P, 'plants', id); closeModal(); reloadKeep(); };
  $('[data-replan]', m).onclick = async e => { e.target.textContent = '…'; try { const plan = await plantCarePlan(p.name, p.where); S.put(P, 'plants', Object.assign(S.item(P, 'plants', id), { common: plan.common || p.common, latin: plan.latin || p.latin, emoji: plan.emoji || p.emoji, water: +plan.water_days || p.water, feed: +plan.feed_days || p.feed, light: plan.light || p.light, diff: plan.difficulty || p.diff, fit: plan.sl_fit || p.fit, care: plan.care || p.care, watch: plan.watch_for || p.watch, toxic: !!plan.toxic_pets })); closeModal(); openPlant(id, me); } catch (er) { toast(er.message); e.target.textContent = '🧑‍🌾 Refresh care plan'; } };
}
// ---------- KIND & HONEST: feedback between spouses (gentle start-up) + an honest AI review ----------
const HARSH = [/\balways\b/i, /\bnever\b/i, /\blazy\b/i, /\bselfish\b/i, /\bstupid\b/i, /\buseless\b/i, /\bwhat'?s wrong with you\b/i, /\byou should\b/i, /\bannoying\b/i, /\bhate\b/i];
const FB_REACT = [['thanks', '💗 Thank you for telling me'], ['work', '🛠️ I\'ll work on it'], ['talk', '☕ Let\'s talk about it'], ['hug', '🤗 Hug first, then talk']];
let fbAI = '', fbBusy = false, fbDraft = null;
function feedbackView(me) {
  const you = other(me);
  const all = S.list('shared', 'feedback').sort((a, b) => b.u - a.u);
  const inbox = all.filter(f => f.to === me), sent = all.filter(f => f.from === me);
  const unread = inbox.filter(f => !f.react);
  const askOpen = S.list('shared', 'fbask').filter(a => a.to === me && !a.done);
  const card = (f, mine) => `<div class="fbcard ${f.react ? '' : 'new'}">
    <div class="muted small">${mine ? 'You → ' + NAME[f.to] : NAME[f.from] + ' → you'} · ${fmtDate(f.date)}</div>
    <p>💗 <b>I appreciate</b> ${esc(f.appr)}</p>
    ${f.feel ? `<p>🌱 <b>I feel</b> ${esc(f.feel)}${f.when ? ` <b>when</b> ${esc(f.when)}` : ''}</p>` : ''}
    ${f.wish ? `<p>✨ <b>I'd love</b> ${esc(f.wish)}</p>` : ''}
    ${f.help ? `<p>🤝 <b>How I can help:</b> ${esc(f.help)}</p>` : ''}
    ${f.react ? `<div class="tag">${esc((FB_REACT.find(r => r[0] === f.react) || ['', ''])[1])}</div>` : mine ? '<div class="muted small">Waiting for a reply 💭</div>' : `<div class="chips wrap">${FB_REACT.map(([k, l]) => `<button class="chip" data-react="${f.id}|${k}">${l}</button>`).join('')}</div>`}
  </div>`;
  const el = frame('Us', `${usSeg('#feedback')}
  <section class="card hero"><div class="display" style="font-size:20px">Kind &amp; honest 🕊️</div>
  <p class="small">A safe place to say the real thing, gently. Start with something you appreciate, talk about how <i>you</i> feel (not what they "always" do), and ask for one small change. Small, kind feedback often keeps big fights from building up.</p>
  <p class="muted small">Only the two of you can see this. Reply with a reaction; deeper talks are better face to face.</p></section>
  ${askOpen.length ? `<section class="card note-in" style="animation:none"><b>🙋 ${NAME[you]} asked for your feedback</b><span class="muted small">"${esc(askOpen[0].q)}"</span></section>` : ''}
  ${unread.length ? `<section><h2>For you <span class="tag hot">${unread.length} new</span></h2>${unread.map(f => card(f, false)).join('')}</section>` : ''}
  <section class="card"><h2>✍️ Give ${NAME[you]} feedback</h2><form id="fb" class="stack">
  <label>💗 I appreciate… <span class="muted small">(required: start with something real)</span><textarea name="appr" rows="2" required placeholder="how you made tea after my long day">${esc(fbDraft && fbDraft.appr || '')}</textarea></label>
  <label>🌱 I feel…<input name="feel" placeholder="a bit tired / unheard / stressed" value="${esc(fbDraft && fbDraft.feel || '')}"></label>
  <label>…when<input name="when" placeholder="the dishes are left till morning" value="${esc(fbDraft && fbDraft.when || '')}"></label>
  <label>✨ I'd love…<input name="wish" placeholder="us to clear up together after dinner" value="${esc(fbDraft && fbDraft.wish || '')}"></label>
  <label>🤝 How I can help <span class="muted small">(optional)</span><input name="help" placeholder="I'll wash, you dry?" value="${esc(fbDraft && fbDraft.help || '')}"></label>
  <div id="fbwarn" class="small"></div>
  <div class="row2"><button type="button" class="btn ghost" data-soften>🪄 Make it kinder</button><button class="btn">Send 🕊️</button></div></form></section>
  <section class="card"><h2>🙋 Ask ${NAME[you]} for feedback</h2><div class="chips wrap">${['How can I be a better ' + (me === 'akmal' ? 'husband' : 'wife') + ' this week?', 'What\'s one thing I do that stresses you?', 'What should I keep doing?', 'How can I help more at home?'].map(q => `<button class="chip" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div></section>
  <section class="card"><h2>🪞 Honest review of my week</h2><p class="muted small">The coach reads your tasks, habits, money and time and gives you kind but honest feedback: what's working, what isn't, and one thing to change.</p>
  <button class="btn wide" data-review ${fbBusy ? 'disabled' : ''}>${fbBusy ? 'Thinking…' : 'Give me honest feedback'}</button>
  ${fbAI ? `<div class="msg ai" style="max-width:100%;margin-top:10px">${esc(fbAI).replace(/\n/g, '<br>')}</div>` : ''}</section>
  ${inbox.filter(f => f.react).length || sent.length ? `<section><h2>History</h2>${all.filter(f => f.react || f.from === me).slice(0, 20).map(f => card(f, f.from === me)).join('')}</section>` : ''}`, me);
  const form = $('#fb', el);
  const check = () => { const t = Object.values(formData(form)).join(' '); const hit = HARSH.filter(r => r.test(t)).map(r => r.source.replace(/\\b|\\/g, '').replace(/'\?/, "'")); $('#fbwarn', el).innerHTML = hit.length ? `<span class="warn">Gentle tip: words like <b>${esc(hit.join(', '))}</b> can feel like an attack. Try describing one moment and how you felt.</span>` : ''; };
  form.addEventListener('input', () => { fbDraft = formData(form); check(); });
  form.onsubmit = e => {
    e.preventDefault(); const f = formData(form);
    if (!f.feel && !f.wish) return toast('Add how you feel or what you\'d love');
    S.put('shared', 'feedback', Object.assign(f, { from: me, to: you, date: today(), react: '' }));
    S.list('shared', 'fbask').filter(a => a.to === me && !a.done).forEach(a => S.put('shared', 'fbask', Object.assign(a, { done: true })));
    award(me, 'fbgive|' + today(), 15, 4, 'Gave kind feedback'); sfx('love'); burst(30); fbDraft = null; toast('Sent with love 🕊️'); reloadKeep();
  };
  on(el, 'click', '[data-soften]', async b0 => {
    const f = formData(form); if (!Object.values(f).join('').trim()) return toast('Write something first');
    const b = $('[data-soften]', el); b.textContent = '…'; b.disabled = true;
    try {
      const txt = await askCoachRaw([{ role: 'system', content: 'You help a married couple give feedback using a gentle start-up (Gottman): appreciation first, "I feel... when... I would love...", no blame, no "always/never", specific and small. Keep their meaning and honesty; do not water down the actual request. Reply ONLY with JSON {"appr":"","feel":"","when":"","wish":"","help":""}. Short phrases, no leading "I appreciate/I feel" words.' }, { role: 'user', content: JSON.stringify(f) }]);
      const j = JSON.parse((txt.content || '').slice(txt.content.indexOf('{'), txt.content.lastIndexOf('}') + 1));
      fbDraft = Object.assign({}, f, j); reloadKeep(); toast('🪄 Softened. Edit anything you like.');
    } catch (er) { toast(er.message || 'Could not soften right now'); b.textContent = '🪄 Make it kinder'; b.disabled = false; }
  });
  on(el, 'click', '[data-react]', (e, b) => { const [id, k] = b.dataset.react.split('|'); const f = S.item('shared', 'feedback', id); S.put('shared', 'feedback', Object.assign(f, { react: k, reactAt: today() })); award(me, 'fbtake|' + id, 15, 4, 'Received feedback with grace'); sfx('love'); burst(25); if (k === 'work' && f.wish) addTask({ title: f.wish, who: me, due: '', notes: 'From ' + NAME[f.from] + "'s kind feedback" }); reloadKeep(); });
  on(el, 'click', '[data-ask]', (e, b) => { S.put('shared', 'fbask', { from: me, to: you, q: b.dataset.ask, date: today(), done: false }); award(me, 'fbask|' + today(), 5, 1, 'Asked for feedback'); toast('Asked ' + NAME[you] + ' 🙋'); });
  on(el, 'click', '[data-review]', async () => {
    fbBusy = true; fbAI = ''; reloadKeep();
    try {
      const m = await askCoachRaw([{ role: 'system', content: `You are a warm but honest life coach. Give ${NAME[me]} kind but honest feedback on their last 7 days, based ONLY on the data. Format: "- What's working:" (2 bullets), "- Honestly:" (1-2 bullets naming the real pattern, e.g. overdue tasks, habit gaps, overspending, overload), "- One thing to try this week:" (1 specific, small action). Be specific with numbers. No shaming, no flattery, under 120 words, plain text.` }, { role: 'user', content: snapshot(me) }]);
      fbAI = m.content || 'No feedback this time.'; award(me, 'fbreview|' + weekKey(), 10, 2, 'Asked for honest feedback', { quiet: true });
    } catch (er) { fbAI = er.message; }
    fbBusy = false; if (view === 'feedback') reloadKeep();
  });
}
/* Our Week v5: SIMPLE layer. 5 tabs (Today, Tasks, 💝 Jumana, Money, More), floating Coach, push notifications. */

// ---------- push notifications ----------
const VAPID = 'BCarm6NWyUNb2rU4wUtGIBME3ZU2OW9fNfTJuqBG_eTYrSHPU67oxgdIMfCUXZLKC1gCEaUy3PK0sURSo90qV4E';
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
async function pushCall(body) {
  const r = await fetch(S.fnUrl + 'ourweek-push', { method: 'POST', headers: { apikey: S.key, Authorization: 'Bearer ' + await S.token(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json().catch(() => ({}));
}
async function enablePush() {
  if (!pushOK()) throw new Error(isIOS() && !standalone() ? 'On iPhone: tap Share → Add to Home Screen, open Our Week from there, then turn on notifications.' : 'This browser does not support notifications.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them in your phone settings for this app.');
  const reg = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(VAPID.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await pushCall({ action: 'subscribe', sub: sub.toJSON() });
  localStorage.setItem('ow.push', '1');
  return pushCall({ action: 'test' });
}
async function pushState() { try { if (!pushOK() || Notification.permission !== 'granted') return false; const reg = await navigator.serviceWorker.ready; return !!(await reg.pushManager.getSubscription()); } catch (e) { return false; } }
// tell the partner (fire-and-forget; quiet if offline)
function notifyPartner(title, body, url) { if (!S.me) return; pushCall({ action: 'notify', title, body, url: 'https://akmalnimaladasa.github.io/our-week/' + (url || '') }).catch(() => {}); }

// ---------- what Jumana needs from Akmal ----------
const NEED_IDEAS = [['🛒', 'Pick up groceries'], ['🍛', 'Cook dinner tonight'], ['🧺', 'Do the laundry'], ['🚗', 'Drop / pick me up'], ['☕', 'Make me tea'], ['🤗', 'A hug'], ['📞', 'Call me'], ['🧹', 'Clean up'], ['💊', 'Buy medicine'], ['🌙', 'Let me sleep in'], ['📚', 'Quiet time to study'], ['💬', 'Talk tonight']];
const URG = { now: ['🔥', 'Now'], today: ['☀️', 'Today'], week: ['📅', 'This week'] };
function needs() { return S.list('shared', 'needs'); }
function openNeeds() { return needs().filter(n => !n.done).sort((a, b) => ['now', 'today', 'week'].indexOf(a.urg) - ['now', 'today', 'week'].indexOf(b.urg) || a.u - b.u); }
function addNeed(text, emoji, urg) {
  const n = S.put('shared', 'needs', { text, emoji: emoji || '💝', urg: urg || 'today', date: today(), done: false, by: 'jumana' });
  notifyPartner(`💝 Jumana needs: ${text}`, `${URG[urg || 'today'][0]} ${URG[urg || 'today'][1]} · tap to say "on it"`, '#her');
  return n;
}
function her(me) {
  const open = openNeeds(), done = needs().filter(n => n.done).sort((a, b) => b.u - a.u).slice(0, 8);
  const isHer = me === 'jumana';
  const doneWeek = needs().filter(n => n.done && daysUntil(n.doneAt || '2000-01-01') > -7).length;
  const el = frame(isHer ? '💝 Ask Akmal' : '💝 For Jumana', `
  <section class="hero big-hero"><div class="hero-em">💝</div><div>
  <div class="display h-title">${isHer ? 'What do you need from Akmal?' : open.length ? `Jumana needs ${open.length} thing${open.length === 1 ? '' : 's'}` : 'All done for Jumana 💜'}</div>
  <div class="muted small">${isHer ? 'Tap one. He gets a notification right away.' : `You've done ${doneWeek} for her this week ${doneWeek >= 5 ? '👑 Husband of the week!' : '💪'}`}</div></div></section>
  ${isHer ? `<div class="need-grid">${NEED_IDEAS.map(([e, t]) => `<button class="need-tile" data-need="${esc(e)}|${esc(t)}"><span>${e}</span><b>${esc(t)}</b></button>`).join('')}</div>
  <form id="nf2" class="qa card"><div class="qrow"><input name="t" placeholder="Something else…" autocomplete="off"><button class="btn round">+</button></div>
  <div class="chips small">${Object.entries(URG).map(([k, [e, l]]) => `<button type="button" class="chip ${k === 'today' ? 'on' : ''}" data-urg="${k}">${e} ${l}</button>`).join('')}</div></form>` : ''}
  <section><h2>${isHer ? 'Waiting on Akmal' : 'To do for her'}</h2>
  <div class="needs">${open.map(n => `<div class="need ${n.urg}" data-nid="${n.id}"><span class="ne">${esc(n.emoji)}</span><div class="nb2"><b>${esc(n.text)}</b><span class="muted small">${URG[n.urg] ? URG[n.urg].join(' ') : ''}${n.ack ? ' · 👍 on it' : ''}</span></div>
  ${isHer ? `<button class="x" data-ndel="${n.id}" aria-label="Remove">×</button>` : `${n.ack ? '' : `<button class="btn sm ghost" data-ack="${n.id}">👍 On it</button>`}<button class="btn sm" data-ndone="${n.id}">Done ✓</button>`}</div>`).join('') || `<div class="empty"><div class="big-emoji">${isHer ? '🌸' : '😌'}</div><p>${isHer ? 'Nothing waiting. Ask for anything above.' : 'Nothing right now. Maybe surprise her? 🌹'}</p></div>`}</div></section>
  ${done.length ? `<section><h2>Done with love</h2><div class="needs">${done.map(n => `<div class="need done"><span class="ne">${esc(n.emoji)}</span><div class="nb2"><b>${esc(n.text)}</b><span class="muted small">✓ ${fmtDate(n.doneAt || n.date)}${n.thanked ? ' · 💜 thanked' : ''}</span></div>${isHer && !n.thanked ? `<button class="btn sm" data-thank="${n.id}">💜 Thank</button>` : ''}</div>`).join('')}</div></section>` : ''}`, me);
  let urg = 'today';
  on(el, 'click', '[data-urg]', (e, b) => { urg = b.dataset.urg; $$('[data-urg]', el).forEach(x => x.classList.toggle('on', x === b)); });
  on(el, 'click', '[data-need]', (e, b) => { const [em, t] = b.dataset.need.split('|'); addNeed(t, em, urg); b.classList.add('pop'); sfx('love'); floatText('💝 Sent to Akmal', e.clientX, e.clientY - 30); setTimeout(reloadKeep, 350); });
  const f = $('#nf2', el); if (f) f.onsubmit = e => { e.preventDefault(); const t = $('input', f).value.trim(); if (!t) return; addNeed(t, '💝', urg); sfx('love'); toast('Sent to Akmal 💝'); reloadKeep(); };
  on(el, 'click', '[data-ack]', (e, b) => { const n = S.item('shared', 'needs', b.dataset.ack); S.put('shared', 'needs', Object.assign(n, { ack: true })); notifyPartner('👍 Akmal is on it', n.text, '#her'); award(me, 'ack|' + n.id, 3, 1, 'On it'); setTimeout(reloadKeep, 300); });
  on(el, 'click', '[data-ndone]', (e, b) => { const n = S.item('shared', 'needs', b.dataset.ndone); S.put('shared', 'needs', Object.assign(n, { done: true, doneAt: today() })); award(me, 'need|' + n.id, 20, 5, 'Did it for Jumana', { x: e.clientX, y: e.clientY - 30 }); burst(50); sfx('fanfare'); notifyPartner(`✅ Done: ${n.text}`, 'Akmal did it 💜 Tap to say thanks', '#her'); setTimeout(reloadKeep, 400); });
  on(el, 'click', '[data-ndel]', (e, b) => { S.del('shared', 'needs', b.dataset.ndel); reloadKeep(); });
  on(el, 'click', '[data-thank]', (e, b) => { const n = S.item('shared', 'needs', b.dataset.thank); S.put('shared', 'needs', Object.assign(n, { thanked: true })); S.put('shared', 'love', { from: me, to: other(me), text: `💜 Thank you for: ${n.text}`, date: today(), seen: false }); award(me, 'thank|' + n.id, 5, 2, 'Said thanks'); notifyPartner('💜 Jumana says thank you', n.text, '#her'); burst(30); sfx('love'); setTimeout(reloadKeep, 300); });
}

// ---------- day complete: everything on Today ticked ----------
function dayCompleteCheck(me) {
  const left = openTasks(t => (t.who === me || t.who === 'both') && (!t.due || daysUntil(t.due) <= 0)).length + todaysHabits(me).filter(h => !hDone(h, me, today())).length;
  const did = tasks().filter(t => t.done && t.doneAt === today() && t.doneBy === me).length;
  if (left === 0 && did >= 2 && award(me, 'dayclear|' + today(), 25, 5, 'Cleared the whole day', { quiet: true })) {
    burst(140); sfx('fanfare'); setTimeout(() => sfx('chest'), 900);
    modal(`<div class="chest">🏆</div><h2 class="display">Day cleared!</h2><p>Every single thing done. You're amazing. <b>+25 XP · +5 💗</b></p>`);
    notifyPartner(`🏆 ${NAME[me]} cleared their whole day!`, 'Send a cheer 💗', '');
  }
}

// ---------- TODAY: one simple screen ----------
function todayView(me) {
  const you = other(me), d = today();
  const tasksToday = openTasks(t => (t.who === me || t.who === 'both') && (!t.due || daysUntil(t.due) <= 0)).sort(sortTasks);
  const habs = todaysHabits(me);
  const items = tasksToday.length + habs.length;
  const doneT = tasks().filter(t => t.done && t.doneAt === d && t.doneBy === me).length, doneH = habs.filter(h => hDone(h, me, d)).length;
  const total = items + doneT, doneAll = doneT + doneH, pct = total ? Math.round(doneAll / total * 100) : 0;
  const r = race(), mine = me === 'akmal' ? r.a : r.j, theirs = me === 'akmal' ? r.j : r.a;
  const unseen = S.list('shared', 'love').filter(n => n.to === me && !n.seen);
  const nd = openNeeds();
  const up = upcomingDates()[0];
  const hr = new Date().getHours();
  const el = frame(hr < 12 ? 'Good morning ☀️' : hr < 17 ? 'Good afternoon 🌤️' : 'Good evening 🌙', `
  ${unseen.length ? `<button class="banner love" data-seen>💌 <b>${NAME[you]} sent you ${unseen.length > 1 ? unseen.length + ' messages' : 'a message'}</b><span>Open</span></button>` : ''}
  ${me === 'akmal' && nd.length ? `<a href="#her" class="banner need-b">💝 <b>Jumana needs: ${esc(nd[0].text)}${nd.length > 1 ? ` +${nd.length - 1}` : ''}</b><span>Go</span></a>` : ''}
  <section class="hero big-hero today-hero"><div class="ring-big">${ring(doneAll, total || 1, 'Today')}<b>${pct}%</b></div>
  <div><div class="display h-title">${total === 0 ? 'Nothing planned 😌' : doneAll === total ? 'All done! 🎉' : `${total - doneAll} left today`}</div>
  <div class="muted small">${doneAll ? `✓ ${doneAll} done · ` : ''}+${todayXP(me)} XP today</div></div></section>
  ${(() => { const n = S.list(me, 'xp').filter(x => x.date === today() && !/^bonus\|/.test(x.id)).length, left = 5 - (n % 5); return `<div class="chestbar"><span>🎁</span><div class="cbar">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n % 5 ? 'on' : ''}"></i>`).join('')}</div><small>${left === 5 && n ? 'Chest opened! Next in 5' : `Bonus chest in ${left}`}</small><span class="flame">🔥 ${myStreak(me)}</span></div>`; })()}
  <div class="mini-race"><span class="${r.lead === 'akmal' ? 'lead' : ''}">${avatar('akmal', 24)} ${r.a}</span><div class="tug sm"><i class="ta" style="width:${r.pctA}%"></i><i class="tj" style="width:${100 - r.pctA}%"></i></div><span class="${r.lead === 'jumana' ? 'lead' : ''}">${r.j} ${avatar('jumana', 24)}</span></div>
  <p class="center small race-msg">${!r.lead ? 'Tied this week 🤝' : r.lead === me ? `👑 You lead by ${r.gap}` : `${r.gap} XP to catch ${NAME[you]} 🏃`}</p>
  <section class="card list-card"><ul class="tasks">
  ${habs.map(h => { const dn = hDone(h, me, d); return `<li class="task habit ${dn ? 'done' : ''}"><button class="tick" data-htick="${h.id}">${dn ? '✓' : ''}</button><div class="tb"><div class="tt">${esc(h.emoji)} ${esc(h.name)}</div><div class="tm"><span>habit${hStreak(h, me) > 1 ? ' · 🔥 ' + hStreak(h, me) : ''}</span></div></div></li>`; }).join('')}
  ${tasksToday.map(t => taskRow(t, me)).join('')}
  ${!items ? `<li class="muted center" style="justify-content:center">Add something below, or ask ✨</li>` : ''}</ul>
  ${qaForm(me, true)}</section>
  ${up && daysUntil(up.next) <= 14 ? `<a href="#us?t=dates" class="banner date-b">${esc(up.emoji || '📅')} <b>${esc(up.title)}</b><span>${daysUntil(up.next) === 0 ? 'Today!' : 'in ' + daysUntil(up.next) + 'd'}</span></a>` : ''}
  ${localStorage.getItem('ow.push') ? '' : `<button class="banner push-b" data-push>🔔 <b>Turn on notifications</b><span>On</span></button>`}`, me);
  bindTasks(el, me); quickAdd(el, me, today());
  on(el, 'click', '[data-htick]', (e, b) => { if (b.dataset.busy) return; b.dataset.busy = 1; b.closest('.task').classList.add('pop'); toggleHabit(b.dataset.htick, me, e); setTimeout(reloadKeep, 280); });
  on(el, 'click', '[data-seen]', () => { sfx('love'); burst(40); modal(`<div class="big-emoji">💌</div>${unseen.map(n => `<div class="lovenote"><p>${esc(n.text)}</p><div class="muted small">— ${NAME[n.from]}, ${fmtDate(n.date)}</div></div>`).join('')}`, 'love'); unseen.forEach(n => S.put('shared', 'love', Object.assign(n, { seen: true }))); });
  on(el, 'click', '[data-push]', async () => { try { await enablePush(); toast('🔔 Notifications on!'); reloadKeep(); } catch (er) { modal(`<div class="big-emoji">🔔</div><p>${esc(er.message)}</p>`); } });
}

// ---------- MORE: everything else, as big tiles ----------
function moreView(me) {
  const t = trophies();
  const tiles = [['#habits', '🔥', 'Habits', '#ff9600'], ['#us', '💞', 'Us', '#e0457b'], ['#plants', '🌿', 'Plants', '#16a37f'], ['#shop', '🛒', 'Shopping', '#1cb0f6'], ['#week', '🗓️', 'Week plan', '#7c3aed'], ['#us?t=dates', '🎂', 'Special days', '#ff6b9a'], ['#feedback', '🕊️', 'Kind & honest', '#8f7cff'], ['#us?t=rewards', '🎟️', 'Love coupons', '#ffb000']]
    .concat(me === 'jumana' ? [['#tutor', '🎓', 'Tutoring', '#2b6cff'], ['#career', '🧪', 'Career', '#16a37f']] : [['#income', '💼', 'Side income', '#2b6cff']])
    .concat([['#settings', '⚙️', 'Settings', '#3a3270']]);
  frame('More', `
  <section class="card center trophy-row"><div>${avatar('akmal', 34)}<b>${t.akmal}</b></div><div class="muted small">🏆 weeks won</div><div>${avatar('jumana', 34)}<b>${t.jumana}</b></div></section>
  <div class="tiles">${tiles.map(([h, e, l, c]) => `<a href="${h}" class="tile" style="--c:${c}"><span>${e}</span><b>${l}</b></a>`).join('')}</div>`, me);
}

// ---------- settings: notifications section ----------
function pushSettingsHTML() {
  return `<section class="card"><h2>🔔 Notifications</h2><p class="muted small" id="pstate">Checking…</p>
  <div class="row2"><button class="btn" data-pon>Turn on</button><button class="btn ghost" data-ptest>Send test</button></div>
  <p class="muted small">You'll get: what ${NAME[other(S.me)]} needs or did for you, love notes, a 7:30am summary, task reminders before their time, and special days. iPhone: add Our Week to your Home Screen first (Share → Add to Home Screen).</p></section>`;
}
function bindPushSettings(el) {
  pushState().then(on2 => { const p = $('#pstate', el); if (p) p.textContent = on2 ? '✓ On for this phone' : 'Off on this phone'; });
  const a = $('[data-pon]', el); if (a) a.onclick = async () => { try { await enablePush(); toast('🔔 On! Check for a test notification'); reloadKeep(); } catch (er) { toast(er.message); } };
  const b = $('[data-ptest]', el); if (b) b.onclick = async () => { try { const r = await pushCall({ action: 'test' }); toast(r.sent ? '🔔 Sent to ' + r.sent + ' device(s)' : 'No phone registered yet. Tap Turn on.'); } catch (er) { toast('Offline'); } };
}

// ---------- CHAT: Akmal ↔ Jumana messaging ----------
function chatView(me) {
  const you = other(me);
  const msgs = S.list('shared', 'chat').sort((a, b) => a.u - b.u);
  msgs.filter(m => m.to === me && !m.seen).forEach(m => S.put('shared', 'chat', Object.assign(m, { seen: true })));
  const el = frame('Chat', `
  <section class="chat" id="chat">${msgs.length ? msgs.map(m => `<div class="msg ${m.from === me ? 'me' : 'ai'}"><div class="muted small" style="opacity:.75;margin-bottom:2px">${m.from === me ? 'You' : NAME[you]} · ${fmtDate(m.date)}</div>${esc(m.text)}</div>`).join('') : `<div class="hello card"><div class="big-emoji">💬</div><p><b>Chat with ${NAME[you]}</b></p><p class="muted small">Quick messages, plans, reminders — anything. ${NAME[you]} gets a notification.</p></div>`}</section>
  <div class="chatpad"></div>
  <div class="chatbar"><form id="cf" class="qrow"><input name="m" placeholder="Message ${NAME[you]}…" autocomplete="off" enterkeyhint="send"><button class="btn round" aria-label="Send">➤</button></form></div>`, me);
  const last = $('#chat', el).lastElementChild; if (last) setTimeout(() => last.scrollIntoView({ block: 'end' }), 0);
  $('#cf', el).onsubmit = e => { e.preventDefault(); const t = formData(e.target).m; if (!t) return; sendChat(me, t); render(); setTimeout(() => { const c = $('#chat'); if (c && c.lastElementChild) c.lastElementChild.scrollIntoView({ block: 'end' }); const i = $('#cf input'); if (i) i.focus(); }, 0); };
}
function sendChat(from, text) {
  S.put('shared', 'chat', { from, to: other(from), text, date: today(), seen: false });
  notifyPartner(`💬 ${NAME[from]}: ${text.slice(0, 120)}`, 'Tap to reply', '#chat');
  sfx('pop');
}
// ---------- COACH: AI that can read and change every part of the app ----------
const T = (name, description, props, req) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties: props, required: req || [] } } });
const str = d => ({ type: 'string', description: d }), num = d => ({ type: 'number', description: d }), bool = d => ({ type: 'boolean', description: d });
const arr = (items, d) => ({ type: 'array', items, description: d });
const WHO = { type: 'string', enum: ['akmal', 'jumana', 'both'] };
const COLLS = {
  tasks: ['shared', 'title, who(akmal|jumana|both), due YYYY-MM-DD, time HH:MM, pri bool, repeat(daily|weekly|monthly|""), notes, done'],
  habits: ['shared', 'name, emoji, who(akmal|jumana|both), days [0=Mon..6=Sun]'],
  blocks: ['shared', 'weekly timetable: who, day 0-6, start, end, title, kind(' + Object.keys(KINDS).join('|') + ')'],
  deadlines: ['shared', 'exams/practicals/deadlines: title, date'],
  dates: ['shared', 'special days: title, date, yearly bool, emoji, note, kind("wedding" for the anniversary)'],
  memories: ['shared', 'things to remember about a spouse: about(akmal|jumana), cat(' + MEM_CATS.map(c => c[0]).join('|') + '), text'],
  love: ['shared', 'love notes: from, to, text, date, seen'],
  shop: ['shared', 'shopping: text, done'],
  coupons: ['shared', 'custom love coupons: emoji, name, cost'],
  students: ['jumana', 'tutoring students: name, subject, rate, next'],
  sessions: ['jumana', 'tutoring sessions: sid(student id), date, amount, paid'],
  leads: ['akmal', 'income leads: name, what, value, stage(lead|quoted|won|paid|lost), next, paidOn'],
  notes: ['me', 'coach notes/insights for the current user: text'],
  plants: ['shared', 'plants: name, nick, emoji, water (days), feed (days), light, care [tips], log [[date, kind, who]]'],
  accounts: ['money', 'money accounts: name, kind(cash|bank|emergency|education|home|sinking), bal'],
  debts: ['money', 'debts: name, kind(card|personal|leasing|family|study|other|home), bal, start, min, rate'],
  invest: ['money', 'investments: name, type, invested, value']
};
const SETTINGS = { tutor_rate: ['jumana', 'rate'], income_target: ['akmal', 'target'], meals: ['shared', 'meals'] };
function coachTools() {
  return [
    T('add_tasks', 'Add one or more tasks. Use for to-dos, errands, reminders, brain dumps.', { tasks: arr({ type: 'object', properties: { title: str(''), who: WHO, due: str('YYYY-MM-DD or empty'), time: str('HH:MM'), pri: bool('priority'), repeat: { type: 'string', enum: ['', 'daily', 'weekly', 'monthly'] }, notes: str('') }, required: ['title'] }) }, ['tasks']),
    T('complete_tasks', 'Mark tasks done (awards XP to the current user).', { ids: arr({ type: 'string' }) }, ['ids']),
    T('tick_habit', 'Tick (or untick) a habit for the current user today.', { habit_id: str(''), done: bool('true to tick, false to untick') }, ['habit_id']),
    T('add_habit', 'Create a habit.', { name: str(''), emoji: str(''), who: WHO, days: arr({ type: 'number' }, '0=Mon..6=Sun, default every day') }, ['name']),
    T('add_blocks', 'Add timetable blocks to the weekly plan.', { blocks: arr({ type: 'object', properties: { who: WHO, day: num('0=Mon..6=Sun'), start: str('HH:MM'), end: str('HH:MM'), title: str(''), kind: { type: 'string', enum: Object.keys(KINDS) } }, required: ['who', 'day', 'start', 'end', 'title'] }) }, ['blocks']),
    T('send_love_note', 'Send a love note to the spouse from the current user (only when the user asks, or approves your draft).', { text: str('') }, ['text']),
        T('send_message', 'Send a chat message to the spouse (appears in the 💬 Chat tab). Only when the user asks, or approves your draft.', { text: str('') }, ['text']),
    T('add_special_day', 'Save a special day (birthday, anniversary, first date…).', { title: str(''), date: str('YYYY-MM-DD'), yearly: bool(''), emoji: str(''), note: str(''), wedding: bool('true if it is the wedding date') }, ['title', 'date']),
    T('remember', 'Save something to remember about the spouse.', { about: { type: 'string', enum: ['akmal', 'jumana'] }, cat: { type: 'string', enum: MEM_CATS.map(c => c[0]) }, text: str('') }, ['about', 'cat', 'text']),
    T('add_shopping', 'Add items to the shared shopping list.', { items: arr({ type: 'string' }) }, ['items']),
    T('log_tutoring', 'Log a tutoring session for Jumana. amount defaults to the student or default rate.', { student_id: str(''), date: str('YYYY-MM-DD'), amount: num('') }, ['student_id']),
    T('save_item', 'Create (no id) or update (with id) an item in any collection: ' + Object.keys(COLLS).join(', ') + '. Fields match the data you see.', { collection: { type: 'string', enum: Object.keys(COLLS) }, id: str('omit to create'), fields: { type: 'object' } }, ['collection', 'fields']),
    T('delete_items', 'Delete items by id from any collection. Only when the user clearly asks.', { collection: { type: 'string', enum: Object.keys(COLLS) }, ids: arr({ type: 'string' }) }, ['collection', 'ids']),
    T('set_setting', 'Change a setting. tutor_rate (LKR per session), income_target (LKR/month), meals (object d0..d6 → dinner text).', { key: { type: 'string', enum: Object.keys(SETTINGS) }, value: {} }, ['key', 'value']),
    T('log_money', 'Log income or spending. cat e.g. food, transport, utils, fun, salary, tutor. doc: money (Akmal/household) or jumana (her own).', { type: { type: 'string', enum: ['expense', 'income'] }, amount: num('LKR'), cat: str(''), note: str(''), date: str('YYYY-MM-DD'), who: { type: 'string', enum: ['akmal', 'jumana'] }, doc: { type: 'string', enum: ['money', 'jumana'] } }, ['type', 'amount']),
        T('set_budget', 'Set this month\'s budget for categories (LKR). Use key _income for planned income. doc: money or jumana.', { month: str('YYYY-MM, default current'), amounts: { type: 'object', description: 'category → LKR' }, doc: { type: 'string', enum: ['money', 'jumana'] } }, ['amounts']),
        T('pay_debt', 'Record a payment on a debt (debt snowball). doc: money or jumana.', { debt_id: str(''), amount: num(''), doc: { type: 'string', enum: ['money', 'jumana'] } }, ['debt_id', 'amount']),
        T('update_balance', 'Set an account balance or investment value. doc: money or jumana.', { kind: { type: 'string', enum: ['account', 'investment'] }, id: str(''), value: num(''), doc: { type: 'string', enum: ['money', 'jumana'] } }, ['kind', 'id', 'value']),
    T('water_plants', 'Log watering/care for plants.', { ids: arr({ type: 'string' }), kind: { type: 'string', enum: ['water', 'feed', 'prune', 'repot', 'new', 'flower'] } }, ['ids']),
    T('add_need', 'Jumana asks Akmal for something (sends him a notification).', { text: str(''), emoji: str(''), urg: { type: 'string', enum: ['now', 'today', 'week'] } }, ['text']),
    T('open_screen', 'Navigate the app to a screen so the user sees the result.', { screen: { type: 'string', enum: ['home', 'plan', 'week', 'habits', 'us', 'us?t=notes', 'us?t=know', 'us?t=dates', 'us?t=rewards', 'shop', 'tutor', 'career', 'income', 'settings', 'money', 'money?t=month', 'money?t=worth', 'money?t=her', 'money?t=both', 'chat', 'plants', 'feedback'] } }, ['screen'])
  ];
}
function runTool(me, name, a) {
  a = a || {};
  const rate = +S.get('jumana', 'rate', 700);
    const docOf = c => COLLS[c][0] === 'me' ? me : COLLS[c][0];
    const mdoc = a => a.doc === 'jumana' ? HM : M;
  switch (name) {
    case 'add_tasks': { const xs = (a.tasks || []).filter(t => t && t.title); xs.forEach(t => addTask(Object.assign({}, t, { who: t.who || me }))); return `Added ${xs.length} task(s): ${xs.map(t => t.title).join(', ')}`; }
    case 'complete_tasks': { let n = 0; (a.ids || []).forEach(id => { const t = S.item('shared', 'tasks', id); if (t && !t.done) { completeTask(id, me); n++; } }); return `Completed ${n} task(s)`; }
    case 'tick_habit': { const h = S.item('shared', 'habits', a.habit_id); if (!h) return 'No such habit'; const d = hDone(h, me, today()); if ((a.done !== false) !== d) toggleHabit(h.id, me); return `${h.name}: ${a.done === false ? 'unticked' : 'ticked'}`; }
    case 'add_habit': { S.put('shared', 'habits', { name: a.name, emoji: a.emoji || '⭐', who: a.who || me, days: Array.isArray(a.days) && a.days.length ? a.days.map(Number) : [0, 1, 2, 3, 4, 5, 6] }); return 'Habit added: ' + a.name; }
    case 'add_blocks': { const xs = (a.blocks || []).filter(b => b && mins(b.end) > mins(b.start)); xs.forEach(b => S.put('shared', 'blocks', { who: b.who || me, day: +b.day, start: b.start, end: b.end, title: b.title, kind: KINDS[b.kind] ? b.kind : 'other' })); return `Added ${xs.length} block(s)`; }
    case 'send_love_note': S.put('shared', 'love', { from: me, to: other(me), text: a.text, date: today(), seen: false }); award(me, 'note|' + today(), 5, 2, 'Love note', { quiet: true }); return 'Love note sent';
        case 'send_message': sendChat(me, a.text); return 'Message sent';
    case 'add_special_day': S.put('shared', 'dates', { title: a.title, date: a.date, yearly: a.yearly !== false, emoji: a.emoji || (a.wedding ? '💍' : '📅'), note: a.note || '', kind: a.wedding ? 'wedding' : '' }); return 'Saved ' + a.title;
    case 'remember': { const m = S.put('shared', 'memories', { about: a.about, by: me, cat: a.cat, text: a.text }); award(me, 'mem|' + m.id, 5, 1, 'Remembered something', { quiet: true }); return 'Remembered: ' + a.text; }
    case 'add_shopping': (a.items || []).forEach(t => S.put('shared', 'shop', { text: t, by: me, done: false })); return 'Added to shopping: ' + (a.items || []).join(', ');
    case 'log_tutoring': { const s = S.item('jumana', 'students', a.student_id); if (!s) return 'No such student'; const amt = +a.amount || +s.rate || rate; const x = S.put('jumana', 'sessions', { sid: s.id, date: a.date || today(), amount: amt, paid: false }); if (me === 'jumana') award(me, 'sess|' + x.id, 10, 2, 'Tutoring session', { quiet: true }); return `Logged ${s.name} ${a.date || today()} (${lkr(amt)})`; }
    case 'save_item': {
      if (!COLLS[a.collection]) return 'Unknown collection'; const doc = docOf(a.collection), f = Object.assign({}, a.fields || {});
      delete f.u; delete f.d;
      if (a.id) { const cur = S.item(doc, a.collection, a.id); if (!cur) return 'No such item'; if (a.collection === 'tasks' && f.done === true && !cur.done) { completeTask(a.id, me); delete f.done; } S.put(doc, a.collection, Object.assign(cur, f)); return 'Updated ' + a.collection + ' ' + a.id; }
      const x = S.put(doc, a.collection, f); return 'Created ' + a.collection + ' ' + x.id;
    }
    case 'delete_items': { if (!COLLS[a.collection]) return 'Unknown collection'; const doc = docOf(a.collection); let n = 0; (a.ids || []).forEach(id => { if (S.item(doc, a.collection, id)) { S.del(doc, a.collection, id); n++; } }); return `Deleted ${n} from ${a.collection}`; }
    case 'set_setting': { const s = SETTINGS[a.key]; if (!s) return 'Unknown setting'; let v = a.value; if (a.key === 'tutor_rate' || a.key === 'income_target') v = +v || 0; if (a.key === 'meals' && typeof v === 'object') v = Object.assign({}, S.get(s[0], s[1], {}), v); S.set(s[0], s[1], v); return 'Set ' + a.key; }
    case 'log_money': { const x = logTx(me, { type: a.type, amt: a.amount, cat: a.cat, note: a.note, date: a.date, who: a.who, account: a.account }, mdoc(a)); return `Logged ${a.type} ${lkr(x.amt)} (${catOf(a.type, x.cat)[2]})`; }
        case 'set_budget': { const m = a.month || month(), d = mdoc(a); const b = Object.assign({}, budgetOf(m, d) || {}); Object.entries(a.amounts || {}).forEach(([k, v]) => { b[k] = Math.max(0, +v || 0); }); S.set(d, 'budget|' + m, b); return 'Budget updated for ' + m; }
        case 'pay_debt': return payDebt(me, a.debt_id, a.amount, undefined, mdoc(a));
        case 'update_balance': { const c = a.kind === 'investment' ? 'invest' : 'accounts', d = mdoc(a); const x = S.item(d, c, a.id); if (!x) return 'Not found'; if (c === 'invest') S.put(d, c, Object.assign(x, { value: +a.value, upd: today(), hist: (x.hist || []).concat([[today(), +a.value]]).slice(-24) })); else S.put(d, c, Object.assign(x, { opening: (+a.value || 0) - accountDelta(x.id, d), bal: +a.value, upd: today() })); return 'Updated ' + x.name; }
    case 'water_plants': { (a.ids || []).forEach(id => careAct(me, id, a.kind || 'water')); return `Logged ${a.kind || 'water'} for ${(a.ids || []).length} plant(s)`; }
    case 'add_need': addNeed(a.text, a.emoji, a.urg); return 'Asked Akmal: ' + a.text;
    case 'open_screen': pendingNav = '#' + a.screen; return 'Opening ' + a.screen;
  }
  return 'Unknown action';
}
let pendingNav = null;
function snapshot(me) {
  const pick = (o, ks) => { const r = {}; ks.forEach(k => { if (o[k] !== undefined && o[k] !== '' && o[k] !== false && o[k] !== null) r[k] = o[k]; }); return r; };
  const you = other(me), bs = babySteps(), r = race();
  return JSON.stringify({
    now: today() + ' ' + DAYS[dow(new Date())] + ' ' + nowHM(), user: me,
    race: { akmal: r.a, jumana: r.j },
    tasks: openTasks().sort(sortTasks).slice(0, 25).map(t => pick(t, ['id', 'title', 'who', 'due', 'time', 'pri'])),
    done_today: tasks().filter(t => t.done && t.doneAt === today()).map(t => t.title).slice(0, 10),
    habits: habits().map(h => ({ id: h.id, n: h.name, who: h.who, done: hDone(h, me, today()), streak: hStreak(h, me) })).slice(0, 15),
    jumana_needs: openNeeds().map(n => ({ id: n.id, t: n.text, urg: n.urg })),
    timetable_today: S.list('shared', 'blocks').filter(b => +b.day === dow(new Date())).map(b => pick(b, ['id', 'who', 'start', 'end', 'title'])),
    dates: upcomingDates().slice(0, 4).map(d => ({ t: d.title, in: daysUntil(d.next) })),
    deadlines: S.list('shared', 'deadlines').filter(x => daysUntil(x.date) >= 0).slice(0, 5).map(x => pick(x, ['title', 'date'])),
    remember: S.list('shared', 'memories').filter(m => m.about === you).slice(-10).map(m => m.text),
    money: { step: bs.cur.n + ' ' + bs.cur.title, pct: Math.round(bs.cur.pct * 100), net_worth: Math.round(netWorth()), month_in: monthSum(month(), 'income'), month_out: monthSum(month(), 'expense'), debts: debtsOf().filter(d => +d.bal > 0).map(d => pick(d, ['id', 'name', 'bal'])), accounts: accts().map(a => ({ id: a.id, name: a.name, bal: Math.round(accountBal(a)) })) },
        jumana_money: { net_worth: Math.round(netWorth(HM)), month_in: monthSum(month(), 'income', null, HM), month_out: monthSum(month(), 'expense', null, HM) },
        chat: S.list('shared', 'chat').slice(-10).map(m => ({ from: m.from, text: m.text, date: m.date })),
    shopping: S.list('shared', 'shop').filter(x => !x.done).map(x => x.text).slice(0, 15),
    plants_thirsty: S.list('shared', 'plants').filter(p => plantDue(p) <= 0).map(p => ({ id: p.id, n: p.nick || p.common || p.name })),
    students: me === 'jumana' ? S.list('jumana', 'students').map(s => ({ id: s.id, n: s.name })) : undefined
  });
}
function systemPrompt(me) {
  return `You are Coach in "Our Week", a private app for Akmal & Jumana (Sri Lankan Muslim couple, married ~1 year). Talking to ${NAME[me]}.
Goal: make life EASIER. Do the typing for them via tools; keep replies short (under 80 words), warm, playful, "- " bullets, 1-2 emoji.
Jumana: works Mon-Fri + Sat half day, self-studies BSc Biomedical Science (ICBT), tutors part-time, cooks; often overloaded. Akmal: intern FDE + marketer at Terminus, building his apps, needs more income; he is the provider (nafaqah), money plan = his; Jumana's money is hers, never pressure her.
They race each other for weekly XP (playful). Money follows Ramsey's Baby Steps in LKR. Not a doctor/financial adviser. Crisis/self-harm: give 1926 and 1990 kindly.
Use ids from data only. Act when clear; confirm before deleting many things. Use open_screen to show results.
Data: ${snapshot(me)}`;
}
async function askCoach(messages) {
  const gk = S.get('shared', 'groqKey', '') || localStorage.getItem('ow.groq');
  if (gk) {
    let r, j;
    for (let attempt = 0; attempt < 3; attempt++) {
      r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + gk, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: attempt < 2 ? 'openai/gpt-oss-120b' : 'openai/gpt-oss-20b', messages, tools: coachTools(), tool_choice: 'auto', max_tokens: 700, temperature: 0.4, reasoning_effort: 'low' }) }).catch(() => { throw new Error("You're offline. The coach needs internet."); });
      j = await r.json().catch(() => ({}));
      if (r.status !== 429) break;
      const wait = Math.min(20, Math.ceil(parseFloat(r.headers.get('retry-after') || '') || (attempt + 1) * 6));
      coachStatus(`Catching my breath… ${wait}s ⏳`);
      await new Promise(res => setTimeout(res, wait * 1000));
    }
    coachStatus('');
    if (r.status === 401) throw new Error('The Groq key is wrong or was deleted. Paste a new one in More → Settings.');
    if (r.status === 429) throw new Error('The free AI is busy right now. Wait 1 minute and try again 🙏');
    if (!r.ok || !j.choices) throw new Error((j.error && j.error.message) || 'The coach is unavailable. Try again.');
    const m = j.choices[0].message || {};
    return { role: 'assistant', content: m.content || '', tool_calls: m.tool_calls && m.tool_calls.length ? m.tool_calls : undefined };
  }
  const r = await fetch(S.fnUrl + 'ourweek-coach', { method: 'POST', headers: { apikey: S.key, Authorization: 'Bearer ' + await S.token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, tools: coachTools() }) }).catch(() => { throw new Error("You're offline. The coach needs internet."); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'The coach is unavailable. Try again.');
  return j.message;
}
const QUICK = {
  jumana: ['Spent 1500 on groceries', 'Which plant needs me today?', 'What should I focus on today?', 'Plan my study around exams', 'I feel overloaded, help', 'Log a tutoring session', 'Romantic idea for this week'],
  akmal: ['Which Baby Step are we on?', 'What should I focus on today?', 'Make me money this week', 'How can I help Jumana today?', 'Plan a date night', 'How are my habits going?']
};
let coachBusy = false;
function coachStatus(t) { const s = document.getElementById('cstat'); if (s) s.textContent = t ? ' ' + t : ''; }
function chatKey(me) { return 'ow.chat.' + me; }
function getHist(me) { try { return JSON.parse(localStorage.getItem(chatKey(me)) || '[]'); } catch (e) { return []; } }
function saveHist(me, h) { localStorage.setItem(chatKey(me), JSON.stringify(h.slice(-40))); }
async function coachSend(text) {
  const me = S.me; if (!me || coachBusy || !text) return;
  const hist = getHist(me);
  coachBusy = true; hist.push({ role: 'user', content: text }); saveHist(me, hist);
  if (view !== 'coach') go('#coach'); else render();
  try {
    const convo = hist.filter(m => m.role === 'user' || (m.role === 'assistant' && m.content)).slice(-6).map(m => ({ role: m.role, content: m.content }));
    const msgs = [{ role: 'system', content: systemPrompt(me) }].concat(convo);
    for (let round = 0; round < 4; round++) {
      const m = await askCoach(msgs);
      if (m.tool_calls && m.tool_calls.length) {
        msgs.push({ role: 'assistant', content: m.content || '', tool_calls: m.tool_calls });
        m.tool_calls.forEach(tc => {
          let args = {}; try { args = JSON.parse(tc.function.arguments || '{}'); } catch (e) {}
          let res; try { res = runTool(me, tc.function.name, args); } catch (e) { res = 'Failed: ' + e.message; }
          if (tc.function.name !== 'open_screen') hist.push({ role: 'done', content: res });
          msgs.push({ role: 'tool', tool_call_id: tc.id, content: String(res).slice(0, 300) });
        });
        saveHist(me, hist); if (view === 'coach') reloadKeep();
        msgs[0] = { role: 'system', content: systemPrompt(me) };
        continue;
      }
      hist.push({ role: 'assistant', content: m.content || 'Done ✓' });
      break;
    }
    award(me, 'coach|' + today(), 3, 0, 'Used the coach', { quiet: true });
  } catch (e) { hist.push({ role: 'assistant', content: e.message }); }
  coachBusy = false; saveHist(me, hist);
  if (view === 'coach') render();
  if (pendingNav) { const n = pendingNav; pendingNav = null; setTimeout(() => go(n), 900); }
}
function coach(me) {
  const hist = getHist(me);
  const bubble = m => m.role === 'user' ? `<div class="msg me">${esc(m.content)}</div>` : m.role === 'assistant' && m.content ? `<div class="msg ai">${esc(m.content).replace(/\n/g, '<br>')}</div>` : m.role === 'done' ? `<div class="msg act">✓ ${esc(m.content)}</div>` : '';
  const free = !!(S.get('shared', 'groqKey', '') || localStorage.getItem('ow.groq'));
  const el = frame('Coach', `
  <section class="chat" id="chat">${hist.length ? hist.map(bubble).join('') : `<div class="hello card"><div class="big-emoji">✨</div><p><b>Hi ${NAME[me]}!</b> Tell me what's on your mind and I'll handle the app for you.</p><p class="muted small">"Remind me to pay the CEB bill on Friday" · "Jumana's birthday is 12 March" · "Add a habit to drink water" · "Plan our Sunday" · "What does Akmal love?"</p></div>`}
  ${coachBusy ? '<div class="msg ai typing"><i></i><i></i><i></i><span id="cstat" class="small muted"></span></div>' : ''}</section>
  <div class="chatpad"></div>
  <div class="chatbar"><div class="chips quick">${QUICK[me].map(q => `<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}${hist.length ? '<button class="chip" data-clear>🧹 Clear</button>' : ''}</div>
  <form id="cf" class="qrow"><input name="m" placeholder="Ask or tell the coach…" autocomplete="off" enterkeyhint="send" ${coachBusy ? 'disabled' : ''}>${'webkitSpeechRecognition' in window || 'SpeechRecognition' in window ? '<button type="button" class="btn round ghost" data-mic aria-label="Speak">🎙️</button>' : ''}<button class="btn round" ${coachBusy ? 'disabled' : ''} aria-label="Send">➤</button></form>
  ${free ? '' : '<p class="muted small center">Add a free Groq key in More → Settings to make the coach free.</p>'}</div>`, me);
  const last = $('#chat', el).lastElementChild; if (last) setTimeout(() => last.scrollIntoView({ block: 'end' }), 0);
  $('#cf', el).onsubmit = e => { e.preventDefault(); coachSend(formData(e.target).m); };
  on(el, 'click', '[data-q]', (e, t) => { if (t.dataset.q === 'Log a tutoring session') { $('#cf input', el).value = 'Log a session with '; $('#cf input', el).focus(); return; } coachSend(t.dataset.q); });
  on(el, 'click', '[data-clear]', () => { saveHist(me, []); render(); });
  on(el, 'click', '[data-mic]', (e, b) => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; const r = new R(); r.lang = 'en-US'; r.interimResults = false;
    b.classList.add('rec'); r.onresult = ev => { const t = ev.results[0][0].transcript; coachSend(t); }; r.onend = () => b.classList.remove('rec'); r.onerror = () => { b.classList.remove('rec'); toast('Could not hear that'); }; r.start();
  });
}

// ---------- router ----------
const ROUTES = { her, chat: chatView, feedback: feedbackView, dash: home, plan, week, habits: habitsView, us, coach, oldmore: more, shop, tutor, career, income, settings, money, plants: plantsView, more: moreView, home: todayView };
function render() {
  const me = S.me;
  if (!me) return login();
  closeModal();
  view = (location.hash || '#home').slice(1).split('?')[0];
  if (view === 'gym') view = 'habits';
  (ROUTES[view] || home)(me);
}
function theme() {
  const t = localStorage.getItem('ow.theme') || 'game';
  const light = t === 'light';
  document.documentElement.classList.toggle('light', light);
  document.documentElement.classList.remove('dark');
  const m = $('meta[name=theme-color]'); if (m) m.content = light ? '#f6f2ff' : '#140f34';
}
let pendingRender = null;
S.onChange(() => {
  clearTimeout(pendingRender);
  pendingRender = setTimeout(() => {
    const a = document.activeElement;
    if ((a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || $('#modal') || coachBusy) { const s = $('.sync'); if (s) s.innerHTML = syncLine(); return; }
    if (S.me) reloadKeep();
  }, 300);
});
function start() { seed(); render(); setTimeout(() => { if (S.me) checkWeekResult(S.me); }, 1200); }
addEventListener('hashchange', render);
theme();
if (S.me) { start(); S.pull().then(() => { seed(); }); } else login();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
// auto-update: when the app comes back to the screen, check for a newer version and reload into it
const MY_V = ((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1] || '';
async function checkUpdate() {
  try {
    const h = await (await fetch('index.html?x=' + Date.now(), { cache: 'no-store' })).text();
    const v = (h.match(/app\.js\?v=(\w+)/) || [])[1];
    const a = document.activeElement;
    if (v && MY_V && v !== MY_V && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && !$('#modal') && !coachBusy) location.reload();
  } catch (e) {}
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
setInterval(checkUpdate, 5 * 60 * 1000);

})();
