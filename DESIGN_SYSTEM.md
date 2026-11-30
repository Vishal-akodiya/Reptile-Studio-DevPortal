# Design system — Reptile Studio Dev Portal v2

## Principles
1. Production software, not a landing page: dense tables, toolbars and side panels beat giant cards.
2. Orange is an accent for action, focus and brand moments — never the background of everything.
3. One token layer controls both themes; components never hardcode colours.
4. Icons carry meaning (discipline, file type, engine), not decoration.

## Tokens (`css/portal.css`)
| Token | Dark | Light |
| --- | --- | --- |
| `--rs-bg` | `#101114` | `#f6f7f9` |
| `--rs-sidebar` | `#141519` | `#ffffff` |
| `--rs-panel` | `#181a1f` | `#ffffff` |
| `--rs-panel-2` | `#15161a` | `#fbfbfc` |
| `--rs-elevated` | `#202228` | `#ffffff` |
| `--rs-hover` | `#252830` | `#eef0f3` |
| `--rs-border` | `#2b2e36` | `#dde1e7` |
| `--rs-text` | `#f1f2f4` | `#171a21` |
| `--rs-text-2` | `#a5aab4` | `#525b68` |
| `--rs-text-3` | `#777e8b` | `#707987` |
| `--rs-accent` | `#f97316` | `#ea580c` |
| `--rs-accent-hover` | `#ea580c` | `#c2410c` |
| success / warning / error / info | `#22c55e` / `#eab308` / `#ef4444` / `#3b82f6` | `#15803d` / `#a16207` / `#dc2626` / `#2563eb` |

Radii: 6 px controls, 8 px panels, 10 px shells. Spacing scale is 2/3 px-based; toolbars use 6–9 px gaps.

Typography: Inter for everything (page title 15–22 px semibold, section 12 px semibold, body 12–13 px, metadata 10.5–11 px). JetBrains Mono only for IDs, counts, handles, code and keyboard hints.

## Layout
- Sidebar: 232 px / 60 px collapsed; groups labelled 10 px uppercase.
- Top bar: 52 px, breadcrumb + title, search, notifications, theme, AI, primary action, account.
- Content max width 1560 px, 12–20 px padding.

## Components
| Class | Purpose |
| --- | --- |
| `.rs-panel`, `.rs-panel-head`, `.rs-panel-title` | Surface + header row |
| `.rs-toolbar` | Filter/action strip above tables and boards |
| `.rs-table` | Dense data table (stacked on small screens) |
| `.rs-btn`, `.rs-btn-primary`, `.rs-btn-ghost`, `.rs-btn-danger`, `.rs-btn-sm` | Buttons |
| `.rs-input`, `.rs-select`, `.rs-textarea` | Form controls |
| `.rs-icon-btn` | 28 px icon-only button |
| `.rs-chip` (+ `-accent/-success/-warning/-danger/-info`) | Status/category labels |
| `.rs-prio-*` | Priority dot + label |
| `.rs-kpi-row`, `.rs-kpi` | Metric strip |
| `.rs-progress` | 4 px progress bar |
| `.rs-empty` | Empty state with icon, title, hint |
| `.rs-popover` | Anchored menus (notifications, account) |
| `.rs-modal-panel`, `.rs-drawer` | Overlays |
| `.rs-file-icon`, `.rs-tech-icon`, `.rs-tech-fallback` | File-type and brand icons |
| `.rs-prose` | Markdown/preview typography |

Legacy views still using arbitrary Tailwind values (`bg-[#0f1014]`, `text-zinc-400`, …) are remapped by attribute selectors to the tokens above, so retheming stays a single-file change.

## Themes
- Dark: `html.dark`, `data-theme="dark"`, default when nothing is stored.
- Light: `html.light`, `data-theme="light"`.
- Applied before paint by the inline script in `index.html`; toggled via `applyTheme()`/`toggleTheme()`.
- Charts/preview surfaces inherit tokens; images keep their own colours.

## Motion & accessibility
- 100–200 ms transitions only; `prefers-reduced-motion` disables them.
- Focus-visible outline uses the accent colour at 2 px offset.
- Status is never colour-only: chips carry text labels, priority shows a label, board columns are titled.
- Icon-only controls carry `title`/`aria-label`; palette is keyboard driven.
