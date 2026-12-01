/* Our Week: app shell. Plain script, hash router, data via window.Store (js/sync.js). */
(() => {
'use strict';
const S = window.Store;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lkr = n => 'LKR ' + Math.round(+n || 0).toLocaleString('en-LK');
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const NAME = { akmal: 'Akmal', jumana: 'Jumana' };
const iso = d => d.toLocaleDateString('en-CA');
const today = () => iso(new Date());
const dow = d => (d.getDay() + 6) % 7; // Mon=0
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysUntil = s => Math.round((parseD(s) - parseD(today())) / 864e5);
const mins = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const hrs = m => (Math.round(m / 6) / 10) + 'h';
const month = () => today().slice(0, 7);
const other = me => me === 'akmal' ? 'jumana' : 'akmal';
const KINDS = { work: 'Work', study: 'Study', tutor: 'Tutoring', cook: 'Cooking', exercise: 'Exercise', side: 'Side income', intern: 'Internship', rest: 'Rest / family', other: 'Other' };

let view = '';
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function go(h) { location.hash = h; }
function reload() { render(); }

// ---------- first-run seed (only real defaults she/you can edit; nothing invented) ----------
function seed() {
  if (S.get('shared', 'seeded', false)) return;
  for (let d = 0; d < 5; d++) S.put('shared', 'blocks', { who: 'jumana', day: d, start: '08:30', end: '17:30', title: 'Work', kind: 'work' });
  S.put('shared', 'blocks', { who: 'jumana', day: 5, start: '08:30', end: '13:00', title: 'Work (half day)', kind: 'work' });
  for (let d = 0; d < 5; d++) S.put('shared', 'blocks', { who: 'akmal', day: d, start: '09:00', end: '18:00', title: 'Terminus', kind: 'work' });
  for (let d = 0; d < 7; d++) S.put('shared', 'blocks', { who: 'akmal', day: d, start: '06:30', end: '06:45', title: '10-min workout', kind: 'exercise' });
  S.set('shared', 'seeded', true);
}

// ---------- layout ----------
function nav(me) {
  const tabs = me === 'jumana'
    ? [['home', 'Today'], ['coach', 'Coach'], ['week', 'Week'], ['tutor', 'Tutor'], ['career', 'Career'], ['shop', 'Shop']]
    : [['home', 'Today'], ['coach', 'Coach'], ['week', 'Week'], ['income', 'Income'], ['gym', 'Exercise'], ['shop', 'Shop']];
  return '<nav class="tabs">' + tabs.map(([h, l]) => `<a href="#${h}" class="${view === h ? 'on' : ''}">${l}</a>`).join('') + '</nav>';
}
function syncLine() {
  if (S.error) return `<span class="warn">${esc(S.error)}</span>`;
  if (S.pending) return 'Saving…';
  return S.syncedAt ? 'Synced ' + new Date(S.syncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
}
function frame(title, body, me) {
  const fresh = document.createElement('div'); fresh.id = 'app';
  fresh.innerHTML = `<header class="top"><h1>${esc(title)}</h1><div class="sync">${syncLine()} <a href="#settings" class="gear" aria-label="Settings">Settings</a></div></header><main>${body}</main>${nav(me)}`;
  $('#app').replaceWith(fresh); window.scrollTo(0, 0);
  return fresh;
}
function on(root, ev, sel, fn) { root.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); }); }
function formData(f) { const o = {}; new FormData(f).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; }

// ---------- login ----------
function login() {
  const el = document.createElement('div'); el.id = 'app';
  el.innerHTML = `<main class="login"><h1>Our Week</h1><p class="muted">Private planner for Akmal and Jumana.</p>
  <form id="lf" class="stack"><label>Email<input name="email" type="email" autocomplete="username" required></label>
  <label>Password<input name="pw" type="password" autocomplete="current-password" required></label>
  <button class="btn">Log in</button></form>
  <details id="first"><summary>First time? Sign up</summary>
  <form id="sf" class="stack"><label>Email<input name="email" type="email" autocomplete="username" required></label>
  <label>Choose a password (8+ characters)<input name="pw" type="password" autocomplete="new-password" minlength="8" required></label><button class="btn">Sign up</button></form></details>
  <p id="msg" class="warn"></p></main>`;
  $('#app').replaceWith(el);
  const msg = t => { $('#msg').textContent = t; };
  $('#lf').onsubmit = async e => { e.preventDefault(); const f = formData(e.target); msg(''); try { await S.logIn(f.email, f.pw); start(); } catch (er) { msg(er.message); } };
  $('#sf').onsubmit = async e => { e.preventDefault(); const f = formData(e.target); msg(''); try { await S.signUp(f.email, f.pw); start(); } catch (er) { msg(er.message); } };
}

