// ---------- KIND & HONEST: feedback between spouses (gentle start-up) + an honest AI review ----------
const HARSH = [/\balways\b/i, /\bnever\b/i, /\blazy\b/i, /\bselfish\b/i, /\bstupid\b/i, /\buseless\b/i, /\bwhat'?s wrong with you\b/i, /\byou should\b/i, /\bannoying\b/i, /\bhate\b/i];
const FB_REACT = [['thanks', '💗 Thank you for telling me'], ['work', '🛠️ I\'ll work on it'], ['talk', '☕ Let\'s talk about it'], ['hug', '🤗 Hug first, then talk']];
let fbAI = '', fbBusy = false, fbDraft = null;
function feedbackView(me) {
  const you = other(me);
  const all = S.list('shared', 'feedback').sort((a, b) => b.u - a.u);
  const inbox = all.filter(f => f.to === me), sent = all.filter(f => f.from === me);
  const unread = inbox.filter(f => !f.react);
  const askOpen = S.list('shared', 'fbask').filter(a => a.to === me && !a.done);
  const card = (f, mine) => `<div class="fbcard ${f.react ? '' : 'new'}">
    <div class="muted small">${mine ? 'You → ' + NAME[f.to] : NAME[f.from] + ' → you'} · ${fmtDate(f.date)}</div>
    <p>💗 <b>I appreciate</b> ${esc(f.appr)}</p>
    ${f.feel ? `<p>🌱 <b>I feel</b> ${esc(f.feel)}${f.when ? ` <b>when</b> ${esc(f.when)}` : ''}</p>` : ''}
    ${f.wish ? `<p>✨ <b>I'd love</b> ${esc(f.wish)}</p>` : ''}
    ${f.help ? `<p>🤝 <b>How I can help:</b> ${esc(f.help)}</p>` : ''}
    ${f.react ? `<div class="tag">${esc((FB_REACT.find(r => r[0] === f.react) || ['', ''])[1])}</div>` : mine ? '<div class="muted small">Waiting for a reply 💭</div>' : `<div class="chips wrap">${FB_REACT.map(([k, l]) => `<button class="chip" data-react="${f.id}|${k}">${l}</button>`).join('')}</div>`}
  </div>`;
  const el = frame('Us', `${usSeg('#feedback')}
  <section class="card hero"><div class="display" style="font-size:20px">Kind &amp; honest 🕊️</div>
  <p class="small">A safe place to say the real thing, gently. Start with something you appreciate, talk about how <i>you</i> feel (not what they "always" do), and ask for one small change. Small, kind feedback often keeps big fights from building up.</p>
  <p class="muted small">Only the two of you can see this. Reply with a reaction; deeper talks are better face to face.</p></section>
  ${askOpen.length ? `<section class="card note-in" style="animation:none"><b>🙋 ${NAME[you]} asked for your feedback</b><span class="muted small">"${esc(askOpen[0].q)}"</span></section>` : ''}
  ${unread.length ? `<section><h2>For you <span class="tag hot">${unread.length} new</span></h2>${unread.map(f => card(f, false)).join('')}</section>` : ''}
  <section class="card"><h2>✍️ Give ${NAME[you]} feedback</h2><form id="fb" class="stack">
  <label>💗 I appreciate… <span class="muted small">(required: start with something real)</span><textarea name="appr" rows="2" required placeholder="how you made tea after my long day">${esc(fbDraft && fbDraft.appr || '')}</textarea></label>
  <label>🌱 I feel…<input name="feel" placeholder="a bit tired / unheard / stressed" value="${esc(fbDraft && fbDraft.feel || '')}"></label>
  <label>…when<input name="when" placeholder="the dishes are left till morning" value="${esc(fbDraft && fbDraft.when || '')}"></label>
  <label>✨ I'd love…<input name="wish" placeholder="us to clear up together after dinner" value="${esc(fbDraft && fbDraft.wish || '')}"></label>
  <label>🤝 How I can help <span class="muted small">(optional)</span><input name="help" placeholder="I'll wash, you dry?" value="${esc(fbDraft && fbDraft.help || '')}"></label>
  <div id="fbwarn" class="small"></div>
  <div class="row2"><button type="button" class="btn ghost" data-soften>🪄 Make it kinder</button><button class="btn">Send 🕊️</button></div></form></section>
  <section class="card"><h2>🙋 Ask ${NAME[you]} for feedback</h2><div class="chips wrap">${['How can I be a better ' + (me === 'akmal' ? 'husband' : 'wife') + ' this week?', 'What\'s one thing I do that stresses you?', 'What should I keep doing?', 'How can I help more at home?'].map(q => `<button class="chip" data-ask="${esc(q)}">${esc(q)}</button>`).join('')}</div></section>
  <section class="card"><h2>🪞 Honest review of my week</h2><p class="muted small">The coach reads your tasks, habits, money and time and gives you kind but honest feedback: what's working, what isn't, and one thing to change.</p>
  <button class="btn wide" data-review ${fbBusy ? 'disabled' : ''}>${fbBusy ? 'Thinking…' : 'Give me honest feedback'}</button>
  ${fbAI ? `<div class="msg ai" style="max-width:100%;margin-top:10px">${esc(fbAI).replace(/\n/g, '<br>')}</div>` : ''}</section>
  ${inbox.filter(f => f.react).length || sent.length ? `<section><h2>History</h2>${all.filter(f => f.react || f.from === me).slice(0, 20).map(f => card(f, f.from === me)).join('')}</section>` : ''}`, me);
  const form = $('#fb', el);
  const check = () => { const t = Object.values(formData(form)).join(' '); const hit = HARSH.filter(r => r.test(t)).map(r => r.source.replace(/\\b|\\/g, '').replace(/'\?/, "'")); $('#fbwarn', el).innerHTML = hit.length ? `<span class="warn">Gentle tip: words like <b>${esc(hit.join(', '))}</b> can feel like an attack. Try describing one moment and how you felt.</span>` : ''; };
  form.addEventListener('input', () => { fbDraft = formData(form); check(); });
  form.onsubmit = e => {
    e.preventDefault(); const f = formData(form);
    if (!f.feel && !f.wish) return toast('Add how you feel or what you\'d love');
    S.put('shared', 'feedback', Object.assign(f, { from: me, to: you, date: today(), react: '' }));
    S.list('shared', 'fbask').filter(a => a.to === me && !a.done).forEach(a => S.put('shared', 'fbask', Object.assign(a, { done: true })));
    award(me, 'fbgive|' + today(), 15, 4, 'Gave kind feedback'); sfx('love'); burst(30); fbDraft = null; toast('Sent with love 🕊️'); reloadKeep();
  };
  on(el, 'click', '[data-soften]', async b0 => {
    const f = formData(form); if (!Object.values(f).join('').trim()) return toast('Write something first');
    const b = $('[data-soften]', el); b.textContent = '…'; b.disabled = true;
    try {
      const txt = await askCoachRaw([{ role: 'system', content: 'You help a married couple give feedback using a gentle start-up (Gottman): appreciation first, "I feel... when... I would love...", no blame, no "always/never", specific and small. Keep their meaning and honesty; do not water down the actual request. Reply ONLY with JSON {"appr":"","feel":"","when":"","wish":"","help":""}. Short phrases, no leading "I appreciate/I feel" words.' }, { role: 'user', content: JSON.stringify(f) }]);
      const j = JSON.parse((txt.content || '').slice(txt.content.indexOf('{'), txt.content.lastIndexOf('}') + 1));
      fbDraft = Object.assign({}, f, j); reloadKeep(); toast('🪄 Softened. Edit anything you like.');
    } catch (er) { toast(er.message || 'Could not soften right now'); b.textContent = '🪄 Make it kinder'; b.disabled = false; }
  });
  on(el, 'click', '[data-react]', (e, b) => { const [id, k] = b.dataset.react.split('|'); const f = S.item('shared', 'feedback', id); S.put('shared', 'feedback', Object.assign(f, { react: k, reactAt: today() })); award(me, 'fbtake|' + id, 15, 4, 'Received feedback with grace'); sfx('love'); burst(25); if (k === 'work' && f.wish) addTask({ title: f.wish, who: me, due: '', notes: 'From ' + NAME[f.from] + "'s kind feedback" }); reloadKeep(); });
  on(el, 'click', '[data-ask]', (e, b) => { S.put('shared', 'fbask', { from: me, to: you, q: b.dataset.ask, date: today(), done: false }); award(me, 'fbask|' + today(), 5, 1, 'Asked for feedback'); toast('Asked ' + NAME[you] + ' 🙋'); });
  on(el, 'click', '[data-review]', async () => {
    fbBusy = true; fbAI = ''; reloadKeep();
    try {
      const m = await askCoachRaw([{ role: 'system', content: `You are a warm but honest life coach. Give ${NAME[me]} kind but honest feedback on their last 7 days, based ONLY on the data. Format: "- What's working:" (2 bullets), "- Honestly:" (1-2 bullets naming the real pattern, e.g. overdue tasks, habit gaps, overspending, overload), "- One thing to try this week:" (1 specific, small action). Be specific with numbers. No shaming, no flattery, under 120 words, plain text.` }, { role: 'user', content: snapshot(me) }]);
      fbAI = m.content || 'No feedback this time.'; award(me, 'fbreview|' + weekKey(), 10, 2, 'Asked for honest feedback', { quiet: true });
    } catch (er) { fbAI = er.message; }
    fbBusy = false; if (view === 'feedback') reloadKeep();
  });
}
