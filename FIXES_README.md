# Reptile Studio Dev Portal — Fixes

## Idea Vault

- The portal now supports both table-name pairs: `idea_votes` / `idea_comments` and `ideas_vote` / `ideas_comment`.
- Idea rows are sorted in the browser instead of requiring `created_at` in the Supabase query.
- A failed read of `public.ideas` now displays the actual Supabase error and distinguishes missing tables, permission/RLS errors, and schema mismatches.

If the Idea Vault still shows an error, read the full message displayed on the Ideas page. For a read-only schema inspection, run `supabase/idea_vault_diagnostic.sql` in Supabase SQL Editor.

## Team avatars

- Avatar images render as regular `<img>` elements in the team roster and other avatar locations.
- Run `supabase/avatar.sql` once in Supabase SQL Editor. It adds `profiles.avatar` and recreates the self-update policy used when saving profile avatars.
- After applying the SQL, open Avatar Studio and save the avatar again. An image saved before the column existed may only be cached in that browser; saving again writes it to the shared profile row.

## Deploy

Replace the existing portal files with this project version, then hard-refresh the browser (`Ctrl + F5`) so the updated CSS and JavaScript are loaded.
