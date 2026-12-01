/* Our Week (built 1796115473). Edit src/*.js, then run sh build.sh */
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

// ---------- sound + haptics (synthesised, offline, free) ----------
let actx = null;
function sfx(kind) {
  if (localStorage.getItem('ow.mute') === '1') return;
  const seq = { tick: [[660, .07], [990, .09]], coin: [[880, .06], [1320, .12]], level: [[523, .12], [659, .12], [784, .12], [1047, .3]], chest: [[392, .1], [523, .1], [659, .1], [784, .1], [1047, .35]], love: [[587, .12], [740, .12], [880, .25]], undo: [[440, .08], [330, .1]] }[kind] || [[660, .08]];
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    let t = actx.currentTime;
    seq.forEach(([f, d]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + .03); t += d * .85; });
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(kind === 'level' || kind === 'chest' ? [30, 40, 60] : 18);
}

// ---------- celebrations ----------
function floatText(txt, x, y) {
  const f = document.createElement('div'); f.className = 'floatxp'; f.textContent = txt;
  f.style.left = (x == null ? innerWidth / 2 : x) + 'px'; f.style.top = (y == null ? innerHeight * .2 : y) + 'px';
  document.body.appendChild(f); setTimeout(() => f.remove(), 1300);
}
function burst(n = 40) {
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const g = c.getContext('2d'), cols = ['#ff4d79', '#ffb000', '#ff8fab', '#b56cff', '#ffd166'];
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
function award(who, key, xp, h, why, opts = {}) {
  if (S.item(who, 'xp', key)) return false;
  const before = LV(xpOf(who)), cBefore = LV(coupleXP(), 150);
  S.put(who, 'xp', { id: key, xp, h, why, date: today() });
  if (who === S.me && !opts.quiet) {
    floatText(`+${xp} XP${h ? '  +' + h + ' 💗' : ''}`, opts.x, opts.y); sfx(h >= 10 ? 'coin' : 'tick');
    const after = LV(xpOf(who)), cAfter = LV(coupleXP(), 150);
    if (cAfter > cBefore) setTimeout(() => levelUp(cAfter, true), 500);
    else if (after > before) setTimeout(() => levelUp(after, false), 500);
  }
  return true;
}
function unaward(who, key) { if (S.item(who, 'xp', key)) { S.del(who, 'xp', key); sfx('undo'); } }
function levelUp(l, couple) {
  burst(70); sfx('level');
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
  for (let i = 0; i < fl; i++) { const a = (i / Math.max(1, fl)) * Math.PI * 2, r = fl > 1 ? 12 + st : 0, x = 60 + Math.cos(a) * r, y = top + Math.sin(a) * r * .6; flowers += `<path d="M0,-3 C-5,-9 -12,-2 0,8 C12,-2 5,-9 0,-3Z" transform="translate(${x} ${y}) scale(1.1)" fill="${['#ff4d79', '#ff8fab', '#ffb000'][i % 3]}"/>`; }
  return `<svg class="plant" viewBox="0 0 120 130" width="${size}" height="${size * 130 / 120}" aria-label="Love plant, stage ${st}">
  <path d="M60 104 C60 ${top + 20} 58 ${top + 10} 60 ${top}" stroke="#3f9a5a" stroke-width="3.5" fill="none" stroke-linecap="round"/>${leaves}${flowers}
  ${st < 3 ? `<circle cx="60" cy="${top}" r="4" fill="#5fbf77"/>` : ''}
  <path d="M36 102 H84 L78 126 H42 Z" fill="#c8664a"/><rect x="32" y="98" width="56" height="9" rx="3" fill="#e07a5f"/></svg>`;
}

// ---------- avatars ----------
const avatar = (who, sz = 34) => `<span class="av av-${who}" style="width:${sz}px;height:${sz}px;font-size:${sz * .45}px">${who === 'akmal' ? 'A' : 'J'}</span>`;

// ---------- layout ----------
const TABS = [['home', '🏠', 'Home'], ['plan', '✅', 'Plan'], ['habits', '🔥', 'Habits'], ['us', '💞', 'Us'], ['coach', '✨', 'Coach']];
function nav() {
  const cur = { week: 'plan', more: 'home', shop: 'home', tutor: 'home', career: 'home', income: 'home', settings: 'home' }[view] || view;
  return '<nav class="tabs">' + TABS.map(([h, i, l]) => `<a href="#${h}" class="${cur === h ? 'on' : ''}"><span class="ti">${i}</span><span>${l}</span></a>`).join('') + '</nav>';
}
function syncLine() {
  if (S.error) return `<span class="warn">${esc(S.error)}</span>`;
  if (S.pending) return 'Saving…';
  return '';
}
function hud(me) {
  return `<a href="#us?t=rewards" class="pill gold" title="Your hearts">💗 ${heartsOf(me)}</a><a href="#home" class="pill" title="Your streak">🔥 ${myStreak(me)}</a><a href="#more" class="pill" aria-label="More">☰</a>`;
}
const BACK = { tutor: '#more', career: '#more', income: '#more', shop: '#more', settings: '#more' };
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

// ---------- CAREER ROI (Jumana) ----------
const ROI_DEF = { fee: '', weeks: 13, hours: 8, travel: 1500, lostSessions: 0, salary: 80000, monthsSooner: 1, uplift: 0, hourValue: 700 };
const CRIT = [
  ['cv', 'CV and job prospects', 3], ['lab', 'Hands-on lab skills (she only gets practicals at ICBT)', 3], ['exam', 'Exam results stay safe', 3],
  ['rest', 'Rest, health and family time', 3], ['money', 'Money (fees, travel, lost tutoring)', 2], ['joy', 'She actually wants to do it', 2]
];
const OPTS = [['do', 'Do the Sunday internship now'], ['keep', 'Keep Sundays free'], ['later', 'Do it after exams / next intake']];
function career(me) {
  const v = Object.assign({}, ROI_DEF, S.get('jumana', 'roi', {}));
  const sc = S.get('jumana', 'roiScores', {});
  const w = S.get('jumana', 'roiWeights', {});
  const rate = +S.get('jumana', 'rate', 700);
  const fee = +v.fee || 0, wk = +v.weeks || 0;
  const cost = fee + wk * (+v.travel || 0) + wk * (+v.lostSessions || 0) * rate;
  const timeH = wk * (+v.hours || 0), timeVal = timeH * (+v.hourValue || 0);
  const benefit = (+v.monthsSooner || 0) * (+v.salary || 0) + (+v.uplift || 0) / 100 * (+v.salary || 0) * 12;
  const roi = cost > 0 ? Math.round((benefit - cost) / cost * 100) : null;
  const roiT = cost + timeVal > 0 ? Math.round((benefit - cost - timeVal) / (cost + timeVal) * 100) : null;
  const now = load('jumana'), withI = load('jumana', (+v.hours || 0) * 60);
  const totals = OPTS.map(([k]) => CRIT.reduce((a, [c, , dw]) => a + (+((sc[k] || {})[c]) || 0) * (w[c] != null ? +w[c] : dw), 0));
  const maxT = CRIT.reduce((a, [c, , dw]) => a + 5 * (w[c] != null ? +w[c] : dw), 0);
  const best = totals.some(x => x) ? OPTS[totals.indexOf(Math.max(...totals))][1] : '';
  const num = (k, label, hint) => `<label>${label}<input type="number" name="${k}" value="${esc(v[k])}" min="0" step="any">${hint ? `<span class="muted small">${hint}</span>` : ''}</label>`;
  const el = frame('Career decision', `
  <section><h2>The question</h2><p>Should Jumana spend Sundays on BioLoom Islands' <b>Molecular Diagnostics &amp; Laboratory</b> internship while studying Biomedical Science at ICBT?</p></section>

  <section><h2>What we found</h2><ul class="facts">
  <li>Sunday pathway: <b>Sundays for 3 months</b>, lab sessions on-site. Covers PCR, recombinant DNA, gel electrophoresis, lab data and QC/QA, SOP writing and lab documentation. <a href="https://internships.bioloomislands.com/#sunday-pathway" target="_blank" rel="noopener">Source</a></li>
  <li>Every pathway has 1 mentor per 3–5 interns, monthly one-to-ones, a completion certificate and a mentor evaluation report. Current intake: December 2026.</li>
  <li>Other options there: a Saturday pathway (synthetic biology design, can be online, but she works Saturday mornings) and a Mon–Fri full internship (clashes with work).</li>
  <li>The company is young: founded 2024–25, 1–10 staff, first intern cohort in March 2026. It's a real lab, but the certificate isn't widely known yet. <a href="https://www.linkedin.com/company/bioloom-islands" target="_blank" rel="noopener">LinkedIn</a></li>
  <li><b>The fee and whether there's any stipend aren't published.</b> Enter it below once you know it.</li>
  <li>Biomedical scientist pay in Sri Lanka: about LKR 60k–90k a month at entry level (<a href="https://www.paths.lk/career-paths/biomedical-scientist" target="_blank" rel="noopener">paths.lk</a>) or LKR 80k–130k (<a href="https://www.salarylk.com/biomedical-scientist-salary-in-sri-lanka/" target="_blank" rel="noopener">SalaryLK</a>). These are estimates from career sites, not official figures. paths.lk also lists SLMC registration and an internship during the degree as expected for hospital lab jobs.</li>
  </ul></section>

  <section><h2>Time impact</h2>
  <p>Now: ${meter(now)}</p><p>With the internship (+${v.hours}h every Sunday for ${wk} weeks):</p>${meter(withI)}
  ${withI.restDays === 0 ? '<p class="warn">She would work 7 days a week for 3 months. That is the biggest risk. Something else (cooking, a tutoring slot, Sunday chores) has to come off her plate.</p>' : ''}</section>

  <section><h2>Money ROI</h2><form id="roi" class="grid">
  ${num('fee', 'Programme fee (LKR)', 'Not published. Ask BioLoom.')}${num('weeks', 'Weeks')}${num('hours', 'Hours per Sunday incl. travel')}${num('travel', 'Travel + food per Sunday (LKR)')}
  ${num('lostSessions', 'Tutoring sessions lost per Sunday', 'At ' + lkr(rate) + ' each')}${num('salary', 'Expected first salary (LKR/month)')}
  ${num('monthsSooner', 'Months sooner she gets a lab job because of it', 'Your best guess')}${num('uplift', 'Higher starting pay because of it (%)', 'Your best guess')}
  ${num('hourValue', 'What one hour of her time is worth (LKR)', 'Default = one tutoring session')}
  </form>
  <div class="roi"><div><span class="muted small">Cash cost</span><b>${lkr(cost)}</b></div><div><span class="muted small">Time</span><b>${timeH}h ≈ ${lkr(timeVal)}</b></div><div><span class="muted small">Estimated gain</span><b>${lkr(benefit)}</b></div>
  <div><span class="muted small">ROI on cash</span><b class="${roi == null ? '' : roi >= 0 ? 'pos' : 'neg'}">${roi == null ? (fee ? '—' : 'add the fee') : roi + '%'}</b></div><div><span class="muted small">ROI incl. her time</span><b class="${roiT == null ? '' : roiT >= 0 ? 'pos' : 'neg'}">${roiT == null ? '—' : roiT + '%'}</b></div></div>
  <p class="muted small">The gain is only as good as the two guesses above. Set them to 0 if you think the internship won't change her job prospects. The ROI then shows the pure cost.</p></section>

  <section><h2>Score the options (1–5)</h2><p class="muted small">Score each option on each point. Change the weight (0–5) if a point matters more to her.</p>
  <div class="matrix"><table><thead><tr><th></th><th>Weight</th>${OPTS.map(o => `<th>${o[1]}</th>`).join('')}</tr></thead><tbody>
  ${CRIT.map(([c, lab, dw]) => `<tr><td>${lab}</td><td><input class="n" data-w="${c}" type="number" min="0" max="5" value="${w[c] != null ? w[c] : dw}"></td>${OPTS.map(([k]) => `<td><input class="n" data-s="${k}|${c}" type="number" min="1" max="5" value="${(sc[k] || {})[c] || ''}"></td>`).join('')}</tr>`).join('')}
  <tr class="tot"><td>Total</td><td>/ ${maxT}</td>${totals.map(t => `<td><b>${t}</b></td>`).join('')}</tr></tbody></table></div>
  ${best ? `<p>Highest score: <b>${esc(best)}</b></p>` : ''}</section>

  <section><h2>Things to find out</h2><ul class="list check">${[
    'What is the fee for the Sunday pathway? Any stipend, discount or payment plan?',
    'Exact Sunday hours and lab location (travel time from home)?',
    'Can she miss a Sunday near ICBT exams or practicals and make it up later?',
    'Is the next Sunday intake after December 2026? When?',
    'Will ICBT accept it as placement or work experience? (Ask ICBT too.)',
    'What have past interns done after finishing (jobs, references, publications)?'
  ].map((q, i) => `<li><label class="chk"><input type="checkbox" data-q="${i}" ${S.get('jumana', 'roiQ' + i, false) ? 'checked' : ''}> ${q}</label></li>`).join('')}</ul>
  </section>
  <section><h2>Notes</h2><textarea id="notes" rows="4" placeholder="What she's thinking">${esc(S.get('jumana', 'roiNotes', ''))}</textarea></section>`, me);
  $('#roi', el).addEventListener('change', e => { const f = formData(e.currentTarget); Object.keys(f).forEach(k => { f[k] = f[k] === '' ? '' : +f[k]; }); S.set('jumana', 'roi', f); reloadKeep(); });
  on(el, 'change', '[data-s]', (e, t) => { const [k, c] = t.dataset.s.split('|'); const all = S.get('jumana', 'roiScores', {}); all[k] = Object.assign({}, all[k], { [c]: Math.max(1, Math.min(5, +t.value || 0)) || '' }); S.set('jumana', 'roiScores', all); reloadKeep(); });
  on(el, 'change', '[data-w]', (e, t) => { const all = S.get('jumana', 'roiWeights', {}); all[t.dataset.w] = Math.max(0, Math.min(5, +t.value || 0)); S.set('jumana', 'roiWeights', all); reloadKeep(); });
  on(el, 'change', '[data-q]', (e, t) => S.set('jumana', 'roiQ' + t.dataset.q, t.checked));
  $('#notes', el).addEventListener('change', e => S.set('jumana', 'roiNotes', e.target.value));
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


// ---------- WEEK ----------
function week(me) {
  const who = param('who') || me;
  const l = load(who);
  const dl = S.list('shared', 'deadlines').sort((a, b) => a.date.localeCompare(b.date));
  const el = frame('Plan', `
  ${seg([['#plan', 'Tasks'], ['#week', 'Week']], '#week')}
  <div class="seg">${['jumana', 'akmal'].map(p => `<button data-who="${p}" class="${p === who ? 'on' : ''}">${NAME[p]}</button>`).join('')}</div>
  ${meter(l)}
  ${DAYS.map((n, d) => `<section class="day"><h2>${n}</h2><ul class="list">${blocksFor(who, d).map(b => `<li><span class="t">${esc(b.start)}–${esc(b.end)}</span> ${esc(b.title)} <span class="tag">${KINDS[b.kind]}</span><button class="x" data-del="${b.id}" aria-label="Remove">×</button></li>`).join('') || '<li class="muted">Free</li>'}</ul></section>`).join('')}
  <section><h2>Add to ${NAME[who]}'s week</h2><form id="bf" class="grid">
  <label>Day<select name="day">${DAYS.map((n, i) => `<option value="${i}">${n}</option>`).join('')}</select></label>
  <label>What<input name="title" required placeholder="e.g. Revise haematology"></label>
  <label>From<input name="start" type="time" value="19:00" required></label><label>To<input name="end" type="time" value="20:00" required></label>
  <label>Type<select name="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
  <label class="chk"><input type="checkbox" name="every"> Every weekday (Mon–Fri)</label>
  <button class="btn">Add</button></form></section>
  <section><h2>Exams, practicals and deadlines</h2><ul class="list">${dl.map(x => `<li>${esc(x.title)} <span class="tag ${daysUntil(x.date) <= 7 && daysUntil(x.date) >= 0 ? 'hot' : ''}">${esc(x.date)}</span><button class="x" data-dl="${x.id}">×</button></li>`).join('') || '<li class="muted">None added.</li>'}</ul>
  <form id="df" class="inline"><input name="title" placeholder="e.g. Microbiology practical" required><input name="date" type="date" required><button class="btn sm">Add</button></form></section>
  <section><h2>${NAME[who]}'s waking hours</h2><form id="af" class="inline"><input name="from" type="time" value="${awake(who).from}"><input name="to" type="time" value="${awake(who).to}"><button class="btn sm ghost">Save</button></form><p class="muted small">Free time = waking hours minus work. Edit the work blocks above if the hours are wrong.</p></section>`, me);
  on(el, 'click', '[data-who]', (e, t) => go('#week?who=' + t.dataset.who));
  on(el, 'click', '[data-del]', (e, t) => { S.del('shared', 'blocks', t.dataset.del); reloadKeep(); });
  on(el, 'click', '[data-dl]', (e, t) => { S.del('shared', 'deadlines', t.dataset.dl); reloadKeep(); });
  $('#bf', el).onsubmit = e => {
    e.preventDefault(); const f = formData(e.target);
    if (mins(f.end) <= mins(f.start)) return toast('End time must be after start');
    const days = f.every ? [0, 1, 2, 3, 4] : [+f.day];
    days.forEach(d => S.put('shared', 'blocks', { who, day: d, start: f.start, end: f.end, title: f.title, kind: f.kind }));
    const after = load(who); if (after.pct > 90) toast('Careful: that week is now overloaded'); reloadKeep();
  };
  $('#df', el).onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put('shared', 'deadlines', f); reloadKeep(); };
  $('#af', el).onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.set(who, 'awake', { from: f.from, to: f.to }); reloadKeep(); };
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
  return S.put('shared', 'tasks', { title: t.title, who: t.who || S.me, due: t.due || '', time: t.time || '', pri: !!t.pri, repeat: t.repeat || '', notes: t.notes || '', done: false, by: S.me });
}
function completeTask(id, me, ev) {
  const t = S.item('shared', 'tasks', id); if (!t || t.done) return;
  S.put('shared', 'tasks', Object.assign(t, { done: true, doneBy: me, doneAt: today() }));
  const [x, h] = PRI_XP(t);
  award(me, 'task|' + id, x, h, 'Done: ' + t.title, ev ? { x: ev.clientX, y: ev.clientY - 30 } : {});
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
  const up = upcomingDates()[0], dt = daysTogether();
  const hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const hs = todaysHabits(me);
  const el = frame('Hi ' + NAME[me] + ' 👋', `
  <p class="muted small greet">${greet}! ${pickDay(['Small steps, big love.', 'One thing at a time today.', 'You two make a great team.', 'Done is better than perfect.', 'Rest is productive too.'], 'tag')}</p>
  ${unseen.length ? `<button class="card note-in" data-seen>💌 <b>${NAME[you]} left you ${unseen.length > 1 ? unseen.length + ' love notes' : 'a love note'}</b><span class="muted small">Tap to open</span></button>` : ''}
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
  <section class="card partner"><div>${avatar(you, 40)}</div><div><b>${NAME[you]} today</b><div class="muted small">✓ ${yourDone} tasks done · ${yourOpen} left · ${yourHab.length ? `${yourHabDone}/${yourHab.length} habits` : 'no habits yet'}</div></div>
  <button class="btn sm" data-cheer>💗 Cheer</button></section>
  ${up ? `<a href="#us?t=dates" class="card countdown"><span class="big-emoji">${esc(up.emoji || '📅')}</span><div><b>${esc(up.title)}</b><div class="muted small">${daysUntil(up.next) === 0 ? 'Today! 🎉' : `in ${daysUntil(up.next)} days · ${fmtDate(up.next)}`}</div></div></a>`
    : `<a href="#us?t=dates" class="card countdown"><span class="big-emoji">💍</span><div><b>Add your wedding anniversary</b><div class="muted small">So we never miss it</div></div></a>`}
  `, me);
  bindTasks(el, me); quickAdd(el, me, today());
  on(el, 'click', '[data-hab]', (e, b) => { if (b.dataset.busy) return; b.dataset.busy = '1'; b.classList.add('pop'); toggleHabit(b.dataset.hab, me, e); setTimeout(reloadKeep, 260); });
  on(el, 'click', '[data-cheer]', () => { S.put('shared', 'love', { from: me, to: you, text: pickDay(['You\'re doing amazing today 💗', 'Proud of you! 🌸', 'Sending you a big hug 🤗', 'Keep going, my love ✨', 'You make every day better 💕'], me + Date.now()), date: today(), seen: false }); award(me, 'cheer|' + today(), 3, 1, 'Cheered ' + NAME[you]); burst(25); toast('Cheer sent to ' + NAME[you] + ' 💗'); });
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
  const el = frame('Plan', `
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
  const tabs = seg([['#us', 'Today'], ['#us?t=notes', 'Notes'], ['#us?t=know', 'Know'], ['#us?t=dates', 'Dates'], ['#us?t=rewards', 'Rewards']], t === 'today' ? '#us' : '#us?t=' + t);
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
  const nf = $('#nf', el); if (nf) { nf.onsubmit = e => { e.preventDefault(); S.put('shared', 'love', { from: me, to: you, text: formData(e.target).text, date: today(), seen: false }); award(me, 'note|' + today(), 5, 2, 'Love note'); checkQuests(me); sfx('love'); burst(30); toast('Sent to ' + NAME[you] + ' 💌'); reloadKeep(); }; on(nf, 'click', '[data-fill]', (e, b) => { $('textarea', nf).value = b.dataset.fill; }); }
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
    burst(60); sfx('chest'); toast('Redeemed! ' + NAME[you] + ' will see it 💞'); reloadKeep();
  });
  on(el, 'click', '[data-fulfil]', (e, b) => { const r = S.item('shared', 'redeems', b.dataset.fulfil); S.put('shared', 'redeems', Object.assign(r, { done: true, doneAt: today() })); award(me, 'ful|' + r.id, 15, 3, 'Made a coupon happen'); burst(40); reloadKeep(); });
  const cf2 = $('#cf2', el); if (cf2) cf2.onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put('shared', 'coupons', { emoji: f.emoji || '🎟️', name: f.name, cost: Math.max(5, +f.cost || 50) }); reloadKeep(); };
}
function weekKey() { const d = parseD(today()); d.setDate(d.getDate() - dow(d)); return iso(d); }

// ---------- MORE ----------
function more(me) {
  const you = other(me), mx = xpOf(me), lv = LV(mx), yx = xpOf(you);
  const log = S.list(me, 'xp').sort((a, b) => b.u - a.u).slice(0, 8);
  const el = frame('More', `
  <section class="card stats"><div>${avatar(me, 44)}<b>${NAME[me]}</b><span class="muted small">Level ${lv} · ${mx} XP · 🔥 ${myStreak(me)}</span></div><div>${avatar(you, 44)}<b>${NAME[you]}</b><span class="muted small">Level ${LV(yx)} · ${yx} XP · 🔥 ${myStreak(you)}</span></div></section>
  <ul class="list menu">
  <li><a href="#shop">🛒 Shopping &amp; meals</a></li><li><a href="#week">🗓️ Week timetable</a></li>
  <li><a href="#tutor">🎓 Tutoring (Jumana)</a></li><li><a href="#career">🧪 Career decision (BioLoom)</a></li>
  <li><a href="#income">💰 Income pipeline (Akmal)</a></li><li><a href="#settings">⚙️ Settings</a></li></ul>
  ${log.length ? `<section><h2>Recent rewards</h2><ul class="list small">${log.map(x => `<li>${esc(x.why || '')}<span class="tag">+${x.xp} XP${x.h ? ' · ' + x.h + '💗' : ''}</span></li>`).join('')}</ul></section>` : ''}`, me);
}

// ---------- SETTINGS ----------
function settings(me) {
  const key = S.get('shared', 'groqKey', '');
  const el = frame('Settings', `
  <section><p>Logged in as <b>${NAME[me]}</b> (${esc(S.email)})</p><p class="muted small">${syncLine() || (S.syncedAt ? 'Synced ' + new Date(S.syncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')}</p>
  <button class="btn ghost" data-sync>Sync now</button> <button class="btn ghost" data-export>Download a backup</button></section>
  <section><h2>✨ Free AI coach (Groq)</h2><p class="muted small">${key ? '✓ A free Groq key is saved for both of you. The coach is free.' : 'Paste a free key from console.groq.com → API Keys. It is shared privately with ' + NAME[other(me)] + ' so the coach is free for both of you.'}</p>
  <form id="gk" class="qrow"><input name="k" type="password" autocomplete="off" placeholder="${key ? 'Replace key (gsk_…)' : 'gsk_…'}" required><button class="btn sm">Save</button></form>${key ? '<p class="small"><a href="#settings" data-gkdel>Remove key</a></p>' : ''}</section>
  <section><h2>Theme</h2><div class="seg">${['auto', 'light', 'dark'].map(t => `<button data-theme="${t}" class="${(localStorage.getItem('ow.theme') || 'auto') === t ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
  <label class="chk"><input type="checkbox" id="mute" ${localStorage.getItem('ow.mute') === '1' ? 'checked' : ''}> Mute sounds</label></section>
  <section><button class="btn ghost" data-out>Log out</button></section>`, me, { back: '#more' });
  on(el, 'click', '[data-sync]', async () => { await S.flush(); await S.pull(); reload(); });
  on(el, 'click', '[data-export]', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.exportAll()], { type: 'application/json' })); a.download = 'our-week-backup-' + today() + '.json'; a.click(); });
  on(el, 'click', '[data-theme]', (e, t) => { localStorage.setItem('ow.theme', t.dataset.theme); theme(); reload(); });
  $('#mute', el).onchange = e => localStorage.setItem('ow.mute', e.target.checked ? '1' : '0');
  $('#gk', el).onsubmit = async e => {
    e.preventDefault(); const k = formData(e.target).k;
    const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + k } }).catch(() => null);
    if (!r) return toast("You're offline"); if (!r.ok) return toast('That key did not work');
    S.set('shared', 'groqKey', k); toast('Saved. The coach is free for both of you.'); reload();
  };
  on(el, 'click', '[data-gkdel]', e => { e.preventDefault(); S.set('shared', 'groqKey', ''); reload(); });
  on(el, 'click', '[data-out]', async () => { await S.logOut(); login(); });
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
  notes: ['me', 'coach notes/insights for the current user: text']
};
const SETTINGS = { tutor_rate: ['jumana', 'rate'], income_target: ['akmal', 'target'], meals: ['shared', 'meals'], career_inputs: ['jumana', 'roi'], career_notes: ['jumana', 'roiNotes'] };
function coachTools() {
  return [
    T('add_tasks', 'Add one or more tasks. Use for to-dos, errands, reminders, brain dumps.', { tasks: arr({ type: 'object', properties: { title: str(''), who: WHO, due: str('YYYY-MM-DD or empty'), time: str('HH:MM'), pri: bool('priority'), repeat: { type: 'string', enum: ['', 'daily', 'weekly', 'monthly'] }, notes: str('') }, required: ['title'] }) }, ['tasks']),
    T('complete_tasks', 'Mark tasks done (awards XP to the current user).', { ids: arr({ type: 'string' }) }, ['ids']),
    T('tick_habit', 'Tick (or untick) a habit for the current user today.', { habit_id: str(''), done: bool('true to tick, false to untick') }, ['habit_id']),
    T('add_habit', 'Create a habit.', { name: str(''), emoji: str(''), who: WHO, days: arr({ type: 'number' }, '0=Mon..6=Sun, default every day') }, ['name']),
    T('add_blocks', 'Add timetable blocks to the weekly plan.', { blocks: arr({ type: 'object', properties: { who: WHO, day: num('0=Mon..6=Sun'), start: str('HH:MM'), end: str('HH:MM'), title: str(''), kind: { type: 'string', enum: Object.keys(KINDS) } }, required: ['who', 'day', 'start', 'end', 'title'] }) }, ['blocks']),
    T('send_love_note', 'Send a love note to the spouse from the current user (only when the user asks, or approves your draft).', { text: str('') }, ['text']),
    T('add_special_day', 'Save a special day (birthday, anniversary, first date…).', { title: str(''), date: str('YYYY-MM-DD'), yearly: bool(''), emoji: str(''), note: str(''), wedding: bool('true if it is the wedding date') }, ['title', 'date']),
    T('remember', 'Save something to remember about the spouse.', { about: { type: 'string', enum: ['akmal', 'jumana'] }, cat: { type: 'string', enum: MEM_CATS.map(c => c[0]) }, text: str('') }, ['about', 'cat', 'text']),
    T('add_shopping', 'Add items to the shared shopping list.', { items: arr({ type: 'string' }) }, ['items']),
    T('log_tutoring', 'Log a tutoring session for Jumana. amount defaults to the student or default rate.', { student_id: str(''), date: str('YYYY-MM-DD'), amount: num('') }, ['student_id']),
    T('save_item', 'Generic create-or-update for ANY collection. Pass id to update (merges fields), omit id to create. Collections: ' + Object.entries(COLLS).map(([k, v]) => k + ' (' + v[1] + ')').join('; '), { collection: { type: 'string', enum: Object.keys(COLLS) }, id: str('omit to create'), fields: { type: 'object' } }, ['collection', 'fields']),
    T('delete_items', 'Delete items by id from any collection. Only when the user clearly asks.', { collection: { type: 'string', enum: Object.keys(COLLS) }, ids: arr({ type: 'string' }) }, ['collection', 'ids']),
    T('set_setting', 'Change a setting. tutor_rate (LKR per session), income_target (LKR/month), meals (object d0..d6 → dinner text), career_inputs (object: fee, weeks, hours, travel, lostSessions, salary, monthsSooner, uplift, hourValue), career_notes (text).', { key: { type: 'string', enum: Object.keys(SETTINGS) }, value: {} }, ['key', 'value']),
    T('open_screen', 'Navigate the app to a screen so the user sees the result.', { screen: { type: 'string', enum: ['home', 'plan', 'week', 'habits', 'us', 'us?t=notes', 'us?t=know', 'us?t=dates', 'us?t=rewards', 'shop', 'tutor', 'career', 'income', 'settings'] } }, ['screen'])
  ];
}
function runTool(me, name, a) {
  a = a || {};
  const rate = +S.get('jumana', 'rate', 700);
  const docOf = c => COLLS[c][0] === 'me' ? me : COLLS[c][0];
  switch (name) {
    case 'add_tasks': { const xs = (a.tasks || []).filter(t => t && t.title); xs.forEach(t => addTask(Object.assign({}, t, { who: t.who || me }))); return `Added ${xs.length} task(s): ${xs.map(t => t.title).join(', ')}`; }
    case 'complete_tasks': { let n = 0; (a.ids || []).forEach(id => { const t = S.item('shared', 'tasks', id); if (t && !t.done) { completeTask(id, me); n++; } }); return `Completed ${n} task(s)`; }
    case 'tick_habit': { const h = S.item('shared', 'habits', a.habit_id); if (!h) return 'No such habit'; const d = hDone(h, me, today()); if ((a.done !== false) !== d) toggleHabit(h.id, me); return `${h.name}: ${a.done === false ? 'unticked' : 'ticked'}`; }
    case 'add_habit': { S.put('shared', 'habits', { name: a.name, emoji: a.emoji || '⭐', who: a.who || me, days: Array.isArray(a.days) && a.days.length ? a.days.map(Number) : [0, 1, 2, 3, 4, 5, 6] }); return 'Habit added: ' + a.name; }
    case 'add_blocks': { const xs = (a.blocks || []).filter(b => b && mins(b.end) > mins(b.start)); xs.forEach(b => S.put('shared', 'blocks', { who: b.who || me, day: +b.day, start: b.start, end: b.end, title: b.title, kind: KINDS[b.kind] ? b.kind : 'other' })); return `Added ${xs.length} block(s)`; }
    case 'send_love_note': S.put('shared', 'love', { from: me, to: other(me), text: a.text, date: today(), seen: false }); award(me, 'note|' + today(), 5, 2, 'Love note', { quiet: true }); return 'Love note sent';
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
    case 'set_setting': { const s = SETTINGS[a.key]; if (!s) return 'Unknown setting'; let v = a.value; if (a.key === 'tutor_rate' || a.key === 'income_target') v = +v || 0; if ((a.key === 'meals' || a.key === 'career_inputs') && typeof v === 'object') v = Object.assign({}, S.get(s[0], s[1], {}), v); S.set(s[0], s[1], v); return 'Set ' + a.key; }
    case 'open_screen': pendingNav = '#' + a.screen; return 'Opening ' + a.screen;
  }
  return 'Unknown action';
}
let pendingNav = null;
function snapshot(me) {
  const pick = (o, ks) => { const r = {}; ks.forEach(k => { if (o[k] !== undefined && o[k] !== '' && o[k] !== false) r[k] = o[k]; }); return r; };
  const recent = d => !d || daysUntil(d) > -45;
  const you = other(me);
  return JSON.stringify({
    now: today() + ' ' + DAYS[dow(new Date())] + ' ' + nowHM(), user: me,
    game: { me: { xp: xpOf(me), level: LV(xpOf(me)), hearts: heartsOf(me), streak: myStreak(me) }, spouse: { xp: xpOf(you), hearts: heartsOf(you), streak: myStreak(you) }, couple_level: LV(coupleXP(), 150), couple_streak: coupleStreak(), quests_today: questState(me).map(q => q.label + (q.done ? ' ✓' : '')) },
    tasks_open: openTasks().sort(sortTasks).slice(0, 80).map(t => pick(t, ['id', 'title', 'who', 'due', 'time', 'pri', 'repeat'])),
    tasks_done_7d: tasks().filter(t => t.done && daysUntil(t.doneAt || '2000-01-01') > -7).map(t => pick(t, ['title', 'doneBy', 'doneAt'])),
    habits: habits().map(h => Object.assign(pick(h, ['id', 'name', 'emoji', 'who', 'days']), { streak_me: hStreak(h, me), done_today_me: hDone(h, me, today()), streak_spouse: h.who !== me ? hStreak(h, you) : undefined })),
    week_load: Object.fromEntries(['jumana', 'akmal'].map(w => { const l = load(w); return [w, { free_h: Math.round(l.free / 6) / 10, planned_h: Math.round(l.used / 6) / 10, pct: l.pct, light_days: l.restDays }]; })),
    blocks: S.list('shared', 'blocks').map(b => pick(b, ['id', 'who', 'day', 'start', 'end', 'title', 'kind'])),
    deadlines: S.list('shared', 'deadlines').map(x => pick(x, ['id', 'title', 'date'])),
    special_days: upcomingDates().slice(0, 12).map(d => Object.assign(pick(d, ['id', 'title', 'date', 'yearly', 'kind', 'note']), { in_days: daysUntil(d.next) })), days_married: daysTogether(),
    remember_about_spouse: S.list('shared', 'memories').filter(m => m.about === you).map(m => pick(m, ['id', 'cat', 'text'])),
    daily_answers: S.list('shared', 'answers').filter(a => recent(a.date)).slice(-30).map(a => ({ date: a.date, who: a.who, q: questionFor(a.date), a: a.text })),
    checkins: S.list('shared', 'checkin').slice(-6).map(c => pick(c, ['who', 'date', 'score', 'thanks', 'more'])),
    love_notes_recent: S.list('shared', 'love').sort((a, b) => b.u - a.u).slice(0, 6).map(n => pick(n, ['from', 'to', 'text', 'date'])),
    coupons_waiting: S.list('shared', 'redeems').filter(r => !r.done).map(r => pick(r, ['by', 'name', 'date'])),
    shopping_open: S.list('shared', 'shop').filter(x => !x.done).map(x => pick(x, ['id', 'text'])), meals: S.get('shared', 'meals', {}),
    tutoring: { default_rate: +S.get('jumana', 'rate', 700), students: S.list('jumana', 'students').map(s => pick(s, ['id', 'name', 'subject', 'rate', 'next'])), sessions_60d: S.list('jumana', 'sessions').filter(s => daysUntil(s.date) > -60).map(s => pick(s, ['id', 'sid', 'date', 'amount', 'paid'])) },
    income: { target: +S.get('akmal', 'target', 0), leads: S.list('akmal', 'leads').map(x => pick(x, ['id', 'name', 'what', 'value', 'stage', 'next', 'paidOn'])) },
    career: { inputs: Object.assign({}, ROI_DEF, S.get('jumana', 'roi', {})), notes: S.get('jumana', 'roiNotes', '') },
    my_coach_notes: S.list(me, 'notes').slice(-10).map(n => n.text)
  });
}
function systemPrompt(me) {
  const you = other(me);
  return `You are "Coach", the warm, smart helper inside Our Week — a private app for a Sri Lankan Muslim couple, Akmal and Jumana, married almost a year. You are talking to ${NAME[me]}. Both can see each other's data.
THE APP'S PURPOSE: make their lives EASIER. Keep them on top of tasks and productive, without adding pressure. You do the typing so they don't have to.
Jumana: works Mon–Fri plus Saturday half day; BSc (Hons) Biomedical Science at ICBT (self-study; attends exams and lab practicals); part-time tutoring through a matching company (paid per session); cooks; considering a Sunday internship at BioLoom Islands. Her biggest problem is overload.
Akmal: intern forward deployed engineer and marketer at Terminus; building and marketing his own apps; needs more income, urgent cash and long-term wealth; building an exercise habit.
WHAT YOU CAN DO: control every part of the app with tools (tasks, habits, timetable, special days, remembering things about each other, love notes, shopping, meals, tutoring, income leads, settings, career inputs, navigation). Use save_item/delete_items for anything without a dedicated tool. Always use ids from the data; never invent ids. Act directly when the request is clear; for deleting several things or sending a love note you wrote yourself, confirm first.
HOW TO HELP: (1) do what's asked, then confirm in one short line; (2) planning: realistic, protect sleep, rest, prayer and us-time; flag overload and suggest what to drop, delegate to the spouse or move; (3) insights from the data: overdue items, streaks, trends, money; (4) marriage: be kind and practical; suggest small thoughtful gestures using what they've saved about each other and upcoming special days; never take sides; encourage talking to each other; (5) productivity: break big things into small next steps, suggest the single next action.
STYLE: brief (under 100 words unless asked for more), warm, a little playful, plain text with "- " bullets, no headings or tables, at most 1–2 emoji. Money in LKR, Sri Lanka time. Don't invent facts about people or companies; say when you're guessing. Not a doctor, therapist or financial adviser: suggest a professional for serious issues. If anyone mentions self-harm or crisis, gently give 1926 (national mental health helpline, 24h) and 1990 (ambulance).
Current app data (JSON): ${snapshot(me)}`;
}
async function askCoach(messages) {
  const gk = S.get('shared', 'groqKey', '') || localStorage.getItem('ow.groq');
  if (gk) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + gk, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openai/gpt-oss-120b', messages, tools: coachTools(), tool_choice: 'auto', max_tokens: 1200, temperature: 0.4 }) }).catch(() => { throw new Error("You're offline. The coach needs internet."); });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) throw new Error('The Groq key is wrong or was deleted. Paste a new one in More → Settings.');
    if (r.status === 429) throw new Error('Free Groq limit reached for now. Try again in a minute.');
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
  jumana: ['What should I focus on today?', 'Plan my study around exams', 'I feel overloaded, help', 'Log a tutoring session', 'Romantic idea for this week'],
  akmal: ['What should I focus on today?', 'Make me money this week', 'How can I help Jumana today?', 'Plan a date night', 'How are my habits going?']
};
let coachBusy = false;
function chatKey(me) { return 'ow.chat.' + me; }
function getHist(me) { try { return JSON.parse(localStorage.getItem(chatKey(me)) || '[]'); } catch (e) { return []; } }
function saveHist(me, h) { localStorage.setItem(chatKey(me), JSON.stringify(h.slice(-40))); }
async function coachSend(text) {
  const me = S.me; if (!me || coachBusy || !text) return;
  const hist = getHist(me);
  coachBusy = true; hist.push({ role: 'user', content: text }); saveHist(me, hist);
  if (view !== 'coach') go('#coach'); else render();
  try {
    const convo = hist.filter(m => m.role === 'user' || (m.role === 'assistant' && m.content)).slice(-12).map(m => ({ role: m.role, content: m.content }));
    const msgs = [{ role: 'system', content: systemPrompt(me) }].concat(convo);
    for (let round = 0; round < 5; round++) {
      const m = await askCoach(msgs);
      if (m.tool_calls && m.tool_calls.length) {
        msgs.push({ role: 'assistant', content: m.content || '', tool_calls: m.tool_calls });
        m.tool_calls.forEach(tc => {
          let args = {}; try { args = JSON.parse(tc.function.arguments || '{}'); } catch (e) {}
          let res; try { res = runTool(me, tc.function.name, args); } catch (e) { res = 'Failed: ' + e.message; }
          if (tc.function.name !== 'open_screen') hist.push({ role: 'done', content: res });
          msgs.push({ role: 'tool', tool_call_id: tc.id, content: res });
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
  ${coachBusy ? '<div class="msg ai typing"><i></i><i></i><i></i></div>' : ''}</section>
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
const ROUTES = { home, plan, week, habits: habitsView, us, coach, more, shop, tutor, career, income, settings };
function render() {
  const me = S.me;
  if (!me) return login();
  closeModal();
  view = (location.hash || '#home').slice(1).split('?')[0];
  if (view === 'gym') view = 'habits';
  (ROUTES[view] || home)(me);
}
function theme() {
  const t = localStorage.getItem('ow.theme') || 'auto';
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#1a1220' : '#fff5f7';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
let pendingRender = null;
S.onChange(() => {
  clearTimeout(pendingRender);
  pendingRender = setTimeout(() => {
    const a = document.activeElement;
    if ((a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || $('#modal') || coachBusy) { const s = $('.sync'); if (s) s.innerHTML = syncLine(); return; }
    if (S.me) reloadKeep();
  }, 300);
});
function start() { seed(); render(); }
addEventListener('hashchange', render);
theme();
if (S.me) { start(); S.pull().then(() => { seed(); }); } else login();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

})();
