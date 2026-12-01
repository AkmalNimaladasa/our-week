// Supabase Edge Function "ourweek-signup": plain email + password sign-up for the two household accounts.
// No email confirmation. Each email can be claimed once; after that, people just log in.
const ALLOWED = ['akmal.yasaz@gmail.com', 'jumanakareemjk@gmail.com'];
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SRK = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ORIGINS = ['https://akmalnimaladasa.github.io', 'http://localhost:8080'];
const A = { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' };

Deno.serve(async (req) => {
  const o = req.headers.get('origin');
  const h = { 'Access-Control-Allow-Origin': o && ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' };
  const out = (x: unknown, s: number) => new Response(JSON.stringify(x), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  try {
    const b = await req.json();
    const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
    if (!ALLOWED.includes(email)) return out({ error: 'This app is private to Akmal and Jumana.' }, 403);
    if (pw.length < 8) return out({ error: 'Pick a password with at least 8 characters.' }, 400);
    // claim once (atomic insert)
    const c = await fetch(SB_URL + '/rest/v1/hh_claims', { method: 'POST', headers: { ...A, Prefer: 'return=minimal' }, body: JSON.stringify({ email }) });
    if (!c.ok) return out({ error: 'You already signed up. Log in instead.' }, 409);
    const l = await fetch(SB_URL + '/auth/v1/admin/users?per_page=1000', { headers: A });
    const users = ((await l.json()).users || []) as Array<{ id: string; email: string }>;
    const u = users.find((x) => (x.email || '').toLowerCase() === email);
    const r = u
      ? await fetch(SB_URL + '/auth/v1/admin/users/' + u.id, { method: 'PUT', headers: A, body: JSON.stringify({ password: pw, email_confirm: true }) })
      : await fetch(SB_URL + '/auth/v1/admin/users', { method: 'POST', headers: A, body: JSON.stringify({ email, password: pw, email_confirm: true }) });
    if (!r.ok) {
      await fetch(SB_URL + '/rest/v1/hh_claims?email=eq.' + encodeURIComponent(email), { method: 'DELETE', headers: A });
      const t = await r.text();
      return out({ error: /weak|password/i.test(t) ? 'Pick a stronger password.' : 'Sign-up failed. Try again.' }, 400);
    }
    return out({ ok: true }, 200);
  } catch (_e) {
    return out({ error: 'Something went wrong. Try again.' }, 500);
  }
});
