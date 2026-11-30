# Test report — v2.0

Environment: local static server (`python -m http.server 5188`), Chromium preview, Windows 11, 1366×768-class window. Signed-in Supabase flows were **not** exercised because no studio credentials were used.

## Verified

| Area | Method | Result |
| --- | --- | --- |
| JS syntax | `node --check` on all 9 scripts | Pass |
| Static assets | HTTP GET for `index.html`, `css/portal.css?v=20`, `js/icons.js?v=20` | 200 |
| Boot & auth screen | Page load, console capture | Login view shows, no new errors from v2 code |
| Theme tokens (dark) | `getComputedStyle` on a legacy `bg-[#0f1014]` panel | `rgb(24,26,31)` panel, `rgb(165,170,180)` text |
| Theme tokens (light) | `applyTheme('light')` then computed styles | `rgb(255,255,255)` panel, `rgb(221,225,231)` border, `rgb(82,91,104)` text |
| Theme switch | `toggleTheme()` twice | Body `#101114 → #f6f7f9 → #101114`, persisted to `localStorage.rs_theme` |
| Sidebar collapse | `toggleSidebarCollapse()` | Class toggled, width returns to 232 px expanded |
| View rendering | Seeded in-memory data, every renderer called in a try/catch | Overview, Projects, Board, Bugs, Builds, Assets, Team, Ideas, Announcements all render (2.1k–10.3k chars), no exceptions |
| Navigation | `navigateTo('ideas' | 'board' | 'overview')` | Active nav item, title, breadcrumb and primary action update |
| Ideas: cards / votes | Rendered one idea with two votes | Vote button + count render, `hasVotedIdea` resolves for the current user |
| Ideas: detail modal | `openIdeaDetail('i1')` | Modal opens with comments, status select, Edit/Delete, Convert actions |
| Ideas: convert task | `openIdeaConvertTaskModal('i1')` | Form renders with project/assignee/priority/discipline/status |
| Command palette | `renderCommandResults('cave')` | 2 matching results, keyboard handlers bound |
| Notifications | `updateNotificationBadge()`, `toggleNotifications(true)` | Badge = 5, panel lists 5 items from live data shapes |
| Account menu | `toggleUserMenu(true)` | 6 entries incl. theme + sign out |
| File icons | `RSIcons.fileMeta` for `.cs .prefab .shader .md .fbx .wav .png .zip .xyz` | Correct icon per group, unknown → generic file |
| Markdown classification bug | `guessAssetType('Manual.md','text/markdown')` and without MIME; `.json` as `application/json`; `.fbx` as octet-stream | Markdown/JSON → `Script / Doc`, FBX → `3D Model` |
| Brand icons | `RSIcons.techIcon('unity')` | `<img>` from Simple Icons with `onerror` fallback |

## Not verified (needs real Supabase session or devices)

- Sign-in (email/Google/Discord), session restore, sign-out.
- Actual persistence of ideas/votes/comments — requires `supabase/ideas.sql` to be applied first.
- Avatar upload + `profiles.avatar` write (column currently missing on the project).
- Drag-and-drop status change writing to Postgres; task/asset/bug save paths.
- File upload, storage usage, signed-URL previews, 3D/audio viewers.
- Discord webhook save/test (the masked field was only checked statically).
- Studio AI responses (an edge-function 401 appeared in the console from the pre-existing agent integration; unrelated to this redesign and not retested).
- Responsive layouts at real 360/430/768/1920 widths and on touch devices.
- No screenshots were taken; the UI was not visually reviewed pixel-by-pixel.

## Known limitations
- Detail panels open as modals rather than side drawers (existing behaviour kept to avoid breaking save flows).
- Notifications are derived from studio data with per-browser read state; there is no notifications table.
- Legacy views (assets, builds, team tables) still use the old class vocabulary, remapped to tokens — visually consistent but not rewritten markup.
