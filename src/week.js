// ---------- WEEK: one day at a time, both of you side by side ----------
const KIND_STYLE = { work: ['💼', '#3a3270'], study: ['📚', '#2b6cff'], tutor: ['🎓', '#1cb0f6'], cook: ['🍳', '#ff9600'], exercise: ['💪', '#16a37f'], side: ['🚀', '#7c3aed'], intern: ['🧪', '#16a37f'], us: ['💞', '#e0457b'], rest: ['😴', '#5b4fa8'], other: ['📌', '#5b4fa8'] };
function week(me) {
  const d = param('d') != null ? +param('d') : dow(new Date());
  const isToday = d === dow(new Date());
  const day = who => blocksFor(who, d).filter(b => b.who !== 'both');
  const both = S.list('shared', 'blocks').filter(b => b.who === 'both' && +b.day === d).sort((a, b) => mins(a.start) - mins(b.start));
  const block = b => { const [e, c] = KIND_STYLE[b.kind] || KIND_STYLE.other; return `<button class="blk" style="--k:${c}" data-blk="${b.id}"><span class="be">${e}</span><span class="bt"><b>${esc(b.title)}</b><small>${esc(b.start)}–${esc(b.end)}</small></span></button>`; };
  const col = who => `<div class="wcol"><div class="whead">${avatar(who, 26)} <b>${who === me ? 'Me' : NAME[who]}</b></div>${day(who).map(block).join('') || '<div class="free">Free 🌿</div>'}</div>`;
  const dl = S.list('shared', 'deadlines').filter(x => daysUntil(x.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const el = frame('Week', `
  ${seg([['#plan', '✅ Tasks'], ['#week', '🗓️ Week']], '#week')}
  <div class="daypick">${DAYS.map((n, i) => `<a href="#week?d=${i}" class="${i === d ? 'on' : ''} ${i === dow(new Date()) ? 'now' : ''}">${n.slice(0, 1)}<small>${n.slice(1)}</small></a>`).join('')}</div>
  <h2 class="dayname">${isToday ? 'Today' : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][d]}</h2>
  ${both.length ? `<div class="both-row">${both.map(block).join('')}</div>` : ''}
  <div class="wgrid">${col(me)}${col(other(me))}</div>
  <button class="btn wide" data-addblk>+ Add to ${isToday ? 'today' : DAYS[d]}</button>
  ${dl.length ? `<section class="card"><h2>📌 Coming up</h2>${dl.map(x => `<div class="row-between small"><span>${esc(x.title)}</span><span class="tag ${daysUntil(x.date) <= 7 ? 'hot' : ''}">${daysUntil(x.date) === 0 ? 'today' : 'in ' + daysUntil(x.date) + 'd'}</span></div>`).join('')}</section>` : ''}
  <p class="muted small center">Tip: tell ✨ "Jumana studies 7–9pm every weekday" and it fills the week for you.</p>`, me);
  on(el, 'click', '[data-addblk]', () => blockSheet(me, d));
  on(el, 'click', '[data-blk]', (e, b) => blockSheet(me, d, b.dataset.blk));
}
function blockSheet(me, d, id) {
  const b = id ? S.item('shared', 'blocks', id) : { who: me, kind: 'study', start: '19:00', end: '20:00', title: '' };
  let who = b.who, kind = b.kind, rep = 'one';
  const m = modal(`<h2 class="display">${id ? 'Edit' : 'Add'} · ${DAYS[d]}</h2><form id="bk" class="stack">
  <input name="title" value="${esc(b.title)}" placeholder="What? e.g. Study, Gym, Date night" required>
  <div class="chips" data-g="who">${[[me, 'Me'], [other(me), NAME[other(me)]], ['both', 'Both 💞']].map(([w, l]) => `<button type="button" class="chip ${w === who ? 'on' : ''}" data-v="${w}">${l}</button>`).join('')}</div>
  <div class="chips wrap" data-g="kind">${Object.entries(KIND_STYLE).map(([k, [e]]) => `<button type="button" class="chip ${k === kind ? 'on' : ''}" data-v="${k}">${e} ${KINDS[k]}</button>`).join('')}</div>
  <div class="row2"><label>From<input name="start" type="time" value="${b.start}" required></label><label>To<input name="end" type="time" value="${b.end}" required></label></div>
  ${id ? '' : `<div class="chips" data-g="rep">${[['one', 'Just ' + DAYS[d]], ['wk', 'Mon–Fri'], ['all', 'Every day']].map(([k, l]) => `<button type="button" class="chip ${k === 'one' ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>`}
  <button class="btn wide">Save</button>${id ? '<button type="button" class="btn ghost wide" data-rm>Delete</button>' : ''}</form>`, 'form');
  $('[data-close]', m).remove();
  on(m, 'click', '[data-g] .chip', (e, c) => { const g = c.parentNode.dataset.g, v = c.dataset.v; if (g === 'who') who = v; if (g === 'kind') kind = v; if (g === 'rep') rep = v; $$('.chip', c.parentNode).forEach(x => x.classList.toggle('on', x === c)); });
  $('#bk', m).onsubmit = e => {
    e.preventDefault(); const f = formData(e.target);
    if (mins(f.end) <= mins(f.start)) return toast('End must be after start');
    if (id) S.put('shared', 'blocks', Object.assign(b, { who, kind, title: f.title, start: f.start, end: f.end }));
    else (rep === 'wk' ? [0, 1, 2, 3, 4] : rep === 'all' ? [0, 1, 2, 3, 4, 5, 6] : [d]).forEach(x => S.put('shared', 'blocks', { who, kind, title: f.title, start: f.start, end: f.end, day: x }));
    sfx('tick'); closeModal(); reloadKeep();
  };
  const rm = $('[data-rm]', m); if (rm) rm.onclick = () => { S.del('shared', 'blocks', id); closeModal(); reloadKeep(); };
  setTimeout(() => { if (!id) $('#bk input', m).focus(); }, 60);
}
