# Deployment guide

The portal is a static site (no build step) that talks directly to Supabase. It runs unchanged on GitHub Pages, any static host or a local HTTP server.

## Files added in v2
```
js/icons.js                  icon registry (new)
css/portal.css               token-based design system (rewritten)
supabase/ideas.sql           Idea Vault migration (new)
supabase/avatar.sql          profiles.avatar migration (new)
CHANGELOG_V2.md DESIGN_SYSTEM.md ICON_LICENSES.md
DATABASE_MIGRATION.md DEPLOYMENT_GUIDE.md SECURITY_NOTES.md TEST_REPORT.md
```

## 1. Database
Run `supabase/avatar.sql` and `supabase/ideas.sql` in the Supabase SQL editor (see `DATABASE_MIGRATION.md`). Nothing else is required — no new env vars, no storage buckets, no service keys.

## 2. Local check
```bash
python -m http.server 5188 --bind 127.0.0.1
# open http://127.0.0.1:5188/index.html
```
Any static server works; `file://` does not (Supabase auth + import maps need an origin).

## 3. GitHub Pages
```bash
git add index.html css/portal.css js/*.js supabase/*.sql *.md
git commit -m "Dev Portal v2: theme system, new shell, Idea Vault"
git push origin main
```
Repository → **Settings → Pages** → branch `main`, folder `/ (root)`. The site is served at `https://vishal-akodiya.github.io/Reptile-Studio-DevPortal/`.

Requirements for auth redirects:
- Supabase → Authentication → URL Configuration: add the Pages URL and `http://127.0.0.1:5188/index.html` as redirect URLs.
- Google / Discord providers must list the same callback (`https://<project>.supabase.co/auth/v1/callback` for Supabase OAuth).

## 4. Cache busting
Every asset is referenced with a short query string (`?v=20`). Bump the version in `index.html` for `css/portal.css` and each `js/*.js` when deploying changes, so browsers pick up the new build behind the Pages CDN.

## 5. Post-deploy smoke test
1. Hard reload the Pages URL; the splash appears and the boot view resolves.
2. Sign in; the shell renders with the sidebar and top bar.
3. Toggle the theme; reload — the theme persists with no flash.
4. Open **Ideas** — if the vault is empty the page loads normally; if tables are missing the hint bar names the migration.
5. Upload an avatar, then reload another browser profile signed into the same account.

## Rollback
Revert the commit and push. Database tables and columns are additive; leaving them in place is harmless for the previous build.
