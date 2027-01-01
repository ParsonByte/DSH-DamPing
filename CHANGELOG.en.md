# Changelog

Notable changes to DamPing are recorded here. 简体中文: [CHANGELOG.md](CHANGELOG.md).

## [Unreleased]

### New Features

- **Session kit (ported from `dsh-session-kit`, entirely TypeScript):** the session **…** menu gains **Delete session**, which archives/stops activity, releases the captured `AgentHandle`, then detaches workspace records and removes logs and projection cache; the Host provides `sessionRelease` / `sessionPurge` and authenticated same-origin `POST /api/dsh-damping/session/delete`. The Client gains `/clear` (a blank session in the current workspace) and finish system notifications (only when the page is unfocused and the session is not a subagent; clicking opens it). Request recovery now listens on `agent/request-finish`, compacts at most once through the preset-scoped `compaction` service for route-level `INVALID_REQUEST` / 400/413/415/422 failures, and retries.
- **Disk usage (ported from `dsh-gc`, entirely TypeScript):** Settings gains a **Disk usage** section and matching nav icon that scan `$DSH_HOME` for byte/file totals, top-level category and file-type breakdowns, and the size of the reclaimable `cache`, `logs`, `temp`, and `orphans` buckets. Cleanup needs a second confirmation, reports freed bytes/files, keeps the last report on failure, and surfaces localized errors. The Host adds `GET /api/dsh-damping/gc/scan` and `POST /api/dsh-damping/gc/clean` through `connection.fetch.register`, never follows symbolic links, applies the fixed age rules, and withholds unreferenced-attachment cleanup when session logs are incomplete or no local logs exist.

### Other Changes

- **Removed the automatic context-compaction machinery:** deleted the compaction supervisor, structured-summary validation, constraint protection, sliding-window and hard-truncation fallbacks layered over DSH's official compaction, along with the `compress_context`, `search_session_history`, `write_handoff_note`, `read_handoff_notes`, and `new_context` tools and their dynamic-context / system-prompt sections. The **Auto Compaction** preferences group (`autoCompactTurnEnd`, `autoCompactIdleThreshold`, `autoCompactWarning`, `structuredCompaction`, `protectConstraints`) is retired as well. The Context / Team workbenches, `/handoff` handoff-note injection (now handled by a dedicated module), `/recap`, side questions, and DSH's official compaction and request recovery are unaffected.

## [0.1.8] - 2026-12-24

### New Features

- **Upgraded to DSH `0.4.0-alpha.1`:** `engines.dsh` and the DSH development dependencies now target `^0.4.0-alpha.1` / `0.4.0-alpha.1`, including the Cordis associated service keys `remote:*` and the 0.4.0 public interfaces.
- **`/damping btw` on 0.4.0:** no longer passes the removed `origin` to `sessions.fork`. The new authenticated same-origin POST `/api/dsh-damping/btw/fork` validates a bounded `sessionId` and title on the Host and calls official `sessionController.forkSession`, creating a child with `origin: 'side'` and `parentSession`, clearing inherited pending input, todos, plan mode, and goal before and after preset mounting, and applying a localized title. Subagent and side sources are refused; a `session/workspace-attach-failed` response still returns the created child id.

### Improvements

