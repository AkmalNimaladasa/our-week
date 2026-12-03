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
