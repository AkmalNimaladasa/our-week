// ---------- WEEK ----------
function week(me) {
  const who = param('who') || me;
  const l = load(who);
  const dl = S.list('shared', 'deadlines').sort((a, b) => a.date.localeCompare(b.date));
  const el = frame('Tasks', `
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

