# Changelog

Notable changes to DamPing are documented here. 简体中文: [CHANGELOG.md](CHANGELOG.md).

## [Unreleased]

### New Features

- Alignment and motion polish: session distribution, tools/hourly, and shape/top-session card rows now stretch to equal heights; project/model and tool charts use fixed-right ECharts scatter labels instead of labels overlapping tracks; context metric values and progress tracks share aligned baselines; the hourly dialog table fits all 24 columns (00–23). The ECharts wrapper now caches a serialized option signature to skip unchanged auto-refreshes and prevent repeated entrance animations, uses merge transitions for data updates, and the new data dialogs use a GSAP fade/lift entrance that obeys reduced motion; existing repo-wide GSAP cleanup and reduced-motion tests remain green.
- Reorganized the source tree into `src/components`, `src/core`, `src/hook`, `src/client`, `src/i18n`, `src/styles`, and `src/host`: browser components, pure client controls/chart helpers and shared contracts now live together in the top-level `core`, the hook folder is the singular `hook`, `client/index.ts` remains the browser entry, and `index.ts` remains the Host entry; all relative imports, tests, build paths, and docs were updated.
- Replaced every inline data-table disclosure and the inline session profile with centered modal dialogs: overview period table, requests daily table, sessions tool/hourly tables, context category/request tables, and session profiles all use the shared accessible `DataDialog`. It supports mask/close-button/`Escape` dismissal, a Tab focus trap, and focus return, scrolls internally, and no longer pushes the page or breaks column alignment. Also fixed a missing i18n key for the context category table's Token column.
- Reworked **Context → Composition** into an ECharts hierarchical treemap (tool results grouped by tool and conversation grouped by turn, category colors with saturation levels and gap levels). Only used content is tiled now, so Free space no longer dominates the map; remaining space stays in the scope note, legend, and data table. The Context page refreshes live every 8 seconds with `refresh=1`, shows a Live pill, merges treemap/timeline option updates smoothly, and remounts the treemap when switching sessions.
- Deepened all four pages: added local **estimated cost** (per-request estimates from public DeepSeek peak/off-peak rate eras, always labeled as estimates without account or billing access), previous-period KPI deltas on Overview, an ECharts token-mix donut, and a Period insights card. Overview and Request trends switch among Tokens, Cost, and Calls. Requests adds a cost KPI card, cost in the model-speed table and request log, and estimated daily cost in the heatmap tooltip. Sessions adds a cost KPI card, cost on distribution tooltips, and an inline **Session profile** opened by clicking a top or recent session (tokens, calls, tools, cache, duration, cost, and model shares). Context adds the session's estimated cost, approximate cache-read/uncached tokens, and a timeline switching among Context, Output, and Cache hit rate.
- Pricing rules and public rate eras live in `src/core/pricing.ts`: pre-2026-08-17 flat prices, peak/off-peak from 08-17, new V4.1-Flash rates with weekday-only peaks from 09-10, and v4-pro billed at Flash rates from 09-14; unrecognized models are conservatively priced as Pro, and cache writes are charged at the input-miss rate. Estimates exclude discounts and grants; official bills prevail.
- Layout and metric ideas reference and improve on `weibaohui/dsh-dashboard`, `nzz0991999-ai/dsh-usage-dashboard`, and `Cassius0924/dsh-usage-dashboard`; this plugin does not add account balances, platform tokens, or external billing requests, and all statistics remain local and read-only.
- Migrated every page chart to Apache ECharts 6 with tree-shaken imports (bar, heatmap, line/area, and treemap, SVG renderer): overview and request trends, the 53-week daily-usage heatmap, session project/model distributions, tool usage bars and stacked summary, time-of-day heatmap, session shape chart, context composition treemap, and the request-token timeline. A shared responsive wrapper reads DSH theme tokens, repaints on light/dark switches, resizes with its container, and disables transitions under reduced motion; rounded bars, gradient fills, hover tooltips, colors, and spacing were refined while expandable data tables remain as accessible fallbacks.
- Added the **星澜 → Context** page: it shows the selected session's context window, used/remaining tokens, prompt cache hit rate, a proportional composition map and categorized item list estimated from logged text lengths, an expandable category table, and a context-token timeline for the latest 200 requests. It supports session switching, refresh, and automatic updates.
- Added the read-only Host route `GET /api/dsh-damping/context` (authenticated same-origin, `no-store`, GET/HEAD, optional `session`): it derives the window and cache data from `request/context` and the latest usage, returning only length estimates, grouped counts, and labels—never prompt text, tool arguments, or tool result bodies.
- Added the **星澜 → Sessions** page: five cards show sessions with median and p90 tokens, total tokens, cache reads, active time, and projects; it includes ECharts project/model distribution bars, ECharts tool usage bars with a stacked summary, a weekday×hour time-of-day heatmap with an expandable hourly table, an ECharts session-shape chart switching between messages and tool calls, top sessions, and a searchable recent-session list expanding in batches of 10. It supports five time ranges, manual refresh, and automatic refresh every 15 seconds.
- Added the read-only Host route `GET /api/dsh-damping/sessions` (authenticated same-origin, `no-store`, GET/HEAD): it aggregates project/model shares, `tool/call` names and counts, local weekday×hour activity, session shapes, active time, and session rows from session events without reading or returning tool arguments, message bodies, or full paths.
- Added the **星澜 → Requests** page: five cards summarize requests, tokens, cache hit rate, output speed, and average duration; it includes an ECharts Token/Requests trend chart, a model-speed table, an ECharts 53-week daily-usage heatmap with a Token/Requests toggle and an expandable per-day table, and request details with search, model filtering, 40-row batches, and a latest-200-row limit. The page supports five time ranges, manual refresh, and automatic refresh every 15 seconds; the trend chart updates in place with smooth transitions on refresh.
- Added the read-only Host route `GET /api/dsh-damping/requests` (authenticated same-origin, `no-store`, GET/HEAD) sharing the session collection cache with Overview. It derives duration, first-token latency, and output speed from `assistant/message` usage, `step/start`, and stream timestamps, leaving values empty when timing is absent and never fabricating cost, failure, or retry status.
- The Overview section of the 星澜 panel now reads real session data: it aggregates total tokens, input/output, cache reads and hit rate, calls, a usage trend, models used, and recent sessions across Today, 24 hours, 7 days, 30 days, and All, with manual refresh, background refresh every 15 seconds, and loading, error, and empty states. Trend bars render and show hover tooltips with ECharts, and the chart exposes an expandable per-period data table for keyboard and screen-reader access.
- Added the read-only Host route `GET /api/dsh-damping/overview` (authenticated same-origin, `no-store`, GET/HEAD). It reads `assistant/message` usage and model routes from session history through DSH `sessionQuery`, fills display names from the `llm` catalog, caches collection in memory for 15 seconds, counts unreadable sessions as skipped, and exposes workspace basenames only—never full cwd paths or event bodies.
- Added the **星澜** (DamPing) entry below **More** in the global sidebar with a linear monochrome version of `icon.svg` and a matching main panel. Activating it opens a floating submenu in DSH's menu material with icon-and-text entries for Overview, Requests, Sessions, and Context, selection state, and section navigation into the main panel. The entry uses the public `sidebar.panellist` slot; because DSH always renders More after every panel row, the trigger moves its own panel row directly after the More menu anchor and restores it on unmount so visual, Tab, and screen-reader order agree. The four sections currently provide the navigation frame.
- Added a **Background** row to the default preferences group in **Settings → General Settings → General**, supporting static PNG, JPEG, WebP, AVIF, BMP, SVG, and ICO images plus dynamic GIF, APNG, animated WebP, MP4, and WebM media, with drag-and-drop or file selection, dialog preview, apply, replace, and remove actions.
- Media formats are detected from actual bytes. Ultra-wide and low-resolution files use `object-fit: cover` to fill and center-crop the window; dynamic media loops, pauses under `prefers-reduced-motion`, and restores the default DSH surface. The dialog waits for a successful decoded preview before enabling Apply, and shows preview and save failures inline.
- Added Host-side background storage and authenticated same-origin routes. The active asset lives under `$DSH_HOME/data/dsh-damping/background`, with content-addressed assets and atomically replaced metadata that survives reloads and restarts. Files are capped at 25 MB, and errors appear inline in Chinese and English.
- The background picker traps and restores focus and closes on `Escape` or cancel. Cancelling or pressing `Escape` while saving aborts the upload and reloads Host state; requests also have a 60-second timeout. Removing a background now requires an inline confirmation and uses a danger style distinct from Change.
- Follows DSH theme tokens and light/dark material, with the settings row stacking at narrow widths. The background scrim and label token layer are contrast-tested to WCAG AA against extreme pure-black/pure-white backgrounds.