- **Chat snapshot and history paging migration:** the context browser, assistant jump, and history details now read the keyed `ChatSnapshot` (`order` / `nodes`) and derive finalized nodes instead of relying on the removed `ChatSnapshot.legacy`; history content backfill uses `remote.session.events`.
- **Unified palette, geometry, and elevation with the DSH 0.4 semantic theme:** removed more than 800 stale token fallbacks and the duplicated local palette, and moved blue accents from `--dsw-alias-brand-primary` (now a neutral brand ink) to `--dsw-alias-state-business-primary`. Cards, menus, dialogs, inputs, filter controls, and chart tooltips now use DSH radius, elevation, typography, focus, and status semantic tokens. Neutral hairlines use 0.5px; floating surfaces use `border: 0` with native elevation; menus use an isolated translucent material layer.
- **Removed theme branches and literal colors:** retired `--dsw-shadow-lv*`, `--dsw-font-family-mono`, `--dsw-alias-state-warning-primary`, and the local `--color-*` palette. Apart from the documented background layer and slider artwork, feature CSS contains no literal colors; apart from the Timeline picker exception it no longer branches on `data-ds-dark-theme`. Added `tests/native-theme-contract.test.ts` to lock the native token and styling contracts.
- **Reused native DSH UI atoms:** through the 0.4 `PLATFORM_MODULES` baseline, the Client uses `@deepseek-ai/dsh-client-ui-primitives` for StateDot, Tooltip, MarkdownText, JsonTree, Menu, Tag, FileTypeIcon, useCodeHighlighter, writeClipboard, observeComposition, and the native syntax highlighter instead of local copies. The client build keeps the module external; Node tests load the published native browser bundle through a matching `window.__ModuleLoader__` shim.

### Bug Fixes

- **Fixed two regressions under native typography and overlay layering:** mission-pulse timeline lane height is now 84px instead of 68px, fitting a two-line 12px name plus the model, usage, and task/traffic metadata rows; ECharts containers now establish a local stacking context, so a heatmap tooltip cannot paint above an open data dialog.

### Chores

- **Removed the duplicate multi-folder workspace feature:** DSH 0.4.0 natively supports multiple workspace folders through workspace environments. DamPing's **Edit workspace** dialog, folder-access policy, Host persistence, and `/api/dsh-damping/workspace-folders` route are removed with their copy, styles, and tests; use DSH's own workspace editor. Backgrounds, overview, sessions, context, and other existing features are unaffected.

## [0.1.7] - 2026-12-18

### New Features

- **`/recap` session recap and `/handoff` session handoff (Issue #7 / #6):** `/recap [all|<N>]` shows a read-only recap in an overlay; `/handoff [extra notes]` generates a structured handoff note (goal, completed work, constraints/open questions, next steps, must-keep context), saves it under `$DSH_HOME/data/dsh-damping/handoff-notes`, and creates a same-workspace session through `sessionController.create` whose system prompt receives only the note, not the old transcript. A source session keeps one automatic note with its covered cursor and UI language: an unchanged source in the same language reuses it without calling the model, while new events or a language switch regenerate and replace it; manual `write_handoff_note` notes stay. Generation, manual writes, and retry copies serialize per session, and copying merges manual notes already in the new session. Retries check the request fingerprint and source cursor, and a cancel after session creation converges on a completed handoff; completed handoff results (handoffId, request fingerprint, and language) persist with the source session's notes, so retrying the same `handoffId` after a Host restart returns the original session. Switching recap sessions cancels generation, and open recap overlays are not TTL-evicted. The recap overlay adapts to the Windows and macOS window-frame top safe area, and the handoff loader stacks its description and elapsed time. Generation is cancellable with a 32,768-token / 300-second budget; success briefly shows the result overlay and switches automatically to the new session, with the result overlay (reuse, covered event sequence, truncation) retained only as a navigation fallback; waiting loaders show elapsed seconds.

### Bug Fixes

- **Slot-injected session overlay stores were evicted by retention:** DSH caches slot inject results; recap, handoff, and the existing context-modal stores now stay pinned for the plugin lifetime when injected, so the 10-minute TTL or 16-entry LRU can no longer leave the command writing to a new store while the overlay stays subscribed to the old one. Adds regression coverage for “slot already injected → TTL passes → open again”.
- **Handoff note language and additional notes:** the automatic memo now records the UI language and is reused only when both cursor and language match, so switching language regenerates it. `## Additional user notes` is replaced as a whole section instead of substring dedupe, so notes that happen to mention the extra text are still appended, and repeated reuse keeps one heading. Legacy memos without a language remain readable.
- **File-attachment turns and recap overlay interaction:** transcripts record `file` content blocks as a `[file]` placeholder, so file-only messages count as user turns. When the recap card itself has focus, Shift+Tab / Tab stay trapped and go to the last / first control; releasing a text-selection drag outside the card no longer closes the overlay and discards the recap.
- **Completed handoff idempotency persistence:** removed the 30-minute / 64-entry in-memory eviction and persisted completed results and request fingerprints with the source session's note state; retrying the same `handoffId` after a Host restart still returns the original session. In-progress note-saved / session-created phases remain Host-memory only.

## [0.1.6] - 2026-12-18

### New Features

- **Multiple folders and permissions for left-sidebar workspaces:** a workspace's right-click / **⋯** menu gains **Edit workspace**. The dialog supports renaming the workspace; adding and removing source folders, including removing all of them (which shows the “Choose folder” empty state and keeps DSH's original workspace directory and default tool behavior); choosing **Read-only / Write-only / Read & write** for non-primary folders; and selecting one **Primary** folder. **The primary folder is always read-write**: its row shows a locked “Read & write” badge with no permission dropdown; making another folder primary or promoting the first remaining folder after removing the primary automatically sets it to Read & write. The Host rejects read-only or write-only primary folders and upgrades legacy primary folders to Read & write on load. The first added folder becomes primary, removing the primary selects the first remaining folder, and removing every folder leaves no primary. When editing an existing workspace, **Remove workspace** at the bottom left only removes the sidebar registration and keeps files and sessions. The primary folder is applied to new and blank sessions through official DSH `workingDirectory.set`; existing non-empty sessions keep their directory. The Host verifies real directory paths and persists the configuration under `$DSH_HOME/data/dsh-damping/workspace-folders.json`, exposed through authenticated same-origin `GET / HEAD / PUT /api/dsh-damping/workspace-folders`.
- **Folder permissions enforced by the Host:** `read` / `read_image` / `glob` / `grep` require read access, while `write` / `edit` / `apply_patch` require write access. Targets are matched by canonical real paths, including symlinks and every file in a patch; paths outside the configured folders are denied. When any folder is read-only or write-only, command-execution tools that could bypass the boundary are disabled; write-capable folders are also registered as DSH sandbox writable roots, and the model receives the folder list and permissions through dynamic prompt context. This is a DSH tool-level permission gate, not an OS kernel sandbox.