// ---------- shared helpers for plans ----------
function blocksFor(who, day) { return S.list('shared', 'blocks').filter(b => b.who === who && +b.day === day).sort((a, b) => mins(a.start) - mins(b.start)); }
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

// ---------- TODAY ----------
function home(me) {
  const d = dow(new Date()), you = other(me);
  const todos = S.list(me, 'todos').filter(t => !t.done).sort((a, b) => (b.star ? 1 : 0) - (a.star ? 1 : 0) || (a.due || '9') .localeCompare(b.due || '9'));
  const dl = S.list('shared', 'deadlines').filter(x => daysUntil(x.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const row = b => `<li><span class="t">${esc(b.start)}–${esc(b.end)}</span> ${esc(b.title)} <span class="tag">${KINDS[b.kind] || ''}</span></li>`;
  let extra = '';
  if (me === 'jumana') {
    const m = S.list('jumana', 'sessions').filter(s => s.date.startsWith(month()));
    extra = `<section><h2>Tutoring this month</h2><p class="big">${lkr(m.reduce((a, s) => a + (+s.amount || 0), 0))}</p><p class="muted">${m.length} session${m.length === 1 ? '' : 's'} · <a href="#tutor">Log a session</a></p></section>`;
  } else {
    const paid = S.list('akmal', 'leads').filter(x => x.stage === 'paid' && (x.paidOn || '').startsWith(month())).reduce((a, x) => a + (+x.value || 0), 0);
    const target = +S.get('akmal', 'target', 0);
    const st = streak();
    extra = `<section><h2>Money this month</h2><p class="big">${lkr(paid)}${target ? ' <span class="muted small">of ' + lkr(target) + '</span>' : ''}</p><p class="muted"><a href="#income">Pipeline</a></p></section>
    <section><h2>Exercise</h2><p>${st} day streak · ${S.item('akmal', 'gymlog', today()) ? 'Done today' : '<button class="btn sm" data-gym>Done today\'s 10 minutes</button>'}</p></section>`;
  }
  const el = frame('Today, ' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }), `
  <section><h2>Top 3</h2>
  <ul class="list">${todos.slice(0, 3).map(t => `<li><label class="chk"><input type="checkbox" data-done="${t.id}"> ${esc(t.text)}</label>${t.due ? `<span class="tag">${esc(t.due)}</span>` : ''}</li>`).join('') || '<li class="muted">Nothing yet. Add the 3 things that matter today.</li>'}</ul>
  ${todos.length > 3 ? `<p class="muted small">${todos.length - 3} more on the list. Leave them for later.</p>` : ''}
  <form id="tf" class="inline"><input name="text" placeholder="Add a task" required><input name="due" type="date" aria-label="Due"><button class="btn sm">Add</button></form></section>
  ${extra}
  <section><h2>My day</h2><ul class="list">${blocksFor(me, d).map(row).join('') || '<li class="muted">Nothing planned.</li>'}</ul></section>
  ${dl.length ? `<section><h2>Coming up</h2><ul class="list">${dl.map(x => `<li>${esc(x.title)} <span class="tag ${daysUntil(x.date) <= 7 ? 'hot' : ''}">${daysUntil(x.date) === 0 ? 'today' : daysUntil(x.date) + ' days'}</span></li>`).join('')}</ul></section>` : ''}
  <section><h2>${NAME[you]} today</h2><ul class="list">${blocksFor(you, d).map(row).join('') || '<li class="muted">Nothing planned.</li>'}</ul></section>`, me);
  $('#tf', el).onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put(me, 'todos', { text: f.text, due: f.due, done: false }); reload(); };
  on(el, 'change', '[data-done]', (e, t) => { const it = S.item(me, 'todos', t.dataset.done); S.put(me, 'todos', Object.assign(it, { done: true })); toast('Done'); setTimeout(reload, 300); });
  on(el, 'click', '[data-gym]', () => { S.put('akmal', 'gymlog', { id: today(), at: Date.now() }); toast('Logged. Keep the streak going.'); reload(); });
}