### Chores

- Extended the Host half to register `/api/dsh-damping/background` and `/api/dsh-damping/background/meta` behind DSH's required admission; recorded the storage and HTTP boundaries in `AGENTS.md` and the security rules.
- Added format/metadata, storage, HTTP, controller-store, component interaction, contrast, and style tests (118 tests total), and synced bilingual documentation and rules.

### Branding and docs

- Redrew the plugin icon as two stacked blue-violet rounded panes with a white flowing wave to express 层澜 ("layered waves"): the back pane reads as a replaceable custom background and the front pane as a composed DSH interface panel. It keeps the blue-violet palette while expanding "星澜" from a single reasoning slider into a multi-layer upgrade for DSH.
- Rewrote both READMEs and plugin metadata to position DamPing as a UI and interaction upgrade for DeepSeek Harness, covering model and reasoning controls, agent teamwork, custom backgrounds, and native accessibility. Updated the `package.json` description and keywords to match.

## [0.1.1] - 2026-12-16

### Improvements

- Replaced the **Agent teamwork** summary row and switch pane at the bottom of the model panel with a round teamwork icon button at the top right of the header: when off, one click enables teamwork directly; when on, another click opens the disable confirmation.
- Turning teamwork off now uses a warning dialog matching DSH's official risk confirmation: a 440px rounded card, warning-icon title, explanatory copy, and a required acknowledgement checkbox keep the primary action disabled until "I understand these risks and want to continue" is checked. It supports `Escape`, mask click, and cancel, traps and restores focus, locks while saving, keeps errors inline, and animates its entrance with GSAP while honoring reduced motion.
- The button's on/off state comes entirely from the `agentTeam` session projection; enable failures surface in the panel without claiming a local state, and the "Teamwork" status in the left composer tool row remains.

