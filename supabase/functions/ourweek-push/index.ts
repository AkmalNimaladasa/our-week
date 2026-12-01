// Supabase Edge Function "ourweek-push": web push for Our Week.
// POST {action:'subscribe', sub}            -> save this phone (logged-in user)
// POST {action:'notify', title, body, url}  -> push to the partner's phones (logged-in user)
// POST {action:'test'}                      -> push to my own phones
// POST {action:'cron'} + header x-cron      -> morning digest, task-time reminders, special days (pg_cron every 10 min)
import webpush from 'npm:web-push@3.6.7';

const PEOPLE: Record<string, string> = { 'akmal.yasaz@gmail.com': 'akmal', 'jumanakareemjk@gmail.com': 'jumana' };
const EMAIL: Record<string, string> = { akmal: 'akmal.yasaz@gmail.com', jumana: 'jumanakareemjk@gmail.com' };
const NAME: Record<string, string> = { akmal: 'Akmal', jumana: 'Jumana' };
const SB = Deno.env.get('SUPABASE_URL')!, SRK = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const A = { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' };
const ORIGINS = ['https://akmalnimaladasa.github.io', 'http://localhost:8080'];
const APP = 'https://akmalnimaladasa.github.io/our-week/';
webpush.setVapidDetails('mailto:akmal.yasaz@gmail.com', Deno.env.get('VAPID_PUBLIC')!, Deno.env.get('VAPID_PRIVATE')!);

const db = (path: string, init: RequestInit = {}) => fetch(SB + '/rest/v1/' + path, { ...init, headers: { ...A, ...(init.headers || {}) } });
async function subsOf(who: string) { const r = await db('hh_push?select=endpoint,sub&email=eq.' + encodeURIComponent(EMAIL[who])); return r.ok ? await r.json() : []; }
async function pushTo(who: string, msg: { title: string; body: string; url?: string; tag?: string }) {
  let sent = 0;
  for (const s of await subsOf(who)) {
    try { await webpush.sendNotification(s.sub, JSON.stringify({ title: msg.title, body: msg.body, url: msg.url || APP, tag: msg.tag || '' }), { TTL: 3600 }); sent++; }
    catch (e: any) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await db('hh_push?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'DELETE' }); }
  }
  return sent;
}
async function once(key: string) { // true the first time a key is seen
  const r = await db('hh_push_log', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ key }) });
  return r.ok;
}
const live = (c: any) => Object.values(c || {}).filter((x: any) => x && !x.d) as any[];

