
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