// ---------- WEEK ----------
function week(me) {
  const who = S.get(me, 'weekWho', me);
  const l = load(who);
  const dl = S.list('shared', 'deadlines').sort((a, b) => a.date.localeCompare(b.date));
  const el = frame('Week plan', `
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
  on(el, 'click', '[data-who]', (e, t) => { S.set(me, 'weekWho', t.dataset.who); reload(); });
  on(el, 'click', '[data-del]', (e, t) => { S.del('shared', 'blocks', t.dataset.del); reload(); });
  on(el, 'click', '[data-dl]', (e, t) => { S.del('shared', 'deadlines', t.dataset.dl); reload(); });
  $('#bf', el).onsubmit = e => {
    e.preventDefault(); const f = formData(e.target);
    if (mins(f.end) <= mins(f.start)) return toast('End time must be after start');
    const days = f.every ? [0, 1, 2, 3, 4] : [+f.day];
    days.forEach(d => S.put('shared', 'blocks', { who, day: d, start: f.start, end: f.end, title: f.title, kind: f.kind }));
    const after = load(who); if (after.pct > 90) toast('Careful: that week is now overloaded'); reload();
  };
  $('#df', el).onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put('shared', 'deadlines', f); reload(); };
  $('#af', el).onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.set(who, 'awake', { from: f.from, to: f.to }); reload(); };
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
    const d = prompt('Session date (YYYY-MM-DD)', today()); if (!d || !/^\d{4}-\d\d-\d\d$/.test(d)) return;
    S.put('jumana', 'sessions', { sid: s.id, date: d, amount: +(s.rate || rate), paid: false });
    const nx = prompt('Where did you stop? (optional)', s.next || ''); if (nx !== null) S.put('jumana', 'students', Object.assign(s, { next: nx }));
    toast('Logged ' + lkr(s.rate || rate)); reload();
  });
  on(el, 'click', '[data-edit]', (e, t) => { const s = S.item('jumana', 'students', t.dataset.edit), f = $('#sf', el); ['id', 'name', 'subject', 'rate', 'next'].forEach(k => { f.elements[k].value = s[k] || ''; }); f.scrollIntoView({ behavior: 'smooth' }); });
  on(el, 'change', '[data-paid]', (e, t) => { const s = S.item('jumana', 'sessions', t.dataset.paid); S.put('jumana', 'sessions', Object.assign(s, { paid: t.checked })); reload(); });
  on(el, 'click', '[data-rm]', (e, t) => { if (confirm('Delete this session?')) { S.del('jumana', 'sessions', t.dataset.rm); reload(); } });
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

// ---------- EXERCISE (Akmal) ----------
function streak() {
  let n = 0; const d = new Date();
  if (!S.item('akmal', 'gymlog', iso(d))) d.setDate(d.getDate() - 1); // today not done yet doesn't break the streak
  while (S.item('akmal', 'gymlog', iso(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function gym(me) {
  const done = !!S.item('akmal', 'gymlog', today());
  const cells = []; const d = new Date(); d.setDate(d.getDate() - 27);
  for (let i = 0; i < 28; i++) { cells.push(`<i class="${S.item('akmal', 'gymlog', iso(d)) ? 'on' : ''}" title="${iso(d)}"></i>`); d.setDate(d.getDate() + 1); }
  const count = S.list('akmal', 'gymlog').length;
  const el = frame('Exercise', `
  <section><p class="big">${streak()} day streak</p><p class="muted">${count} workouts logged in total</p>
  ${done ? '<p><b>Done today.</b> <button class="btn sm ghost" data-undo>Undo</button></p>' : '<button class="btn" data-done>I did today\'s 10 minutes</button>'}</section>
  <section><h2>Last 4 weeks</h2><div class="cal">${cells.join('')}</div></section>
  <section><h2>Today's 10 minutes (no equipment)</h2><ol class="list num"><li>Jumping jacks, 1 min</li><li>Squats, 1 min</li><li>Push-ups (knees are fine), 1 min</li><li>Lunges, 1 min</li><li>Plank, 45 s</li><li>Rest 15 s, then repeat once</li></ol>
  <p class="muted small">The rule that builds the habit: same time every day (06:30 is in your week plan), and never miss twice in a row. Add a round when 10 minutes feels easy.</p></section>`, me);
  on(el, 'click', '[data-done]', () => { S.put('akmal', 'gymlog', { id: today(), at: Date.now() }); toast('Logged'); reload(); });
  on(el, 'click', '[data-undo]', () => { S.del('akmal', 'gymlog', today()); reload(); });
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


// ---------- COACH (AI chat that can read and change the app) ----------
const COACH_TOOLS = [
  ['add_task', 'Add a to-do for the current user.', { text: 's', due: 'date?' }],
  ['complete_task', 'Mark a to-do done by id.', { id: 's' }],
  ['add_block', 'Add a time block to someone\'s weekly plan. day: 0=Mon..6=Sun. Set weekdays=true to add Mon-Fri.', { who: 'akmal|jumana', day: 'n', start: 'HH:MM', end: 'HH:MM', title: 's', kind: Object.keys(KINDS).join('|'), weekdays: 'b?' }],
  ['remove_block', 'Remove a weekly plan block by id.', { id: 's' }],
  ['add_deadline', 'Add an exam, practical or deadline.', { title: 's', date: 'date' }],
  ['add_student', 'Add or update a tutoring student (pass id to update).', { id: 's?', name: 's', subject: 's?', rate: 'n?', next: 's?' }],
  ['log_session', 'Log a tutoring session for a student (by student id). amount defaults to the student rate or default rate.', { student_id: 's', date: 'date', amount: 'n?' }],
  ['mark_session_paid', 'Mark tutoring sessions as paid/unpaid.', { ids: 'a', paid: 'b' }],
  ['set_tutor_rate', 'Change the default tutoring rate per session (LKR).', { rate: 'n' }],
  ['add_shopping', 'Add items to the shared shopping list.', { items: 'a' }],
  ['set_meal', 'Set the dinner plan for a day. day: 0=Mon..6=Sun.', { day: 'n', meal: 's' }],
  ['add_lead', 'Add an income lead for Akmal.', { name: 's', what: 's?', value: 'n?', next: 'date?' }],
  ['update_lead', 'Update an income lead. stage: lead|quoted|won|paid|lost.', { id: 's', stage: 's?', value: 'n?', next: 'date?' }],
  ['set_income_target', 'Set Akmal\'s monthly income target (LKR).', { amount: 'n' }],
  ['log_workout', 'Log Akmal\'s workout for a date (default today).', { date: 'date?' }],
  ['set_career_inputs', 'Update the career ROI inputs (fee, weeks, hours, travel, lostSessions, salary, monthsSooner, uplift, hourValue).', { values: 'o' }],
  ['add_note', 'Save a coach note / insight for the user to see later on the Coach tab.', { text: 's' }]
];
function toolSchema() {
  const ty = v => v.startsWith('n') ? { type: 'number' } : v.startsWith('b') ? { type: 'boolean' } : v.startsWith('a') ? { type: 'array', items: { type: 'string' } } : v.startsWith('o') ? { type: 'object' } : v.startsWith('date') ? { type: 'string', description: 'YYYY-MM-DD' } : v.includes('|') ? { type: 'string', enum: v.replace('?', '').split('|') } : { type: 'string' };
  return COACH_TOOLS.map(([name, description, p]) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, ty(v)])), required: Object.entries(p).filter(([, v]) => !v.endsWith('?')).map(([k]) => k) } } }));
}
function runTool(me, name, a) {
  const rate = +S.get('jumana', 'rate', 700);
  switch (name) {
    case 'add_task': S.put(me, 'todos', { text: a.text, due: a.due || '', done: false }); return 'Added task: ' + a.text;
    case 'complete_task': { const t = S.item(me, 'todos', a.id); if (!t) return 'No such task'; S.put(me, 'todos', Object.assign(t, { done: true })); return 'Done: ' + t.text; }
    case 'add_block': { if (mins(a.end) <= mins(a.start)) return 'End must be after start'; const ds = a.weekdays ? [0, 1, 2, 3, 4] : [+a.day]; ds.forEach(d => S.put('shared', 'blocks', { who: a.who, day: d, start: a.start, end: a.end, title: a.title, kind: KINDS[a.kind] ? a.kind : 'other' })); return `Added "${a.title}" to ${NAME[a.who]}'s ${ds.map(d => DAYS[d]).join(', ')} ${a.start}–${a.end}`; }
    case 'remove_block': { const b = S.item('shared', 'blocks', a.id); if (!b) return 'No such block'; S.del('shared', 'blocks', a.id); return `Removed "${b.title}" (${DAYS[b.day]})`; }
    case 'add_deadline': S.put('shared', 'deadlines', { title: a.title, date: a.date }); return `Added ${a.title} on ${a.date}`;
    case 'add_student': { const s = S.put('jumana', 'students', Object.assign({}, a.id ? S.item('jumana', 'students', a.id) : {}, a, { rate: a.rate || '' })); return 'Saved student ' + s.name; }
    case 'log_session': { const s = S.item('jumana', 'students', a.student_id); if (!s) return 'No such student'; const amt = +a.amount || +s.rate || rate; S.put('jumana', 'sessions', { sid: s.id, date: a.date || today(), amount: amt, paid: false }); return `Logged ${s.name} on ${a.date} (${lkr(amt)})`; }
    case 'mark_session_paid': { let n = 0; (a.ids || []).forEach(id => { const x = S.item('jumana', 'sessions', id); if (x) { S.put('jumana', 'sessions', Object.assign(x, { paid: !!a.paid })); n++; } }); return `Marked ${n} session(s) ${a.paid ? 'paid' : 'unpaid'}`; }
    case 'set_tutor_rate': if (!(+a.rate > 0)) return 'Invalid rate'; S.set('jumana', 'rate', +a.rate); return 'Default rate now ' + lkr(a.rate);
    case 'add_shopping': (a.items || []).forEach(t => S.put('shared', 'shop', { text: t, by: me, done: false })); return 'Added to shopping: ' + (a.items || []).join(', ');
    case 'set_meal': { const m = Object.assign({}, S.get('shared', 'meals', {})); m['d' + a.day] = a.meal; S.set('shared', 'meals', m); return `${DAYS[a.day]} dinner: ${a.meal}`; }
    case 'add_lead': S.put('akmal', 'leads', { name: a.name, what: a.what || '', value: +a.value || 0, next: a.next || '', stage: 'lead' }); return 'Added lead ' + a.name;
    case 'update_lead': { const x = S.item('akmal', 'leads', a.id); if (!x) return 'No such lead'; if (a.stage) x.stage = a.stage; if (a.value != null) x.value = +a.value; if (a.next) x.next = a.next; if (x.stage === 'paid' && !x.paidOn) x.paidOn = today(); S.put('akmal', 'leads', x); return `Updated ${x.name} (${x.stage})`; }
    case 'set_income_target': S.set('akmal', 'target', +a.amount || 0); return 'Target ' + lkr(a.amount);
    case 'log_workout': S.put('akmal', 'gymlog', { id: a.date || today(), at: Date.now() }); return 'Workout logged ' + (a.date || today());
    case 'set_career_inputs': { const v = Object.assign({}, S.get('jumana', 'roi', {})); Object.keys(ROI_DEF).forEach(k => { if (a.values && a.values[k] != null) v[k] = +a.values[k]; }); S.set('jumana', 'roi', v); return 'Career inputs updated'; }
    case 'add_note': S.put(me, 'notes', { text: a.text, at: today() }); return 'Saved note';
  }
  return 'Unknown action';
}
function snapshot(me) {
  const pick = (o, ks) => Object.fromEntries(ks.filter(k => o[k] !== undefined && o[k] !== '').map(k => [k, o[k]]));
  const d = {
    today: today() + ' (' + DAYS[dow(new Date())] + ')', user: NAME[me],
    week_hours: Object.fromEntries(['jumana', 'akmal'].map(w => { const l = load(w); return [w, { free_hours: Math.round(l.free / 6) / 10, planned_hours: Math.round(l.used / 6) / 10, left_hours: Math.round(l.left / 6) / 10, pct_used: l.pct, light_days: l.restDays }]; })),
    blocks: S.list('shared', 'blocks').map(b => pick(b, ['id', 'who', 'day', 'start', 'end', 'title', 'kind'])),
    deadlines: S.list('shared', 'deadlines').map(x => pick(x, ['id', 'title', 'date'])),
    my_open_tasks: S.list(me, 'todos').filter(t => !t.done).map(t => pick(t, ['id', 'text', 'due'])),
    shopping_open: S.list('shared', 'shop').filter(x => !x.done).map(x => x.text),
    meals: S.get('shared', 'meals', {}),
    tutoring: { default_rate: +S.get('jumana', 'rate', 700), students: S.list('jumana', 'students').map(s => pick(s, ['id', 'name', 'subject', 'rate', 'next'])),
      sessions_last_90d: S.list('jumana', 'sessions').filter(s => daysUntil(s.date) > -90).map(s => pick(s, ['id', 'sid', 'date', 'amount', 'paid'])) },
    income: { target: +S.get('akmal', 'target', 0), leads: S.list('akmal', 'leads').map(x => pick(x, ['id', 'name', 'what', 'value', 'stage', 'next', 'paidOn'])) },
    exercise: { streak: streak(), last_30d: S.list('akmal', 'gymlog').map(x => x.id).filter(x => daysUntil(x) > -30).sort() },
    career: { inputs: Object.assign({}, ROI_DEF, S.get('jumana', 'roi', {})), scores: S.get('jumana', 'roiScores', {}), notes: S.get('jumana', 'roiNotes', '') }
  };
  return JSON.stringify(d);
}
function systemPrompt(me) {
  return `You are the coach inside "Our Week", a private planner for a Sri Lankan couple, Akmal and Jumana. You are talking to ${NAME[me]}.
Jumana: works Mon–Fri and Saturday half day; studies BSc (Hons) Biomedical Science at ICBT (self-study, only attends exams and lab practicals); tutors students part-time through a matching company (paid per session); cooks; is weighing a Sunday internship at BioLoom Islands (Molecular Diagnostics pathway, 3 months of Sundays, fee unknown). Her biggest problem is overload.
Akmal: intern forward deployed engineer and marketer at Terminus; building and marketing his own apps; wants more income streams, urgent cash and long-term wealth; building a daily exercise habit.
Your jobs: (1) change things in the app with the tools when asked (use ids from the data; never invent ids); (2) track and give insights from the data (numbers, trends, what's overdue); (3) coach: short, warm, practical, one or two concrete next steps; (4) recommend: protect rest and sleep, flag overload, suggest what to drop or move, suggest ways to earn with Akmal's existing skills.
Rules: Money is LKR. Times are Sri Lanka time. Be brief (under 120 words unless asked for detail). Use plain text with short lines or "- " bullets, no markdown headings or tables. Don't make up facts about people, salaries or companies; say when you're guessing. Not a doctor or financial adviser: for health or serious money decisions, suggest a professional. If someone sounds in crisis or mentions self-harm, tell them to call 1926 (Sri Lanka national mental health helpline, 24h) or 1990 for an ambulance, and be kind.
Current app data (JSON): ${snapshot(me)}`;
}
async function askCoach(messages) {
  const gk = localStorage.getItem('ow.groq');
  if (gk) { // free Groq key saved on this device: call Groq directly, no server in between
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + gk, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openai/gpt-oss-120b', messages, tools: toolSchema(), tool_choice: 'auto', max_tokens: 900, temperature: 0.4 }) }).catch(() => { throw new Error("You're offline. The coach needs internet."); });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) throw new Error('The Groq key is wrong or was deleted. Paste a new one in Settings.');
    if (r.status === 429) throw new Error('Free Groq limit reached for now. Try again in a minute.');
    if (!r.ok || !j.choices) throw new Error((j.error && j.error.message) || 'The coach is unavailable. Try again.');
    const m = j.choices[0].message || {};
    return { role: 'assistant', content: m.content || '', tool_calls: m.tool_calls && m.tool_calls.length ? m.tool_calls : undefined };
  }
  const r = await fetch(S.fnUrl + 'ourweek-coach', { method: 'POST', headers: { apikey: S.key, Authorization: 'Bearer ' + await S.token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, tools: toolSchema() }) }).catch(() => { throw new Error("You're offline. The coach needs internet."); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'The coach is unavailable. Try again.');
  return j.message;
}
const QUICK = {
  jumana: ['How is my week looking?', 'Plan my study for this week', 'How much have I earned tutoring this month?', 'Should I do the BioLoom internship?'],
  akmal: ['How is my income this month?', 'What should I do today to earn more?', 'How is my exercise habit going?', 'How is Jumana\'s week? How can I help?']
};
let coachBusy = false;
function coach(me) {
  const key = 'ow.chat.' + me;
  let hist = []; try { hist = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) {}
  const notes = S.list(me, 'notes').sort((a, b) => b.u - a.u).slice(0, 5);
  const bubble = m => m.role === 'user' ? `<div class="msg me">${esc(m.content)}</div>` : m.role === 'assistant' && m.content ? `<div class="msg ai">${esc(m.content).replace(/\n/g, '<br>')}</div>` : m.role === 'done' ? `<div class="msg act">✓ ${esc(m.content)}</div>` : '';
  const el = frame('Coach', `
  ${notes.length ? `<section><h2>Saved insights</h2><ul class="list small">${notes.map(n => `<li>${esc(n.text)}<button class="x" data-nd="${n.id}">×</button></li>`).join('')}</ul></section>` : ''}
  <section class="chat" id="chat">${hist.map(bubble).join('') || `<p class="muted">Ask me to change your plan, log things, or coach you. For example: "Log a session with Nimal yesterday", "Add rice and eggs to shopping", "Move my study to 8pm".</p>`}${coachBusy ? '<div class="msg ai muted">Thinking…</div>' : ''}</section>
  <div class="quick">${QUICK[me].map(q => `<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
  <form id="cf" class="inline chatbar"><input name="m" placeholder="Message the coach" autocomplete="off" required ${coachBusy ? 'disabled' : ''}><button class="btn sm" ${coachBusy ? 'disabled' : ''}>Send</button></form>
  ${hist.length ? '<p class="small"><a href="#coach" data-clear>Clear chat</a></p>' : ''}
  <p class="muted small">${localStorage.getItem('ow.groq') ? 'Free (your Groq key).' : 'Add a free Groq key in <a href="#settings">Settings</a> to make this free.'} It can make mistakes, so check changes in the other tabs.</p><div class="chatpad"></div>`, me);
  const box = $('#chat', el); box.lastElementChild && box.lastElementChild.scrollIntoView({ block: 'end' });
  const save = () => localStorage.setItem(key, JSON.stringify(hist.slice(-40)));
  async function send(text) {
    if (coachBusy || !text) return;
    coachBusy = true; hist.push({ role: 'user', content: text }); save(); render();
    try {
      const convo = hist.filter(m => m.role === 'user' || (m.role === 'assistant' && m.content)).slice(-12).map(m => ({ role: m.role, content: m.content }));
      let msgs = [{ role: 'system', content: systemPrompt(me) }].concat(convo);
      for (let round = 0; round < 4; round++) {
        const m = await askCoach(msgs);
        if (m.tool_calls && m.tool_calls.length) {
          msgs.push({ role: 'assistant', content: m.content || '', tool_calls: m.tool_calls });
          m.tool_calls.forEach(tc => {
            let args = {}; try { args = JSON.parse(tc.function.arguments || '{}'); } catch (e) {}
            let res; try { res = runTool(me, tc.function.name, args); } catch (e) { res = 'Failed: ' + e.message; }
            hist.push({ role: 'done', content: res });
            msgs.push({ role: 'tool', tool_call_id: tc.id, content: res });
          });
          msgs[0] = { role: 'system', content: systemPrompt(me) }; // fresh data after changes
          continue;
        }
        hist.push({ role: 'assistant', content: m.content || 'Done.' });
        break;
      }
    } catch (e) { hist.push({ role: 'assistant', content: e.message }); }
    coachBusy = false; save(); if (view === 'coach') render();
  }
  $('#cf', el).onsubmit = e => { e.preventDefault(); send(formData(e.target).m); };
  on(el, 'click', '[data-q]', (e, t) => send(t.dataset.q));
  on(el, 'click', '[data-clear]', e => { e.preventDefault(); hist = []; save(); render(); });
  on(el, 'click', '[data-nd]', (e, t) => { S.del(me, 'notes', t.dataset.nd); render(); });
  if (!coachBusy) setTimeout(() => { const i = $('#cf input'); if (i && matchMedia('(pointer:fine)').matches) i.focus(); }, 0);
}

// ---------- SETTINGS ----------
function settings(me) {
  const el = frame('Settings', `
  <section><p>Logged in as <b>${NAME[me]}</b> (${esc(S.email)})</p><p class="muted small">${syncLine()}</p>
  <button class="btn ghost" data-sync>Sync now</button> <button class="btn ghost" data-export>Download a backup</button></section>
  <section><h2>Free AI coach key (Groq)</h2>
  <p class="muted small">${localStorage.getItem('ow.groq') ? 'A Groq key is saved on this device. The coach is free.' : 'No key on this device yet. Get a free one at console.groq.com → API Keys, then paste it here. It stays on this phone only.'}</p>
  <form id="gk" class="inline"><input name="k" type="password" autocomplete="off" placeholder="gsk_..." required><button class="btn sm">Save</button></form>
  ${localStorage.getItem('ow.groq') ? '<p class="small"><a href="#settings" data-gkdel>Remove key</a></p>' : ''}</section>
  <section><h2>Theme</h2><div class="seg">${['auto', 'light', 'dark'].map(t => `<button data-theme="${t}" class="${(localStorage.getItem('ow.theme') || 'auto') === t ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></section>
  <section><h2>Other areas</h2><ul class="list">${me === 'akmal' ? '<li><a href="#tutor">Jumana\'s tutoring</a></li><li><a href="#career">Jumana\'s career decision</a></li>' : '<li><a href="#income">Akmal\'s income</a></li><li><a href="#gym">Akmal\'s exercise</a></li>'}</ul></section>
  <section><button class="btn ghost" data-out>Log out</button></section>`, me);
  on(el, 'click', '[data-sync]', async () => { await S.flush(); await S.pull(); reload(); });
  on(el, 'click', '[data-export]', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.exportAll()], { type: 'application/json' })); a.download = 'our-week-backup-' + today() + '.json'; a.click(); });
  on(el, 'click', '[data-theme]', (e, t) => { localStorage.setItem('ow.theme', t.dataset.theme); theme(); reload(); });
  $('#gk', el).onsubmit = async e => {
    e.preventDefault(); const k = formData(e.target).k;
    const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + k } }).catch(() => null);
    if (!r) return toast("You're offline");
    if (!r.ok) return toast('That key did not work');
    localStorage.setItem('ow.groq', k); toast('Saved. The coach is free now.'); reload();
  };
  on(el, 'click', '[data-gkdel]', e => { e.preventDefault(); localStorage.removeItem('ow.groq'); reload(); });
  on(el, 'click', '[data-out]', async () => { await S.logOut(); login(); });
}

// ---------- router ----------
const ROUTES = { home, week, tutor, career, income, gym, shop, settings, coach };
function render() {
  const me = S.me;
  if (!me) return login();
  view = (location.hash || '#home').slice(1).split('?')[0];
  (ROUTES[view] || home)(me);
}
function theme() {
  const t = localStorage.getItem('ow.theme') || 'auto';
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
let pendingRender = null;
S.onChange(() => { // re-render on sync changes, but never while she's typing
  clearTimeout(pendingRender);
  pendingRender = setTimeout(() => { const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { const s = $('.sync'); if (s) s.innerHTML = syncLine() + ' <a href="#settings" class="gear">Settings</a>'; return; } if (S.me) reloadKeep(); }, 250);
});
function start() { seed(); render(); }
addEventListener('hashchange', render);
theme();
if (S.me) { start(); S.pull().then(() => { seed(); }); } else login();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
