# Our Week

Private planner PWA for Akmal and Jumana. It covers the week plan with a load meter, Jumana's tutoring log (default LKR 700 per session, editable), the career-decision ROI tab (BioLoom Sunday internship vs ICBT), Akmal's income pipeline and exercise streak, and a shared shopping list and meal plan.

- Live: https://akmalnimaladasa.github.io/our-week/
- No build step. Plain HTML/CSS/JS, hosted on GitHub Pages.
- Data: Supabase project `hjfnvsgvngydhhiimbis` (shared with Code Prodigy, free tier), table `public.hh_docs` with 3 rows: `shared`, `jumana`, `akmal`. Row-level security lets only `akmal.yasaz@gmail.com` and `jumanakareemjk@gmail.com` read or write.
- Logins: those two accounts exist already. Sign-up isn't possible in the app. First login: "First time, or forgot password?" emails a 6-digit code (the sender shows as Code Prodigy), then you set your own password.
- Offline: edits save on the device and sync when back online. Each item keeps its latest edit, so the phone and the laptop don't overwrite each other.
- Backup: Settings → Download a backup (JSON).

## Restore / rebuild
1. Run `tools/schema.sql` in the Supabase SQL editor.
2. Create the two users (Auth → Users → Add user, auto-confirm).
3. Update `URL_`/`KEY` in `js/sync.js` if the project changes.

## Updating
Bump `?v=` in index.html and the matching entries plus `CACHE` in sw.js together, then push.
