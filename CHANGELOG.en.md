# Changelog

Notable changes to DamPing are documented here. 简体中文: [CHANGELOG.md](CHANGELOG.md).

## [Unreleased]

### Improvements

- **Steadier dashboard refresh:** Overview, Requests, Sessions, and Context keep the last snapshot while changing range, metric, or refresh, and failed background refreshes surface a non-blocking alert with retry. Background polling pauses while the pointer or keyboard focus rests in the content or the section is hidden, and returning to a visited section refreshes it immediately. Context pins the first successfully loaded session so the 8-second refresh no longer switches sessions; failed switches name the range or session still shown and allow retrying from the same option.
- **Clearer layouts and readability:** Visited 星澜 sections stay mounted so filters, expansions, and scroll position survive switching. Requests places its log right after the trend and turns rows into a labelled card grid below 1020px. Sessions combines Projects / Models and Tools / time of day into tabbed cards that keep charts mounted; Overview shows five recent sessions by default with show-more. KPI grids adapt to their container, the narrow header drops the brand and subtitle while keeping an accessible refresh name, and secondary copy and the 12px minimum font size are unified. The Context request timeline gains time / value axes and a labelled latest point, and treemap leaves under 6% of used tokens hide their labels instead of truncating inside tiny tiles.
- **Complete transitions and motion:** The model menu, 星澜 submenu, data dialogs, background settings dialog, and teamwork confirmation now animate out before unmounting; closed states use `data-state`, `aria-hidden`, and `inert`. Reopening the teamwork confirmation requires a fresh risk acknowledgement. Background replacements preload before crossfading, removal fades out before releasing the theme layer, and a cancelled replacement restores the current layer. ECharts uses unified 420ms enter / 360ms update timing and hidden sections stop resizing charts. The composer-left teamwork status is now static, without its first-appearance fade and slide or looping breathing icon, so text is sharp on first paint.

### Bug Fixes

- Fixed range changes and failed refreshes clearing the previous snapshot or hiding background failures, cancelled background replacements leaving the current layer translucent, delayed dialog unmount stealing focus back, and reopened teamwork confirmations reusing an earlier acknowledgement.
- Fixed request details needing horizontal scrolling on narrow panels, a five-card Overview KPI grid staying three columns in a small container, 星澜 navigation menu items lacking a keyboard focus ring, and the Context timeline lacking axis labels or treemap labels clipping inside small tiles.

### Chores

- Expanded automated coverage to 194 tests, adding shared snapshot polling, section keep-alive, exit transitions and focus, background crossfades, chart motion, and responsive style coverage.
- Synced `AGENTS.md` and both READMEs with snapshot retention, section keep-alive, light/dark contrast, and transition semantics.

## [0.1.2] - 2026-12-16

### New Features

