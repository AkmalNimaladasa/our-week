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
  notes: ['me', 'coach notes/insights for the current user: text'],
  plants: ['shared', 'plants: name, nick, emoji, water (days), feed (days), light, care [tips], log [[date, kind, who]]'],
  accounts: ['money', 'money accounts: name, kind(cash|bank|emergency|education|home|sinking), bal'],
  debts: ['money', 'debts: name, kind(card|personal|leasing|family|study|other|home), bal, start, min, rate'],
  invest: ['money', 'investments: name, type, invested, value']
};
const SETTINGS = { tutor_rate: ['jumana', 'rate'], income_target: ['akmal', 'target'], meals: ['shared', 'meals'] };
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
    T('set_setting', 'Change a setting. tutor_rate (LKR per session), income_target (LKR/month), meals (object d0..d6 → dinner text).', { key: { type: 'string', enum: Object.keys(SETTINGS) }, value: {} }, ['key', 'value']),
    T('log_money', 'Log income or spending. Expense cats: ' + EXP_CATS.map(c => c[0]).join('|') + '. Income cats: ' + INC_CATS.map(c => c[0]).join('|'), { type: { type: 'string', enum: ['expense', 'income'] }, amount: num('LKR'), cat: str(''), note: str(''), date: str('YYYY-MM-DD'), who: { type: 'string', enum: ['akmal', 'jumana'] } }, ['type', 'amount']),
    T('set_budget', 'Set this month\'s budget for categories (LKR). Use key _income for planned income.', { month: str('YYYY-MM, default current'), amounts: { type: 'object', description: 'category → LKR' } }, ['amounts']),
    T('pay_debt', 'Record a payment on a debt (debt snowball).', { debt_id: str(''), amount: num('') }, ['debt_id', 'amount']),
    T('update_balance', 'Set an account balance or investment value.', { kind: { type: 'string', enum: ['account', 'investment'] }, id: str(''), value: num('') }, ['kind', 'id', 'value']),
    T('water_plants', 'Log watering/care for plants.', { ids: arr({ type: 'string' }), kind: { type: 'string', enum: ['water', 'feed', 'prune', 'repot', 'new', 'flower'] } }, ['ids']),
    T('add_need', 'Jumana asks Akmal for something (sends him a notification).', { text: str(''), emoji: str(''), urg: { type: 'string', enum: ['now', 'today', 'week'] } }, ['text']),
    T('open_screen', 'Navigate the app to a screen so the user sees the result.', { screen: { type: 'string', enum: ['home', 'plan', 'week', 'habits', 'us', 'us?t=notes', 'us?t=know', 'us?t=dates', 'us?t=rewards', 'shop', 'tutor', 'career', 'income', 'settings', 'money', 'money?t=month', 'money?t=worth', 'plants', 'feedback'] } }, ['screen'])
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
    case 'set_setting': { const s = SETTINGS[a.key]; if (!s) return 'Unknown setting'; let v = a.value; if (a.key === 'tutor_rate' || a.key === 'income_target') v = +v || 0; if (a.key === 'meals' && typeof v === 'object') v = Object.assign({}, S.get(s[0], s[1], {}), v); S.set(s[0], s[1], v); return 'Set ' + a.key; }
    case 'log_money': { const x = logTx(me, { type: a.type, amt: a.amount, cat: a.cat, note: a.note, date: a.date, who: a.who }); return `Logged ${a.type} ${lkr(x.amt)} (${catOf(a.type, x.cat)[2]})`; }
    case 'set_budget': { const m = a.month || month(); const b = Object.assign({}, budgetOf(m) || {}); Object.entries(a.amounts || {}).forEach(([k, v]) => { b[k] = Math.max(0, +v || 0); }); S.set(M, 'budget|' + m, b); return 'Budget updated for ' + m; }
    case 'pay_debt': return payDebt(me, a.debt_id, a.amount);
    case 'update_balance': { const c = a.kind === 'investment' ? 'invest' : 'accounts'; const x = S.item(M, c, a.id); if (!x) return 'Not found'; if (c === 'invest') S.put(M, c, Object.assign(x, { value: +a.value, upd: today(), hist: (x.hist || []).concat([[today(), +a.value]]).slice(-24) })); else S.put(M, c, Object.assign(x, { bal: +a.value, upd: today() })); return 'Updated ' + x.name; }
    case 'water_plants': { (a.ids || []).forEach(id => careAct(me, id, a.kind || 'water')); return `Logged ${a.kind || 'water'} for ${(a.ids || []).length} plant(s)`; }
    case 'add_need': addNeed(a.text, a.emoji, a.urg); return 'Asked Akmal: ' + a.text;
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
    race_this_week: race(), trophies: (({ akmal, jumana, tie }) => ({ akmal, jumana, tie }))(trophies()),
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
    career_bioloom_answers: S.get('jumana', 'career2', {}),
    money: (() => { const bs = babySteps(); return { baby_step: bs.cur.n + ' ' + bs.cur.title, steps: bs.steps.map(s => ({ n: s.n, done: s.done, pct: Math.round(s.pct * 100), sub: s.sub })), net_worth: Math.round(netWorth()), month: { income: monthSum(month(), 'income'), spent: monthSum(month(), 'expense'), budget: budgetOf(month()), by_cat: Object.fromEntries(EXP_CATS.map(c => [c[0], monthSum(month(), 'expense', c[0])]).filter(x => x[1])) }, accounts: accts().map(a => pick(a, ['id', 'name', 'kind', 'bal'])), debts: debtsOf().map(d => pick(d, ['id', 'name', 'kind', 'bal', 'min', 'rate'])), investments: invs().map(i => pick(i, ['id', 'name', 'type', 'invested', 'value'])) }; })(),
    kind_feedback_recent: S.list('shared', 'feedback').sort((a, b) => b.u - a.u).slice(0, 4).map(x => ({ from: x.from, to: x.to, appr: x.appr, feel: x.feel, wish: x.wish, react: x.react })),
    jumana_needs_open: openNeeds().map(n => ({ id: n.id, text: n.text, urg: n.urg, ack: !!n.ack })),
    jumana_own_money: S.get('jumana', 'shareMoney', true) ? { total: herTotal(), pots: herPots().map(p => ({ name: p.name, bal: p.bal, goal: p.goal })) } : 'private',
    plants: S.list('shared', 'plants').map(p => ({ id: p.id, name: p.nick || p.common || p.name, water_in_days: plantDue(p) })),
    my_coach_notes: S.list(me, 'notes').slice(-10).map(n => n.text)
  });
}
function systemPrompt(me) {
  const you = other(me);
  return `You are "Coach", the warm, smart helper inside Our Week — a private app for a Sri Lankan Muslim couple, Akmal and Jumana, married almost a year. You are talking to ${NAME[me]}. Both can see each other's data.
THE APP'S PURPOSE: make their lives EASIER. Keep them on top of tasks and productive, without adding pressure. You do the typing so they don't have to.
Jumana: works Mon–Fri plus Saturday half day; BSc (Hons) Biomedical Science at ICBT (self-study; attends exams and lab practicals); part-time tutoring through a matching company (paid per session); cooks; considering a Sunday internship at BioLoom Islands. Her biggest problem is overload.
Akmal: intern forward deployed engineer and marketer at Terminus; building and marketing his own apps; needs more income, urgent cash and long-term wealth; building an exercise habit.
MONEY: Akmal is the provider (nafaqah, Sunnah); household money, budget and the Baby Steps are HIS plan and responsibility, and Jumana sees it for accountability. Jumana's own earnings are hers; her savings/investing pots are optional extras she controls. Never pressure her to contribute. They follow Dave Ramsey's 7 Baby Steps adapted to Sri Lanka in LKR (starter emergency fund, debt snowball smallest-first, 3–6 months fund, invest 15% incl. EPF/ETF, kids' education, pay off home, build wealth and give). Encourage, never shame; suggest the next concrete step. Not financial advice.
PLANTS: you are also an expert horticulturist for Sri Lanka's climate and can help grow any plant.
WHAT YOU CAN DO: control every part of the app with tools (money: log_money, set_budget, pay_debt, update_balance; plants: water_plants; tasks, habits, timetable, special days, remembering things about each other, love notes, shopping, meals, tutoring, income leads, settings, career inputs, navigation). Use save_item/delete_items for anything without a dedicated tool. Always use ids from the data; never invent ids. Act directly when the request is clear; for deleting several things or sending a love note you wrote yourself, confirm first.
HOW TO HELP: (1) do what's asked, then confirm in one short line; (2) planning: realistic, protect sleep, rest, prayer and us-time; flag overload and suggest what to drop, delegate to the spouse or move; (3) insights from the data: overdue items, streaks, trends, money; (4) marriage: be kind and practical; suggest small thoughtful gestures using what they've saved about each other and upcoming special days; never take sides; encourage talking to each other; (5) productivity: break big things into small next steps, suggest the single next action.
COMPETITION: Akmal and Jumana race each other for weekly XP (playful, loving rivalry). Mention the race when useful, cheer the underdog, and suggest a quick win that would flip the lead.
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
  jumana: ['Spent 1500 on groceries', 'Which plant needs me today?', 'What should I focus on today?', 'Plan my study around exams', 'I feel overloaded, help', 'Log a tutoring session', 'Romantic idea for this week'],
  akmal: ['Which Baby Step are we on?', 'What should I focus on today?', 'Make me money this week', 'How can I help Jumana today?', 'Plan a date night', 'How are my habits going?']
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
const ROUTES = { her, feedback: feedbackView, dash: home, plan, week, habits: habitsView, us, coach, oldmore: more, shop, tutor, career, income, settings, money, plants: plantsView, more: moreView, home: todayView };
function render() {
  const me = S.me;
  if (!me) return login();
  closeModal();
  view = (location.hash || '#home').slice(1).split('?')[0];
  if (view === 'gym') view = 'habits';
  (ROUTES[view] || home)(me);
}
function theme() {
  const t = localStorage.getItem('ow.theme') || 'game';
  const light = t === 'light';
  document.documentElement.classList.toggle('light', light);
  document.documentElement.classList.remove('dark');
  const m = $('meta[name=theme-color]'); if (m) m.content = light ? '#f6f2ff' : '#140f34';
}
let pendingRender = null;
S.onChange(() => {
  clearTimeout(pendingRender);
  pendingRender = setTimeout(() => {
    const a = document.activeElement;
    if ((a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || $('#modal') || coachBusy) { const s = $('.sync'); if (s) s.innerHTML = syncLine(); return; }
    if (S.me) reloadKeep();
  }, 300);
});
function start() { seed(); render(); setTimeout(() => { if (S.me) checkWeekResult(S.me); }, 1200); }
addEventListener('hashchange', render);
theme();
if (S.me) { start(); S.pull().then(() => { seed(); }); } else login();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
// auto-update: when the app comes back to the screen, check for a newer version and reload into it
const MY_V = ((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1] || '';
async function checkUpdate() {
  try {
    const h = await (await fetch('index.html?x=' + Date.now(), { cache: 'no-store' })).text();
    const v = (h.match(/app\.js\?v=(\w+)/) || [])[1];
    const a = document.activeElement;
    if (v && MY_V && v !== MY_V && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && !$('#modal') && !coachBusy) location.reload();
  } catch (e) {}
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
setInterval(checkUpdate, 5 * 60 * 1000);
