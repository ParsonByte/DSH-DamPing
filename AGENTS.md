# Repository Instructions

## Scope

These instructions apply to the entire repository. A nested `AGENTS.md` overrides within its
directory.

## Project

- DamPing is a DeepSeek Harness (DSH) plugin authored by ParsonByte and released under the MIT
  License. The npm package keeps the lowercase technical name `dsh-damping`; `DamPing` is the
  English product name, while the Simplified Chinese UI displays it as `星澜`.
- DamPing is a UI and interaction enhancement plugin for DSH. Its surfaces span the DSH
  Web/Desktop composer and Settings: the model seat becomes a Codex-style selector with a
  draggable, keyboard-accessible reasoning-effort slider and agent teamwork controls, while
  General Settings gains a persistent static/dynamic custom background row, and the sidebar
  gains the 星澜 panel with its floating menu and overview, requests, sessions, and context dashboards.
- The plugin targets the DSH `0.4.0` release line at `0.4.0-alpha.1`
  (`engines.dsh: ^0.4.0-alpha.1`). It is installed into the `desktop` profile from this checkout.
- The package is a Host bundle row plus a Client module. The Host half serves the single custom
  background and the read-only usage aggregates through DSH's authenticated web-server carrier;
  product UI remains in the Client. When DSH exposes `agentPresets` and `tokenMeter`, the Host
  also runs a proactive compaction supervisor over each Agent's preset-scoped official
  compaction backend and, when `tools` and `systemPrompt` are available, registers the
  `compress_context` tool and the `dsh-damping:compaction-warning` dynamic context. No
  compaction HTTP route is added; the supervisor is driven only by Host events and Config.
- DamPing has a narrow set of authenticated HTTP surfaces: the custom background routes and the read-only
  overview, request-log, session, and context-window aggregate routes. The context data
  plane adds authenticated POST routes under `/api/dsh-damping/context/*` (detail, delta, facts,
  history, heads, commands, snapshot, overview, fleet, skills, attachment, backfill) served
  through DSH's `connection.fetch.register` carrier with its default admission. The prompt
  optimizer adds POST `/api/dsh-damping/prompt/optimize`, accepting a session id, a bounded
  draft, and optional bounded image inputs (admitted through official `ctx.attachments`) and
  returning text from the session's own selected model via official `ctx.llm.stream` without
  persisting prompt text or generated output. The session recap adds POST
  `/api/dsh-damping/recap`, accepting a session id, a bounded scope, and UI language, and
  returning a read-only recap generated from the session's own durable events with official
  `ctx.llm.stream`; it never persists the transcript or generated text. The handoff command adds
  POST `/api/dsh-damping/handoff`, accepting a session id, optional bounded extra notes, an
  idempotency `handoffId`, and UI language; it generates notes with official `ctx.llm.stream`,
  saves them to the existing handoff-note store, and creates a same-workspace session through
  official `sessionController.create`. The `/damping btw` side-question feature adds POST
  `/api/dsh-damping/btw/fork`, accepting a bounded source session id and localized title; the
  Host calls official `sessionController.forkSession` with
  `meta: { origin: 'side', parentSession }` and side-cleanup setup hooks. The Client shows the
  returned child in a plugin-owned floating overlay window (draggable/resizable header and
  corner; embeds official `conversation.content`), and sends the question through the official
  session prompt. Host
  policy removes inherited tools from every `origin: 'side'` Agent and denies residual side
  tool calls. It has no database, telemetry, or analytics. It never adds authentication or
  authorization logic and relies on DSH's live Peer and source checks. Do not broaden these
  surfaces ahead of a
  concrete need. When one is introduced, record its design in this file and add the matching
  security rule first.
- Do not rebuild the earlier skeleton or any older implementation from memory. The current
  files are the source of truth.

## Current State

- `src/index.ts` registers the optional Host background routes when `webServer` is present and,
  when `sessionQuery` and `llm` are present, the overview, requests, sessions, and context routes.
  `src/client/index.ts` is the browser-side entry; `src/components/`, `src/core/`, `src/hook/`,
  `src/i18n/`, and `src/styles/` hold the browser UI, pure helpers/contracts, hook, copy, and
  styles, while `src/host/` holds Host routes/aggregation and `src/core/` also holds shared wire
  contracts and pricing. The Client shadows `conversation.input.model` at `priority: -1` and
  uses the public `ctx.modelDirectories`, `ctx.sessions`, `ctx.locale`, `ctx.theme`, and
  `ctx.slots` client services.
- The Client bundle is built from TypeScript with esbuild and wrapped in the
  `window.__ModuleLoader__.load({ id, factory })` contract. React is required from the host
  module table at runtime and is never bundled.
- The session kit (ported from the reference `dsh-session-kit`, entirely TypeScript under
  `src/host/session-kit.ts`, `src/host/session-recovery.ts`, `src/client/session-kit.ts`,
  `src/components/session-kit.tsx`, and `src/core/session-kit.ts`) adds permanent Session
  deletion, live-Agent release, `/clear`, background completion notifications, and request
  recovery after a route-level body rejection. The Host entry declares
  `inject = ['agents', 'sessions']`; `sessionRelease` captures `AgentHandle`s by wrapping
  `ctx.agents.create/resume` (the process-wide handle table is keyed by the agents service
  under `Symbol.for('dsh-session-kit.handles')` so hot reload keeps live handles) and the
  public `sessionPurge` / `sessionRelease` services are provided on the plugin context.
  `purgeSession` refuses invalid ids and live Sessions without a releasable handle before
  touching disk; a releasable Session is archived with `stopActivity`, disposed with a 30 s
  timeout, and only then are its workspace records detached, session directories removed,
  and projection cache entries deleted. The Client registers the destructive
  `sidebar.workspaces.session.menu.item` row with id `damping-session-kit` and order 900,
  an always-mounted `shell.overlay` confirmation dialog with the existing accessible modal
  styles, a `commandUi` `/clear` action calling `uiWorkspace.startSession()`, and finish
  notifications driven by `uiSession.sessionStatus` only when the page is unfocused, the
  transition is running → idle, and the Session has no `parentId`. Notifications use
  `uiWorkspace.openSession(id)` on click. Request recovery listens on DSH 0.4's
  `agent/request-finish` event (not the removed `agent/request-error`), resolves compaction
  through `agentPresets.serviceFor(agent, 'compaction')`, retries a route-level
  `INVALID_REQUEST` / 400/413/415/422 failure at most once per turn when no retained input
  image exists and the surface replace generation advances, and resets on `agent/status`
  idle. The authenticated delete route is `POST /api/dsh-damping/session/delete`; never expose
  raw filesystem errors or allow path traversal.
- The disk-usage feature (ported from the reference `dsh-gc`, entirely TypeScript under
  `src/host/gc.ts`, `src/client/gc.ts`, `src/components/gc-section.tsx`, `src/core/gc.ts`, and
  `src/core/gc-control.ts`) adds a `settings.section` entry with id `damping-gc`, order 30, and a
  matching `settings.section.icon`; its copy lives under `gc.*` in `src/i18n/messages.ts` and its
  `damping-gc-*` styles live in `src/styles/styles.ts`. The Host registers
  `GET /api/dsh-damping/gc/scan` and `POST /api/dsh-damping/gc/clean` through
  `connection.fetch.register`; it never adds another server or auth layer. The scan resolves the
  data directory through `dshHomePath()` / `DSH_HOME` / `~/.dsh`, skips symbolic links, and
  reports total usage, `categories` by top-level directory, `types` by extension or 12-byte
  magic-byte sniffing (`.jsonl*` is always `session`), and four garbage buckets: `cache`
  (files under `cache/` older than 10 minutes), `logs` (`logs/*.log` older than 7 days), `temp`
  (temp names/suffixes anywhere older than 10 minutes), and `orphans` (attachments older than
  30 days whose sha256 path component has no `sha256:<hash>` reference in any local
  `sessions/**/*.jsonl(.zstd)?` log). Orphan selection is withheld (`orphanCheck` is
  `unreadable` or `no-sessions`) when any log or session directory cannot be read or no local
  logs exist; it also decodes DSH's multi-frame zstd session logs without importing DSH
  internals. Clean takes an optional JSON `{buckets}` array (omitted selects all four; an
  invalid or empty body is 400), rescans before deleting, only deletes matched files inside the
  data directory, prunes empty subdirectories below top-level directories, returns
  `{freed, failed, scan}`, and surfaces stable error codes without raw paths. The Client adds
  the Settings **Disk usage** section: scan on mount, Rescan with stale-report retention on
  failure, By category / By file type breakdown, reclaimable total and share, bucket hints,
  two-step cleanup confirmation whose Cancel receives focus first (returning focus to Clean),
  and a post-clean focus return to Rescan. After cleaning it shows the freed size/file count and
  any failure detail. All data is React text only; never inject HTML or open paths in the
  browser.