### Bug Fixes

- **Dark-mode legibility for the Timeline task-tree selector (#8):** on Windows the native dropdown used the light system palette while option text inherited the dark theme's light label colour. Dark-theme-only rules now give the task-tree picker and its `<option>` elements DSH theme-token background, text, checked-state, and `color-scheme` styling; light theme and other Timeline controls are unaffected.
- **Closed workspace folder guard bypasses:** `apply_patch` headers now follow DSH's official parser whitespace trimming (indented, tab, and NBSP-prefixed Add/Update/Delete/Move headers no longer slip through); path resolution expands `~` / `~/` home prefixes and uses on-disk path casing like DSH, fixing false denials for case variants on macOS. The `input` path of the Office tools `document_render` / `document_convert` / `document_recalculate` and every `present` file path are now checked as reads; nested workspaces prefer the exact workspace path; non-local `exec.host` calls are denied while folder permissions are active.
- **Enforcement and availability of folder permissions:** the decision now runs in both `tools/pre-execute` and a monotonic `tools.guard` so earlier listeners cannot allow a call; guarded checks resolve the working directory through official `workingDirectory.ensure` first; when the saved folder configuration cannot be read, guarded file and command tools fail closed and the policy layer logs the failure once per failure episode instead of on every tool call. The workspace-folder request body cap rises from 64 KiB to 256 KiB so 24 valid 4096-character paths fit.
- **Accidental workspace removal:** **Remove workspace** stays disabled until the editor is ready and shows explicit **Cancel / Confirm remove workspace** actions and calls `workspaces.delete` only on confirm; Escape, mask click, or another edit cancels the confirmation first, focus lands on the safe Cancel button, and failure restores the button with the inline error kept.

## [0.1.5] - 2026-12-16

> Main update: [Issue #5 — /btw in-session side questions](https://github.com/ParsonByte/dsh-damping/issues/5).

### New Features

- **GSAP motion for the btw floating window:** opening or restoring fades in with a gentle rise and scale, minimizing fades/shrinks toward the restore pill, and clear-and-close fades out before unmounting. Motion uses GSAP core; minimize/close keep the window mounted until the exit completes and switch immediately under `prefers-reduced-motion`.
- **Prompt optimization pause and editable shortcut:** while optimizing, the ✨ button or the same shortcut toggles pause/resume: a pending result is held for review, and the typewriter freezes the current draft and resumes from that position. The progress ring stops and switches to Pause/Play glyphs, and the breathing border stops while paused. The editable “Optimize prompt” command is registered through official DSH `ctx.shortcuts.register`, with defaults `⇧⌘E` / `Ctrl+Shift+E` on desktop and Web macOS/Windows (unbound by default on Web Linux), and supports search, pencil recording, and **Restore all defaults** under Settings → General Settings → Shortcuts; no key is hardcoded in the plugin. Scope is limited to the prompt optimizer button and its shortcut, leaving the native send button and other shortcuts unchanged.
- **In-session side questions (`/damping btw`, `/btw` alias) — [Issue #5](https://github.com/ParsonByte/dsh-damping/issues/5):** `/damping btw <question>` and the **Side question / damping btw** row in the shared **星澜** slash-menu group are available; picking the row enters DSH's native composer command mode. Side questions embed DSH's official `conversation.content` Chat page and composer in a plugin-provided floating window that is draggable, resizable, and starts right-centred: they fork a hidden `origin: 'side'` child through official `ctx.sessions.fork` and send the question through official `Session.prompt`, adding no plugin HTTP route or custom chat UI. The header's horizontal-line icon button is **Minimize** (closes only the floating window without docking into the sidebar, leaving a “Side question” restore pill at the bottom-right), and its × icon button is **Clear and close** (archives the current side child and closes the window; the next open starts a fresh side conversation); on the Host every `origin: 'side'` Agent has inherited tools removed, residual calls denied by a tool guard, and a read-only system prompt section applied. DSH owns the side child's log; it never enters the main transcript or later context, and the main session's model, preset, context, and tools stay unchanged.

### Bug Fixes

- **Escape during IME composition no longer closes dialogs:** Escape is ignored while the input method is composing and still closes dialogs normally after composition ends.
- **DSH's main window could no longer be dragged after enabling a custom background:** the full-viewport background layer renders through a document portal, and DSH sets `-webkit-app-region: no-drag` on `body > [data-document-portal] > *`. Electron computes drag regions by geometry rather than z-index, so even `pointer-events: none` on the background layer subtracts the entire main-window titlebar drag row. The background layer and all descendants now force `-webkit-app-region: initial !important`, restoring main-window titlebar dragging without changing background rendering, selection, or other window interactions.
- **The btw window could no longer be dragged after enabling a custom background:** a native `pointerdown` listener on `window` in the capture phase now recognizes the header and resize handle to start the gesture, followed by window-capture `pointermove` / `pointerup` listeners; the drag no longer relies on React event delegation or on the header/resize corner receiving later pointer events, while pointer capture is still set during the gesture. The custom background layer and all descendants force `pointer-events: none` (with an inline safeguard), so they cannot cover or intercept the window's drag area. Background selection, rendering, and other interactions are unchanged.
- **The side-question window no longer shows the main session's DSH goal bar:** `session.fork` inherits the main session's `goal` projection, and DSH's GoalDock renders it through `conversation.input.dock` above the side-question composer. The `[data-goal-bar]` is now hidden only inside the side-question floating window; the main conversation's goal bar is unaffected.
- **Assistant reply context-jump icon:** the three filled bars are replaced by the same stroke-only stacked-layers icon used for 星澜 Context, with no filled rectangles and the existing 16px icon/button sizing.
- **Overly transparent interface with a custom background:** the main canvas was fully transparent and the sidebar used only 34% surface opacity, washing the whole screen with artwork. Only the conversation content root's `--dsw-alias-bg-base` is now a 35% surface tint (the composer bottom fade shares that token); the sidebar, menu, and scrims return to their original values so the background stays clearly visible; light/dark contrast against extreme artwork still passes.
- **Side-question children no longer duplicate in 星澜 statistics:** DSH's official side conversation creates a hidden `origin: 'side'` child. 星澜 usage/session stats and project-session insights now exclude these children so the main session and its history-inheriting side chat no longer both appear or double-count tokens and cost. Only statistics are filtered; the side conversation and DSH's native Chat are unchanged.
- **Sidebar 星澜 float-menu flicker:** the menu enter/exit no longer animates the outer surface with GSAP opacity/translate/scale; instead, only children and the macOS backing layer use CSS opacity animations, avoiding repeated repaint and flicker of the `backdrop-filter` material. Menu items also gain smooth hover/selected light-gray background transitions and consistent icon size/spacing. Scope is limited to the four-item 星澜 global-panel floating menu; its structure, placement, commands, and other dialogs are unchanged.

### Chores

- Automated tests grow to **286**, adding native side-conversation controller, slash command, resource registration, floating-window drag/resize and header Minimize/Clear interaction, read-only tool policy, regression coverage for excluding `origin: 'side'` children from 星澜 statistics, a regression check that the minimized pill stays opaque on hover/focus, and coverage for ignoring Escape during IME composition.

## [0.1.4] - 2026-12-16

### New Features

- **Automatic context-compaction supervision:** the Host adds a supervisor over DSH's official `ctx.compaction` and `ctx.tokenMeter`. Before a turn closes it runs official `compactIfNeeded('pressure')`; when an idle session reaches the threshold it first runs official `toolResultPruner.pruneSession` and remeasures, then calls official `compactNow` inside a maintenance task only when pressure remains above the threshold, preserving official thresholds, retained tail, locks, and overflow recovery. It respects the official manual-only `auto: false` setting.
- **Compaction warning and active compaction:** ten percentage points before the trigger, a `dsh-damping:compaction-warning` context alerts the agent. A no-argument `compress_context` tool first calls official `compactRegion` on a turn-boundary sliding window and schedules idle `compactNow` when no range is ready or the attempt is busy; it still works when automatic modes are off.
- **Structured summaries and validation fallback:** official `llm/stream` compaction calls carry five fields (`task_overview`, `current_state`, `important_discoveries`, `next_steps`, `context_to_preserve`) with structural validation and a semantic review; on rejection the official `compaction/summary-error` hook prunes tool results first and asks the official engine to retry. Verbatim user constraints are extracted and re-injected through a separate system prompt channel; when an official summary transaction fails, a DSH-valid `user/message` replacement hard-truncates only the oldest message groups while leaving history searchable.
- **History search, handoff notes, and `new_context`:** new `search_session_history`, `write_handoff_note`, and `read_handoff_notes` tools; notes are stored under `$DSH_HOME/data/dsh-damping/handoff-notes` with session-SHA-256 filenames. `new_context` creates a same-workspace session through official `sessionController.create` and copies the notes (returns the new session id to open in the UI).
- **Prompt optimization:** a circular ✨ button beside the model selector shares the official send button's blue fill, hover, white icon, 32px size, radius, and toolbar spacing. It optimizes the draft with the session model and supports images attached to the draft, typewriter preview, confirmation before sending, revert to the original, failure retention, and edit protection while pending. While optimizing it shows a white SVG progress ring and a 1.8-second ease-in-out white breathing border, then returns to normal. The system instruction avoids describing the attachment itself and turns image elements into professional, natural, conversational instructions an AI can execute directly.

### Improvements

- **Auto-compaction preferences:** the **Auto Compaction** group under Plugins → dsh-damping → Configuration provides turn-end precheck, idle fallback threshold (90% / 85% / 80% / off), buffer warning, structured summary, and user-constraint channel switches, applied live.
- **Anti-thrash guards:** idle fallback requires at least 2% of the context window (minimum 1024 tokens) of further growth; failures back off exponentially from 1 minute to 15 minutes, and busy or cancelled attempts are skipped.
- **Native-consistent composer experience:** the prompt optimizer reuses the official send button's tokens and geometry without modifying the official send/stop button; failures, revert, and progress feedback stay in the composer and respect reduced-motion settings.

### Chores

- Added the authenticated same-origin POST `/api/dsh-damping/prompt/optimize`: it validates the draft and images, calls official `ctx.llm.stream` on the current session model, and never persists prompt text or model output; DSH's official attachment service validates and stores images.
- Automated tests grow to **257**, adding prompt optimization route and UI, image input, summary validation, sliding windows, history search, handoff notes, hard truncation, and automatic compaction strategy coverage.

## [0.1.3] - 2026-12-16

### New Features

- **Context and Team workbenches:** conversation views gain **Context** and **Team** tabs; the right sidebar gains a **Context** panel; a `/damping` command modal, a collapsible **星澜** session-panel card, and an assistant-reply context jump are added. Context includes composition, token/timing stats, a per-request timeline, a context browser (expandable prompts, messages, reasoning, tool arguments/results, system-prompt sections and diffs), context events, file activity and commands. Team includes an agent network, collaboration timeline, tasks and event inspection.
- **Context data plane:** the Host registers `dampingContextTimeline`, `dampingContextHeaders`, and `dampingContextActivity` through `sessionProjections`; an event-shape-driven fold handles compaction, pruning and replacement archives while keeping each request's historical composition. Detail, history, delta, facts, commands, snapshot, overview, fleet, skills and attachments are backfilled on demand through paged read-only same-origin routes. Timeline granularity / total or delta modes, DNA mode, step diffs, tool and file sorting, session selection and pinning are supported.
- **Context insight cards embedded in four pages:** Overview adds a fluid 26-week activity heatmap; Sessions adds **Skills loaded / Commands run** tallies and **Project sessions** cards grouped by project; Context adds a per-session **Token Stats** billing-composition donut. Insights use native 星澜 cards without separate headings or range bars, render with the page snapshot, and refetch with synchronized busy state on manual and automatic refresh.
- **Preferences:** Plugins → dsh-damping → Configuration offers context placement, insight visibility, Team tab and session-card visibility, default overview range, timeline granularity / mode / metric / auto-overview, diff baseline, tool and file sorting, balance source, and system-prompt prefix/suffix. The Host exports a schemastery `Config`; the Client persists via the `damping` `configForms` namespace and applies immediately, with prompt prefix/suffix applied Host-side.
- **Pricing and estimates:** context folding, context overview, skills, team and insight routes use the local `price-book` / `pricing` estimates and the existing peak/off-peak and model-rate rules; no external bill is read.

### Improvements

- **Native 星澜 visuals:** the four-page insights use native cards integrated into each page; the Overview activity card is a fluid 26-week calendar; redundant card title icons, the plugin info card and extra headings were removed; session cards, composition donuts, context usage, Team and Context use blue monochrome or restrained multi-hue palettes. Cards share 14px radius, 0.5px borders, 16–18px padding and tabular numerals.
- **Team and Context details:** Team drops its gradient header and glowing nodes for a native stats bar, solid Agent nodes and rounded event rows; Context trims its stats, file/event lists and punctuation; right sidebar, session panel and mobile layouts adapt. The session-panel 星澜 card gets redesigned usage, percentage pill, step bar and four-column summary.
- **Modal and command:** the `/damping` command candidate title and group read 星澜 with the brand mark; the keyword changed from `/context` to `/damping` and the old keyword no longer triggers. The modal title is 星澜 and uses an 18px-radius shell, soft brand hero card, 32px usage figure, rounded progress bar, pill legend and neutral expandable category rows.
- **Refresh and state:** retains the last data across range changes and failed refreshes; pauses polling while the pointer or focus rests in content or a section is hidden; visited sections stay mounted to preserve filters, expansion and scroll; pins the current session after the first context load; overview, requests, sessions, context and insights share busy state and synchronized refresh.

### Bug Fixes

- Fixed duplicated project session counts from expanding subagent rows: sessions are counted at top level, subagent usage is folded into the parent, and cards group by workspace project.
- Fixed empty snapshots on failed refresh/range changes, lost auto-refresh state and missing context page backfill; fixed narrow request details overflow and the truncated last hourly table column.
- Fixed the missing Plugins configuration card by mounting with the `damping` Host profile entry id in `configForms`; `plugins.bundle.config` keeps `dsh-damping` as its package-name key.
- Fixed a lingering translucent background after cancelling replacement, focus being pulled back by delayed unmount after closing the background dialog, and reused teamwork confirmation remembering a prior checkbox state.

### Chores

- Replaced runtime imports of DSH UI primitives with the local `src/components/ui-kit.tsx`; `diff` is bundled into the Client. Runtime dependencies are `zod` and `@deepseek-ai/schemastery`; `@deepseek-ai/dsh-session` and `@deepseek-ai/dsh-session-projection` are added as dev dependencies.
- **212 tests** pass, covering context folding, Host routes and paging, context insights, four-page interactions, team events, the session panel, the preferences card, the modal and the real SlotCore contract. `npm run verify` also runs type checking, Host/Client builds and syntax checks.

## [0.1.2] - 2026-12-16

### New Features

- **星澜 usage workspace:** a 星澜 entry and floating menu (Overview / Requests / Sessions / Context) in the sidebar; all four sections provide full dashboards for tokens, cache, cost estimates, trends, models, request details, heatmaps, session profiles and request timelines.
- **Local cost estimates and read-only routes:** `/api/dsh-damping/overview`, `/requests`, `/sessions`, and `/context` authenticated same-origin aggregate routes plus `src/core/pricing.ts`, estimating costs and cache savings from public DeepSeek rate eras and Beijing peak windows without accessing external bills.
- **ECharts 6 charts:** bar, heatmap, area line, treemap and donut charts moved to ECharts with a shared responsive wrapper, theme repaints, merged data transitions and reduced motion.
- **Custom backgrounds:** a Background row under Settings → General Settings → General supports static and animated media, byte-based format detection, a 25 MB limit, persistent Host storage, authenticated routes, decoded previews, replacement and confirmed removal, plus light/dark contrast validation.
- **Shared dialogs and source layout:** data tables and details open in accessible centered dialogs; source is organized into `components` / `core` / `hook` / `client` / `i18n` / `styles` / `host`.

### Bug Fixes

- Fixed translation keys showing in the context category Token column, mismatched project/model card heights, misaligned cache progress bars and the truncated last hourly table column.

### Chores

- Expanded automated tests to **179**; updated `AGENTS.md`, bilingual README, bilingual changelogs and plugin descriptions; redrew the two-window wave icon and released `0.1.2`.

## [0.1.1] - 2026-12-16

### Improvements

- Replaced the teamwork summary row at the bottom of the model panel with a round button at the top-right: one click enables teamwork; clicking while on opens the disable confirmation.
- The disable confirmation mirrors DSH's official risk dialog with its required acknowledgement checkbox, `Escape` / mask / Cancel dismissal, focus trap and restoration, save lock and inline failure; enabled state comes from the `agentTeam` projection and is never faked locally.
- Kept the static “Agent teamwork” status text and icon at the left of the composer.

## [0.1.0] - 2026-12-15

The first release: replacing DeepSeek Harness's model selector with a breathing blue-violet reasoning slider.

### New Features

- Takes over `conversation.input.model` at `priority: -1`; the official selector returns when disabled or removed.
- Reasoning slider: 20px track, 28px knob and 10px inset; click, drag, arrow keys, `Home` / `End`, preview and snapping; 22 stardust particles that grow with effort.
- Provider-grouped model list, search, keyboard operation, loading / empty / failure states and retry; reset to the default effort; agent teamwork and Chinese/English UI.
- A new 星澜 icon and bilingual docs; installable from npm as `dsh-damping`.
