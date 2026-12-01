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


