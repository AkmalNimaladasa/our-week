// Our Week: login (Supabase Auth REST) + 3 synced documents (shared, jumana, akmal) in table public.hh_docs.
// Row-level security only lets the two household emails read/write. The publishable key is public by design.
(() => {
'use strict';
const URL_ = 'https://hjfnvsgvngydhhiimbis.supabase.co';
const KEY = 'sb_publishable_aPecuK6TbEHciXXZq4arAg_ytCiStQT';
const PEOPLE = { 'akmal.yasaz@gmail.com': 'akmal', 'jumanakareemjk@gmail.com': 'jumana' };
const DOCS = ['shared', 'jumana', 'akmal', 'money'];
const SK = 'ow.auth';
let sess = null; try { sess = JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) {}
const keep = () => sess ? localStorage.setItem(SK, JSON.stringify(sess)) : localStorage.removeItem(SK);
const listeners = []; const emit = () => listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } });

const MSG = {
  invalid_credentials: 'Wrong email or password.',
  weak_password: 'Pick a stronger password (at least 8 characters).',
  otp_expired: 'That code is wrong or has expired. Ask for a new one.',
  over_email_send_rate_limit: 'Too many emails sent. Wait a few minutes and try again.',
  over_request_rate_limit: 'Too many tries. Wait a minute and try again.',
  same_password: 'That is already your password. Choose a new one.'
};
async function call(path, { method = 'POST', body, token, headers = {}, keepalive } = {}) {
  let r;
  try {
    r = await fetch(URL_ + path, { method, keepalive, headers: Object.assign({ apikey: KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || KEY) }, headers), body: body ? JSON.stringify(body) : undefined });
  } catch (e) { const er = new Error("You're offline. Changes are saved on this phone and will sync later."); er.offline = true; throw er; }
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (!r.ok) {
    const code = j && (j.error_code || j.code || j.error);
    const er = new Error(MSG[code] || (r.status === 429 ? MSG.over_request_rate_limit : (j && (j.msg || j.message || j.error_description)) || 'Something went wrong. Try again.'));
    er.status = r.status; er.code = code; throw er;
  }
  return j;
}
function setSession(j) {
  sess = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || (Math.floor(Date.now() / 1000) + (j.expires_in || 3600)), email: ((j.user && j.user.email) || (sess && sess.email) || '').toLowerCase() };
  keep(); emit();
}
let refreshing = null;
async function token() {
  if (!sess) throw new Error('Not logged in');
  if (sess.expires_at - 60 > Date.now() / 1000) return sess.access_token;
  if (!refreshing) refreshing = call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: sess.refresh_token } })
    .then(setSession)
    .catch(e => { if (e.status === 400 || e.status === 401) { sess = null; keep(); emit(); } throw e; })
    .finally(() => { refreshing = null; });
  await refreshing; return sess.access_token;
}