- DamPing deliberately does not redeclare the official seat's child slots
  (`conversation.input.model.label`, `.options`, `.pane`). Shadowing keeps the official
  registration on the ledger, but child-slot contributions are not rendered while DamPing owns
  the seat. This known limitation is documented in `README.md` and must be revisited if DSH
  adds a supported way to inherit those declarations.
- Model data comes from the shared per-session ModelDirectory. DamPing does not call Remote
  RPC directly, does not own Session log files, and does not keep durable selection state of
  its own. Its Session-mutating paths go through public DSH operations: the proactive
  compaction supervisor delegates to the official preset-scoped compaction backend (which
  owns summaries, compaction events, locks, and persistence); `/damping btw` calls
  `sessionController.forkSession`, whose setup hooks clear inherited side state and set the
  title through the official Session API; handoff and `new_context` use
  `sessionController.create`. A drag preview is temporary client state only.
- Effort levels and names come from the directory's `reasoning.efforts`; there is no local
  effort table. The DeepSeek `off`-hiding filter mirrors the official model menu. Do not invent
  an `ultra` (or any other) level: if a model publishes it, the generic level logic shows it.
- The plugin is linked into `desktop` from this checkout. Rebuilding local files does not update
  a published copy; use the recompose and live-verification steps below.
- The agent teamwork control is DamPing's own implementation. The icon button at the trailing
  edge of the effort header consumes the standard `useProjection('agentTeam')`, `useSession`,
  and `useSessions` props, and calls `remote.agentTeams.setEnabled(sessionId, enabled)` through
  the optional `ctx.inject(['remote', 'remote:agentTeams'], ...)` capability. The button is
  hidden for subagent sessions and when the projection is absent. Clicking it while teamwork is
  off enables it directly; clicking it while on opens the disable confirmation before the save
  call. The dialog mirrors DSH's official warning RiskConfirmation with local markup and theme
  tokens, requires its acknowledgement checkbox, traps and restores
  focus, and keeps save failures inside the dialog. The plain-text status label for an enabled
  team is registered in the session-scoped `conversation.input.left` list slot with id
  `damping-team`, not inside the model trigger, and stays hidden for subagents or when the
  projection is absent. It renders statically without an entrance tween so the label stays sharp
  on first paint.