async function cron() {
  const now = new Date(Date.now() + 5.5 * 3600e3); // Sri Lanka time
  const day = now.toISOString().slice(0, 10), hm = now.toISOString().slice(11, 16);
  const mins = (t: string) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
  const nowM = mins(hm);
  const r = await db('hh_docs?select=key,data&key=eq.shared'); const rows = await r.json();
  const sh = (rows[0] && rows[0].data) || { c: {} }; const c = sh.c || {};
  const tasks = live(c.tasks), habits = live(c.habits), needs = live(c.needs), dates = live(c.dates);
  const dow = (now.getUTCDay() + 6) % 7;
  let out = 0;
  // 1) morning digest at 07:30
  if (nowM >= 450 && nowM < 470) for (const who of ['akmal', 'jumana']) {
    if (!(await once(`digest|${who}|${day}`))) continue;
    const t = tasks.filter(x => !x.done && (x.who === who || x.who === 'both') && x.due && x.due <= day).length;
    const h = habits.filter(x => (x.who === who || x.who === 'both') && (!x.days || !x.days.length || x.days.includes(dow))).length;
    const n = who === 'akmal' ? needs.filter(x => !x.done).length : 0;
    out += await pushTo(who, { title: `☀️ Good morning, ${NAME[who]}`, body: `Today: ${t} task${t === 1 ? '' : 's'}${h ? ` · ${h} habit${h === 1 ? '' : 's'}` : ''}${n ? ` · 💝 ${n} thing${n === 1 ? '' : 's'} Jumana needs` : ''}`, tag: 'digest' });
  }
  // 2) task reminders ~10 minutes before their time
  for (const t of tasks.filter(x => !x.done && x.due === day && x.time)) {
    const d = mins(t.time) - nowM;
    if (d < 0 || d > 15) continue;
    const whos = t.who === 'both' ? ['akmal', 'jumana'] : [t.who];
    for (const w of whos) if (await once(`task|${t.id}|${w}|${day}`)) out += await pushTo(w, { title: `⏰ ${t.title}`, body: `At ${t.time}${t.who === 'both' ? ' (together)' : ''}`, tag: 'task' + t.id });
  }
  // 3) needs with a time today (Akmal)
  for (const n of needs.filter(x => !x.done && x.when === day && x.time)) {
    const d = mins(n.time) - nowM;
    if (d >= 0 && d <= 30 && await once(`need|${n.id}|${day}`)) out += await pushTo('akmal', { title: `💝 Jumana needs: ${n.text}`, body: `At ${n.time}`, url: APP + '#her' });
  }
  // 4) special days: evening before at 19:00 and the morning of at 07:30
  const tomorrow = new Date(now.getTime() + 864e5).toISOString().slice(0, 10);
  const occ = (x: any) => x.yearly ? day.slice(0, 4) + x.date.slice(4) : x.date;
  const occT = (x: any) => x.yearly ? tomorrow.slice(0, 4) + x.date.slice(4) : x.date;
  if (nowM >= 1140 && nowM < 1160) for (const x of dates.filter(x => occT(x) === tomorrow)) for (const w of ['akmal', 'jumana']) if (await once(`dateeve|${x.id}|${w}|${tomorrow}`)) out += await pushTo(w, { title: `${x.emoji || '📅'} Tomorrow: ${x.title}`, body: x.note || 'Little reminder so you can plan something sweet 💗' });
  if (nowM >= 450 && nowM < 470) for (const x of dates.filter(x => occ(x) === day)) for (const w of ['akmal', 'jumana']) if (await once(`dateday|${x.id}|${w}|${day}`)) out += await pushTo(w, { title: `${x.emoji || '🎉'} Today: ${x.title}`, body: 'Have a beautiful day 💞' });
  return out;
}

Deno.serve(async (req) => {
  const o = req.headers.get('origin');
  const h = { 'Access-Control-Allow-Origin': o && ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-cron', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
  const out = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === 'cron') {
      if (req.headers.get('x-cron') !== Deno.env.get('CRON_SECRET')) return out({ error: 'no' }, 403);
      return out({ sent: await cron() });
    }
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const ur = await fetch(SB + '/auth/v1/user', { headers: { apikey: SRK, Authorization: 'Bearer ' + jwt } });
    if (!ur.ok) return out({ error: 'Please log in again.' }, 401);
    const me = PEOPLE[String((await ur.json()).email || '').toLowerCase()];
    if (!me) return out({ error: 'Not allowed.' }, 403);
    if (b.action === 'subscribe') {
      const s = b.sub; if (!s || !s.endpoint || !s.keys) return out({ error: 'Bad subscription' }, 400);
      await db('hh_push?on_conflict=endpoint', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ endpoint: s.endpoint, email: EMAIL[me], sub: s }) });
      return out({ ok: true });
    }
    if (b.action === 'unsubscribe') { if (b.endpoint) await db('hh_push?endpoint=eq.' + encodeURIComponent(b.endpoint), { method: 'DELETE' }); return out({ ok: true }); }
    if (b.action === 'test') return out({ sent: await pushTo(me, { title: '🔔 Notifications are on!', body: 'Our Week will nudge you here. 💜' }) });
    if (b.action === 'notify') {
      const title = String(b.title || '').slice(0, 80), body = String(b.body || '').slice(0, 200);
      if (!title) return out({ error: 'title' }, 400);
      const minute = Math.floor(Date.now() / 60000);
      if (!(await once(`rl|${me}|${minute}|${Math.floor(Math.random() * 6)}`))) return out({ sent: 0 }); // ~6 per minute max
      return out({ sent: await pushTo(me === 'akmal' ? 'jumana' : 'akmal', { title, body, url: typeof b.url === 'string' && b.url.startsWith(APP) ? b.url : APP, tag: String(b.tag || '').slice(0, 40) }) });
    }
    return out({ error: 'Unknown action' }, 400);
  } catch (_e) {
    return out({ error: 'Something went wrong.' }, 500);
  }
});
