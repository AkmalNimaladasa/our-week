// ---------- HER MONEY (optional): Jumana's own savings, hers to keep; investing for our future only if she wants ----------
// Islamic note shown in-app: the husband provides (nafaqah); a wife's earnings are her own. Nothing here is required of her.
const HER = 'jumana';
function herPots() { return S.list(HER, 'pots'); }
function herTotal() { return herPots().reduce((a, p) => a + (+p.bal || 0), 0); }
function herMoney(me) {
  const isHer = me === 'jumana', pots = herPots(), shown = S.get(HER, 'shareMoney', true);
  const ideas = [['🌱', 'My savings'], ['🕌', 'Hajj / Umrah fund'], ['🎓', 'My studies'], ['🪙', 'Gold'], ['🏡', 'Our future home (my share)'], ['🤲', 'Sadaqah jar']];
  if (!isHer && !shown) return `<section class="card center"><div class="big-emoji">🔒</div><p>Jumana keeps her money private. That's her right 💜</p></section>`;
  return `<section class="card hero"><div class="row-between"><div><div class="display h-title">${isHer ? 'My money' : "Jumana's money"} 💜</div><div class="muted small">${isHer ? 'Yours to keep. Akmal provides for the home (nafaqah), so this is extra, only if you want.' : 'Hers to keep. Encourage, never pressure.'}</div></div><div class="nwbox"><div class="muted small">Total</div><b>${lkr(herTotal())}</b></div></div></section>
  <div class="needs">${pots.map(p => `<div class="need" data-pot="${p.id}"><span class="ne">${esc(p.emoji)}</span><div class="nb2"><b>${esc(p.name)}</b>${+p.goal ? `<span class="mini-bar"><i style="width:${Math.min(100, Math.round((+p.bal || 0) / p.goal * 100))}%"></i></span><span class="muted small">${lkr(p.bal)} of ${lkr(p.goal)}</span>` : `<span class="muted small">${lkr(p.bal)}</span>`}</div>${isHer ? `<button class="btn sm" data-potadd="${p.id}">+ Add</button>` : ''}</div>`).join('') || `<div class="empty"><div class="big-emoji">🌱</div><p>${isHer ? 'Start a pot if you like. No pressure at all.' : 'Nothing here yet.'}</p></div>`}</div>
  ${isHer ? `<section><h2>Start a pot</h2><div class="chips wrap">${ideas.filter(([, n]) => !pots.some(p => p.name === n)).map(([e, n]) => `<button class="chip" data-potnew="${esc(e)}|${esc(n)}">${e} ${esc(n)}</button>`).join('')}</div>
  <label class="chk small" style="margin-top:12px"><input type="checkbox" id="share" ${shown ? 'checked' : ''}> Let Akmal see my totals</label></section>` : ''}`;
}
function bindHerMoney(el, me) {
  on(el, 'click', '[data-potnew]', (e, b) => { const [em, n] = b.dataset.potnew.split('|'); numModal(em + ' ' + n, 'Goal (optional, LKR)', '', v => { S.put(HER, 'pots', { name: n, emoji: em, bal: 0, goal: v || 0 }); sfx('sprout'); reloadKeep(); }); });
  on(el, 'click', '[data-potadd]', (e, b) => { e.stopPropagation(); const p = S.item(HER, 'pots', b.dataset.potadd); numModal('Add to ' + esc(p.name), 'Amount (LKR)', '', v => { const nb = (+p.bal || 0) + v; S.put(HER, 'pots', Object.assign(p, { bal: nb })); award(me, 'pot|' + p.id + '|' + today(), 8, 2, 'Saved for ' + p.name, { quiet: true }); sfx('coin'); floatText('💜 +' + lkr(v)); if (+p.goal && nb >= +p.goal && (+p.bal - v) < +p.goal) celebrate(p.emoji, 'Goal reached!', `<b>${esc(p.name)}</b> is fully funded. Masha'Allah! 🎉`, 'fanfare'); reloadKeep(); }); });
  on(el, 'click', '[data-pot]', (e, b) => { if (me !== 'jumana') return; const p = S.item(HER, 'pots', b.dataset.pot); numModal(esc(p.name), 'Balance now (LKR)', p.bal, (v, f) => { if (f.del) S.del(HER, 'pots', p.id); else S.put(HER, 'pots', Object.assign(p, { bal: v })); reloadKeep(); }, '<label class="chk"><input type="checkbox" name="del"> Delete this pot</label>'); });
  const sh = $('#share', el); if (sh) sh.onchange = e => S.set(HER, 'shareMoney', e.target.checked);
}

// ---------- weekly money check-in: accountability for both, Akmal leads ----------
function moneyCheckin(me) {
  const wk = weekKey(), mine = S.item(M, 'mcheck', wk + '|akmal'), herNote = S.item(M, 'mcheck', wk + '|jumana');
  const spent = txs().filter(t => t.type === 'expense' && t.date >= wk).reduce((a, t) => a + (+t.amt || 0), 0);
  const bs = babySteps().cur;
  if (me === 'akmal') return `<section class="card"><h2>🤝 Weekly money check-in</h2>${mine ? `<p>✓ Done this week: <b>${esc(mine.did)}</b>${mine.next ? ` · Next: ${esc(mine.next)}` : ''}</p>${herNote ? `<div class="ans">${avatar('jumana', 22)} ${esc(herNote.text)}</div>` : '<p class="muted small">Jumana can leave a note or encouragement.</p>'}`
    : `<p class="muted small">Spent ${lkr(spent)} since Monday · on Baby Step ${bs.n}. One minute, keeps you honest 💪</p><form id="mc" class="stack"><input name="did" placeholder="What did I do for our money this week?" required><input name="next" placeholder="One step for next week"><button class="btn wide">Check in +25 XP</button></form>`}</section>`;
  return `<section class="card"><h2>🤝 Akmal's weekly money check-in</h2>${mine ? `<div class="ans">${avatar('akmal', 22)} ${esc(mine.did)}${mine.next ? ` → next: ${esc(mine.next)}` : ''}</div>` : `<p class="muted small">Akmal hasn't checked in this week yet.</p><button class="btn sm ghost" data-nudge>👋 Nudge him gently</button>`}
  ${herNote ? `<p class="muted small">Your note: ${esc(herNote.text)}</p>` : `<form id="mcj" class="qrow"><input name="t" placeholder="Encourage him or share a thought"><button class="btn round">➤</button></form>`}</section>`;
}
function bindCheckin(el, me) {
  const wk = weekKey();
  const f = $('#mc', el); if (f) f.onsubmit = e => { e.preventDefault(); const x = formData(f); S.put(M, 'mcheck', { id: wk + '|akmal', did: x.did, next: x.next, date: today() }); award(me, 'mcheck|' + wk, 25, 6, 'Money check-in'); burst(40); sfx('fanfare'); notifyPartner('🤝 Akmal checked in on our money', x.did.slice(0, 120), '#money'); reloadKeep(); };
  const g = $('#mcj', el); if (g) g.onsubmit = e => { e.preventDefault(); const t = formData(g).t; if (!t) return; S.put(M, 'mcheck', { id: wk + '|jumana', text: t, date: today() }); award(me, 'mnote|' + wk, 5, 2, 'Money encouragement'); notifyPartner('💜 Jumana on our money', t.slice(0, 120), '#money'); sfx('love'); reloadKeep(); };
  const n = $('[data-nudge]', el); if (n) n.onclick = () => { notifyPartner('👋 Money check-in time', 'Jumana would love a 1-minute update on our money 💜', '#money'); toast('Gentle nudge sent 💜'); n.disabled = true; };
}
