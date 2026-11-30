# Security notes

## Fixed in this release
- **Discord webhook URLs no longer render in the settings UI.** The team page used to print the stored URL into an `<input value>`. The field is now a masked password input showing only the last six characters as a placeholder; an empty submit keeps the stored value, and a typed value replaces it. The URL is no longer written into the DOM.
- **Removed the avatar fallback that copied image data into auth metadata.** Avatar payloads (up to ~40 KB of base64) would have bloated the JWT returned on every request. Avatars are written only to `profiles.avatar` (jsonb), guarded by an explicit warning when the column is missing.
- **Idea Vault ships with RLS enabled** on `ideas`, `idea_votes` and `idea_comments`; votes cannot be inserted for another user, comments cannot be authored for another user, ideas can only be created as yourself, and deletes are limited to the author or an admin.
- **Duplicate votes are blocked by the database**, not just by the UI (`primary key (idea_id, user_id)`).
- **Idea/comment/asset text is HTML-escaped** through `escapeHtml()` before interpolation; URLs pass `safeUrl()` before being used in `href`.
- **Idea conversion is guarded**: an idea with `linked_task_id`/`linked_project_id` cannot be converted twice, and every conversion asks for confirmation first.
- **Destructive actions keep confirmation dialogs** (delete project/task/bug/asset/folder/idea/announcement).
- **Upload validation unchanged and enforced**: `validateUploadFile()` checks size against 50 MB and rejects before hitting storage; file names are not executed, previews are sandboxed by type.

## Still requires a human
1. **Revoke the previously exposed Discord webhook URLs** in Discord (Server settings → Integrations → Webhooks → delete/recreate) and paste the new URLs into the portal. The old URLs were visible in the UI to anyone with access to the page, so treat them as compromised.
2. **Move webhook delivery server-side.** True masking needs an edge function that (a) stores the secret with the service role, (b) exposes only `{ channel_key, enabled, tail }` to the browser and (c) performs the POST. The current client still needs the URL to fire Discord notifications, so a determined admin session can read it from network traffic. Suggested schema: `discord_webhooks(channel_key pk, label, enabled, secret_ref)` with a Supabase Edge Function `notify-discord`.
3. **Never place a service-role key in `js/config.js`.** Only the published anon/publishable key belongs there; it is in the repository by design.
4. **Verify storage bucket policies** for `studio-media`: authenticated users should be able to read/write studio files, and public read should be disabled unless deliberate. Signed URLs are already used for downloads.
5. **Rotate the anon key** if it has ever been shared outside the project.

## Recommendations not implemented here
- Column-level grants so members can update only `display_name`, `username`, `studio_title`, `avatar` on `profiles`.
- Rate limiting on comments/votes (edge function or trigger).
- Audit trail for role changes (`activity_logs` already records actions; role changes should log too).
- CSP header via a Pages-compatible proxy or meta tag if the CDN dependencies are ever self-hosted.

## Secret handling in the repo
- No API keys, service keys or AI keys are committed. Studio AI reads its key from the existing configuration path; it is never printed to the console.
- `.env` style files are not used by this static app.