- Another documented host-plugin styling exception is DSH's built-in Timeline task-tree picker:
  the single `styles.ts` stylesheet carries dark-theme-only tokenized rules for
  `body[data-ds-dark-theme] .dsh-timeline .timeline-tree-picker select` and its `option`
  children so the native Windows dropdown stays legible in dark mode (issue #8). No Timeline
  DOM is queried or modified. See `.agents/rules/frontend-ui.md`.
- The custom background lives in Settings → General Settings → general preferences
  (`settings.general.item`, id `damping-background`, order 12). Static and dynamic media are
  detected from bytes. The single active asset and its metadata are stored on the Host under
  `$DSH_HOME/data/dsh-damping/background` as content-addressed files plus `meta.json`; files are
  written atomically and served only by the authenticated same-origin routes
  `/api/dsh-damping/background` and `/api/dsh-damping/background/meta`. This keeps the asset
  across Desktop's random loopback port changes and across browsers connected to the same Host.
- The background layer is rendered through `useDocumentPortal` into its own fixed, z-index -1
  subtree at the document body. It never reads or edits another plugin's DOM. DSH marks
  `body > [data-document-portal] > *` as `-webkit-app-region: no-drag` on macOS and Electron
  computes drag regions by geometry rather than stacking, so keep the background layer and
  all descendants at `-webkit-app-region: initial !important`; otherwise the full-viewport
  portal subtracts the main window's native titlebar drag row even with `pointer-events: none`. The main DSH
  canvas is made translucent only through `ctx.theme.overrideTokens`; the override layer is
  installed only after the selected media has loaded and is kept while a replacement or
  removal fades out. Replacements preload before crossfading; removal fades out before the
  override is released. Edits use GSAP core and skip fades under reduced motion.
  Static and dynamic media use `object-fit: cover` with center positioning. Dynamic media is
  hidden and the override is removed under `prefers-reduced-motion: reduce`.
- The 星澜 global panel registers `sidebar.panellist` id `damping` at order 30 and the root `main`
  key `damping`. Its inline `currentColor`, fill-free sidebar glyph is derived from `icon.svg`
  with no gradient or external asset. Activating the sidebar row opens a portaled, CSS-anchor-
  positioned floating menu (`role="menu"`, 288px) with four icon-and-text entries: `overview`
  (概览), `requests` (请求), `sessions` (会话), and `context` (上下文). The shared
  `PanelService` owns the active section; choosing an entry calls
  `ctx.layout.selectPanel('damping')`; all four sections render their dashboards. Visited
  sections stay mounted but hidden while inactive so range, metric, filter, and scroll state
  survive switching; inactive sections stop their auto-refresh timers. Because DSH's
  public `sidebar.panellist` is icon-only and always
  renders More last, the trigger locates the host `button` immediately wrapping its slot root to
  attach a capture click listener and menu ARIA attributes (`aria-haspopup`, `aria-expanded`,
  `aria-controls`; restored on unmount), and moves its own enclosing panel entry directly after
  DSH's More menu anchor in the DOM (restored on unmount) so visual, Tab, and screen-reader order
  all place 星澜 below More. Keep both hooks scoped to that immediate wrapper, row, and host
  `nav`; never target host classes or other DOM.
- The `overview` section of the 星澜 panel fetches `GET /api/dsh-damping/overview` with a
  validated `range` (`today`, `24h`, `7d`, `30d`, or `all`) and an optional `refresh=1`. The
  Host `OverviewService` reads `sessionQuery.listSessions()` and each session through
  `observeSession(..., { projectionMode: 'none' })` plus `data.readEvents(0, cursor + 1)`,
  extracting only `assistant/message` usage and model routes plus the title or first user text.
  It aggregates totals, cache hit rate, bucket series, model summaries, and session summaries;
  model display names come from the optional `llm` catalog and fall back to raw ids. Collection
  is cached for 15 seconds with coalesced in-flight reads; per-session read failures count as
  `skippedSessions`. The route is GET/HEAD only, requires DSH admission, returns `no-store` JSON,
  and exposes only the workspace basename, never a full cwd or raw event body. Costs are local CNY
  estimates from the public DeepSeek rate eras in `src/core/pricing.ts` (peak/off-peak windows,
  2026-08-17 and later eras, cached input, output, cache-write charged at the input rate);
  label them as estimates, never as provider bills or quota data, and never call external
  billing/account APIs. KPIs compare with the previous equal period; the dashboard adds an
  ECharts token-mix donut (uncached input, cache read/write, output), a period-insights card
  (top model/session, cache savings, average cost), estimated-cost details on model/session
  rows, and the trend can switch among tokens, estimated cost, and calls. The trend is rendered
  with ECharts through the shared responsive wrapper: it reads DSH theme tokens, repaints on
  theme attribute changes, disables transitions under reduced motion, and opens the per-period
  data table in an accessible modal dialog. While the active page is visible the snapshot
  silently refreshes every 15 seconds in addition to manual refresh and range changes. Range
  changes and failed refreshes keep the last snapshot instead of collapsing the page; a
  background failure stays visible as a non-blocking alert with retry. Silent refresh pauses
  while the pointer or focus rests in the scrolling content and while the section is hidden;
  the interval, abort controller, visibility listener, and ECharts instance are cleaned up
  with the view. Recent sessions render five rows by default with show-more pagination. The
  overview view owns the shared panel header row: the 星澜 brand, a divider, the `概览` title and
  subtitle, and the range/refresh toolbar sit on one wrap-capable line; only its body is inside
  the scrolling content section.
- The `requests` section fetches `GET /api/dsh-damping/requests` with the same validated ranges
  and `refresh=1` flag and shares the cached session collection (`OverviewService`). Each
  `assistant/message` becomes one request. Timing uses the matching `step/start` by turn/step,
  the message time as completion, and the earliest numeric `stream[].time` for first token;
  duration, first-token latency, and output tokens per second are `null` when those timestamps
  are absent—never invented. The snapshot carries totals, the trend series, performance averages,
  model-speed summaries, the newest 200 request rows, and a 371-cell (53-week) local-day heatmap
  independent of the selected range. The UI shows six KPI cards when the Host supplies estimated
  cost, a Token/Cost/Requests ECharts bar-chart toggle (shared chart), request details with
  client-side search, model filter, and show-more batches of 40, a model-speed table, and an
  ECharts heatmap with its own Token/Requests toggle and a per-day data table opened in an
  accessible modal dialog. At wide widths the request log uses a fixed nine-column layout
  inside a horizontal scroll container: session and model text ellipsize, while the time and
  numeric columns—including the speed value—stay on one line. Below a 1020px panel container
  each request row becomes a labelled card grid without horizontal scrolling. Chart and
  heatmap data tables include an estimated-cost column when costs are present. The page keeps
  the last snapshot while a range change or refresh is in flight, pauses silent refresh while
  the pointer or focus rests in the content or the section is hidden, surfaces refresh
  failures as non-blocking alerts, and cleans up timers, requests, and ECharts instances. There
  are no provider account, quota, or failed/retried status fields: session logs only contain
  completed responses, so do not fabricate them. Cost is only the local estimate above.
  Host-computed `estimatedCost` values are carried on totals, series buckets, model summaries,
  request rows, and heatmap days (with cache savings on totals); the requests KPI, cost trend
  toggle, model-speed table, request-log column, and heatmap tooltip surface them as estimates.
- The `sessions` section fetches `GET /api/dsh-damping/sessions` with the same validated ranges
  and `refresh=1` flag, sharing the cached session collection. It aggregates project and model
  token shares, `tool/call` names with call and session counts (names trimmed to 80 characters;
  arguments and message content are never read), local weekday×hour call/token cells, six-bin
  message and tool-call session shapes, active time/days, median/p90 per-session tokens, top
  token sessions, and recent session rows. `tools` keeps the top 8 by calls plus
  `otherToolCalls`; no full cwd, tool arguments, or raw bodies leave the Host. The UI shows six
  KPIs when cost estimates are present, one ECharts distribution card with Projects/Models tabs,
  one activity card with tabs for ECharts tool usage (and its stacked summary) and the
  168-cell weekday×hour heatmap with an hourly data dialog, an ECharts session-shape bar chart
  with Messages/Tool calls tabs, top sessions, and searchable recent sessions in batches of
  10. All page charts use ECharts through the shared theme-aware wrapper with unified
  enter/update animation timing; the tool stack chart merges keyed series in place. The page
  keeps the last snapshot while a range change or refresh is in flight, pauses silent refresh
  while the pointer or focus rests in the content or the section is hidden, surfaces refresh
  failures as non-blocking alerts, and cleans up timers and ECharts instances. There are no
  skill-call or provider-billing fields because session logs expose neither; do not fabricate them.
  Estimated cost is carried on totals, project/model distributions, hourly cells, session rows,
  and model refs. Clicking a top or recent session row opens the profile (`SessionProfile`) in
  the shared centered modal dialog with token/call/tool/cache/duration/cost stats and model
  shares; no inline expansion shifts the page grid.
- The `context` section fetches `GET /api/dsh-damping/context` with optional `session` and
  `refresh=1`, sharing the cached collection. The Host selects the most recently used session
  that has a recorded `request/context` window and a latest usage point when no session is
  requested (unknown ids return 404); after the first successful load the Client pins that
  session id so background refreshes do not switch sessions, and selecting the displayed
  session also pins it. The Host exposes exact window size, latest prompt-token
  usage, cache hit rate, and request timeline totals. Composition is explicitly **estimated**:
  system, tool-definition, tool-result, and conversation character lengths are scaled to the
  latest prompt total; raw text, prompts, tool arguments, and tool results never leave the Host.
  Session titles, tool names, and model labels remain React text. The UI shows a session
  selector, window and cache metrics, an ECharts **hierarchical treemap** for used-content
  composition (category parents built from per-tool-result and per-turn items, with per-node
  color saturation and gap levels) plus legend and a category table dialog, filterable content items
  (top 8 with show-all), and an ECharts area-line request timeline with a per-request data
  dialog. Free
  remaining space is excluded from the treemap (shown in the scope note and category table) so
  the map visualizes actual content rather than a dominant empty block; labels for leaves under
  6% of used tokens are hidden and remain available in the tooltip and category table. The
  timeline shows time and value axes with a labelled latest point, and its summary follows the
  selected metric. The view refreshes live every 8 seconds with `refresh=1` (plus visibility
  refresh), shows a Live pill, keeps its last snapshot while a session switch or refresh is in
  flight, pauses silent refresh while the pointer or focus rests in the content or the section
  is hidden, and merges treemap/timeline options for animated updates; a session switch
  remounts the treemap by key. It cleans up its timer/requests. There is no
  provider billing or quota truth data beyond the recorded window and usage.
  The window card also shows the session's estimated cost and approximate cache-read vs
  uncached tokens; the timeline can switch between context tokens, output tokens, and cache hit
  rate, with estimated cost in its tooltip. Costs remain estimates; no provider account or
  quota data is read.

- The Host automatic-compaction supervisor is `src/host/proactive-compaction.ts`, wired from
  `applyContextHost` through optional `ctx.inject(['agentPresets', 'tokenMeter'], ...)`. DSH's
  web app isolates `compaction` and `toolResultPruner` inside each Agent's preset group, so the
  supervisor resolves them per event agent with public `agentPresets.serviceFor(agent, name)`
  rather than reading `ctx.compaction` from the Host root. It never implements its own summary,
  retention policy, range selection, or Session mutation; it only orchestrates official
  services. With `autoCompactTurnEnd` on (the default), its `agent/turn-stopping` listener calls
  `compactIfNeeded(agent, 'pressure', signal)` once while the turn is still open (unless the
  official backend exposes `config.auto === false`), so the official threshold, retained tail,
  and tool-result pruning apply
  before the next user message. With `autoCompactIdleThreshold` enabled (default `90`; also `85`,
  `80`, or `off`), the `agent/status` idle listener measures
  `ctx.tokenMeter.measure(session).totalTokens` against `contextPressure().contextWindow` and,
  when at or above the selected ratio, first invokes optional public
  `agentPresets.serviceFor(agent, 'toolResultPruner').pruneSession(session)` and remeasures,
  skipping summarization when lightweight pruning relieves pressure; otherwise it synchronously calls official
  `compactNow(agent, signal)` so its `runMaintenance` claim is taken before queued wakeups can
  start a turn. Per-session idle attempts require at least 2% of the context window (minimum
  1024 tokens) of further growth before retrying; idle failures back off from 60 seconds
  exponentially to 15 minutes; expected busy or cancelled attempts are skipped without error
  logs. Through a separate optional `ctx.inject(['tokenMeter', 'tools', 'systemPrompt'], ...)`
  it registers the no-argument model tool `compress_context` and a required `dsh-damping:compaction-warning`
  dynamic context (trigger minus 10 percentage points; fixed English guidance text). The tool
  first tries an official `compactRegion` sliding-window compaction preserving the last two user
  turns (`src/host/compaction-window.ts`, `src/core/compaction-window.ts`); if no safe range is
  ready it records a per-session manual request in a WeakSet and the next `agent/status` idle
  listener runs official `compactNow` even when automatic modes are off or official `auto` is
  false. Unexpected arguments or a missing agent throw a tool error.
- `src/host/compaction-protection.ts` adds the remaining architecture layers without replacing
  the official backend: when `structuredCompaction` is on, its `llm/stream` waterfall wrapper
  appends the structured summary field contract (`src/core/compaction-guards.ts`) to compaction
  requests and validates text output, missing sections, finish reason, and tool calls, then
  calls official `ctx.llm.stream` with `purpose: 'compaction-probe'` for a PASS/FAIL semantic
  coverage review; its
  `compaction/summary-error` listener performs one official tool-result prune and returns `true`
  on real surface progress so the official engine retries, otherwise it delegates. When
  `protectConstraints` is on, user-authored constraint sentences are extracted verbatim and
  re-injected through the `dsh-damping:protected-constraints` system prompt section. The module
  also registers `search_session_history` (bounded search over the complete durable log,
  including compacted-away records), `write_handoff_note` / `read_handoff_notes`, and a
  `dsh-damping:handoff-notes` system prompt section; notes live under
  `$DSH_HOME/data/dsh-damping/handoff-notes` with SHA-256 session filenames via
  `src/host/handoff-notes.ts`; a separate `new_context` tool creates a new session via official
  `sessionController.create` and copies the notes. `src/host/compaction-hard-truncate.ts`
  appends a DSH-valid `user/message` replacement with a compact-checkpoint source when a
  turn-path or `compress_context` summary transaction fails, removing only the selected older
  window and preserving the searchable durable log. Live volatile Config fields (`autoCompactTurnEnd`,
  `autoCompactIdleThreshold`, `autoCompactWarning`, `structuredCompaction`, `protectConstraints`)
  are exposed in the automatic-compaction preferences group.
- `src/host/prompt-optimize.ts` registers the authenticated POST
  `/api/dsh-damping/prompt/optimize` through `mountPostRoute` (`connection`, `agents`, `llm`).
  It validates a non-empty session id and draft, caps the draft at 12,000 characters, reads
  the active Agent's `model.current()` selection, and calls official `ctx.llm.stream` with
  purpose `damping-prompt-optimize`, 4,096 max output tokens, and a 45-second timeout/request
  abort signal. It accepts only a `finish` with reason `stop` and returns a bounded trimmed
  prompt with stable failure codes; it never logs, stores, or otherwise persists prompt text or
  generated output and never accepts a client-supplied provider or model.
  `src/core/prompt-optimize.ts` owns the shared route constant, limits, and system/user
  messages. On the Client, `src/client/index.ts` registers
  `src/components/prompt-optimize-button.tsx` in the session-scoped
  `conversation.input.activity` slot (after the model selector, before send). It reads
  `useInput` draft/phase/attachmentIds, resolves image-only draft attachments through the
  public `conversation.resolveDraftAttachments` / `serializeDraftAttachments` service entry
  (injected as `serializePromptImages`, never accepting arbitrary paths or data), calls the
  route with `sessionId`, the current draft, and bounded PNG/JPEG/WebP/GIF images (at most 8,
  total base64 ≤ 24 MiB), and writes the result through `inputActions.setDraft` using a bounded typewriter interval (instant under
  `prefers-reduced-motion`); it exposes a revert button restoring the original draft, leaves
  the existing send button as the confirmation action, disables on empty/locked/non-plain
  composers, preserves manual edits and attachment changes made while pending, and shows localized errors while
  keeping the original draft. Its CSS must keep the prompt optimizer a standalone circular
  button and must never style, replace, merge with, or override the native send/stop button;
  keep all selectors scoped to our own root. Its active/hover/disabled colors, 32 px circle,
  radius, and toolbar spacing must reuse the native primary-button tokens and measurements
  (`--dsw-alias-button-info-fill`, `--dsw-alias-button-info-hover`,
  `--dsw-alias-label-on-color`) with no custom gradients or outlines in the normal state.
  Only the optimizing state may add the 2 px white breathing border (1.8 s ease-in-out loop),
  removed on completion/failure/revert and disabled under reduced motion. While optimizing,
  the button toggles pause/resume (the progress ring gains pause/play glyphs and stops rotating
  and breathing while paused): a pending request holds its result until resumed, and the
  typewriter freezes and continues from the current draft position. `src/client/index.ts`
  registers the editable `damping.prompt.optimize` command through optional
  `ctx.inject(['shortcuts'], ...)`; the command defaults to `primary+shift+KeyE` on desktop
  and Web macOS/Windows (Web Linux stays unbound), has no modal regions, and triggers the
  same mounted optimizer action (start when idle, pause/resume while optimizing). The modal
  shortcut editor, search, pencil recorder, and Restore all defaults are owned by DSH;
  never hardcode a key handler inside the composer.
  The Host route also accepts an optional `images` array, validates shape/media type/count/total
  base64 length in `normalizePromptOptimizeImages`, and uses official
  `ctx.attachments.admitPromptContent` to validate and reference the images before sending
  multimodal content via `ctx.llm.stream`; `PROMPT_OPTIMIZE_SYSTEM` forbids describing the
  attachment itself (filename/dimensions/resolution/screenshot quality) and instructs the model
  to turn relevant image elements into professional, natural, conversational instructions an AI
  can execute directly from the user's goal.
- `src/host/recap.ts` registers the authenticated POST `/api/dsh-damping/recap` through
  `mountPostRoute` (`connection`, `agents`, `llm`, `sessionQuery`). It accepts only a bounded
  session id, `scope` (`all` or a positive user-turn count up to 10,000), and optional UI
  language (`zh`/`en`). It reads the session's own durable events through official
  `sessionQuery.observeSession(..., { projectionMode: 'none' })`, builds a bounded transcript in
  `src/host/recap-transcript.ts`, reads the active Agent's `model.current()` selection, and calls
  official `ctx.llm.stream` with purpose `damping-recap`, 32,768 max output tokens, and a
  300-second timeout/request abort signal. It accepts only a `finish` reason `stop`, a non-empty
  recap of at most 20,000 characters, and returns the in-memory `{ok:true,text}` envelope with
  stable failure codes; it never logs, stores, or otherwise persists transcript or generated
  text, never appends a Session event, and never accepts a client-supplied provider, model,
  prompt, path, or credential. File content blocks become `[file]` placeholders so file-only
  user turns count toward the selected scope. `src/core/recap.ts` owns the shared route constants, scope and
  language normalization, limits, and bilingual system instructions. On the Client,
  `src/client/recap-command.ts` contributes `/recap`, `/recap <N>`, and `/recap all` through the
  existing `damping` slash source and its `星澜` section. `src/client/recap-store.ts` keeps a
  per-session request snapshot, `src/client/recap-client.ts` maps route failures to localized
  keys, and `src/components/recap-modal.tsx` renders a session-scoped
  `conversation.input.overlay` dialog with Markdown, copy feedback, regenerate, truncation and
  scroll hints, retry, close, Escape, focus trap, and composer focus return; the recap stays
  only in that overlay and never enters later main request context. The recap backdrop uses the
  shared dialog z-index and the desktop frame top-safe-area variable so its card clears the
  macOS window frame on macOS while remaining unchanged on Windows.
- `src/host/handoff-command.ts` registers the authenticated POST `/api/dsh-damping/handoff`
  through `mountPostRoute` (`connection`, `agents`, `llm`, `sessionQuery`,
  `sessionController`). `/handoff` generates a structured note from the session's durable
  events with purpose `damping-handoff`, saves it through the existing `HandoffNoteStore`,
  and creates a same-workspace session with `sessionController.create` via the source
  session's `workspaceId` (cwd fallback); only the notes are
  copied to the new session. `src/core/handoff.ts` owns the route constants, limits, and
  bilingual prompt. The Host keeps idempotency transactions keyed by source session and
  `handoffId` with the phases `note-saved`, `session-created`, and `complete`; a retry
  after a session-creation or note-copy failure reuses the saved note and existing session.
  A completed id returns its result only when the request fingerprint (`extra`, language)
  and the latest source cursor still match; later events or changed instructions start a new
  handoff. Completed results are persisted with the source session's note state, so the same
  id resolves the existing session after a Host restart; in-progress phases stay in memory.
  The Client binds the attempt id to that fingerprint and keeps it in per-tab
  sessionStorage until a result arrives, so a reload can resolve an unknown outcome without
  silently reusing it for a different request. It never appends a Session event,
  never touches the old session's history/model/context, and never accepts client provider or
  model fields. On the Client, `src/client/handoff-command.ts` provides `/handoff` and
  `/handoff <additional notes>` in the existing `damping` slash source, and
  `src/client/handoff-command.ts` briefly shows the result, then switches to the new session through
  `uiWorkspace.openSession` after 1.5 seconds; when that navigation service is unavailable the same
  module falls back to the session-scoped `src/client/handoff-store.ts` +
  `src/components/handoff-result.tsx` overlay, which shows the saved-note count, new session
  title, and an Open-new-session action. That result also exposes `reusedNote`,
  `coveredThroughSeq`, and `transcriptTruncated` so the overlay can distinguish an
  unchanged-source reuse, state the covered event sequence, and flag a truncated
  80,000-character excerpt. Failures
  are reported as claim errors so the composer draft is preserved. Generation allows 32,768
  output tokens and 300 seconds (the Client waits 10 seconds longer) because reasoning tokens
  count against the completion budget; while pending, the overlay shows a cancellable
  generating dialog whose cancel aborts the request and restores the draft (saved notes are
  not rolled back). `HandoffNoteStore` records the latest automatic note, its source
  event `cursor`, and the UI language (optional in legacy files); an unchanged source in
  the same language reuses that memo without calling `llm.stream`, and a
  regenerated note replaces the previous automatic note while manual notes stay. Store writes
  are serialized per session; copying into a new session merges the source notes with any
  manual notes already saved there instead of replacing the whole file. Copied notes use
  cursor -1 so a later handoff from it replaces rather than accumulates.
  Recap, handoff, and context-modal stores handed to cached DSH slot injectors are pinned for
  the plugin lifetime so the retention TTL/LRU cannot orphan the mounted overlay's store.
  The handoff route and compaction protection share one `HandoffNoteStore`; its synchronous
  `peek` cache feeds the `dsh-damping:handoff-notes` system-prompt section, and the
  `session/event` listener is registered `{ global: true }` with a global `session/created` seed
  so a handoff-created session has its notes in the first prompt without a plugin reload.
  The `/damping btw` side questions (alias `/btw`) reuse DSH's native Chat inside a plugin-owned
  floating overlay window. On the Host, `src/host/btw-fork.ts` registers the authenticated POST
  `/api/dsh-damping/btw/fork` through `mountPostRoute`; it validates the bounded source session
  id and title, refuses subagent or side sources, and calls official
  `sessionController.forkSession` with `cut: { kind: 'latest-started' }` and
  `meta: { origin: 'side', parentSession }`. The fork plan clears inherited pending input and
  inherited todo, plan-mode, and goal state and applies the localized side title. A fork that
  reports `session/workspace-attach-failed` still returns its created child id. On the Client,
  `src/client/btw-client.ts` maps route failures to stable localized keys and
  `src/client/btw-native.ts` owns the native side-session controller: it serializes starts per
  main Session, maps each main Session to one reused side child, requests the child through
  that route, seeds the initial question through a
  retained child Session's official `prompt([{ type: 'text', text }], 'queue')`, and stores an
  in-memory `BtwWindowSnapshot` (`ownerSessionId`, `childId`, `minimized`) per main Session. The
  overlay follows the on-screen Session via `sidebarRight.mounted`; attaching also migrates and
  closes legacy Sidebar-hosted `damping-btw` tabs so no obsolete pane lingers.
  `src/client/register-btw.ts` registers the resource provider (retaining only the addressed
  child with the `conversation` facet and folding inherited history while mounted), a
  `damping-btw.conversation` session-scoped slot, and two root `shell.overlay` entries:
  `damping-btw-window` (which declares a session-scoped `damping-btw.conversation` child) and
  `damping-btw-minimized` (the bottom-right restore pill). Do not register a
  `sidebar.right.pane.tab` or `sidebarRightTabs` kind anymore; the plugin owns only the window
  frame, never the Chat UI. `src/components/btw-tab.tsx` renders the window layer and embeds the
  official `conversation.content` factory in its `embedded` Chat view through
  `renderSlot('conversation.session', { view: 'chat' })`. The header is drag-movable and the
  bottom-right corner is resizable; a native window capture-phase `pointerdown` listener starts
  header/resize gestures before React's delegated events, and the active gesture listens on
  `window` in the capture phase for `pointermove` / `pointerup` / `pointercancel`
  (window-level listeners, not header-only) while still setting pointer capture. Keep the background layer's `pointer-events: none` on the
  layer and every descendant so background media, scrims, and portals never intercept the drag
  area; `usePresence` plus a `useLayoutEffect` GSAP timeline fades/rises the window on open or
  restore, fades/shrinks it toward the restore pill on minimize, and fades it out on
  clear-and-close before unmount; honor `useReducedMotion()` and kill tweens on cleanup; the initial rectangle is roomy and right-centred
  (`defaultBtwWindowRect`). Its only header controls are a horizontal-line **Minimize** icon and
  an **× Clear-and-close** icon. Minimize hides the window without touching the
  right Sidebar and shows a bottom-right “旁问” restore pill; clicking the pill restores the same
  side child. Clear-and-close is serialized with starts for the same main Session, removes the
  window state and child mapping immediately so the window truly closes, then stops/archives
  the old child through `uiWorkspace.archiveSession(old, { stopActivity: true })` when available
  (otherwise cancel); the next start forks a fresh child. Minimize focuses the main
  Session's composer through `conversation.input.for(binding.ctx).focus()` with a blur fallback.
  The window's failed resource state offers a remounting Retry and its `none` state reports
  unavailable. A forked side Session inherits the main Session's `goal` projection, so DSH's
  GoalDock (`conversation.input.dock`) would show its goal bar above the side-question composer;
  keep `.damping-btw-window [data-goal-bar] { display: none; }` scoped to our window and never
  hide the main conversation's bar. `src/client/btw-command.ts` supplies the `damping btw` candidate, line parser,
  `CommandClaim`, and menu-pick claim; `src/client/context-command.ts` exposes both the
  `/damping` and `damping btw` candidates from the same `damping` (`星澜`) source at order 1 so
  they share one `星澜` section. Typing `/damping btw <question>` (menu alias `damping btw`) or
  the `/btw <question>` alias returns a `CommandClaim` whose token matches the typed prefix;
  picking the row returns a claim that turns the token into DSH's composer command chip, so the
  question is entered in DSH's own composer. `src/core/btw.ts` holds the shared command
  constants. Side children are real DSH sessions hidden from the left list by `origin: 'side'`;
  DSH owns their logs and layout, and the main Session log, context, model, and preset are never
  modified. Both the usage aggregates (`OverviewService.readAll`) and the insight corpus scan
  (`scanEntriesOf`) must exclude `origin: 'side'` children: side forks inherit the main history,
  so including them duplicates the main Session as a project-session card and double-counts
  tokens and cost.
  `src/host/btw-side-policy.ts` applies read-only Host policy to every `origin: 'side'` Agent:
  for existing and created agents it calls `agent.ctx.tools.restrict({ allow: [] })`, registers
  a root `tools.guard` that denies residual side-agent tool calls with `DAMPING_BTW_READ_ONLY`,
  and adds a read-only `dsh-damping:btw-side-policy` system prompt section. All copy is
  localized in `src/i18n/messages.ts` and the toolbar styles in `src/styles/styles.ts` use only
  DSH theme tokens.
- The context data plane uses the existing layers, not a separate top-level directory. Host fold/projection/route modules live in `src/host/` (entry
  `src/host/context-host.ts`; its insight overview router is `src/host/insight-overview.ts`);
  shared wire contracts, estimates, the price book and helpers live in `src/core/`
  (`context-types.ts`, `price-book.ts`, ...); client stores/controllers use `context-*.ts` in
  `src/client/`; React views live in `src/components/` (kebab-case, e.g. `context-view.tsx`,
  `context-panel.tsx`, `context-modal.tsx`, `fleet-view.tsx`, `ui-kit.tsx`); hooks live in
  `src/hook/`; all copy is consolidated in the single `src/i18n/messages.ts` — one merged
  `zh` dictionary and one merged `en` dictionary, no separate language files or namespaces;
  all styles are consolidated in the single `src/styles/styles.ts` (the context CSS is
  appended to `STYLES`).
  `src/index.ts` activates the Host half through `ctx.inject(['sessionProjections'], ...)` and
  exports the schemastery `Config` schema.
- The context surfaces are all wired: conversation views Context (`damping-context`) and Team
  (`damping-team`) in `conversation.view`; the right sidebar Context panel via the optional
  `sidebarRightTabs` service and `sidebar.right.pane.tab` / `.title`; the `/damping` slash
  command (`inputTriggers.registerSource`) and its `conversation.input.overlay` modal; the
  session panel Context card (`conversation.session.panel.section`); the assistant reply jump
  button (`conversation.chat.assistant-actions`, id `context-jump`); the preferences card
  (`plugins.bundle.config` key `dsh-damping`, attached to `configForms` namespace
  `damping`). `defaultPlacement`, `fleetTab`, `sessionPanelCard`, and `insightsEntry`
  settings gate their mounts; `promptPrefix` / `promptSuffix` are applied Host-side by
  `src/host/prompt-injection.ts`; `autoCompactTurnEnd` and `autoCompactIdleThreshold` gate and
  tune `src/host/proactive-compaction.ts`, and `autoCompactWarning` gates its dynamic warning
  context. The insight cards are native 星澜 cards without a separate
  section header, divider, or range picker: 概览 gets a fluid 26-week activity heatmap with
  aligned month/weekday labels and a range/active-days footer, 会话 gets skill and
  command tallies (no title icons, capped at the first six rows) plus the filterable
  **项目会话** cards, and 上下文 gets
  the billing token composition donut scoped to the selected session (`OverviewScope.sessionId`).
  The session insight list counts top-level sessions only (subagent usage is folded into its
  parent) and groups them by the workspace project; its all-time scope is independent of the
  page usage range.
  Each 星澜 page invalidates the overview data source when its snapshot refreshes so insights
  refetch together with manual and automatic refresh; insight cards render only after the page
  snapshot exists and show a shared busy status while the page or insight request is pending.
- Context UI uses plain CSS inside the single `src/styles/styles.ts` with
  `damping-context-*` and `damping-context-u-*` classes; its final theme block uses the DSH
  semantic alias, radius, elevation, and typography tokens, with 0.5px neutral hairlines and
  the shared DSH radius scale. `src/components/ui-kit.tsx` re-exports the native shared atoms
  from `@deepseek-ai/dsh-client-ui-primitives` (the 0.4 module-table baseline) and keeps only
  plugin-specific inline SVG icons plus its local modal-containment guard. No Tailwind,
  standalone CSS modules, or runtime import of another feature Client package remains.

## Stack

- Node.js 24+; the verified build environment is Node 26.15.0 with npm 11.21.3. DSH Desktop
  runs its own Node 24 process inside Electron.
- TypeScript 7.0.x with strict checking; React 19.3.1 is host-provided at runtime and installed
  only for types and tests; esbuild builds the browser bundle; tests use Node's test runner
  with `tsx` and `jsdom`.
- Shared browser atoms come from the DSH 0.4 module-table baseline
  `@deepseek-ai/dsh-client-ui-primitives`, pinned as `0.4.0-alpha.1` and left external by the
  client build. `tests/support/native-primitives-shim.mjs` loads the published browser bundle
  through the same `window.__ModuleLoader__` contract in Node tests. This intentionally
  overrides the general dsh-doc caution against third-party plugin runtime imports so DamPing
  can reuse the native controls instead of maintaining copies; keep the pin aligned with
  DSH and do not import any other feature Client bundle.
- GSAP 3.15.x core is the non-chart animation runtime, and ECharts 6.1.x is the charting
  runtime. Both are devDependencies bundled into the Client by esbuild; import only `gsap`
  (core) and tree-shakable `echarts/core` + chart/component/renderer modules. Never import GSAP
  plugins or host modules. Chart transitions/tooltips come from ECharts; use GSAP for other
  orchestrated motion. ECharts must read DSH theme tokens, resize with its container, honor
  reduced motion, and keep an accessible table/summary for chart data.
- npm only. `package.json` and `package-lock.json` are the single dependency-management
  location; do not add another lockfile or a second package manager.
- Runtime dependencies are `zod` (`^4.6.7`, the DSH session projection unit schemas) and
  `@deepseek-ai/schemastery` (the exported Host plugin `Config` schema). `@deepseek-ai/dsh-session`
  and `@deepseek-ai/dsh-session-projection` are pinned devDependencies (type-only; the session
  package is also a peer for runtime version detection), while `diff` is bundled into the
  Client for prompt diffs. `simple-icons` was removed. Type-only and development packages
  follow `.agents/rules/dependencies.md`.

## Layout

Source is organized under `src/` as: `components/` for React UI, `core/` for wire contracts,
pricing, and pure client controls/chart helpers, `hook/` for shared hooks, `client/` for the
browser entry, `i18n/` for copy, `styles/` for the stylesheet string, `host/` for Host routes
and aggregation, and `index.ts` for the Host entry. The context modules live in these same
layers (see the table below).

| Path | Role |
| --- | --- |
| `src/index.ts` | Host entry; registers authenticated background, overview, requests, sessions, and context routes |
| `src/core/background.ts` | Shared background metadata, format detection, limits, and route constants |
| `src/core/overview.ts` | Shared overview range ids, wire types, route path, and snapshot contract |
| `src/core/requests.ts` | Shared request-log wire types, heatmap/row limits, and route path |
| `src/core/sessions.ts` | Shared session dashboard wire types, shape/tool limits, and route path |
| `src/core/context.ts` | Shared context-window wire types, timeline limit, and route path |
| `src/host/background-store.ts` | Host-side content-addressed asset storage under the DSH home data directory |
| `src/host/background-http.ts` | Authenticated background upload, metadata, removal, and asset responses |
| `src/host/overview.ts` | Host session-event usage aggregation, request timings, time buckets, caching, and model labels |
| `src/host/overview-http.ts` | Shared authenticated JSON writer and read-only overview route |
| `src/host/requests-http.ts` | Authenticated read-only requests aggregate JSON route |
| `src/host/sessions-http.ts` | Authenticated read-only sessions aggregate JSON route |
| `src/host/context-http.ts` | Authenticated read-only context-window JSON route with optional session id |
| `src/client/index.ts` | Client plugin registration and locale dictionary setup |
| `src/host/context-host.ts` | Context/fleet Host data plane entry: projection units, routes, caches, backfill |
| `src/host/proactive-compaction.ts` | Host auto-compaction supervisor delegating turn-end and idle triggers to the official `ctx.compaction` service |
| `src/host/compaction-protection.ts` | Structured summary guard, summary-error pruning fallback, constraint/notes prompt sections, history and handoff-note tools |
| `src/host/compaction-window.ts`, `src/core/compaction-window.ts` | Turn-boundary sliding-window range selection preserving a minimum number of user turns |
| `src/host/handoff-notes.ts` | Hashed-session handoff note persistence under the plugin data directory |
| `src/host/compaction-hard-truncate.ts` | Last-resort DSH surface-replacement hard truncation fallback |
| `src/host/prompt-optimize.ts`, `src/core/prompt-optimize.ts` | Authenticated prompt optimization Host route, official `llm.stream` call, limits and message contract |
| `src/host/recap.ts`, `src/host/recap-transcript.ts`, `src/core/recap.ts` | Authenticated read-only recap Host route, bounded session transcript selection, prompt contract and limits |
| `src/host/handoff-command.ts`, `src/core/handoff.ts` | Authenticated idempotent handoff Host route: note generation, source-note save, same-workspace session creation, and note copy |
| `src/host/btw-side-policy.ts` | Host read-only policy for `origin: 'side'` Agents: tool restriction/guard and prompt section |
| `src/host/btw-fork.ts` | Authenticated `/api/dsh-damping/btw/fork` route: validates the source, runs official `sessionController.forkSession` with side metadata, and cleans inherited side state |
| `src/client/btw-native.ts`, `src/client/register-btw.ts`, `src/client/btw-client.ts`, `src/components/btw-tab.tsx` | Native side-conversation controller, route client/resource provider, and plugin-owned floating window (drag/resize; header Minimize/Clear) embedding official `conversation.content` |
| `src/client/btw-command.ts`, `src/core/btw.ts` | `/damping btw` (and `/btw` alias) slash-menu candidate, claim parsing, shared command and fork-route constants |
| `src/client/prompt-optimize.ts`, `src/client/prompt-optimize-shortcuts.ts`, `src/components/prompt-optimize-button.tsx` | Client prompt-optimization fetch/error mapping, editable DSH shortcut registration/action dispatch, and composer activity button with pause/resume typewriter, revert and failure states |
| `src/client/recap-command.ts`, `src/client/recap-client.ts`, `src/client/recap-store.ts`, `src/components/recap-modal.tsx` | `/recap` slash command, route client and per-session snapshot store, plus copy/close/Escape recap overlay |
| `src/client/handoff-command.ts`, `src/client/handoff-client.ts`, `src/client/handoff-store.ts`, `src/components/handoff-result.tsx` | `/handoff` command, route client/store, and saved-notes/new-session result dialog with open action |
| `src/host/insight-overview.ts` | Pre-aggregated overview/fleet/heads routes over the folded corpus |
| `src/core/context-types.ts` | Shared context/fleet wire contracts; `price-book.ts` holds the models.dev cost book |
| `src/core/compaction-policy.ts` | Shared auto-compaction setting guards and idle occupancy-threshold math |
| `src/core/compaction-guards.ts` | Structured-summary field contract and verbatim user-constraint extraction |
| `src/client/context-register.tsx` | Client integration for Context/Team tabs, sidebar panel, `/damping` modal, panel card, reply jump, settings card, insights |
| `src/client/context-*.ts` | Client stores/controllers (detail/timeline/history/fleet/overview sources, settings, view kit) |
| `src/components/context-view.tsx` | Conversation Context dashboard (stats, timeline, browser, events, files, commands) |
| `src/components/fleet-view.tsx` | Conversation Team dashboard (agent network, collaboration pulse, tasks, event inspector) |
| `src/components/context-panel.tsx`, `context-modal.tsx`, `context-jump.tsx`, `context-insights-panels.tsx`, `settings-card.tsx` | Session panel Context card, `/damping` modal body, reply jump button, 星澜 insight sections, plugin preferences card |
| `src/components/ui-kit.tsx` | Re-exports DSH shared UI atoms and keeps plugin-specific inline SVG icons plus the local modal-containment guard |
| `src/client/context-api-routes.ts` | Browser-relative `/api/dsh-damping/context/*` route constants |
| `src/core/background-control.ts` | Background selection store, validation, persistence calls, and theme override map |
| `src/core/model-control.ts` | Pure model/effort derivation, labels, palettes, slider math |
| `src/core/panel-sections.ts` | Global panel id, sidebar order, and the four secondary section label keys |
| `src/core/panel-state.ts` | Shared active-section store for the global panel menu and page |
| `src/core/overview-control.ts` | Overview fetch, response validation, formatting, and error mapping |
| `src/core/requests-control.ts` | Requests fetch validation and duration/speed/request-clock formatting |
| `src/core/sessions-control.ts` | Sessions fetch validation, snapshot guard, and compact long-duration formatting |
| `src/core/context-control.ts` | Context fetch validation, session-aware request URL, and snapshot guard |
| `src/core/pricing.ts` | Local DeepSeek CNY pricing eras and per-request cost/cache-saving estimates |
| `src/core/echarts.ts` | Tree-shaken ECharts registration (bar, heatmap, line, pie, treemap, grid/tooltip/visualMap, SVG renderer) |
| `src/core/chart-motion.ts` | Shared ECharts enter/update duration and easing constants |
| `src/core/chart-theme.ts` | DSH theme-token palette reader, alpha color helper, and chart tooltip HTML helpers |
| `src/core/types.ts` | Narrow runtime contracts for DSH Client services and directory state |
| `src/components/background.tsx` | Background layer, Settings row, picker dialog, and previews |
| `src/components/selector.tsx` | Composer trigger and popover state machine |
| `src/components/reasoning-slider.tsx` | Codex-style slider with pointer and keyboard input |
| `src/components/model-list.tsx` | Provider-grouped model list and search |
| `src/components/agent-team.tsx` | Agent teamwork header icon, official-style disable confirmation dialog, and composer-left status |
| `src/components/panel.tsx` | Sidebar 星澜 trigger, portaled floating submenu with four icon entries, and section page |
| `src/components/panel-view-context.ts` | Active-section context used by hidden panel views' charts and dialogs |
| `src/components/overview.tsx` | Overview dashboard: KPI cards, trend chart, model list, session list, and states |
| `src/components/requests.tsx` | Requests dashboard: KPIs, trend modes, model speed, heatmap, filterable request log |
| `src/components/sessions.tsx` | Sessions dashboard: KPIs, distributions, tools, time-of-day heatmap, shape, recent sessions |
| `src/components/context.tsx` | Context dashboard: session selector, window/cache metrics, composition map, items, request timeline |
| `src/components/echart.tsx` | Shared responsive ECharts wrapper with theme observer, active-view resize handling, reduced-motion animation, cleanup, merge/replace-merge updates, and serialized-option skip for unchanged refreshes |
| `src/components/data-dialog.tsx` | Shared portal-aware modal dialog for chart/session data tables with GSAP entrance and exit (instant under reduced motion), Escape, mask, focus trap, and focus return |
| `src/components/requests-heatmap.tsx` | Requests 53-week ECharts heatmap card with metric toggle, legend, and daily table |
| `src/components/sessions-hourly.tsx` | Sessions weekday×hour ECharts heatmap card with legend and hourly table |
| `src/components/sessions-shape.tsx` | Sessions ECharts shape bar chart with Messages/Tool calls toggle |
| `src/components/context-charts.tsx` | Context ECharts treemap composition chart and request-token area timeline |
| `src/components/overview-mix.tsx` | Overview ECharts token-mix donut and period-insights card |
| `src/components/usage-header.tsx` | Shared 星澜 usage-page header with range chips and refresh |
| `src/components/usage-bucket-chart.tsx` | Shared ECharts bucket bar chart with tooltip and expandable table |
| `src/components/icons.tsx` | Self-drawn inline SVG icons |
| `src/hook/use-reduced-motion.ts` | Shared `useReducedMotion` media-query hook for GSAP effects |
| `src/hook/use-snapshot-view.ts` | Shared snapshot loading, last-good retention, hold-to-pause refresh, and error state |
| `src/hook/use-presence.ts` | Shared overlay exit-presence timer |
| `src/i18n/messages.ts` | Single copy file: merged `zh` / `en` dictionaries only |
| `src/styles/styles.ts` | Single stylesheet string: DamPing base styles + merged context styles and unification theme |
| `scripts/build-client.mjs` | esbuild + DSH module-loader wrapper |
| `scripts/release-notes.mjs` | Bilingual GitHub Release notes renderer used by CI and releases |
| `tests/` | Logic, DOM interaction, and SlotCore contract tests |
| `dist/` | Build output; ignored by git, required by a linked install |
| `.github/` | CI, automatic release workflows, release guide, and Dependabot config |
| `locale/`, `cordis.patch.yml`, `icon.svg`, `README*.md`, `CHANGELOG*.md` | Plugin presentation, bilingual docs, and bundle metadata |

## Language and Naming

- Use English for identifiers, code comments, commit messages, this file, and `.agents/`
  documents.
- User-facing documentation and in-plugin copy are shipped in Simplified Chinese and English.
  `README.md` and `CHANGELOG.md` are Chinese-first, with English counterparts in
  `README.en.md` and `CHANGELOG.en.md`; keep both languages in sync and keep `locale/en.json`
  and `locale/zh.json` complete.
- Use kebab-case for TypeScript module, style, and test filenames (for example
  `reasoning-slider.tsx`). Components and types use PascalCase; functions and values use
  camelCase. Keep reserved filenames such as `package.json` unchanged.
- All visible UI text goes through the Client locale dictionary. Use model-provided effort names
  as data; never hardcode a model's level vocabulary in the UI.

## DSH Integration Invariants

- Register into `conversation.input.model` with `priority: -1`. The official model-selection
  package owns the seat at priority 0; registering at 0 throws and breaks plugin load. Never
  remove, rewrite, or monkey-patch the official registration. Disposing DamPing's own
  registration must bring the official selector back.
- Do not declare the official seat's child slots in the shadow registration; the real SlotCore
  throws on duplicate declarations. Do not copy a different DSH version's slot assumptions.
- Use `ctx.modelDirectories.directoryFor(sessionId)` as the only model-selection source:
  subscribe with `useSyncExternalStore` to its store, call `load` to refresh, and submit complete
  selections through `select`. Selection errors come from `RemoteResult`/store state, not from
  direct RPCs. Never invent a reasoning-effort id that the selected model did not publish.
- The composer can be in any locale. Runtime strings come from `ctx.locale.register` and the
  registration's `locale` option, with effort labels falling back to the model's own `name` and
  finally its `id`.
- Runtime imports from DSH Client packages are limited to the baseline shared modules exposed
  by the 0.4 web client module table. React and `@deepseek-ai/dsh-client-ui-primitives` are
  allowed (and preferred to copied controls); use the baseline package name, keep it external
  in `scripts/build-client.mjs`, never bundle it, and never list it in `dsh.client.external`.
  Do not runtime-import another feature plugin or the exports of a feature plugin. Do not read
  another plugin's DOM, classes, or stylesheets; keep DOM work inside your own React subtree
  and refs. The one documented cross-plugin CSS exception is the dark-theme Timeline
  task-tree picker fix above.
- Follow the local UI constraints in `.agents/rules/frontend-ui.md`, including theme tokens,
  keyboard behavior, reduced motion, and the light/dark effort palette.
- The popover portals to the document body through `useDocumentPortal` and is positioned with
  CSS anchor positioning (`anchor-name` / `position-anchor` / `anchor()`), matching the official
  model menu. Do not replace this with JavaScript-measured viewport coordinates: composer and
  sidebar layout changes can move the trigger without resizing the window.
- Derive the fill palette and the particle count/speed from the current level's position, not
  from effort ids. Keep the deterministic particle set (`buildTrailParticles`) mounted and let
  the current position select the visible subset and speed: the lowest level activates a few
  slow particles and the highest activates the full fast set. Keep particles decorative
  (`aria-hidden`), clipped inside the filled layer, fixed light stardust (`PARTICLE_PALETTE`) in
  both themes, and hidden under reduced motion. Keep the stardust contrast-tested against every
  fill stop in both themes. The slider's 20px track, 28px knob, and 10px inset geometry live in
  `model-control.ts` and stay shared by CSS, pointer math, and tests.
- Use DSH's native menu material tokens (`--dsw-menu-surface-fill`, `--dsw-menu-backdrop-filter`,
  `--dsw-elevation-prominent`) and label/token colors for the panel chrome; only the slider's
  artwork palette uses local color stops. Keep the continuous palette contrast-tested against
  the real light/dark menu surfaces. Round controls (badge, knob, ticks, switch, icon buttons)
  need `corner-shape: round`.
