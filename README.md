# Our Week

Private planner PWA for Akmal and Jumana. It covers the week plan with a load meter, Jumana's tutoring log (default LKR 700 per session, editable), the career-decision ROI tab (BioLoom Sunday internship vs ICBT), Akmal's income pipeline and exercise streak, and a shared shopping list and meal plan.

- Live: https://akmalnimaladasa.github.io/our-week/
- No build step. Plain HTML/CSS/JS, hosted on GitHub Pages.
- Data: Supabase project `hjfnvsgvngydhhiimbis` (shared with Code Prodigy, free tier), table `public.hh_docs` with 3 rows: `shared`, `jumana`, `akmal`. Row-level security lets only `akmal.yasaz@gmail.com` and `jumanakareemjk@gmail.com` read or write.
- Logins: "First time? Sign up" with email + password, no email confirmation. Only the two emails are accepted, and each can sign up once (Edge Function `ourweek-signup`, claims in `public.hh_claims`). To reset a password, delete that email's row from `hh_claims` and sign up again.
- Coach tab: paste a free Groq key in Settings (stored only in that device's localStorage) and the browser calls Groq `openai/gpt-oss-120b` directly, with no server. Without a key it falls back to the Supabase Edge Function. AI chat that reads the app data and can change it (tasks, week plan, tutoring, shopping, leads, workouts, career inputs). Calls go through the Edge Function `ourweek-coach` (free Groq `openai/gpt-oss-120b` when the secret GROQ_API_KEY is set, otherwise Roar AI claude-haiku-5-5 via ROAR_API_KEY, $5/month hard cap on the key, 80 requests per person per day in `public.hh_ai_usage`).
- Offline: edits save on the device and sync when back online. Each item keeps its latest edit, so the phone and the laptop don't overwrite each other.
- Backup: Settings → Download a backup (JSON).

## Restore / rebuild
1. Run `tools/schema.sql` in the Supabase SQL editor.
2. Create the two users (Auth → Users → Add user, auto-confirm).
3. Update `URL_`/`KEY` in `js/sync.js` if the project changes.

## Updating
Bump `?v=` in index.html and the matching entries plus `CACHE` in sw.js together, then push.
