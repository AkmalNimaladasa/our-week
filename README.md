# Our Week

Private, gamified, romantic planner PWA for Akmal and Jumana (v2). It covers the week plan with a load meter, Jumana's tutoring log (default LKR 700 per session, editable), the career-decision ROI tab (BioLoom Sunday internship vs ICBT), Akmal's income pipeline and exercise streak, and a shared shopping list and meal plan.

- Live: https://akmalnimaladasa.github.io/our-week/
- No build step. Plain HTML/CSS/JS, hosted on GitHub Pages.
- Data: Supabase project `hjfnvsgvngydhhiimbis` (shared with Code Prodigy, free tier), table `public.hh_docs` with 3 rows: `shared`, `jumana`, `akmal`. Row-level security lets only `akmal.yasaz@gmail.com` and `jumanakareemjk@gmail.com` read or write.
- Logins: "First time? Sign up" with email + password, no email confirmation. Only the two emails are accepted, and each can sign up once (Edge Function `ourweek-signup`, claims in `public.hh_claims`). To reset a password, delete that email's row from `hh_claims` and sign up again.
- Coach tab: paste a free Groq key in Settings (stored only in that device's localStorage) and the browser calls Groq `openai/gpt-oss-120b` directly, with no server. Without a key it falls back to the Supabase Edge Function. AI chat that reads the app data and can change it (tasks, week plan, tutoring, shopping, leads, workouts, career inputs). Calls go through the Edge Function `ourweek-coach` (free Groq `openai/gpt-oss-120b` when the secret GROQ_API_KEY is set, otherwise Roar AI claude-haiku-5-5 via ROAR_API_KEY, $5/month hard cap on the key, 80 requests per person per day in `public.hh_ai_usage`).
- Offline: edits save on the device and sync when back online. Each item keeps its latest edit, so the phone and the laptop don't overwrite each other.
- Backup: Settings → Download a backup (JSON).

## v2 features
- **Home:** couple card with a love plant that grows with your combined XP, 3 daily quests that open a 🎁 chest, habit rings, today's focus tasks, partner status with a 💗 Cheer button, and the next special-day countdown.
- **Plan:** shared tasks (me, partner or both; due date, time, repeat, priority), one-tap quick add, a brain dump the coach sorts into tasks, and the week timetable with a load meter.
- **Habits:** tap-to-tick rings, per-habit 🔥 streaks with one free rest day per week, a 4-week heatmap, one-tap habit ideas, and shared "both" habits.
- **Us:** a question of the day (your partner's answer unlocks once you answer), a weekly check-in, love notes, "Remember about…" (favourites, sizes, gift ideas…), a know-me quiz built from past answers, special days and the anniversary counter, and love coupons bought with 💗 hearts.
- **Chat:** a 💬 tab for the two of you to message each other (threaded bubbles, unread badge, push notification to the partner). The coach can also send messages here.
- **Coach:** AI with tools for every part of the app (tasks, habits, timetable, dates, memories, notes, shopping, tutoring, leads, settings, navigation, chat, and both money ledgers), plus voice input.
- **Rewards:** XP and hearts are a ledger keyed by reason (`<doc>.c.xp`), so a reward can't be paid twice, and unticking takes it back.
- **Free AI:** the Groq key is stored in the private `shared` doc (RLS: only the two of you), so both phones use it. The browser calls Groq directly.

## v3
- **Purple theme** (light and dark).
- **Money** tab: Dave Ramsey's 7 Baby Steps for Sri Lanka (LKR: starter fund, debt snowball smallest-first, 3–6 month fund, 15% incl. EPF/ETF, education fund, home, wealth and giving). Also a zero-based monthly budget, a transaction log, accounts, investments (FD/T-bill/unit trust/CSE/gold/EPF) with growth and sparklines, net worth in lakh/crore with history, one-time celebrations and 12 money badges. Stored in the `money` doc.
- **Jumana's money** (Money → 💜 Jumana): her own full ledger — earnings, spending and net worth (accounts + investments − debts), plus her savings pots. Stored in the `jumana` doc, separate from Akmal's, so her money stays hers to keep.
- **Combined net worth** (Money → 🤝 Together): Akmal's net worth + Jumana's net worth, with a breakdown and a shared history sparkline.
- **Plants** (More → Plants): add any plant and the AI writes a Sri Lanka care plan as JSON (water/feed interval, light, tips, problems, pet toxicity). Also a watering schedule, "water all", a care diary, growth stages, plant-parent level and an "Ask the plant expert" chat.
- **Kind & honest** (Us → 🕊️): structured gentle-start-up feedback (appreciate → I feel… when… → I'd love… → how I can help), a harsh-word nudge, AI "make it kinder", partner reactions ("I'll work on it" adds a task), "ask for feedback", and an AI honest weekly review.
- **Sound engine**: layered WebAudio synth (ding that climbs a pentatonic scale on quick combos, coins, cash register, fanfare, debt "boom", water). Volume, mute, vibration and test buttons are in Settings.
- **Coach tools** added: log_money, set_budget, pay_debt, update_balance, water_plants.

## Code
Edit `src/*.js`, then run `sh build.sh` (concatenates into `js/app.js`, bumps cache versions). `test.html` (gitignored) is an offline harness: `python3 -m http.server 8080`, then open `/test.html?as=akmal`.

## Restore / rebuild
1. Run `tools/schema.sql` and `tools/ai_usage.sql` in the Supabase SQL editor.
2. Deploy `supabase/functions/*` (signup and the paid-fallback coach).
3. Update `URL_`/`KEY` in `js/sync.js` if the project changes.