- Orchestrated motion uses GSAP core: slider knob/fill position, knob press scale, particles,
  peak fade, trigger chevron rotation, popover and pane entrance, and the team confirmation
  entrance. Chart transitions and tooltips use ECharts' built-in animation (disabled under
  reduced motion) through the shared theme-aware wrapper. Hover/focus/checked color transitions
  and loading spinners may stay in CSS. Do not
  add another animation runtime or GSAP plugins. Run GSAP work from component refs/effects and
  kill or revert it on cleanup; honor `useReducedMotion()` in JS and the
  `prefers-reduced-motion` CSS rules so motion jumps to the end state and particles stay hidden.
  The 星澜 sidebar float menu is the one documented exception: to keep its backdrop-filter
  material stable like DSH `MenuSurface`, animate only its children/backing with CSS opacity
  keyframes and do not tween the outer menu surface or add transforms.
- Keep popover and pane presence semantics: menu presence is retained for the close animation
  and `data-state` drives open/closed interaction state. Never remount the trigger chevron when
  a selection becomes pending; show the loading ring around the arrow so the arrow stays put.
- The agent teamwork control must never claim a saved state locally: it reads the session
  projections and only calls the public Remote method. Surface failures inline with the original
  message and leave the button at the published state.
- Background uploads stay on DamPing's exact same-origin routes with required DSH admission.
  Validate actual bytes instead of trusting the browser MIME or filename, cap uploads at 25 MiB,
  allow only the declared image/video formats, sanitize the display name, and derive storage
  paths from the content hash plus the fixed MIME extension. Serve media with `nosniff`,
  same-origin resource policy, a sandboxing CSP, and immutable caching keyed by revision. Never
  accept a Host filesystem path from the Client. SVG is served only under that sandboxing CSP.
