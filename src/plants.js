// ---------- PLANTS: grow anything, with an AI plant expert ----------
const P = 'shared';
const LIGHT = { full: '☀️ Full sun (6h+)', part: '⛅ Part sun', bright: '🪟 Bright indirect', low: '🌥️ Low light' };
const PLANT_STAGES = ['🌰', '🌱', '🌿', '🪴', '🌳', '🌸'];
let plantAns = '', plantBusy = false;
function plantsList() { return S.list(P, 'plants').sort((a, b) => plantDue(a) - plantDue(b) || a.u - b.u); }
function lastOf(p, kind) { const xs = (p.log || []).filter(l => l[1] === kind).map(l => l[0]).sort(); return xs[xs.length - 1] || p.since || today(); }
function plantDue(p) { const ev = +p.water || 0; return ev ? ev - -daysUntil(lastOf(p, 'water')) : 99; }
function plantStage(p) { const n = (p.log || []).length; return Math.min(PLANT_STAGES.length - 1, Math.floor(Math.sqrt(n))); }
async function askPlantExpert(prompt, sys) {
  const msgs = [{ role: 'system', content: sys || `You are a world-class horticulturist and friendly plant coach for Jumana, who lives in Sri Lanka (tropical: wet/dry zones, monsoons May–Sep SW and Oct–Jan NE, hot humid lowlands, cool hill country). Give practical, specific, accurate advice for growing ANY plant on Earth (houseplants, herbs, vegetables, fruit trees, flowers, succulents, orchids, bonsai, aquatic). Say plainly if a plant struggles in Sri Lanka's climate and how to adapt (shade cloth, hill-country, AC room, potting mix). Use locally available materials (coir dust, cow dung compost, Albert's solution, neem oil). If something is toxic to pets or children, mention it. Be concise: short "- " bullets, no markdown headings, no tables.` }, { role: 'user', content: prompt }];
  const m = await askCoachRaw(msgs);
  return m.content || '';
}
async function askCoachRaw(messages) {
  const gk = S.get('shared', 'groqKey', '') || localStorage.getItem('ow.groq');
  if (gk) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + gk, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openai/gpt-oss-120b', messages, max_tokens: 1400, temperature: 0.3 }) }).catch(() => { throw new Error("You're offline. The plant expert needs internet."); });
    const j = await r.json().catch(() => ({}));
    if (r.status === 429) { await new Promise(res => setTimeout(res, 8000)); return askCoachRaw(messages); }
    if (!r.ok || !j.choices) throw new Error((j.error && j.error.message) || 'The plant expert is unavailable. Try again.');
    return j.choices[0].message || {};
  }
  const r = await fetch(S.fnUrl + 'ourweek-coach', { method: 'POST', headers: { apikey: S.key, Authorization: 'Bearer ' + await S.token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) }).catch(() => { throw new Error("You're offline."); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Unavailable. Try again.');
  return j.message;
}
async function plantCarePlan(name, where) {
  const sys = 'You are a horticulture expert for Sri Lanka. Reply ONLY with compact JSON, no prose.';
  const txt = await askPlantExpert(`Plant: "${name}". Grown: ${where || 'at home in Sri Lanka (Colombo area unless stated)'}.
Return JSON: {"common":"","latin":"","emoji":"one emoji","water_days":number (how often to water in Sri Lanka's climate),"feed_days":number,"light":"full|part|bright|low","difficulty":"easy|medium|hard","sl_fit":"great|ok|tricky","care":["5-7 short specific care tips for growing it in Sri Lanka"],"watch_for":["2-3 common problems + fix"],"toxic_pets":true|false}`, sys);
  const s = txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1);
  return JSON.parse(s);
}
function plantsView(me) {
  const ps = plantsList(), due = ps.filter(p => plantDue(p) <= 0);
  const xp = S.list(me, 'xp').filter(x => /^plant\|/.test(x.id)).length;
  const el = frame('Plants', `
  <section class="card hero"><div class="row-between"><div><div class="display big">🌿 ${ps.length} plant${ps.length === 1 ? '' : 's'}</div><div class="muted small">${due.length ? `💧 ${due.length} thirsty today` : ps.length ? 'Everyone is happy 😌' : 'Your garden starts here'}</div></div><div class="nwbox"><div class="muted small">Plant parent level</div><b>${Math.floor(Math.sqrt(xp)) + 1}</b><div class="muted small">${xp} care actions</div></div></div>
  ${due.length > 1 ? '<button class="btn wide" data-waterall>💧 Water all thirsty plants</button>' : ''}</section>
  <section class="card"><h2>➕ Add a plant (any plant in the world)</h2><form id="pf" class="stack"><div class="qrow"><input name="name" placeholder="Plant name, e.g. curry leaf" required><button class="btn round">+</button></div>
  <input name="where" placeholder="Where? (balcony, garden…)"><p class="muted small">The plant expert writes a care plan for Sri Lanka's climate: watering, light, feeding and what to watch for.</p></form></section>
  <section><h2>My garden</h2><div class="plants">${ps.map(p => { const d = plantDue(p); return `<div class="pcard ${d <= 0 ? 'thirsty' : ''}" data-p="${p.id}"><div class="pe">${esc(p.emoji || '🪴')}<span class="pst">${PLANT_STAGES[plantStage(p)]}</span></div><b>${esc(p.nick || p.common || p.name)}</b><span class="muted small">${d <= 0 ? '💧 Water today' : d === 99 ? 'Set a schedule' : `💧 in ${d}d`}</span><button class="btn sm ${d <= 0 ? '' : 'ghost'}" data-water="${p.id}">💧 Water</button></div>`; }).join('') || empty('🪴', 'Add your first plant above.')}</div></section>
  <section class="card"><h2>🧑‍🌾 Ask the plant expert</h2><form id="pq" class="stack"><textarea name="q" rows="2" placeholder="e.g. Why are my money plant's leaves yellow?" required></textarea><button class="btn wide">Ask 🌱</button></form><div id="pans">${plantBusy ? '<div class="msg ai typing"><i></i><i></i><i></i></div>' : plantAns ? `<div class="msg ai">${esc(plantAns).replace(/\n/g, '<br>')}</div>` : ''}</div></section>`, me, { back: '#more' });
  const pf = $('#pf', el);
  pf.onsubmit = async e => {
    e.preventDefault(); const f = formData(e.target); const btn = $('button', pf); btn.disabled = true; btn.textContent = '…';
    toast('🧑‍🌾 Writing a care plan…');
    let plan = {};
    try { plan = await plantCarePlan(f.name, f.where); } catch (er) { toast('Added. Care plan needs internet/AI: ' + er.message.slice(0, 50)); }
    const p = S.put(P, 'plants', { name: f.name, where: f.where, since: today(), common: plan.common || f.name, latin: plan.latin || '', emoji: plan.emoji || '🪴', water: +plan.water_days || 3, feed: +plan.feed_days || 30, light: plan.light || '', diff: plan.difficulty || '', fit: plan.sl_fit || '', care: plan.care || [], watch: plan.watch_for || [], toxic: !!plan.toxic_pets, log: [] });
    award(me, 'plant|new|' + p.id, 10, 2, 'New plant', { quiet: true }); sfx('sprout'); burst(30); reloadKeep(); setTimeout(() => openPlant(p.id, me), 400);
  };
  on(el, 'click', '[data-water]', (e, b) => { e.stopPropagation(); careAct(me, b.dataset.water, 'water', e); setTimeout(reloadKeep, 300); });
  on(el, 'click', '[data-waterall]', () => { due.forEach(p => careAct(me, p.id, 'water')); sfx('water'); burst(30); toast(`💧 Watered ${due.length} plants`); setTimeout(reloadKeep, 300); });
  on(el, 'click', '[data-p]', (e, b) => openPlant(b.dataset.p, me));
  $('#pq', el).onsubmit = async e => {
    e.preventDefault(); const q = formData(e.target).q;
    const ctx = ps.length ? `\n(My plants: ${ps.map(p => p.common || p.name).join(', ')})` : '';
    plantBusy = true; plantAns = ''; reloadKeep();
    try { plantAns = await askPlantExpert(q + ctx); award(me, 'plant|ask|' + today(), 5, 1, 'Asked the plant expert', { quiet: true }); } catch (er) { plantAns = er.message; }
    plantBusy = false; if (view === 'plants') reloadKeep();
  };
}
function careAct(me, id, kind, ev) {
  const p = S.item(P, 'plants', id); if (!p) return;
  const log = (p.log || []).filter(l => !(l[0] === today() && l[1] === kind)).concat([[today(), kind, me]]).slice(-200);
  S.put(P, 'plants', Object.assign(p, { log }));
  award(me, 'plant|' + kind + '|' + id + '|' + today(), kind === 'water' ? 3 : 5, 1, (kind === 'water' ? 'Watered ' : 'Cared for ') + (p.nick || p.common || p.name), ev ? { x: ev.clientX, y: ev.clientY - 30 } : { quiet: true });
  if (kind === 'water') sfx('water'); else sfx('sprout');
}
function openPlant(id, me) {
  const p = S.item(P, 'plants', id); if (!p) return;
  const d = plantDue(p);
  const m = modal(`<div class="big-emoji">${esc(p.emoji || '🪴')}</div><h2 class="display">${esc(p.nick || p.common || p.name)}</h2>
  <p class="muted small">${p.latin ? '<i>' + esc(p.latin) + '</i> · ' : ''}${p.light ? LIGHT[p.light] || esc(p.light) : ''}${p.diff ? ' · ' + esc(p.diff) : ''}${p.fit ? ' · Sri Lanka fit: ' + esc(p.fit) : ''}${p.toxic ? ' · ⚠️ toxic to pets' : ''}</p>
  <div class="chips wrap center-chips"><button class="chip on" data-act="water">💧 Water</button><button class="chip" data-act="feed">🧪 Feed</button><button class="chip" data-act="prune">✂️ Prune</button><button class="chip" data-act="repot">🪴 Repot</button><button class="chip" data-act="new">🌱 New leaf!</button><button class="chip" data-act="flower">🌸 Flowered!</button></div>
  <p class="small">${d === 99 ? '' : d <= 0 ? '💧 Water today' : `💧 Next water in ${d} days`} · every <input class="num inl" type="number" min="1" id="pw" value="${p.water || 3}"> days</p>
  ${(p.care || []).length ? `<div class="left"><h2>How to grow it</h2><ul class="tips">${p.care.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
  ${(p.watch || []).length ? `<div class="left"><h2>Watch for</h2><ul class="tips">${p.watch.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
  <div class="left"><h2>Diary</h2><p class="small muted">${(p.log || []).slice(-8).reverse().map(l => `${fmtDate(l[0])} ${({ water: '💧', feed: '🧪', prune: '✂️', repot: '🪴', new: '🌱', flower: '🌸' })[l[1]] || ''}`).join(' · ') || 'No care logged yet.'}</p></div>
  <div class="qrow"><input id="pnick" placeholder="Give it a nickname" value="${esc(p.nick || '')}"><button class="btn sm ghost" data-nick>Save</button></div>
  <div class="row2"><button class="btn ghost" data-replan>🧑‍🌾 Refresh care plan</button><button class="btn ghost" data-pdel>🗑️ Remove</button></div>`);
  on(m, 'click', '[data-act]', (e, b) => { careAct(me, id, b.dataset.act, e); if (b.dataset.act === 'flower' || b.dataset.act === 'new') burst(30); b.classList.add('pop'); setTimeout(() => { closeModal(); reloadKeep(); }, 500); });
  $('#pw', m).onchange = e => { S.put(P, 'plants', Object.assign(S.item(P, 'plants', id), { water: Math.max(1, +e.target.value || 3) })); };
  $('[data-nick]', m).onclick = () => { S.put(P, 'plants', Object.assign(S.item(P, 'plants', id), { nick: $('#pnick', m).value.trim() })); closeModal(); reloadKeep(); };
  $('[data-pdel]', m).onclick = () => { S.del(P, 'plants', id); closeModal(); reloadKeep(); };
  $('[data-replan]', m).onclick = async e => { e.target.textContent = '…'; try { const plan = await plantCarePlan(p.name, p.where); S.put(P, 'plants', Object.assign(S.item(P, 'plants', id), { common: plan.common || p.common, latin: plan.latin || p.latin, emoji: plan.emoji || p.emoji, water: +plan.water_days || p.water, feed: +plan.feed_days || p.feed, light: plan.light || p.light, diff: plan.difficulty || p.diff, fit: plan.sl_fit || p.fit, care: plan.care || p.care, watch: plan.watch_for || p.watch, toxic: !!plan.toxic_pets })); closeModal(); openPlant(id, me); } catch (er) { toast(er.message); e.target.textContent = '🧑‍🌾 Refresh care plan'; } };
}
