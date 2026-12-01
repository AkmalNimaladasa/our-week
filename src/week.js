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