- The background theme layer may use only host theme/static palette tokens. Keep a readable
  scrim in both themes and keep menu surfaces opaque enough to remain legible; the scrim and
  label overrides stay contrast-tested to AA against pure black/white source extremes. Do not
  style other plugins' DOM or classes.
- Background operations are cancellable: leaving the picker while saving aborts the Client
  request and reloads Host metadata, and each request has a 60-second timeout. Removal is a
  two-step inline confirmation before the Host deletes the asset; preview decode errors block
  Apply until another file is chosen.

## Rule Loading

Read the matching rule under `.agents/rules/` before changing files:

- `code-style`, `defensive-programming`, `testing`, `comment`, `logging`: source and test changes.
- `frontend-ui`: any Client UI, styling, copy, or slot change.
- `dependencies`: adding, replacing, or removing a dependency or build tool.
- `security`: untrusted content, permissions, or anything that could expose data.
- `commit`, `pull-request`: staging and committing, drafting a pull request.

Rules are mandatory. Report a conflict between a task and a rule instead of silently ignoring
either. HTTP, storage, authentication, and encryption rules from other repositories do not
apply here until those surfaces exist.

## Verification

- After dependency changes, install exactly from the lockfile. For source, test, asset, or
  manifest changes run the full check:

```text
npm ci
npm run verify
```

