// ---------- MONEY: Dave Ramsey's 7 Baby Steps, adapted to Sri Lanka (LKR) ----------
// Two ledgers: M = Akmal's (household/provider), HM = Jumana's own (hers to keep). Same engine, different doc.
const M = 'money';
const HM = 'jumana';
const EXP_CATS = [['housing', '🏠', 'Rent & housing'], ['food', '🍛', 'Food & groceries'], ['transport', '🛺', 'Transport & fuel'], ['utils', '💡', 'Bills (CEB, water, gas)'], ['phone', '📱', 'Phone & internet'], ['health', '💊', 'Health'], ['edu', '🎓', 'Education & fees'], ['family', '👪', 'Family support'], ['give', '🤲', 'Charity & sadaqah'], ['clothes', '👗', 'Clothing'], ['personal', '🧴', 'Personal care'], ['fun', '🎉', 'Fun & dates'], ['gifts', '🎁', 'Gifts'], ['debt', '💳', 'Debt payments'], ['other', '📦', 'Other']];
const INC_CATS = [['salary', '💼', 'Salary'], ['tutor', '🎓', 'Tutoring'], ['side', '🚀', 'Side income'], ['gift', '🎁', 'Gift'], ['other', '💰', 'Other']];
const ACC_KINDS = { cash: '💵 Cash / wallet', bank: '🏦 Bank account', emergency: '🛟 Emergency fund', education: '🎓 Children\'s education fund', home: '🏡 Home fund', sinking: '🎯 Saving for something' };
const INV_TYPES = ['Fixed deposit', 'Treasury bill / bond', 'Unit trust', 'Shares (CSE)', 'Gold', 'EPF / ETF', 'Property', 'Business', 'Crypto', 'Other'];
const DEBT_KINDS = { card: '💳 Credit card', personal: '🏦 Personal loan', leasing: '🚗 Leasing / vehicle', family: '👪 Borrowed from family', study: '🎓 Study loan', other: '📄 Other', home: '🏠 Home loan / mortgage' };
const MSET_DEF = { starter: 100000, months: 3, retire: 0, eduTarget: 0, homeTarget: 0, kids: false };
const mset = (k, doc = M) => { const o = Object.assign({}, MSET_DEF, S.get(doc, 'settings', {})); return o[k]; };
const catOf = (type, k) => (type === 'income' ? INC_CATS : EXP_CATS).find(c => c[0] === k) || ['other', '📦', 'Other'];
const lakh = n => { n = +n || 0; const a = Math.abs(n); return a >= 1e7 ? (n / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' crore' : a >= 1e5 ? (n / 1e5).toFixed(1).replace(/\.0$/, '') + ' lakh' : Math.round(n).toLocaleString('en-LK'); };
function txs(m, doc = M) { return S.list(doc, 'tx').filter(t => !m || (t.date || '').startsWith(m)); }
function monthSum(m, type, cat, doc = M) { return txs(m, doc).filter(t => t.type === type && (!cat || t.cat === cat)).reduce((a, t) => a + (+t.amt || 0), 0); }
function prevMonth(m, n = 1) { const d = parseD(m + '-01'); d.setMonth(d.getMonth() - n); return iso(d).slice(0, 7); }
function monthName(m) { return parseD(m + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
function budgetOf(m, doc = M) { return S.get(doc, 'budget|' + m, null); }
function avgOver(type, doc = M) {
  const ms = [0, 1, 2].map(i => prevMonth(month(), i)).filter(m => monthSum(m, type, null, doc) > 0);
  if (!ms.length) { if (type === 'expense') { const b = budgetOf(month(), doc) || {}; return Object.keys(b).filter(k => k !== '_income').reduce((a, k) => a + (+b[k] || 0), 0); } return +((budgetOf(month(), doc) || {})._income) || 0; }
  return ms.reduce((a, m) => a + monthSum(m, type, null, doc), 0) / ms.length;
}
const accts = (k, doc = M) => S.list(doc, 'accounts').filter(a => !k || a.kind === k);
const sumBal = xs => xs.reduce((a, x) => a + (+x.bal || 0), 0);
const signedTx = t => t.type === 'income' || t.type === 'transfer_in' ? (+t.amt || 0) : t.type === 'expense' || t.type === 'transfer_out' ? -(+t.amt || 0) : 0;
const accountDelta = (id, doc = M) => txs(null, doc).filter(t => t.account === id).reduce((a, t) => a + signedTx(t), 0);
const accountBal = (a, doc = M) => (+a.opening || 0) + accountDelta(a.id, doc);
const accountSum = (xs, doc = M) => xs.reduce((a, x) => a + accountBal(x, doc), 0);
const liquidBal = (doc = M) => accountSum(accts(null, doc).filter(a => a.kind === 'bank' || a.kind === 'cash'), doc);
function ensureMoneyLedger(doc = M) {
  if (+S.get(doc, 'ledgerVersion', 0) >= 2) return;
  let as = accts(null, doc);
  if (!as.length) {
    S.put(doc, 'accounts', { name: 'Wallet cash', kind: 'cash', opening: 0, bal: 0, upd: today() });
    const bank = S.put(doc, 'accounts', { name: 'Bank account', kind: 'bank', opening: 0, bal: 0, upd: today() });
    txs(null, doc).filter(t => !t.account).forEach(t => S.put(doc, 'tx', Object.assign(t, { account: bank.id })));
  } else {
    const def = as.find(a => a.kind === 'bank') || as.find(a => a.kind === 'cash') || as[0];
    txs(null, doc).filter(t => !t.account).forEach(t => S.put(doc, 'tx', Object.assign(t, { account: def.id })));
    as = accts(null, doc);
    as.forEach(a => {
      if (a.opening == null) S.put(doc, 'accounts', Object.assign(a, { opening: (+a.bal || 0) - accountDelta(a.id, doc) }));
    });
  }
  S.set(doc, 'ledgerVersion', 2);
}
const debtsOf = (home, doc = M) => S.list(doc, 'debts').filter(d => home === undefined ? true : home ? d.kind === 'home' : d.kind !== 'home');
const invs = (doc = M) => S.list(doc, 'invest');
const invValue = (doc = M) => invs(doc).reduce((a, i) => a + (+i.value || 0), 0);
function netWorth(doc = M) { return accountSum(accts(null, doc), doc) + invValue(doc) - sumBal(debtsOf(undefined, doc)); }

function babySteps(doc = M) {
  const E = accountSum(accts('emergency', doc), doc), exp = avgOver('expense', doc), inc = avgOver('income', doc);
  const cons = debtsOf(false, doc), cLeft = sumBal(cons), cStart = cons.reduce((a, d) => a + Math.max(+d.start || 0, +d.bal || 0), 0);
  const starter = +mset('starter', doc) || 100000, full = Math.round(exp * (+mset('months', doc) || 3));
  const retire = +mset('retire', doc) || 0, need15 = inc * .15;
  const homeD = debtsOf(true, doc), hLeft = sumBal(homeD), hStart = homeD.reduce((a, d) => a + Math.max(+d.start || 0, +d.bal || 0), 0);
  const homeFund = accountSum(accts('home', doc), doc), homeT = +mset('homeTarget', doc) || 0;
  const edu = accountSum(accts('education', doc), doc), eduT = +mset('eduTarget', doc) || 0;
  const pc = (h, t) => t > 0 ? Math.max(0, Math.min(1, h / t)) : 0;
  const s = [
    { n: 1, icon: '🛟', title: 'Starter emergency fund', sub: `Save ${lkr(starter)} for surprises`, have: E, target: starter, pct: pc(E, starter), done: E >= starter,
      tip: 'Ramsey\'s $1,000 starter fund, adjusted for Sri Lanka. Keep it in a separate savings account you don\'t touch, so a hospital bill or a broken phone doesn\'t become debt.' },
    { n: 2, icon: '⛄', title: 'Debt snowball', sub: cons.length ? `${lkr(cLeft)} left on ${cons.filter(d => +d.bal > 0).length} debt(s)` : 'No debts added (add any you have)', have: cStart - cLeft, target: cStart, pct: cStart ? pc(cStart - cLeft, cStart) : (cons.length ? 1 : 1), done: cLeft <= 0,
      tip: 'List every debt except a home loan, smallest balance first. Pay minimums on all of them, then throw every spare rupee at the smallest. When it dies, roll its payment into the next one. The quick wins keep you going.' },
    { n: 3, icon: '🏰', title: 'Full emergency fund', sub: exp ? `${mset('months', doc)} months of expenses = ${lkr(full)}` : 'Log a month of spending to set the target', have: E, target: full, pct: full ? pc(E, full) : 0, done: full > 0 && E >= full,
      tip: '3 to 6 months of expenses in your emergency fund. This is what lets you breathe if a job ends or someone gets sick.' },
    { n: 4, icon: '🌱', title: 'Invest 15% for retirement', sub: inc ? `${lkr(retire)} of ${lkr(need15)} a month` : 'Add your income to see 15%', have: retire, target: need15, pct: need15 ? pc(retire, need15) : 0, done: need15 > 0 && retire >= need15,
      tip: 'Aim for 15% of household income into long-term investing. EPF (8% from you + 12% from your employer) and ETF (3%) already count, so add those and any extra you put into unit trusts, shares or other long-term investments.' },
    { n: 5, icon: '🎓', title: 'Children\'s education fund', sub: !mset('kids', doc) ? 'Not needed yet (tap to change)' : eduT ? `${lkr(edu)} of ${lkr(eduT)}` : 'Set a target', have: edu, target: eduT, pct: pc(edu, eduT), done: mset('kids', doc) && eduT > 0 && edu >= eduT, na: !mset('kids', doc),
      tip: 'When you have children, save for their education alongside retirement. Until then this step stays paused, which is not a fail.' },
    { n: 6, icon: '🏡', title: 'Pay off the home early', sub: homeD.length ? `${lkr(hLeft)} left on the home loan` : homeT ? `Home fund ${lkr(homeFund)} of ${lkr(homeT)}` : 'No home loan (set a home-fund goal if you\'re saving for one)', have: homeD.length ? hStart - hLeft : homeFund, target: homeD.length ? hStart : homeT, pct: homeD.length ? pc(hStart - hLeft, hStart) : pc(homeFund, homeT), done: homeD.length ? hLeft <= 0 : homeT > 0 && homeFund >= homeT, na: !homeD.length && !homeT,
      tip: 'Extra payments on a home loan save a lot of interest. If you rent, a home fund gets you closer to buying with less (or no) borrowing.' },
    { n: 7, icon: '👑', title: 'Build wealth and give', sub: `Net worth ${lkr(netWorth(doc))} · gave ${lkr(monthSum(month(), 'expense', 'give', doc))} this month`, have: netWorth(doc), target: 0, pct: 0, done: false, forever: true,
      tip: 'Keep investing, live generously and give: sadaqah, family, causes you love. There is no finish line here, only growing.' }
  ];
  const cur = s.find(x => x.n <= 3 && !x.done) || s.find(x => x.n >= 4 && x.n <= 6 && !x.done && !x.na) || s[6];
  return { steps: s, cur, exp, inc };
}
function nwHistory(doc = M) { return S.list(doc, 'nwhist').sort((a, b) => a.id.localeCompare(b.id)); }
function snapNW(doc = M) { const m = month(), v = Math.round(netWorth(doc)), h = S.item(doc, 'nwhist', m); if (!h || h.v !== v) S.put(doc, 'nwhist', { id: m, v }); }
function spark(vals, w = 120, h = 32) {
  if (!vals || vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / r * (h - 6)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function moneyBadges(doc = M) { return [
  ['first', '📝', 'First rupee logged', () => S.list(doc, 'tx').length > 0],
  ['budget', '🧮', 'Every rupee has a job', () => Object.keys(S.get(doc, 'zbb', {})).length > 0],
  ['under', '🎯', 'Under budget month', () => Object.keys(S.get(doc, 'under', {})).length > 0],
  ['s1', '🛟', 'Starter fund done', () => babySteps(doc).steps[0].done],
  ['slayer', '💥', 'Debt destroyer', () => S.list(doc, 'debts').some(d => d.killed)],
  ['debtfree', '🕊️', 'Debt-free (except home)', () => babySteps(doc).steps[1].done && S.list(doc, 'debts').length > 0],
  ['fortress', '🏰', 'Fortress fund', () => babySteps(doc).steps[2].done],
  ['investor', '📈', 'Investor', () => invs(doc).length > 0],
  ['giver', '🤲', 'Generous heart', () => monthSum(month(), 'expense', 'give', doc) > 0],
  ['positive', '➕', 'Net worth positive', () => netWorth(doc) > 0],
  ['lakh10', '💎', '10 lakh net worth', () => netWorth(doc) >= 1e6],
  ['crore', '👑', '1 crore net worth', () => netWorth(doc) >= 1e7]
]; }
// one-time celebrations for steps, killed debts and badges (ledger keys make them impossible to repeat)
function moneyCheck(me, doc = M) {
  const bs = babySteps(doc);
  bs.steps.forEach(s => { if (s.done && award(me, 'bs|' + s.n, 120, 30, 'Baby Step ' + s.n + ' complete', { quiet: true })) celebrate(`${s.icon}`, `Baby Step ${s.n} complete!`, `<b>${esc(s.title)}</b> is done. That's huge. +120 XP · +30 💗`, 'fanfare'); });
  S.list(doc, 'debts').filter(d => d.killed).forEach(d => { if (award(me, 'debt|' + d.id, 60, 15, 'Destroyed ' + d.name, { quiet: true })) celebrate('💥', 'DEBT DESTROYED', `<b>${esc(d.name)}</b> is gone forever. Roll its payment into the next debt. ⛄ +60 XP · +15 💗`, 'boom'); });
  moneyBadges(doc).forEach(([k, e, n, f]) => { let ok = false; try { ok = f(); } catch (x) {} if (ok && award(me, 'mbadge|' + k, 25, 5, 'Badge: ' + n, { quiet: true })) toast(`${e} Badge unlocked: ${n}`); });
  const pm = prevMonth(month()), pb = budgetOf(pm, doc);
  if (pb && txs(pm, doc).length) { const tb = Object.keys(pb).filter(k => k !== '_income').reduce((a, k) => a + (+pb[k] || 0), 0); if (tb > 0 && monthSum(pm, 'expense', null, doc) <= tb) { const u = S.get(doc, 'under', {}); if (!u[pm]) { u[pm] = true; S.set(doc, 'under', u); } } }
}
function celebrate(icon, title, html, snd) { setTimeout(() => { burst(90); sfx(snd || 'fanfare'); modal(`<div class="chest">${icon}</div><h2 class="display">${title}</h2><p>${html}</p>`); }, 400); }
function logTx(me, t, doc = M) {
  const account = t.account || (accts('bank', doc)[0] || accts('cash', doc)[0] || accts(null, doc)[0] || {}).id;
  const x = S.put(doc, 'tx', { type: t.type, amt: Math.abs(+t.amt || 0), cat: t.cat || 'other', note: t.note || '', date: t.date || today(), who: t.who || me, account });
  const n = txs(null, doc).filter(y => y.who === me && y.date === today()).length;
  if (n <= 5) award(me, 'tx|' + today() + '|' + n, 3, 1, 'Logged money', { quiet: true });
  sfx('cash'); floatText(t.type === 'income' ? '+ ' + lkr(x.amt) : '− ' + lkr(x.amt));
  return x;
}
function editTx(me, id, doc = M) {
  const t = S.item(doc, 'tx', id); if (!t) return;
  const opts = accts(null, doc).map(a => `<option value="${a.id}" ${a.id === t.account ? 'selected' : ''}>${esc(a.name)} · ${lkr(accountBal(a, doc))}</option>`).join('');
  const m = modal(`<h2 class="display">Edit transaction</h2><form id="etx" class="stack">
    <div class="row2"><label>Type<select name="type"><option value="expense" ${t.type === 'expense' ? 'selected' : ''}>Spent</option><option value="income" ${t.type === 'income' ? 'selected' : ''}>Earned</option></select></label><label>Amount (LKR)<input name="amt" type="number" inputmode="decimal" step="any" min="0" value="${+t.amt || 0}" required></label></div>
    <label>Account<select name="account">${opts}</select></label><label>What for?<input name="note" value="${esc(t.note || '')}"></label><label>Date<input name="date" type="date" value="${t.date || today()}"></label>
    <button class="btn wide">Save changes</button></form>`, 'form');
  $('[data-close]', m).remove();
  $('#etx', m).onsubmit = e => { e.preventDefault(); const f = formData(e.target); if (!(+f.amt > 0)) return toast('Enter an amount'); S.put(doc, 'tx', Object.assign(t, { type: f.type, amt: +f.amt, account: f.account, note: f.note, date: f.date })); closeModal(); sfx('cash'); reloadKeep(); };
}
function transferMoney(me, doc = M) {
  const as = accts(null, doc); if (as.length < 2) return toast('Add at least two accounts first');
  const options = as.map(a => `<option value="${a.id}">${esc(a.name)} · ${lkr(accountBal(a, doc))}</option>`).join('');
  const m = modal(`<h2 class="display">Transfer money</h2><form id="trf" class="stack"><label>From<select name="from">${options}</select></label><label>To<select name="to">${options}</select></label><label>Amount (LKR)<input name="amt" type="number" inputmode="decimal" min="0" step="any" required></label><button class="btn wide">Transfer</button><p class="muted small">Transfers move money between accounts but never change net worth.</p></form>`, 'form');
  $('[data-close]', m).remove();
  $('#trf', m).onsubmit = e => { e.preventDefault(); const f = formData(e.target), amt = +f.amt || 0; if (f.from === f.to) return toast('Choose two different accounts'); if (!(amt > 0)) return toast('Enter an amount'); const from = as.find(a => a.id === f.from); if (!from || amt > accountBal(from, doc)) return toast('Not enough in that account'); const k = 'tr|' + Date.now().toString(36); S.put(doc, 'tx', { type: 'transfer_out', amt, account: f.from, pair: k, date: today(), who: me, note: 'Transfer' }); S.put(doc, 'tx', { type: 'transfer_in', amt, account: f.to, pair: k, date: today(), who: me, note: 'Transfer' }); closeModal(); sfx('cash'); floatText('Moved ' + lkr(amt)); reloadKeep(); };
}
function payDebt(me, id, amt, account, doc = M) {
  const d = S.item(doc, 'debts', id); if (!d) return 'No such debt';
  amt = Math.min(+amt || 0, +d.bal || 0); if (!(amt > 0)) return 'Nothing to pay';
  d.start = Math.max(+d.start || 0, +d.bal || 0); d.bal = Math.max(0, (+d.bal || 0) - amt); if (d.bal === 0) d.killed = today();
  account = account || (accts('bank', doc)[0] || accts('cash', doc)[0] || accts(null, doc)[0] || {}).id;
  S.put(doc, 'debts', d); S.put(doc, 'tx', { type: 'expense', amt, cat: 'debt', note: 'Paid ' + d.name, date: today(), who: me, account });
  award(me, 'dpay|' + d.id + '|' + today(), 8, 2, 'Debt payment', { quiet: true }); sfx('cash');
  return d.bal === 0 ? `${d.name} is paid off! 💥` : `Paid ${lkr(amt)} on ${d.name}. ${lkr(d.bal)} left.`;
}
function numModal(title, label, val, cb, extra = '') {
  const m = modal(`<h2 class="display">${title}</h2><form id="nm" class="stack"><label>${label}<input name="v" type="number" inputmode="decimal" step="any" min="0" value="${val == null ? '' : val}" required></label>${extra}<button class="btn wide">Save</button></form>`, 'form');
  $('[data-close]', m).remove();
  $('#nm', m).onsubmit = e => { e.preventDefault(); const f = formData(e.target); closeModal(); cb(+f.v, f); };
  setTimeout(() => { const i = $('#nm input', m); if (i) i.select(); }, 60);
}

// ---------- Jumana's own full money (earnings, spending, net worth) ----------
function herMoneyFull(me) {
  ensureMoneyLedger(HM);
  const m = month(), isHer = me === 'jumana';
  const inc = monthSum(m, 'income', null, HM), spent = monthSum(m, 'expense', null, HM), nw = netWorth(HM);
  const acc = accts(null, HM), hist = nwHistory(HM);
  const list = txs(m, HM).filter(x => x.type === 'income' || x.type === 'expense').sort((a, x) => x.date.localeCompare(a.date) || x.u - a.u);
  return `<p class="muted small center" style="margin:2px 0 6px">${isHer ? 'Your own money. Yours to keep — Akmal provides for the home (nafaqah), so this is extra, only if you want 💜' : "Jumana's own money. Hers to keep — encourage, never pressure."}</p>
  <section class="card hero center"><div class="muted small">${isHer ? 'Your' : "Jumana's"} net worth</div><div class="display big ${nw >= 0 ? 'pos' : 'neg'}">${lkr(nw)}</div><div class="muted small">${lakh(nw)}</div>${spark(hist.map(h => h.v), 240, 46)}</section>
  <section class="card"><div class="tri"><div><span class="muted small">Earned</span><b class="pos">${lkr(inc)}</b></div><div><span class="muted small">Spent</span><b>${lkr(spent)}</b></div><div><span class="muted small">Kept</span><b class="${inc - spent >= 0 ? 'pos' : 'neg'}">${lkr(inc - spent)}</b></div></div></section>
  <section class="card"><h2>➕ Log money</h2><form id="htx" class="stack">
    <div class="seg small" id="httype"><a data-ty="expense" class="on">Spent</a><a data-ty="income">Earned</a></div>
    <div class="qrow"><input name="amt" type="number" inputmode="decimal" step="any" min="0" placeholder="Amount (LKR)" required class="amt"><input name="note" placeholder="What for?"></div>
    <div class="chips wrap" id="htcats">${EXP_CATS.map(([k, e, n], i) => `<button type="button" class="chip ${i === 1 ? 'on' : ''}" data-cat="${k}">${e} ${n}</button>`).join('')}</div>
    <div class="row2"><label>Account<select name="account">${acc.map(a => `<option value="${a.id}" ${a.kind === 'bank' ? 'selected' : ''}>${esc(a.name)} · ${lkr(accountBal(a, HM))}</option>`).join('')}</select></label><label>Date<input type="date" name="date" value="${today()}"></label></div>
    <button class="btn wide">Log it 💸</button></form></section>
  <section><h2>🏦 Accounts <span class="muted">${lkr(accountSum(acc, HM))}</span></h2><ul class="list">${acc.map(a => `<li data-hacc="${a.id}"><div class="cb"><b>${esc(a.name)}</b><div class="muted small">${ACC_KINDS[a.kind] || ''} · updates from transactions</div></div><b>${lkr(accountBal(a, HM))}</b></li>`).join('') || '<li class="muted">Add your bank account, cash and savings.</li>'}</ul>
  <form id="haf" class="qrow add"><select name="kind" class="kind">${Object.entries(ACC_KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input name="name" placeholder="Name" required><input name="bal" type="number" inputmode="decimal" placeholder="LKR" class="num" required><button class="btn round">+</button></form></section>
  <section><h2>Transactions <span class="muted">${list.length}</span></h2><ul class="list">${list.slice(0, 60).map(x => { const c = catOf(x.type, x.cat), a = S.item(HM, 'accounts', x.account); return `<li><span class="ce">${c[1]}</span><button class="cb txedit" data-htxedit="${x.id}"><b>${esc(x.note || c[2])}</b><div class="muted small">${fmtDate(x.date)} · ${a ? esc(a.name) : 'No account'} · ${c[2]}</div></button><b class="${x.type === 'income' ? 'pos' : ''}">${x.type === 'income' ? '+' : '−'}${lkr(x.amt)}</b><button class="x" data-htxdel="${x.id}">×</button></li>`; }).join('') || '<li class="muted">Nothing logged yet. Log your tutoring income and spending here.</li>'}</ul></section>
  ${herMoney(me)}`;
}
// ---------- combined net worth (Akmal + Jumana) ----------
function combinedMoney(me) {
  const a = netWorth(M), j = netWorth(HM), total = a + j;
  const ha = nwHistory(M), hj = nwHistory(HM);
  const months = [...new Set([...ha.map(h => h.id), ...hj.map(h => h.id)])].sort();
  const vals = months.map(m => (ha.find(h => h.id === m)?.v || 0) + (hj.find(h => h.id === m)?.v || 0));
  return `<section class="card hero center"><div class="muted small">Combined net worth</div><div class="display big ${total >= 0 ? 'pos' : 'neg'}">${lkr(total)}</div><div class="muted small">${lakh(total)}</div>${spark(vals, 240, 46)}</section>
  <section class="card"><h2>Breakdown</h2><div class="tri"><div><span class="muted small">Akmal</span><b class="${a >= 0 ? 'pos' : 'neg'}">${lkr(a)}</b></div><div><span class="muted small">Jumana</span><b class="${j >= 0 ? 'pos' : 'neg'}">${lkr(j)}</b></div><div><span class="muted small">Together</span><b class="${total >= 0 ? 'pos' : 'neg'}">${lkr(total)}</b></div></div></section>
  <section class="card"><h2>💜 What this means</h2><p class="muted small">Akmal's money (household + provider plan) plus Jumana's own money. Jumana's is hers to keep — this is just a shared picture of where you both stand, never a claim on it.</p></section>`;
}

function money(me) {
  ensureMoneyLedger();
  const t = param('t') || 'steps';
  const tabs = seg([['#money', '🪜 Plan'], ['#money?t=month', '📅 Budget'], ['#money?t=worth', '📈 Worth'], ['#money?t=her', '💜 Jumana'], ['#money?t=both', '🤝 Together']], t === 'steps' ? '#money' : '#money?t=' + t);
  snapNW(); if (t === 'her') snapNW(HM);
  let body = '';
  if (t === 'her') {
    body = herMoneyFull(me);
  } else if (t === 'both') {
    body = combinedMoney(me);
  } else if (t === 'steps') {
    const { steps, cur } = babySteps();
    const doneN = steps.filter(s => s.done).length;
    body = `<p class="muted small center" style="margin:2px 0 6px">${me === 'akmal' ? 'Your plan as the provider. Jumana sees it too, for accountability 🤝' : "Akmal's plan as the provider. You can cheer him on 💜"}</p><section class="card hero"><div class="row-between"><div><div class="muted small">${me === 'akmal' ? "You're on" : 'Akmal is on'}</div><div class="display big">Baby Step ${cur.n}</div><div><b>${cur.icon} ${esc(cur.title)}</b></div></div><div class="nwbox"><div class="muted small">Net worth</div><b class="${netWorth() >= 0 ? 'pos' : 'neg'}">${lkr(netWorth())}</b><div class="muted small">${lakh(netWorth())}</div></div></div>
    ${cur.forever ? '' : `<div class="xpbar big"><i style="width:${Math.round(cur.pct * 100)}%"></i></div><div class="muted small">${cur.target ? `${lkr(cur.have)} of ${lkr(cur.target)} · ${Math.round(cur.pct * 100)}%` : esc(cur.sub)}</div>`}
    <p class="small">${esc(cur.tip)}</p>${quickMoneyBtns(cur)}</section>
    ${moneyCheckin(me)}
    <section><h2>The 7 Baby Steps <span class="muted">${doneN} done</span></h2><div class="path">${steps.map(s => `<button class="node ${s.done ? 'done' : ''} ${s === cur ? 'cur' : ''} ${s.na ? 'na' : ''}" data-step="${s.n}"><span class="nb">${s.done ? '✓' : s.icon}</span><span class="nt"><b>${s.n}. ${esc(s.title)}</b><span class="muted small">${esc(s.sub)}</span>${!s.done && !s.na && !s.forever && s.target ? `<span class="mini-bar"><i style="width:${Math.round(s.pct * 100)}%"></i></span>` : ''}</span></button>`).join('')}</div>
    <p class="muted small">Based on Dave Ramsey's 7 Baby Steps, adapted to Sri Lanka. Targets are editable in ⚙️ below. This is a plan to follow, not financial advice.</p></section>
    <section class="card"><h2>🏅 Money badges</h2><div class="badges">${moneyBadges().map(([k, e, n, f]) => { let ok = false; try { ok = f(); } catch (x) {} return `<div class="badge ${ok ? 'on' : ''}" title="${esc(n)}"><span>${ok ? e : '🔒'}</span><small>${esc(n)}</small></div>`; }).join('')}</div></section>
    <section class="card"><h2>⚙️ Step targets</h2><form id="ms" class="grid">
    <label>Starter fund (LKR)<input name="starter" type="number" inputmode="decimal" value="${mset('starter')}"></label>
    <label>Emergency months<select name="months">${[3, 4, 5, 6].map(n => `<option ${+mset('months') === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Monthly retirement investing (LKR)<input name="retire" type="number" inputmode="decimal" value="${mset('retire') || ''}" placeholder="EPF + ETF + extra"></label>
    <label>Home-fund target (LKR)<input name="homeTarget" type="number" inputmode="decimal" value="${mset('homeTarget') || ''}" placeholder="optional"></label>
    <label class="chk"><input type="checkbox" name="kids" ${mset('kids') ? 'checked' : ''}> We have children (turns on step 5)</label>
    <label>Education fund target (LKR)<input name="eduTarget" type="number" inputmode="decimal" value="${mset('eduTarget') || ''}" placeholder="optional"></label>
    <button class="btn">Save targets</button></form></section>`;
  } else if (t === 'month') {
    const m = param('m') || month(), b = budgetOf(m), prevB = budgetOf(prevMonth(m));
    const inc = monthSum(m, 'income'), spent = monthSum(m, 'expense');
    const planInc = b ? +b._income || 0 : 0, planned = b ? Object.keys(b).filter(k => k !== '_income').reduce((a, k) => a + (+b[k] || 0), 0) : 0;
    const left = planInc - planned;
    const rate = inc > 0 ? Math.round((inc - spent) / inc * 100) : null;
    const list = txs(m).filter(x => x.type === 'income' || x.type === 'expense').sort((a, x) => x.date.localeCompare(a.date) || x.u - a.u);
    body = `<div class="row-between monthnav"><a href="#money?t=month&m=${prevMonth(m)}" class="chip">‹</a><b>${monthName(m)}</b><a href="#money?t=month&m=${prevMonth(m, -1)}" class="chip">›</a></div>
    <section class="card"><div class="tri"><div><span class="muted small">Earned</span><b class="pos">${lkr(inc)}</b></div><div><span class="muted small">Spent</span><b>${lkr(spent)}</b></div><div><span class="muted small">Kept</span><b class="${inc - spent >= 0 ? 'pos' : 'neg'}">${lkr(inc - spent)}</b></div></div>
    ${rate != null ? `<div class="muted small center">Savings rate <b>${rate}%</b> ${rate >= 20 ? '🔥 great' : rate >= 10 ? '👍 good' : rate >= 0 ? '🌱 a start' : '⚠️ spent more than earned'}</div>` : ''}</section>
    <section class="card"><h2>➕ Log money</h2><form id="tx" class="stack">
    <div class="seg small" id="ttype"><a data-ty="expense" class="on">Spent</a><a data-ty="income">Earned</a></div>
    <div class="qrow"><input name="amt" type="number" inputmode="decimal" step="any" min="0" placeholder="Amount (LKR)" required class="amt"><input name="note" placeholder="What for?"></div>
    <div class="chips wrap" id="tcats">${EXP_CATS.map(([k, e, n], i) => `<button type="button" class="chip ${i === 1 ? 'on' : ''}" data-cat="${k}">${e} ${n}</button>`).join('')}</div>
    <div class="row2"><label>Account<select name="account">${accts().map(a => `<option value="${a.id}" ${a.kind === 'bank' ? 'selected' : ''}>${esc(a.name)} · ${lkr(accountBal(a))}</option>`).join('')}</select></label><label>Date<input type="date" name="date" value="${m === month() ? today() : m + '-01'}"></label></div><div class="chips">${[['akmal', 'Household'], ['jumana', 'Jumana (own)']].map(([w, l]) => `<button type="button" class="chip ${w === 'akmal' ? 'on' : ''}" data-twho="${w}">${l}</button>`).join('')}</div>
    <button class="btn wide">Log it 💸</button></form></section>
    <section class="card"><h2>🧮 Zero-based budget</h2>
    ${b ? `<div class="tri"><div><span class="muted small">Planned income</span><b>${lkr(planInc)}</b></div><div><span class="muted small">Given a job</span><b>${lkr(planned)}</b></div><div><span class="muted small">Left to assign</span><b class="${left === 0 ? 'pos' : left < 0 ? 'neg' : ''}">${lkr(left)}</b></div></div>
    <p class="muted small center">${left === 0 && planInc > 0 ? '✅ Every rupee has a job!' : left > 0 ? 'Give the rest a job, e.g. savings or the current Baby Step.' : left < 0 ? 'Planned more than you earn. Trim a category.' : ''}</p>
    <ul class="list cats">${EXP_CATS.filter(([k]) => +b[k] > 0 || monthSum(m, 'expense', k) > 0).map(([k, e, n]) => { const bud = +b[k] || 0, sp = monthSum(m, 'expense', k), p = bud ? sp / bud : sp ? 1.01 : 0; return `<li data-bud="${k}"><span class="ce">${e}</span><div class="cb"><div class="row-between"><b>${n}</b><span class="small">${lkr(sp)} <span class="muted">/ ${lkr(bud)}</span></span></div><span class="mini-bar ${p > 1 ? 'over' : p > .85 ? 'near' : ''}"><i style="width:${Math.min(100, Math.round(p * 100))}%"></i></span></div></li>`; }).join('')}</ul>
    <div class="chips wrap">${EXP_CATS.filter(([k]) => !(+b[k] > 0)).map(([k, e, n]) => `<button class="chip" data-bud="${k}">+ ${e} ${n}</button>`).join('')}</div>
    <button class="btn ghost wide" data-planinc>Set planned income</button>`
    : `<p>Plan the month before it starts: give every rupee of income a job (spending, saving or the current Baby Step).</p>${prevB ? '<button class="btn wide" data-copyb>Copy last month\'s budget</button>' : ''}<button class="btn ${prevB ? 'ghost ' : ''}wide" data-newb>Start this month's budget</button>`}</section>
    <section><h2>Transactions <span class="muted">${list.length}</span></h2><ul class="list">${list.slice(0, 60).map(x => { const c = catOf(x.type, x.cat), a = S.item(M, 'accounts', x.account); return `<li><span class="ce">${c[1]}</span><button class="cb txedit" data-txedit="${x.id}"><b>${esc(x.note || c[2])}</b><div class="muted small">${fmtDate(x.date)} · ${a ? esc(a.name) : 'No account'} · ${c[2]}</div></button><b class="${x.type === 'income' ? 'pos' : ''}">${x.type === 'income' ? '+' : '−'}${lkr(x.amt)}</b><button class="x" data-txdel="${x.id}">×</button></li>`; }).join('') || '<li class="muted">Nothing logged this month yet. Tip: tell the ✨ Coach "spent 2400 on groceries".</li>'}</ul></section>`;
  } else {
    const hist = nwHistory(), acc = accts(), ds = debtsOf().sort((a, b) => (a.kind === 'home') - (b.kind === 'home') || (+a.bal || 0) - (+b.bal || 0)), iv = invs();
    const ivIn = iv.reduce((a, i) => a + (+i.invested || 0), 0), ivV = invValue(), gain = ivV - ivIn;
    const firstOpen = ds.find(d => d.kind !== 'home' && +d.bal > 0);
    body = `<section class="card hero center"><div class="muted small">Live net worth</div><div class="display big ${netWorth() >= 0 ? 'pos' : 'neg'}">${lkr(netWorth())}</div><div class="muted small">Bank + wallet ${lkr(liquidBal())} · investments ${lkr(ivV)} · debts −${lkr(sumBal(ds))}</div>${spark(hist.map(h => h.v), 240, 46)}</section>
    <section><div class="row-between"><h2>🏦 Accounts & savings <span class="muted">${lkr(accountSum(acc))}</span></h2><button class="chip" data-transfer>↔ Transfer</button></div><ul class="list">${acc.map(a => `<li data-acc="${a.id}"><div class="cb"><b>${esc(a.name)}</b><div class="muted small">${ACC_KINDS[a.kind] || ''} · updates from transactions</div></div><b>${lkr(accountBal(a))}</b></li>`).join('') || '<li class="muted">Add your bank accounts, cash and your emergency fund.</li>'}</ul>
    <form id="af2" class="qrow add"><select name="kind" class="kind">${Object.entries(ACC_KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input name="name" placeholder="Name" required><input name="bal" type="number" inputmode="decimal" placeholder="LKR" class="num" required><button class="btn round">+</button></form></section>
    <section><h2>⛄ Debt snowball <span class="muted">${lkr(sumBal(ds))}</span></h2><ul class="list">${ds.map(d => `<li class="${+d.bal <= 0 ? 'done' : ''}"><div class="cb"><b>${d === firstOpen ? '🎯 ' : ''}${esc(d.name)}</b><div class="muted small">${DEBT_KINDS[d.kind] || ''}${d.min ? ' · min ' + lkr(d.min) : ''}${d.rate ? ' · ' + d.rate + '%' : ''}</div>${+d.start ? `<span class="mini-bar"><i style="width:${Math.round((1 - (+d.bal || 0) / (+d.start || 1)) * 100)}%"></i></span>` : ''}</div><b>${+d.bal > 0 ? lkr(d.bal) : '💥 Paid'}</b>${+d.bal > 0 ? `<button class="btn sm" data-pay="${d.id}">Pay</button>` : ''}<button class="x" data-ddel2="${d.id}">×</button></li>`).join('') || '<li class="muted">No debts. Add any loans or cards, or enjoy being debt-free 🕊️</li>'}</ul>
    ${firstOpen ? `<p class="muted small">🎯 = attack this one first (smallest balance). Pay minimums on the rest.</p>` : ''}
    <form id="df2" class="stack add"><div class="qrow"><select name="kind" class="kind">${Object.entries(DEBT_KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input name="name" placeholder="e.g. Credit card" required></div><div class="qrow"><input name="bal" type="number" inputmode="decimal" placeholder="Balance LKR" required><input name="min" type="number" inputmode="decimal" placeholder="Min/month"><input name="rate" type="number" step="any" placeholder="Rate %" class="num"><button class="btn round">+</button></div></form></section>
    <section><h2>📈 Investments <span class="muted">${lkr(ivV)}</span></h2>
    ${iv.length ? `<div class="tri"><div><span class="muted small">Put in</span><b>${lkr(ivIn)}</b></div><div><span class="muted small">Worth now</span><b>${lkr(ivV)}</b></div><div><span class="muted small">Growth</span><b class="${gain >= 0 ? 'pos' : 'neg'}">${gain >= 0 ? '+' : ''}${ivIn ? Math.round(gain / ivIn * 1000) / 10 : 0}%</b></div></div>` : ''}
    <ul class="list">${iv.map(i => { const g = (+i.value || 0) - (+i.invested || 0), p = +i.invested ? g / i.invested * 100 : 0; return `<li><div class="cb"><b>${esc(i.name)}</b><div class="muted small">${esc(i.type || '')}${i.upd ? ' · ' + fmtDate(i.upd) : ''}</div>${spark((i.hist || []).map(h => h[1]), 90, 22)}</div><div class="right"><b>${lkr(i.value)}</b><div class="small ${g >= 0 ? 'pos' : 'neg'}">${g >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(p * 10) / 10)}%</div></div><button class="btn sm ghost" data-ival="${i.id}">Update</button><button class="btn sm" data-iadd="${i.id}">+</button></li>`; }).join('') || '<li class="muted">Track FDs, T-bills, unit trusts, CSE shares, gold, EPF…</li>'}</ul>
    <form id="if2" class="stack add"><div class="qrow"><select name="type" class="kind">${INV_TYPES.map(x => `<option>${x}</option>`).join('')}</select><input name="name" placeholder="e.g. NDB unit trust" required></div><div class="qrow"><input name="invested" type="number" inputmode="decimal" placeholder="Put in (LKR)" required><input name="value" type="number" inputmode="decimal" placeholder="Worth now (LKR)"><button class="btn round">+</button></div></form></section>`;
  }
  const el = frame('Money', tabs + body, me);
  if (me === 'akmal') moneyCheck(me);
  bindHerMoney(el, me); bindCheckin(el, me);
  on(el, 'click', '[data-step]', (e, b) => { const s = babySteps().steps[+b.dataset.step - 1]; modal(`<div class="big-emoji">${s.icon}</div><h2 class="display">Step ${s.n}: ${esc(s.title)}</h2><p>${esc(s.sub)}</p>${s.target && !s.forever ? `<div class="xpbar big"><i style="width:${Math.round(s.pct * 100)}%"></i></div>` : ''}<p class="small left">${esc(s.tip)}</p>${s.n === 5 ? '<button class="btn ghost wide" data-kids>Toggle "we have children"</button>' : ''}`); const k = $('[data-kids]'); if (k) k.onclick = () => { S.set(M, 'settings', Object.assign({}, S.get(M, 'settings', {}), { kids: !mset('kids') })); closeModal(); reloadKeep(); }; });
  on(el, 'click', '[data-qm]', (e, b) => { const a = b.dataset.qm; if (a === 'efund') addToKind('emergency', 'Emergency fund'); else if (a === 'debts') go('#money?t=worth'); else if (a === 'log') go('#money?t=month'); else if (a === 'retire') numModal('Monthly retirement investing', 'EPF (8% + 12%) + ETF (3%) + any extra, per month', mset('retire') || '', v => { S.set(M, 'settings', Object.assign({}, S.get(M, 'settings', {}), { retire: v })); reloadKeep(); }); });
  const ms = $('#ms', el); if (ms) ms.onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.set(M, 'settings', { starter: +f.starter || 100000, months: +f.months || 3, retire: +f.retire || 0, homeTarget: +f.homeTarget || 0, eduTarget: +f.eduTarget || 0, kids: !!f.kids }); toast('Targets saved'); reloadKeep(); };
  // month view
  let ty = 'expense', cat = 'food', twho = 'akmal';
  const tx = $('#tx', el);
  if (tx) {
    const drawCats = () => { $('#tcats', el).innerHTML = (ty === 'income' ? INC_CATS : EXP_CATS).map(([k, e2, n], i) => `<button type="button" class="chip ${k === cat ? 'on' : ''}" data-cat="${k}">${e2} ${n}</button>`).join(''); };
    on(tx, 'click', '[data-ty]', (e, b) => { ty = b.dataset.ty; cat = ty === 'income' ? 'salary' : 'food'; $$('[data-ty]', tx).forEach(x => x.classList.toggle('on', x === b)); drawCats(); });
    on(tx, 'click', '[data-cat]', (e, b) => { cat = b.dataset.cat; $$('[data-cat]', tx).forEach(x => x.classList.toggle('on', x === b)); });
    on(tx, 'click', '[data-twho]', (e, b) => { twho = b.dataset.twho; $$('[data-twho]', tx).forEach(x => x.classList.toggle('on', x === b)); });
    tx.onsubmit = e => { e.preventDefault(); const f = formData(e.target); if (!(+f.amt > 0)) return toast('Enter an amount'); logTx(me, { type: ty, amt: +f.amt, cat, note: f.note, date: f.date, who: twho, account: f.account }); setTimeout(reloadKeep, 350); };
  }
  on(el, 'click', '[data-txedit]', (e, b) => editTx(me, b.dataset.txedit));
  on(el, 'click', '[data-txdel]', (e, b) => { S.del(M, 'tx', b.dataset.txdel); toast('Deleted'); reloadKeep(); });
  const curM = param('m') || month();
  on(el, 'click', '[data-newb]', () => { S.set(M, 'budget|' + curM, { _income: Math.round(avgOver('income')) || 0 }); reloadKeep(); });
  on(el, 'click', '[data-copyb]', () => { S.set(M, 'budget|' + curM, Object.assign({}, budgetOf(prevMonth(curM)))); sfx('tick'); reloadKeep(); });
  on(el, 'click', '[data-planinc]', () => numModal('Planned income', 'Total expected income this month (LKR)', (budgetOf(curM) || {})._income || '', v => setBud(me, curM, '_income', v)));
  on(el, 'click', '[data-bud]', (e, b) => { const k = b.dataset.bud, c = catOf('expense', k); numModal(`${c[1]} ${c[2]}`, 'Budget for ' + monthName(curM) + ' (LKR)', (budgetOf(curM) || {})[k] || '', v => setBud(me, curM, k, v)); });
  // worth view
  const af2 = $('#af2', el); if (af2) af2.onsubmit = e => { e.preventDefault(); const f = formData(e.target), v = +f.bal || 0; S.put(M, 'accounts', { name: f.name, kind: f.kind, opening: v, bal: v, upd: today() }); sfx('cash'); reloadKeep(); };
  on(el, 'click', '[data-transfer]', () => transferMoney(me));
  on(el, 'click', '[data-acc]', (e, b) => { const a = S.item(M, 'accounts', b.dataset.acc), old = accountBal(a); numModal(esc(a.name), 'Current balance (LKR)', old, (v, f) => { if (f.del) { if (txs().some(t => t.account === a.id)) return toast('Move or delete this account’s transactions first'); S.del(M, 'accounts', a.id); } else { const up = v > old; S.put(M, 'accounts', Object.assign(a, { opening: v - accountDelta(a.id), bal: v, upd: today() })); if (up) { sfx('cash'); award(me, 'acc|' + a.id + '|' + today(), 5, 1, 'Updated savings', { quiet: true }); } } reloadKeep(); }, '<label class="chk"><input type="checkbox" name="del"> Delete this account</label>'); });
  const df2 = $('#df2', el); if (df2) df2.onsubmit = e => { e.preventDefault(); const f = formData(e.target); S.put(M, 'debts', { name: f.name, kind: f.kind, bal: +f.bal || 0, start: +f.bal || 0, min: +f.min || 0, rate: +f.rate || 0 }); reloadKeep(); };
  on(el, 'click', '[data-pay]', (e, b) => { const d = S.item(M, 'debts', b.dataset.pay); numModal('Pay ' + esc(d.name), `Amount paid (balance ${lkr(d.bal)})`, d.min || '', v => { toast(payDebt(me, d.id, v)); reloadKeep(); }); });
  on(el, 'click', '[data-ddel2]', (e, b) => { S.del(M, 'debts', b.dataset.ddel2); reloadKeep(); });
  const if2 = $('#if2', el); if (if2) if2.onsubmit = e => { e.preventDefault(); const f = formData(e.target); const v = +f.value || +f.invested || 0; S.put(M, 'invest', { name: f.name, type: f.type, invested: +f.invested || 0, value: v, upd: today(), hist: [[today(), v]] }); sfx('coin'); reloadKeep(); };
  on(el, 'click', '[data-ival]', (e, b) => { const i = S.item(M, 'invest', b.dataset.ival); numModal('Update ' + esc(i.name), 'What is it worth today? (LKR)', i.value, (v, f) => { if (f.del) S.del(M, 'invest', i.id); else { const up = v > (+i.value || 0); S.put(M, 'invest', Object.assign(i, { value: v, upd: today(), hist: (i.hist || []).concat([[today(), v]]).slice(-24) })); sfx(up ? 'coin' : 'tick'); } reloadKeep(); }, '<label class="chk"><input type="checkbox" name="del"> Delete this investment</label>'); });
  on(el, 'click', '[data-iadd]', (e, b) => { const i = S.item(M, 'invest', b.dataset.iadd); numModal('Add money to ' + esc(i.name), 'Amount added from your bank (LKR)', '', v => { const nv = (+i.value || 0) + v, a = accts('bank')[0] || accts('cash')[0]; S.put(M, 'invest', Object.assign(i, { invested: (+i.invested || 0) + v, value: nv, upd: today(), hist: (i.hist || []).concat([[today(), nv]]).slice(-24) })); if (a) S.put(M, 'tx', { type: 'transfer_out', amt: v, account: a.id, pair: 'inv|' + i.id + '|' + Date.now().toString(36), date: today(), who: me, note: 'Invested in ' + i.name }); award(me, 'inv|' + i.id + '|' + today(), 10, 3, 'Invested', { quiet: true }); sfx('coin'); floatText('📈 +' + lkr(v)); reloadKeep(); }); });
  // Jumana's own money view
  if (t === 'her') {
    let hty = 'expense', hcat = 'food';
    const htx = $('#htx', el);
    if (htx) {
      const drawCats = () => { $('#htcats', el).innerHTML = (hty === 'income' ? INC_CATS : EXP_CATS).map(([k, e2, n], i) => `<button type="button" class="chip ${k === hcat ? 'on' : ''}" data-cat="${k}">${e2} ${n}</button>`).join(''); };
      on(htx, 'click', '[data-ty]', (e, b) => { hty = b.dataset.ty; hcat = hty === 'income' ? 'salary' : 'food'; $$('[data-ty]', htx).forEach(x => x.classList.toggle('on', x === b)); drawCats(); });
      on(htx, 'click', '[data-cat]', (e, b) => { hcat = b.dataset.cat; $$('[data-cat]', htx).forEach(x => x.classList.toggle('on', x === b)); });
      htx.onsubmit = e => { e.preventDefault(); const f = formData(e.target); if (!(+f.amt > 0)) return toast('Enter an amount'); logTx(me, { type: hty, amt: +f.amt, cat: hcat, note: f.note, date: f.date, who: 'jumana', account: f.account }, HM); setTimeout(reloadKeep, 350); };
    }
    on(el, 'click', '[data-htxedit]', (e, b) => editTx(me, b.dataset.htxedit, HM));
    on(el, 'click', '[data-htxdel]', (e, b) => { S.del(HM, 'tx', b.dataset.htxdel); toast('Deleted'); reloadKeep(); });
    const haf = $('#haf', el); if (haf) haf.onsubmit = e => { e.preventDefault(); const f = formData(e.target), v = +f.bal || 0; S.put(HM, 'accounts', { name: f.name, kind: f.kind, opening: v, bal: v, upd: today() }); sfx('cash'); reloadKeep(); };
    on(el, 'click', '[data-hacc]', (e, b) => { const a = S.item(HM, 'accounts', b.dataset.hacc), old = accountBal(a, HM); numModal(esc(a.name), 'Current balance (LKR)', old, (v, f) => { if (f.del) { if (txs(null, HM).some(t => t.account === a.id)) return toast('Move or delete this account’s transactions first'); S.del(HM, 'accounts', a.id); } else S.put(HM, 'accounts', Object.assign(a, { opening: v - accountDelta(a.id, HM), bal: v, upd: today() })); reloadKeep(); }, '<label class="chk"><input type="checkbox" name="del"> Delete this account</label>'); });
  }
}
function quickMoneyBtns(cur) {
  const b = { 1: [['efund', '🛟 Add to emergency fund'], ['log', '📝 Log spending']], 2: [['debts', '⛄ Pay a debt'], ['log', '📝 Log spending']], 3: [['efund', '🛟 Add to emergency fund']], 4: [['retire', '🌱 Set retirement investing']], 5: [['log', '📝 Log spending']], 6: [['debts', '🏡 Home loan / fund']], 7: [['log', '📝 Log giving']] }[cur.n] || [];
  return `<div class="chips wrap">${b.map(([k, l]) => `<button class="chip on" data-qm="${k}">${l}</button>`).join('')}</div>`;
}
function addToKind(kind, defName, doc = M) {
  const old = accts(kind, doc)[0];
  numModal(old ? 'Add to ' + esc(old.name) : 'Start your ' + defName, old ? `Move from bank/wallet (now ${lkr(accountBal(old, doc))})` : 'Move from bank/wallet (LKR)', '', v => {
    const me = S.me, dest = old || S.put(doc, 'accounts', { name: defName, kind, opening: 0, bal: 0, upd: today() });
    const src = accts(null, doc).find(x => x.id !== dest.id && (x.kind === 'bank' || x.kind === 'cash'));
    if (src) { const k = 'save|' + kind + '|' + Date.now().toString(36); S.put(doc, 'tx', { type: 'transfer_out', amt: v, account: src.id, pair: k, date: today(), who: me, note: 'To ' + defName }); S.put(doc, 'tx', { type: 'transfer_in', amt: v, account: dest.id, pair: k, date: today(), who: me, note: 'From ' + src.name }); }
    else S.put(doc, 'accounts', Object.assign(dest, { opening: (+dest.opening || 0) + v, bal: accountBal(dest, doc) + v, upd: today() }));
    award(me, 'save|' + kind + '|' + today(), 8, 2, 'Saved money', { quiet: true }); sfx('coin'); floatText('🛟 +' + lkr(v)); reloadKeep();
  });
}
function setBud(me, m, k, v, doc = M) {
  const b = Object.assign({}, budgetOf(m, doc) || {}); b[k] = Math.max(0, +v || 0); S.set(doc, 'budget|' + m, b);
  const planned = Object.keys(b).filter(x => x !== '_income').reduce((a, x) => a + (+b[x] || 0), 0);
  if (+b._income > 0 && planned === +b._income) { const z = S.get(doc, 'zbb', {}); if (!z[m]) { z[m] = true; S.set(doc, 'zbb', z); } if (award(me, 'zbb|' + m, 40, 10, 'Every rupee has a job', { quiet: true })) celebrate('🧮', 'Every rupee has a job!', 'Your whole income is planned for the month. Budget boss. +40 XP · +10 💗', 'fanfare'); }
  sfx('tick'); reloadKeep();
}
