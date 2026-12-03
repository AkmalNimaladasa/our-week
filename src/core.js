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
