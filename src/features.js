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
