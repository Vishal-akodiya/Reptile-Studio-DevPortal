# Changelog — Dev Portal v2.0

## Shell & navigation
- Rebuilt the application shell: 232 px grouped sidebar (Studio / Production / Library / Settings), collapsible to 60 px with hover tooltips, state persisted in `localStorage`.
- New compact top bar: breadcrumb, page title, global search (Ctrl/Cmd+K), notification centre, theme switch, Studio AI, context-aware primary action and an account menu.
- Nav gets active-state tokens instead of glowing orange borders; counts moved into subdued mono badges.
- Keyboard: `Ctrl/Cmd+K` search, `Ctrl/Cmd+J` Studio AI, `Ctrl/Cmd+B` sidebar, `↑ ↓ ↵ Esc` in the palette.

## Theme system
- Token-driven dark/light themes (`css/portal.css`): `:root` is dark, `html.light` overrides. All legacy arbitrary Tailwind colours used by older views are remapped to tokens, so both themes apply everywhere without rewriting templates.
- Dark is the default for new users. Theme is applied by an inline head script before first paint (no flash) and persisted in `localStorage.rs_theme`.
- Theme switch lives in the top bar, the account menu and Studio Settings; icons switch between sun/moon.

## New: Idea Vault
- New page + Supabase tables (`ideas`, `idea_votes`, `idea_comments`) with indexes, FKs, uniqueness on votes and RLS for authenticated studio members.
- Card / list / Kanban views, quick filters (All, My ideas, Most voted, Approved, Archived), search and filters by project, category, status, plus sorting.
- Voting with one vote per member and toggle-off, duplicate votes blocked by the primary key.
- Idea editor (title, summary, description, category, project, priority, status, difficulty, impact, tags, reference links).
- Detail panel with discussion, status changes, edit/delete (author or admin).
- Convert to task (project, assignee, priority, discipline, status, confirmation) — the task is created, the idea is linked back and moved to Approved/Planned. Duplicate conversion is blocked.
- Convert to project (name + engine) for approved new game concepts.
- Ideas appear in the command palette and the notification centre.

## Redesigned pages
- **Overview**: KPI strip, my assigned tasks table, project progress list, upcoming deadlines, compact activity stream and team workload. No fabricated metrics.
- **Projects**: grid and list views with engine logo, status, task counts, milestone progress, assignee avatars, repo link and last-updated time.
- **Task Board**: dense cards (priority dot, discipline, project, comments, due date, assignee), priority filter, one-click “My tasks”, preserved drag-and-drop.
- **Bug Tracker**: table with short ID, severity chips, build, assignee, reported time, inline status. Empty state instead of fake bugs.
- **Ideas**: see above.
- **Assets / Builds & Docs / Announcements / Team**: retokenised for both themes; file-type icons added to asset rows.

## Icons
- New `js/icons.js`: bespoke inline SVG interface icons, an extension-based file/folder icon map (Code, Unity, Shader, Model, Audio, Image, Archive, Markdown, …) and technology marks from Simple Icons (CC0) via CDN with fallbacks.
- Fixed asset classification: text/Markdown/plain-text files can no longer fall through to “3D Model”; MIME type is now considered alongside the extension.

## Quality
- Restyled toasts, modals, inputs, tables and empty states with shared components.
- Focus-visible outlines, aria labels on icon-only controls, reduced-motion support, keyboard-operable palette and board cards.
- Mobile: sidebar becomes an overlay, tables scroll or stack, toolbars wrap.

## Not included
- Task/asset detail side drawers still open as modals (existing behaviour preserved).
- Notifications are derived from existing studio data and read state is per browser; there is no new notifications table.