// ---------- documents: { c: {collection: {id: item}}, kv: {key: {v, u}} } ----------
// Every item/key carries u (last-edit time). Merging keeps the newest version of each item, so edits
// from the phone and the laptop never wipe each other. Deleted items stay as tombstones {d:1}.
const blank = () => ({ c: {}, kv: {} });
const docs = {};
DOCS.forEach(k => {
  let d = null; try { d = JSON.parse(localStorage.getItem('ow.doc.' + k) || 'null'); } catch (e) {}
  if (!d || typeof d !== 'object') d = blank();
  if (!d.c || typeof d.c !== 'object') d.c = {};
  if (!d.kv || typeof d.kv !== 'object') d.kv = {};
  docs[k] = d;
});
let dirty = new Set(); try { dirty = new Set(JSON.parse(localStorage.getItem('ow.dirty') || '[]')); } catch (e) {}
const meta = { err: null, at: +localStorage.getItem('ow.syncedAt') || 0 };
function saveLocal(k) {
  localStorage.setItem('ow.doc.' + k, JSON.stringify(docs[k]));
  localStorage.setItem('ow.dirty', JSON.stringify(Array.from(dirty)));
}
function newer(p, q) { return !p ? q : !q ? p : ((p.u || 0) >= (q.u || 0) ? p : q); }
function mergeDoc(a, b) {
  a = a || blank(); b = b || blank();
  const o = blank();
  new Set(Object.keys(a.c || {}).concat(Object.keys(b.c || {}))).forEach(c => {
    const x = (a.c || {})[c] || {}, y = (b.c || {})[c] || {}, m = {};
    new Set(Object.keys(x).concat(Object.keys(y))).forEach(id => { m[id] = newer(x[id], y[id]); });
    o.c[c] = m;
  });
  new Set(Object.keys(a.kv || {}).concat(Object.keys(b.kv || {}))).forEach(k => { o.kv[k] = newer((a.kv || {})[k], (b.kv || {})[k]); });
  return o;
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let timer = null, busy = false;
function touch(k) { dirty.add(k); saveLocal(k); emit(); clearTimeout(timer); timer = setTimeout(flush, 1200); }

async function flush() {
  clearTimeout(timer);
  if (!sess || busy || !dirty.size) return;
  busy = true;
  try {
    const t = await token();
    for (const k of Array.from(dirty)) {
      const rows = await call('/rest/v1/hh_docs?select=data&key=eq.' + k, { method: 'GET', token: t });
      const merged = mergeDoc(docs[k], rows && rows[0] ? rows[0].data : null);
      dirty.delete(k);
      await call('/rest/v1/hh_docs?key=eq.' + k, { method: 'PATCH', token: t, headers: { Prefer: 'return=minimal' }, body: { data: merged, updated_at: new Date().toISOString(), updated_by: sess.email } });
      docs[k] = mergeDoc(docs[k], merged); saveLocal(k);
    }
    meta.err = null; meta.at = Date.now(); localStorage.setItem('ow.syncedAt', meta.at);
  } catch (e) {
    meta.err = e.message; if (!e.offline && e.status !== 401) timer = setTimeout(flush, 15000);
  } finally { busy = false; emit(); }
  if (dirty.size && !meta.err) flush();
}
async function pull() {
  if (!sess || busy) return;
  try {
    const rows = await call('/rest/v1/hh_docs?select=key,data', { method: 'GET', token: await token() });
    let changed = false;
    (rows || []).forEach(r => {
      if (!docs[r.key]) return;
      const before = JSON.stringify(docs[r.key]);
      docs[r.key] = mergeDoc(docs[r.key], r.data);
      if (JSON.stringify(docs[r.key]) !== before) { changed = true; saveLocal(r.key); if (JSON.stringify(r.data) !== JSON.stringify(docs[r.key])) dirty.add(r.key); }
    });
    meta.err = null; meta.at = Date.now(); localStorage.setItem('ow.syncedAt', meta.at);
    if (changed) emit();
    if (dirty.size) flush();
  } catch (e) { meta.err = e.message; emit(); }
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); else flush(); });
addEventListener('online', () => { flush(); pull(); });
setInterval(() => { if (document.visibilityState === 'visible') pull(); }, 45000);

window.Store = {
  get me() { return sess ? PEOPLE[sess.email] || null : null; },
  get email() { return sess ? sess.email : null; },
  get syncedAt() { return meta.at; }, get error() { return meta.err; }, get pending() { return dirty.size > 0; },
  onChange(f) { listeners.push(f); },
  pull, flush, uid,
  list(doc, coll) { return Object.values((docs[doc].c || {})[coll] || {}).filter(x => x && !x.d); },
  item(doc, coll, id) { const x = ((docs[doc].c || {})[coll] || {})[id]; return x && !x.d ? x : null; },
  put(doc, coll, it) {
    const c = docs[doc].c[coll] = docs[doc].c[coll] || {};
    const id = it.id || uid(); c[id] = Object.assign({}, c[id] && !c[id].d ? c[id] : {}, it, { id, u: Date.now() }); touch(doc); return c[id];
  },
  del(doc, coll, id) { const c = docs[doc].c[coll] = docs[doc].c[coll] || {}; c[id] = { id, d: 1, u: Date.now() }; touch(doc); },
  get(doc, key, def) { const x = docs[doc].kv[key]; return x && x.v !== undefined ? x.v : def; },
  set(doc, key, v) { docs[doc].kv[key] = { v, u: Date.now() }; touch(doc); },
  exportAll() { return JSON.stringify(docs); },
  async logIn(email, password) {
    email = email.trim().toLowerCase();
    if (!PEOPLE[email]) throw new Error('This app is private to Akmal and Jumana.');
    setSession(await call('/auth/v1/token?grant_type=password', { body: { email, password } }));
    await pull();
  },
  async signUp(email, password) {
    email = email.trim().toLowerCase();
    if (!PEOPLE[email]) throw new Error('This app is private to Akmal and Jumana.');
    let r;
    try { r = await fetch(URL_ + '/functions/v1/ourweek-signup', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); }
    catch (e) { throw new Error("You're offline. Connect to the internet to sign up."); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Sign-up failed. Try again.');
    await this.logIn(email, password);
  },
  async token() { return token(); },
  fnUrl: URL_ + '/functions/v1/', key: KEY,
  async logOut() {
    try { await flush(); } catch (e) {}
    try { await call('/auth/v1/logout', { token: await token() }); } catch (e) {}
    sess = null; keep();
    DOCS.forEach(k => { docs[k] = blank(); localStorage.removeItem('ow.doc.' + k); });
    dirty.clear(); localStorage.removeItem('ow.dirty'); emit();
  }
};
})();