## [0.1.0] - 2026-12-15

First release: replaces the DeepSeek Harness model selector with a reasoning slider that feels alive.

### New Features

- Introduces the DamPing model selector, taking over `conversation.input.model` at `priority: -1`; disabling or uninstalling restores the official selector automatically.
- Reasoning-effort slider: a 20px track, 28px white knob, and 10px inset geometry with click, drag, arrow keys, `Home` / `End`, live drag preview, snap-on-release, and 22 stardust particles that intensify with effort.
- Model picker panel: provider-grouped models and badges, search when more than four models are available, arrow / `Home` / `End` / `Enter` keyboard navigation, and loading / empty / retryable failure states.
- Agent teamwork: summary row, switch pane, and inline disable confirmation backed by the `agentTeam` / `modelSelection` session projections and `remote.agentTeams.setEnabled`.
- Default-effort reset, Simplified Chinese and English UI, and the new DamPing icon (`icon.svg`).
- Bilingual documentation: `README.md` / `README.en.md` and `CHANGELOG.md` / `CHANGELOG.en.md`.
- Install by package name: once `dsh-damping` is on npm, open **Plugins → Add plugin** in DSH, enter the package name, and install.

### Improvements

- Rebuilt the slider artwork with a clearer track and inset shadow, a full-range blue-to-violet gradient fill with soft glow, finer stardust, blue-violet dark-theme labels, and white passed ticks.
- Introduced GSAP core for orchestrated motion: slider position, press scale, stardust, peak fade, trigger chevron rotation, popover open/close, direction-aware pane entrances, and team-confirm entrance; under `prefers-reduced-motion` everything jumps straight to its end state.
- Refined panel surfaces and hierarchy with a token border, corner radius, and layered elevation on top of DSH's native menu material; unified spacing, weight, contrast, and radius across the model list, search, teamwork pane, empty states, and error banners.
- Search now has a magnifier icon, inset input border, and a slim scrollbar; model rows breathe more and the selected model is emphasized.
- Focus rings now follow the host's business-primary color; the reserved spinner slot is gone, leaving the chevron in place while a fine loading ring circles it.
- Dark-theme typography and color now use label-tertiary for secondary copy, and the disabled reset icon at the default effort is no longer nearly invisible.
- Rewrote the plugin description around the blue-violet stardust reasoning-slider identity.

### Bug Fixes

- Fixed the slider inset mismatch that left a blue crescent peeking out from behind the knob at the lowest level.
- Fixed light-theme stardust using dark indigo and looking like black specks; particles are now always light `#eaf0ff` and clipped to the filled layer.
- Fixed the trigger chevron flickering whenever an effort selection swapped it for a spinner.
- Fixed the heavy black focus outline on the keyboard-focused slider and unified focus styling across controls.
- Fixed dark-theme passed ticks appearing as black dots and the light-theme track being nearly invisible.

### Chores

- Added `gsap@^3.15.1` to devDependencies and bundled it into the Client build; runtime npm dependencies remain empty.
- Expanded automated coverage to 70 tests: geometry and contrast, GSAP time scaling and cleanup, menu presence lifecycle, reduced motion, chevron mount stability, team-confirm entrance, and bilingual release-note generation.
- Updated `AGENTS.md`, `.agents/rules`, `package.json`, and documentation so GSAP, the icon, and bilingual docs have explicit rules.
- Added GitHub Actions CI and automated releases: a version change verifies the build, publishes to npm, packs a prebuilt tarball, and creates the `v*` tag with bilingual GitHub Release notes.
- The Simplified Chinese UI now displays the plugin as 星澜 while English keeps DamPing; the project is released under the MIT License.
