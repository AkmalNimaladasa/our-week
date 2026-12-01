// Supabase Edge Function "ourweek-coach": private AI proxy for Our Week.
// Only the two household accounts can call it. The model, token limit and daily cap are fixed here;
// the Roar key lives in the function secret ROAR_API_KEY, never in the browser.
const ALLOWED = ['akmal.yasaz@gmail.com', 'jumanakareemjk@gmail.com'];
const MODEL = 'claude-haiku-5-5';
const DAILY_CAP = 80; // requests per person per day (each tool round counts as one)
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SRK = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ROAR = Deno.env.get('ROAR_API_KEY') || '';
const GROQ = Deno.env.get('GROQ_API_KEY') || ''; // free tier; used first when set, Roar is the paid fallback
const GROQ_MODEL = 'openai/gpt-oss-120b';
const ORIGINS = ['https://akmalnimaladasa.github.io', 'http://localhost:8080'];

function cors(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}
const out = (o: unknown, status: number, h: Record<string, string>) => new Response(JSON.stringify(o), { status, headers: { ...h, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  const h = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return out({ error: 'POST only' }, 405, h);
  try {
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const ur = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SRK, Authorization: 'Bearer ' + jwt } });
    if (!ur.ok) return out({ error: 'Please log in again.' }, 401, h);
    const user = await ur.json();
    const email = String(user.email || '').toLowerCase();
    if (!ALLOWED.includes(email)) return out({ error: 'Not allowed.' }, 403, h);

    // daily cap, counted in public.hh_ai_usage
    const day = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // Sri Lanka date
    const cr = await fetch(SB_URL + '/rest/v1/rpc/hh_ai_bump', { method: 'POST', headers: { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_email: email, p_day: day }) });
    const used = await cr.json();
    if (typeof used === 'number' && used > DAILY_CAP) return out({ error: `Daily coach limit reached (${DAILY_CAP}). It resets at midnight.` }, 429, h);

    const body = await req.json();
    const messages = Array.isArray(body.messages) ? body.messages.slice(-30) : [];
    const tools = Array.isArray(body.tools) ? body.tools.slice(0, 40) : undefined;
    const size = JSON.stringify(messages).length;
    if (!messages.length || size > 120000) return out({ error: 'Message too long.' }, 400, h);

    const ask = (url: string, key: string, model: string) => fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model, messages, tools, tool_choice: tools ? 'auto' : undefined, max_tokens: 900, temperature: 0.4 }),
    });
    let r = GROQ ? await ask('https://api.groq.com/openai/v1/chat/completions', GROQ, GROQ_MODEL) : null;
    if ((!r || !r.ok) && ROAR) r = await ask('https://api.roar-ai.com/v1/chat/completions', ROAR, MODEL);
    if (!r) return out({ error: 'The coach is not set up yet.' }, 503, h);
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.choices) {
      await fetch(SB_URL + '/rest/v1/rpc/hh_ai_bump', { method: 'POST', headers: { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_email: email, p_day: day, p_n: -1 }) });
      return out({ error: r.status === 402 || r.status === 429 ? 'The coach is out of credit for this month.' : 'The coach is unavailable right now. Try again.' }, 502, h);
    }
    const m = j.choices[0].message || {};
    return out({ message: { role: 'assistant', content: m.content || '', tool_calls: m.tool_calls || undefined }, used }, 200, h);
  } catch (_e) {
    return out({ error: 'Something went wrong. Try again.' }, 500, h);
  }
});