- **DamPing usage workbench and sidebar menu:** added the **星澜** entry below **More** in the global sidebar, opening a floating submenu with Overview, Requests, Sessions, and Context. All four sections are complete dashboards registered through `sidebar.panellist` and `main`; the trigger moves its own panel row after More and restores it on unmount so visual, Tab, and screen-reader order agree.
- **Overview:** cards show total tokens, cache reads and hit rate, sessions, calls, and **estimated cost**, with previous-period deltas where comparable. **Token usage trend** switches among Tokens, Cost, and Calls; the **Token mix** donut compares uncached input, cache read, cache write, and output; **Period insights** highlights the top model, top session, cache savings, and average cost per call; model and session rows show estimated cost. Five time ranges, manual refresh, background refresh every 15 seconds, and centered data-table dialogs are supported.
- **Requests:** six cards summarize request count, tokens, cache hit rate, output speed, average duration, and estimated cost. **Request trend** has Token / Cost / Requests metrics; **Model speed** includes output speed, first-token time, average duration, and estimated cost; **Usage heatmap** shows the last 53 weeks of daily Token / Request usage with estimated daily cost in the tooltip and a 371-day table dialog; request details include a **Cost (est.)** column with search, model filter, 40-row batches, and a latest-200 limit.
- **Sessions:** six cards show session count (median / p90 tokens), tokens, cache read, active time, projects, and estimated cost. ECharts shows project, model, tool, and stacked distributions; **By time of day** is a 7×24 heatmap with an hourly table dialog; **Session shape** switches between messages and tool calls; **Top session** and searchable **Recent sessions** (batches of 10) open a **Session profile dialog** with tokens, calls, tools, cache, duration, estimated cost, token breakdown, and model shares.
- **Context:** shows the selected session's context window, used / remaining tokens, cache hit rate, estimated session cost, and approximate cache-read / uncached tokens. **Composition** is an ECharts hierarchical treemap (tool results expanded by tool, conversation expanded by turn, category colors with saturation levels and gap levels) that tiles only used content; free space remains in the scope note and table. **Contents** supports category filters and show-all; **Requests in this session** switches among Context, Output, and Cache hit rate for the latest 200 requests. A **Live** pill marks the 8-second forced refresh (`refresh=1`), with smooth treemap and timeline transitions.
- **Estimated cost:** added `src/core/pricing.ts` to estimate per-request cost and cache savings from public DeepSeek rate eras and Beijing peak windows (flat prices before 2026-08-17, peak/off-peak from 08-17, new V4.1-Flash rates and weekday-only peaks from 09-10, and v4-pro billed at Flash rates from 09-14; unknown models are conservatively priced as Pro; cache writes are charged at the input-miss rate). Overview, Requests, Sessions, and Context label cost as **estimated**; no account balance, platform token, or external billing API is accessed—discounts, grants, and official bills follow DeepSeek.
- **Read-only Host aggregates:** added four same-origin authenticated routes—`/api/dsh-damping/overview`, `/requests`, `/sessions`, and `/context` (GET/HEAD, `no-store`, range/parameter validation, 404 for unknown sessions, optional `refresh=1`)—sharing a 15-second session collection cache. They return only derived usage, model/session/workspace labels, tool names and counts, context length estimates, and request timeline totals; no prompt text, tool arguments, tool result bodies, full cwd, or credentials leave the Host. Unreadable sessions count as `skippedSessions`.
- **ECharts charts:** all page charts migrated to Apache ECharts 6 with tree-shaken bar, heatmap, line/area, treemap, donut pie, and scatter-label imports and the SVG renderer. The shared responsive wrapper reads DSH theme tokens, repaints on theme changes, resizes with its container, and disables transitions under `prefers-reduced-motion`. Rounded bars, gradient areas, hover tooltips, colors, and legends share the host theme; data updates merge smoothly and identical option signatures skip redundant animation replay. GSAP non-chart motion was re-audited for cleanup and reduced-motion behavior.
- **Unified dialogs and alignment:** Overview period table, Requests daily table, Sessions tool/hourly tables, Context category/request tables, and session profiles moved from inline disclosures to the accessible centered `DataDialog` (`role="dialog"`, `aria-modal`, mask/close-button/`Escape` dismissal, Tab focus trap, focus return, GSAP entrance honoring reduced motion). Session card rows now stretch to equal heights; project/model and tool chart values use a fixed right column; context metric values and progress bars share a baseline; the hourly table fits all 24 columns (00–23).
- **Custom background:** added a **Background** row in **Settings → General Settings → General**, supporting PNG / JPEG / WebP / AVIF / BMP / SVG / ICO and GIF / APNG / animated WebP / MP4 / WebM; formats come from bytes, the limit is 25 MB, and dropped or selected files get a decoded preview before applying. The active asset is stored by the current Host under `$DSH_HOME/data/dsh-damping/background` (content-addressed files plus atomic metadata) behind authenticated same-origin `/api/dsh-damping/background` and `/api/dsh-damping/background/meta` routes; replace, two-step confirmed remove, cancelled saves, and a 60-second timeout are supported. Dynamic media pauses under reduced motion and restores the default surface; scrim and label tokens are WCAG AA contrast-tested against pure-black/pure-white extremes.
- **Source layout:** reorganized `src/` into `src/components`, `src/core`, `src/hook`, `src/client`, `src/i18n`, `src/styles`, and `src/host`; browser components, shared contracts, pricing, and pure controls now live together in the top-level `core`, the hook folder uses the singular name `hook`, and `client/index.ts` / `index.ts` remain the browser and Host entries.

### Bug Fixes

- Fixed the Context category table showing a raw translation key in its Token column.
- Fixed unequal card heights for sessions distributions, tools/hourly, and shape/top-session groups, plus chart value labels overlapping translucent tracks.
- Fixed context progress bars not sharing a baseline and the hourly dialog clipping its final column.

### Chores

- Added `echarts@^6.1.0` to devDependencies and bundled it into the Client bundle; runtime dependencies remain empty. Updated dependency, frontend, code-style, and security rules plus Disposable type support in tsconfig.
- Expanded automated coverage to **179 tests** (`npm ci && npm run verify` passes): Host aggregates and four read-only routes, pricing, four-page component interaction, ECharts rendering and themes, shared dialog accessibility, directory layout, and real SlotCore contracts.
- Synced `AGENTS.md`, both READMEs, both changelogs, and plugin metadata (`package.json`, `locale/zh.json`, `locale/en.json`, and keywords) with the DamPing usage workbench, ECharts, and local estimated cost messaging.
- Redrew the plugin icon as two stacked blue-violet rounded panes with a white flowing wave to express 层澜 ("layered waves"), expanding DamPing from a reasoning slider into a multi-layer enhancement for DSH.
- Rewrote both READMEs and plugin intros from a single reasoning slider into a UI, interaction, and local usage analytics upgrade for DeepSeek Harness—covering model and reasoning controls, agent teamwork, custom backgrounds, the four-page workbench, ECharts, local estimates, and accessible dialogs; this release is `0.1.2`.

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