- `npm run verify` runs strict type checking, the complete automated test suite, the Host and
  Client builds, and syntax checks for both built entries. Report only checks that actually ran.
- Live DSH verification is separate from the automated suite:

  1. First install: `plugin_manager` `install_bundle` with this directory as `target`.
     After rebuilds: `plugin_manager` `set_plugin` on `dsh-damping` with `enabled: true`, which
     recomposes the linked package. Probe the open GUI before claiming a restart is needed.
  2. Inspect live registration with `cordis_inspect` (`Slots.listSubTree` rooted at
     `conversation.input.model`, and `Config.listConfigs` filtered by `dsh-damping`) plus the
     actual composer popover.
  3. Exercise real user paths: open the trigger, drag/click the slider, use keyboard arrows and
     Home/End, switch models, cancel, retry a failure, and check light and dark themes. Restore
     any user state changed during testing.
  4. Disable/uninstall DamPing and confirm the official selector returns; re-enable when done.
  5. Open the 星澜 four sections, the conversation 上下文 / 团队 views, and the right sidebar
     Context panel; exercise range switching, the heatmap day filter, and the context browser.
  6. Exercise the `/damping` slash command modal, the session panel Context card, an assistant
     reply's context jump button, and the dsh-damping preferences card under Plugins.
  7. Exercise `/damping btw <question>` (and the `/btw` alias) plus the slash-menu
     `旁问 damping btw` entry: confirm the plugin's floating window embeds DSH's native Chat
     page and composer at a right-centred default rect, dragging and corner-resizing work, the
     header has horizontal-line Minimize and × Clear-and-close icons, incoming streaming works, Minimize
     closes the window without docking/collapsing the Sidebar and shows the “旁问” restore pill
     at the bottom-right, clicking that pill restores the window, Clear and close archives the side
     child and closes the window (no new window), no tools are offered or executed, and the main transcript,
     context, model, and preset stay unchanged.

- Do not treat a smoke test, bundle install, or slot registration as proof of the user-visible
  result. Record which checks and themes were actually verified.

## Workflow

- Inspect the current repository state before adding abstractions or dependencies. Prefer
  public DSH contracts confirmed in the installed version over assumptions from memory.
- Keep changes scoped. Do not reformat, rename, or refactor untouched code.
- State assumptions when a decision is left open; prefer asking over guessing when the answer
  changes the product. When architecture, dependencies, or verification commands change, update
  this file and the matching rule in the same change.
- Releases are automated by `.github/workflows/release.yml`: update `package.json` and both
  changelogs for the new version, then push to `main`; the workflow verifies, publishes to npm,
  packs the tarball, and creates the `v*` tag plus bilingual GitHub Release. Read
  `.github/RELEASING.md` for the one-time npm first-publish and Trusted Publishing setup.
- Never commit secrets, credentials, private keys, or environment-specific values. Commit only
  when the user explicitly asks; use the `commit` skill and commit on `main` unless a separate
  branch is requested. Never push, amend, rebase, or rewrite history unless separately asked.
- Use the `review` skill for reviews. After any Client change, run the independent UI/UX review
  described in the DSH plugin guidance when a subagent is available.
