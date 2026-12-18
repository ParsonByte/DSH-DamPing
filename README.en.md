<p align="center">
  <img src="icon.svg" alt="星澜 icon: two blue-violet rounded windows" width="88" height="88">
</p>

<h1 align="center">DamPing · 星澜</h1>

<p align="center">
  <strong>Make DSH smoother — and more yours.</strong>
</p>

<p align="center">
  DamPing (星澜) is a UI, interaction, and local-insight plugin for DeepSeek Harness. It brings model and reasoning controls, agent teamwork, prompt optimization, in-session `/damping btw` side questions, persistent custom backgrounds, the 星澜 usage workspace, context / team workbenches, and automatic compaction safeguards together in one restrained, theme-aware experience.
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg">
  <img alt="DSH 0.3.0-rc.2" src="https://img.shields.io/badge/DSH-0.3.0--rc.2-5b6ef5.svg">
  <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-339933.svg">
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7.0-3178C6.svg">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB.svg">
  <img alt="GSAP 3.15" src="https://img.shields.io/badge/GSAP-3.15-88CE02.svg">
  <img alt="ECharts 6" src="https://img.shields.io/badge/ECharts-6-5470C6.svg">
  <img alt="Runtime dependencies: zod and schemastery" src="https://img.shields.io/badge/runtime_deps-zod_%2B_schemastery-3178C6.svg">
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.en.md"><strong>English</strong></a>
</p>

<p align="center">
  <a href="#project-overview">Overview</a> ·
  <a href="#core-capabilities">Core capabilities</a> ·
  <a href="#install-and-use">Install &amp; use</a> ·
  <a href="#feature-guide">Feature guide</a> ·
  <a href="#configuration">Configuration</a> ·
  <a href="#data-cost-and-privacy">Data &amp; privacy</a> ·
  <a href="#development-and-verification">Development</a>
</p>

## Project overview

DamPing (星澜) is not a standalone replacement for DSH; it is an enhancement layer around the everyday DeepSeek Harness interface. It works on DSH's public slots, services, and theme tokens: model capabilities come from directory snapshots, backgrounds and notes live in local data directories, usage and context are aggregated locally by the Host, compaction delegates to official engines, and prompt optimization, session recap, session handoff, and side-question child sessions call the current session model.

It covers several high-frequency DSH entry points:

- **The model seat in the composer.** A Codex-style model panel for switching models, adjusting reasoning effort, and controlling agent teamwork in one place.
- **Prompt optimization.** A round ✨ button beside the model selector improves the current draft, with image references, pause/resume, an editable shortcut, a typewriter preview, confirmation via the original send button, and revert.
- **`/damping btw` side questions.** Use DSH's own conversation page and composer in a movable, resizable floating chat window for temporary questions and follow-ups; it can be dragged and resized and has minimize and clear controls, without adding anything to the main context.
- **`/recap` session review.** Read-only review of the current session for the last N user turns or all of it; the result appears in an in-session overlay with copy, retry, and close (Escape), without writing history or later context.
- **`/handoff` session handoff.** Generate structured handoff notes, create a new session in the same workspace with only those notes, and support extra notes; retries reuse saved notes without duplicating notes or sessions.
- **Enhanced automatic context compaction.** Built on DSH's official compaction services and token metering: turn-end precheck, idle fallback, lightweight pruning, structured summary validation, sliding-window preservation, constraint protection, and history recovery.
- **Multiple workspace folders and permissions.** Use **Edit workspace** from a left-sidebar workspace menu to add several folders (or leave the list empty for now), set read-only / write-only / read-write for non-primary folders, and pick one primary folder; the primary folder is always read-write, and new sessions start in it.
- **Custom backgrounds.** Manage static and animated backgrounds in Settings; the current Host persists them and serves them through authenticated same-origin routes.
- **The 星澜 workspace.** A sidebar entry and floating menu provide **Overview / Requests / Sessions / Context**.
- **In-conversation Context & Team workbenches.** Context and Team tabs at the top of conversation views, a right-sidebar Context panel, a collapsible 星澜 session-panel card, reply context jumps, and a `/damping` command modal.
- **Plugin preferences.** Under **Plugins → dsh-damping → Configuration**, adjust entry, view, auto-compaction, and system-prompt preferences; changes persist through DSH Config and apply immediately.

Targets DSH `0.3.0-rc.2`. The npm package is `dsh-damping`, the Chinese product name is **星澜**, and the English product name is **DamPing**. The model selector shadows `conversation.input.model` at `priority: -1` without redeclaring its child slots; disabling or removing the plugin restores the official selector automatically.

## Core capabilities

| Module | Where | What you can do |
| --- | --- | --- |
| Models & reasoning | Composer → model panel | Switch and search models, drag or use keys to set reasoning effort, and restore the model default. |
| Agent teamwork | Top-right of the model panel / left of composer | Enable in one click; confirm before disabling; see enabled status in the composer. |
| Prompt optimization | Round ✨ button beside the model selector | Improve the draft with the session model; attach images, pause/resume the reveal, trigger it from an editable shortcut, then send with the original button or revert. |
| `/damping btw` side questions | Type `/damping btw <question>` (`/btw <question>` remains an alias), or pick **Side question / damping btw** from the **星澜** slash-menu group | Ask temporary questions and follow-ups in a draggable, resizable floating Chat window with the real DSH conversation page and composer; drag and resize are supported; minimizing leaves a “Side question” restore button beside the bottom-right right-Sidebar entrance; clear and close is supported; never enter main context or receive tools. |
| `/recap` session review | Type `/recap`, `/recap 10`, or `/recap all`, or pick **Session recap** from the **星澜** slash-menu group | Generate a read-only recap with the current session model; the overlay supports copy, close, Escape, failure retry, and an empty-session prompt without writing session history or later context. |
| `/handoff` session handoff | Type `/handoff` or `/handoff <additional notes>`, or pick **Session handoff** from the **星澜** slash-menu group | Generate and save handoff notes, create a same-workspace session with only the notes, and open it from the result overlay; failures preserve the draft, and retries do not duplicate notes or sessions. |
| Enhanced automatic compaction | Automatic triggers / `compress_context` / auto-compaction preferences | Warn before the threshold, precheck at turn end and fall back at idle; structured summary validation, constraint protection, sliding windows, and history search. |
| Multi-folder workspaces | Workspace **⋯** or right-click → **Edit workspace** | Add or remove source folders (including leaving none), set read-only / write-only / read-write for non-primary folders, choose one primary folder (always read-write), and rename or remove the workspace. |
| Custom background | Settings → General Settings → General → Background | Choose static or dynamic media, preview, apply, replace, and remove a persistent background. |
| 星澜 menu | Sidebar panel list → 星澜 | Open the floating menu and switch between Overview, Requests, Sessions, and Context. |
| 星澜 workspace | 星澜 → Overview / Requests / Sessions / Context | Explore token usage, cost estimates, trends, model speed, heatmaps, session profiles, context treemaps and timelines; four pages embed context insight cards. |
| Context & Team | Conversation tabs / right sidebar / `/damping` / session panel / assistant action | Inspect context composition, diffs, history, files and commands; view agent network, collaboration timeline and tasks; open context beside chat or in a modal. |
| Preferences | Plugins → dsh-damping → Configuration | Configure context entry placement, Team tab, session card, insight visibility, default range / granularity / metric, sorting, and system-prompt prefix/suffix. |
| Native feel & accessibility | All surfaces | Follows DSH light/dark themes; keyboard operable; predictable focus and dialogs; respects reduced motion. |

## Install and use

### Requirements

- DSH `0.3.0-rc.2` (`package.json` declares `engines.dsh: ^0.3.0-rc.2`).
- Node.js 24+ and npm for local builds; runtime dependencies are `zod` and `@deepseek-ai/schemastery`.

### Install

1. In DSH open **Plugins → Add plugin**, enter `dsh-damping`, and install/enable it. You can also select this repository directory directly or install through `plugin_manager`'s `install_bundle`.
2. CLI: `dsh plugin --profile <profile> add dsh-damping`.
3. This checkout is currently linked into the `desktop` profile. After changing source, rebuild and re-enable `dsh-damping` under **Plugins** so DSH recomposes and loads the current build.

### Get started

- Open the model panel at the bottom of the composer to switch models, drag or use the keyboard to adjust reasoning effort, and enable/disable **Agent teamwork** at the panel's top-right.
- Type a prompt and click the round ✨ **Optimize prompt** button beside the model selector. Images in the draft are included; the optimized draft is revealed with a typewriter effect. Send it with the original send button or revert with the revert button.
- Type `/damping btw <question>` in the composer (`/btw <question>` remains an alias), or pick **Side question / damping btw** from the **星澜** slash-menu group and enter the question in DSH's composer; the side question opens in a floating Chat window (drag its title header to move, drag its bottom-right corner to resize; it starts centred on the right side). The horizontal-line icon button is Minimize (it closes the window without docking it into the sidebar and leaves a “Side question” restore pill at the bottom-right); the × icon button is Clear and close: it archives the current side question and closes the window.
- Type `/recap`, `/recap 10`, or `/recap all`, or pick **Session recap** from the **星澜** slash-menu group, to open the read-only recap overlay; it supports copy, close, Escape, and retry, and shows a start-a-conversation prompt for an empty session.
- Type `/handoff` or `/handoff <additional notes>`, or pick **Session handoff** from the **星澜** slash-menu group, to create handoff notes and a clean same-workspace session; open it from the result overlay.
- Use the workspace **⋯** or right-click menu → **Edit workspace** to rename the workspace, add or remove folders (including removing the last one), choose read-only / write-only / read-write for non-primary folders, and pick one primary folder; the primary folder is always read-write and the footer also offers Remove workspace.
- Under **Settings → General Settings → General → Background**, choose or remove a custom background.
- Open **星澜** from the sidebar for usage and context dashboards. Conversation views have **Context** and **Team** tabs, the right sidebar has a **Context** panel, and `/damping` opens the centered context modal.
- Adjust preferences under **Plugins → dsh-damping → Configuration**; changes apply immediately.

### Update and reload

```sh
npm ci
npm run verify
```

`npm run verify` runs strict type checking, the complete test suite, Host / Client builds, and syntax checks for both entries. After building, re-enable `dsh-damping` in DSH's plugin manager (or call `plugin_manager.set_plugin` with target `include:damping` and `enabled: true`). Source layout is described in [Development and verification](#development-and-verification).

## Feature guide

### Models and reasoning control

- A Codex-style reasoning slider: 20px track, 28px white knob, 10px inset geometry; supports click, drag, `←` / `→` / `↑` / `↓`, `Home`, `End`; snaps and commits on release.
- Fill color changes continuously with effort position, with a blue-violet peak at the highest level; 22 deterministic stardust particles travel only inside the filled layer, growing in density and speed with effort.
- The model list groups by provider and shows names, badges and the current selection. Search appears when there are more than 4 models, with Arrow keys, `Home` / `End`, and `Enter`.
- Loading, empty directory, partial provider failure, directory failure, no search results, and missing reasoning metadata each have distinct states, explanations and retry actions. Reset restores the current model's default effort.
- Model selection, effort and team state come from DSH session projections and directory services. The plugin stores no selection state of its own and never invents capabilities the model did not publish.

### Agent teamwork

- The round teamwork button at the top-right of the model panel reads the standard `agentTeam` session projection and saves through `remote.agentTeams.setEnabled`. When off, one click enables it; when on, clicking again opens the disable confirmation.
- The confirmation mirrors DSH's official risk dialog: warning icon, explanation, required acknowledgement checkbox and primary action, all built from local markup and official theme tokens. Disabling stays unavailable until “I understand these risks and want to continue” is checked.
- The dialog supports `Escape`, mask click and Cancel, traps and restores focus, locks while saving, and shows failures inline. The button changes only after the projection updates. While enabled, a static “Agent teamwork” label and icon appear to the left of the composer.

### Prompt optimization

- A standalone circular ✨ button sits beside the model selector. In the normal state it reuses the native primary button tokens exactly: `--dsw-alias-button-info-fill` for blue, `--dsw-alias-button-info-hover` on hover, and `--dsw-alias-label-on-color` for the white icon, with the same 32px circle, radius, native toolbar gap, and alignment, with no custom gradient or outline.
- While optimizing, the button keeps its full blue fill, shows a white SVG circular progress ring with a pause glyph, and displays a 2px white breathing border (a 1.8-second ease-in-out brightness loop). After completion, failure, or revert it returns to the normal borderless state. Breathing and rotation stop under `prefers-reduced-motion`.
- **Pause / resume:** clicking the button or using the shortcut toggles pause/resume while optimizing. Pausing while the model request is pending keeps the result ready for review; pausing during the typewriter reveal freezes the current draft. The progress ring stops, the glyph switches to Play, and the breathing border stops; resuming continues from the same position.
- **Editable shortcut:** when idle, the shortcut starts optimization with default `⇧⌘E` (`Ctrl+Shift+E` on desktop Windows/Linux and Web macOS/Windows; unbound by default on Web Linux); while optimizing, the same shortcut toggles pause/resume. **Settings → General Settings → Shortcuts → Edit shortcuts** lists a searchable “Optimize prompt” entry with its current binding and a pencil recorder control; **Restore all defaults** also resets this binding. Keys live in DSH shortcut preferences, not hardcoded in the plugin.
- Clicking reads the current draft and optimizes it with the session's selected model through the authenticated same-origin route `/api/dsh-damping/prompt/optimize`. The Host calls official `ctx.llm.stream` (purpose `damping-prompt-optimize`, 45-second timeout, 4096 max output tokens). It never sends a message, writes session logs, or persists prompt text or generated output.
- Images in the draft are sent with the request: the Client resolves only image entries from the current `attachmentIds` through official `conversation.resolveDraftAttachments` / `serializeDraftAttachments` (PNG / JPEG / WebP / GIF, at most 8, total base64 ≤ 24 MiB). The Host validates and references them through official `ctx.attachments.admitPromptContent` and sends multimodal content to the current model. Generic file attachments do not participate.
- The system instruction forbids describing the attachment itself, filenames, dimensions, resolution, or screenshot quality. It requires combining the user's goal with relevant icon / UI elements in the image (shape, details, color, hierarchy, spacing, state, target effect) and turning them into professional, natural, conversational instructions an AI can execute directly.
- The result replaces the draft with a typewriter reveal (instant under `prefers-reduced-motion`); a circular revert button restores the original draft. After review, send with the existing send button or keep editing. Manual edits or attachment changes made while optimization is pending are never overwritten by a stale result; failures keep the original draft and show localized feedback. Empty drafts, locked composers, and submitting composers cannot trigger optimization.

### Side questions (`/damping btw`)

- Type `/damping btw <question>` to ask directly (`/btw <question>` remains an alias). Picking **Side question / damping btw** from the **星澜** slash-menu group puts the `/damping btw` command in DSH's composer, where the question is entered and sent using DSH's own input. The side-question candidate shares the same `星澜` group and source as `/damping`.
- Side questions use DSH's own conversation page and composer, not a plugin-built panel or chat UI: the first invocation forks a hidden child Session with official `ctx.sessions.fork({ origin: 'side' })` at the latest completed turn and shows it in a plugin-owned floating window that embeds DSH's official `conversation.content` Chat page and composer, reusing DSH's native message rendering, composer, and message actions. The window lives in `shell.overlay` and provides a draggable header, bottom-right resizing, and a right-centred default position; the conversation page and composer themselves are entirely DSH's native UI. Calling it again for the same main session reuses that side conversation and its open window.
- The window header has only two icon buttons: **Minimize** (horizontal line) and **Clear and close** (×). Minimize closes the floating pane without docking it into the sidebar and shows a “Side question” restore button beside the bottom-right DSH right-Sidebar entry that reopens the same child in the floating window (open, minimize, close, and restore use GSAP motion, switching immediately under reduced motion); Clear and close stops and archives the current side child through official DSH UI workspace archiving when available, then closes the floating window; the next /damping btw starts a new side conversation. A session without a completed turn is told to complete a turn first. The side-question window hides the DSH goal bar inherited from the main session; the main conversation's goal bar stays visible.
- The side child is isolated from the main session: its events belong only to the `origin: 'side'` child Session and its own DSH-managed log, never to the main session or its later context; the main session's model, preset, context, and tools stay unchanged. On the Host, every `origin: 'side'` child Agent gets a read-only policy: `tools.restrict({ allow: [] })` on the agent scope removes inherited tools, a `tools.guard` denies residual tool calls, and a read-only system-prompt section explains the rule. 星澜 usage/session aggregates and project-session insights exclude these `origin: 'side'` children so their inherited history is not double-counted and side chats do not appear as duplicate session cards.
- No plugin HTTP route or plugin-owned persistence is added; DSH owns the conversation and side-Session storage; the window position/size is in-memory client state, not a plugin file, and the DSH Sidebar is not modified.

### Session review (`/recap`)

- `/recap` generates a read-only recap of the current session; `/recap <N>` limits it to the last N user turns (N is a positive integer up to 10,000); `/recap all` covers the whole session. You can also pick **Session recap** from the **星澜** slash-menu group and confirm in DSH's composer.
- The recap uses the session's selected model through official `ctx.llm.stream` (purpose `damping-recap`, 32,768 output tokens, 300-second timeout). The Host reads only that session's own durable events and builds a bounded extract; prompts, transcripts, and generated output never enter the session log, plugin files, or a cache, and never trigger compaction or change model, preset, or tool state.
- The result appears in a plugin-owned in-session overlay with copy feedback, regenerate, a close button, and Escape; the body uses clearer section hierarchy and inline-code styling, with scroll and truncation hints. Closing or pressing Escape returns focus to the composer; switching sessions or unmounting the overlay aborts an in-flight generation and clears its state, and an open overlay is not evicted by the cache TTL. Failures stay in the overlay with a retry action; a session without user messages prompts you to start a conversation.
- `/recap` writes no `command/run` event and never enters later main-request context; Markdown in the overlay renders as React text, never HTML.

### Session handoff (`/handoff`)

- `/handoff` generates structured handoff notes for the current session; `/handoff <additional notes>` appends the additional notes as a separate section and does not duplicate them on retry.
- The Host generates the notes with the current session model, saves them to the existing `$DSH_HOME/data/dsh-damping/handoff-notes` store, then creates a same-workspace session through official `sessionController.create` and copies only the handoff notes. The old session's log, context, and model state are unchanged. Creation passes the source session's workspaceId when one exists so the new session is attached to that workspace and appears in its sidebar; it falls back to cwd only when no workspace owns the source.
- Generation allows 32,768 output tokens and 300 seconds (the Client aborts 10 seconds later) so reasoning models that spend hidden reasoning tokens before the note have enough room. While generating, a cancellable "Generating handoff notes" dialog is shown; cancelling aborts the request and returns to the editable draft (saved notes are not rolled back).
- A source session keeps one current automatic handoff memo, tagged with the source event cursor it covers. A new `/handoff` for an unchanged source reuses that memo without calling the model and only creates the session. New events produce a fresh note that replaces the previous automatic one; manual `write_handoff_note` notes are kept. The copy in the new session is marked as its current memo (cursor -1), so a later handoff from it replaces rather than accumulates duplicate summaries.
- The handoff transaction records the phases “notes saved / session created / complete” by `handoffId`. If session creation fails after notes are saved, or note copying fails after the session is created, pressing Enter again reuses the saved note and existing session instead of writing or creating duplicates. Once a new session exists, copying and completion still finish even if the request is cancelled, so no session is left without its handoff context; copying merges any manual notes already written in the new session instead of replacing the whole file.
- One unresolved attempt is bound to the current tab and the `(extra, language)` request fingerprint and stays in sessionStorage until a result arrives, so a reload can resolve an unknown outcome. A completed `handoffId` is reused only while its request fingerprint and the source cursor still match; later work or changed extra notes run as a new handoff.
- On success the client briefly shows the command result overlay, then automatically switches to the newly created session; only when client navigation is unavailable does that overlay stay, showing the saved notes, the new session title, and an **Open new session** action, and states whether an existing note was reused, the event sequence the note covers, and whether the note was based on a truncated 80,000-character excerpt. Failures preserve the composer draft with stable errors. The result never enters the main session's model context or message history.

### Automatic context compaction

- **Unified metering and multiple triggers:** the Host measures occupancy with official `ctx.tokenMeter`; at `agent/turn-stopping` it calls official `compactIfNeeded(agent, 'pressure', signal)`, keeping the official threshold, retained tail, and tool-result pruning. When an idle session reaches the selected threshold (90% default / 85% / 80% / off), it calls official `compactNow` inside `runMaintenance`. Official overflow recovery and `/compact` keep working, and the official `auto: false` manual-only mode is respected.
- **Warning and active compaction:** at ten percentage points before the trigger, the `dsh-damping:compaction-warning` dynamic context tells the agent compaction is available. The `compress_context` tool first runs official `compactRegion` on a turn-boundary window, then schedules idle `compactNow` when no range is ready or the attempt is busy; manual compaction still works when automatic modes are off.
- **Light-to-heavy and anti-thrash:** idle fallback first runs official `toolResultPruner.pruneSession` and remeasures; summarization happens only if pressure remains above the threshold. Further attempts need at least 2% of the context window (minimum 1024 tokens) of new usage; failures back off exponentially from 1 minute to 15 minutes; busy or cancelled attempts are skipped.
- **Structured summaries and validation fallback:** the official `llm/stream` waterfall adds the five fields `task_overview / current_state / important_discoveries / next_steps / context_to_preserve` and validates structure, rejecting tool calls, empty output, and missing sections; a `purpose: 'compaction-probe'` PASS/FAIL semantic review follows, while official finish reasons still reject truncation. On rejection, the official `compaction/summary-error` hook prunes tool results first and asks the official engine to retry.
- **Sliding window, constraints, and hard truncation:** turn-end and `compress_context` paths use a turn-boundary window that preserves the last two user turns by default; verbatim constraints extracted from real user messages are re-injected through a separate system prompt section (can be disabled). If an official summary transaction fails, a DSH-valid `user/message` replacement hard-truncates only the oldest message groups while keeping the complete searchable log.
- **History and handoff:** `search_session_history` searches the complete durable log (including compacted-away messages, tool calls/results and summaries); `write_handoff_note` / `read_handoff_notes` store notes under `$DSH_HOME/data/dsh-damping/handoff-notes` with session-SHA-256 filenames and re-inject them into the system prompt; `new_context` creates a fresh same-workspace session through official `sessionController.create` and copies the notes (returns the new session id to open in the UI).

### Multiple workspace folders and permissions

- The left workspace list stays owned by DSH's native browser and its existing workspace actions. DamPing adds an **Edit workspace** entry through the public workspace context-menu API and opens an independent workspace dialog; it does not shadow, wrap, or restyle DSH's sidebar, session list, or search.
- The dialog supports renaming the workspace, adding folders through DSH's composed directory picker (one per invocation, repeatable), removing folders, and choosing **Read-only / Write-only / Read & write** for non-primary folders. A radio-style **Primary** marker selects exactly one primary folder: the first added folder becomes primary, removing the primary moves the marker to the first remaining folder, and removing every folder leaves no primary. **The primary folder is always read-write**: its row shows a locked “Read & write” badge with no permission dropdown; making another folder primary automatically changes it to Read & write, and removing the primary automatically sets the promoted first remaining folder to Read & write. Host save and load enforcement matches this rule, and legacy records are upgraded to Read & write for their primary on load. **Zero source folders** is valid: the dialog shows the “Choose folder” empty state, and saving keeps DSH's original workspace directory and default tool behavior without folder permissions. The Host verifies directories, canonicalizes real paths, and rejects duplicate folders on save.
- When editing an existing workspace, the bottom-left **Remove workspace** action stays disabled until the editor data is ready and shows explicit **Cancel / Confirm remove workspace** actions and only the confirm action delegates to DSH's native workspace removal (Escape, mask click, or another edit cancels the confirmation first). It only removes the sidebar registration and keeps files and sessions. These folder interactions match ZCode's project editor; Read-only / Write-only / Read & write modes for non-primary folders are DamPing's extension (ZCode currently makes all source folders read-write).
- The **primary folder** is applied as the working directory for new and blank sessions of that workspace through official `workingDirectory.set`; existing non-empty sessions keep their directory. The official Workspace registration path (the grouping anchor) is not changed, so existing sessions and history stay attached to the same workspace.
- **How permissions are enforced:** the saved folder list becomes a Host-side tool-level boundary. `read` / `read_image` / `glob` / `grep` require read access; `write` / `edit` / `apply_patch` require write access; the Office tools `document_render` / `document_convert` / `document_recalculate` (their `input` path) and `present` (each listed file) require read access. Targets are resolved the way DSH resolves them: homedir prefixes `~` / `~/` are expanded, on-disk path casing and symlink targets are canonicalized through native real paths, and `apply_patch` headers follow the official parser's whitespace trimming; targets outside the list are denied. A monotonic `tools.guard` also enforces the same decision so an earlier extensible listener cannot turn a denial into an allow. While any folder is read-only or write-only, command-execution tools that could bypass the boundary (`bash`, `pwsh`, `terminal_open` / `terminal_send`, `run_code`, and worktree tools) are disabled; non-local `exec.host` calls are denied while a folder policy is active. If the folder configuration cannot be loaded, guarded path and command tools are denied (fail-closed) until it becomes readable. Only write-capable folders are registered as DSH sandbox writable roots; folder permissions never weaken an existing DSH sandbox or approval. This is a DSH tool-level permission gate, not an OS kernel sandbox; computer-use and unrelated tools remain governed by their own DSH policies.
- Folders, permissions, and the primary choice persist in `$DSH_HOME/data/dsh-damping/workspace-folders.json` on the Host, survive refresh/restart, and are shared by authenticated clients of the same Host. A single read-write folder identical to the workspace path keeps DSH's default behavior; adding a second folder, changing any permission, or moving the primary activates the policy. The model receives a dynamic prompt context describing each folder path, access, and the primary folder.

### The 星澜 workspace

- A 星澜 entry with a linear monochrome icon sits below More in the sidebar panel list. It opens a floating menu using DSH menu material with **Overview / Requests / Sessions / Context**. Visited sections stay mounted and preserve range, filters, expansion, and scroll state.
- **Overview** shows total tokens, input/output, cache reads and hit rate, session count, call count, estimated cost, period-over-period comparison, a token/cost/calls trend, token-mix donut, period insights, model usage, and recent sessions. Supports Today / 24 hours / 7 days / 30 days / All ranges, manual refresh, and background refresh.
- **Requests** shows request count, tokens, cache hit rate, output speed, average duration, and estimated cost; the trend switches between tokens, cost, and requests; a model-speed table, last-53-weeks calendar heatmap, and searchable/filterable request log (latest 200, 40 per batch) are available.
- **Sessions** shows session count, tokens, cache reads, active time, project count, and estimated cost; charts switch between Projects & Models, Tools / by time, and session shapes; top sessions and project sessions open a session profile dialog with tokens, calls, tools, cache, duration, estimated cost and model shares.
- **Context** shows the selected session's context window, used/remaining tokens, cache hit rate, composition treemap, filterable content items, and per-request timeline; the viewed session can be switched and pinned.
- Four pages embed native context insight cards: a fluid 26-week activity heatmap on Overview; skill-load / command-run tallies and project-grouped project sessions on Sessions; a per-session billing token-composition donut on Context. Insights use native cards without separate headings, range bars, or dividers and render with the page snapshot.
- Request duration, first-token latency, and speed are derived from `assistant/message`, `step/start`, and stream timestamps; missing timing data shows “—”. DSH session logs have no official bill, failure, or retry status, so the UI does not fabricate them. Background polling pauses while the pointer or focus rests in content or the section is hidden; a failed refresh keeps the previous snapshot with a retryable notice.

### Context and Team workbenches

- **Conversation tabs:** Context provides composition, token/timing stats, a per-request timeline, a context browser (expandable prompts, messages, reasoning, tool arguments/results, system-prompt sections and diffs), context events, file activity, and commands. Team provides an agent network, cross-agent collaboration timeline, tasks, and event inspection.
- **Right-sidebar Context panel:** shares the same data source as the main view, opens beside chat, and can switch location. The collapsible **星澜** session-panel card shows current context usage, a delta / timeline strip, and four-column tool / command / skill / subagent stats.
- **Command and jump:** typing `/damping` or choosing it from the `/` menu opens a centered command modal reusing the current context composition and browser. Assistant reply actions include a context jump button with the same stroke-only stacked-layers icon as 星澜 Context; it opens the side panel or Context tab at the matching step.
- **Folding, history, and replay:** the Host registers `dampingContextTimeline`, `dampingContextHeaders`, and `dampingContextActivity` through `sessionProjections`, with an event-shape-driven fold for compaction, pruning and replacement archives that keeps each request's historical composition. Same-origin read-only routes for detail / delta / facts / history / heads / commands / snapshot / overview / fleet / skills / attachment / backfill backfill the complete logs on demand. The context data plane stays read-only and never writes session logs.
- All data tables and detail dialogs support `role="dialog"`, `aria-modal="true"`, mask / close button / `Escape` dismissal, a Tab focus trap, and focus restoration on close; content scrolls inside the dialog without shifting the page body.

### Custom DSH background

- Static `PNG / JPEG / WebP / AVIF / BMP / SVG / ICO` and animated `GIF / APNG / animated WebP / MP4 / WebM` are supported. Formats are detected from actual bytes rather than extensions; each file is limited to 25 MB.
- The picker supports drag-and-drop or local file selection, decoded preview, **Apply background**, replace, confirmed removal, and Cancel-while-saving with a 60-second timeout. Failures appear in place, and cancelling replacement leaves no translucent layer. Wide or low-resolution media covers the window and is center-cropped; animated media loops.
- The current Host persists backgrounds under `$DSH_HOME/data/dsh-damping/background` and serves them through authenticated same-origin routes `/api/dsh-damping/background` and `/meta`. They survive refresh and restart and are shared by browsers connected to the same Host.
- Background display uses DSH theme tokens. Only the conversation content root's `--dsw-alias-bg-base` is raised to a 35% surface tint (the composer bottom fade uses the same token); the sidebar 34% / 46%, menu 88%, and scrims 72% / 68% keep their original values so the background stays clearly visible so the artwork stays a subtle backdrop instead of washing out the interface; scrim and label colors are contrast-checked against light/dark themes and pure-black / pure-white media extremes. Under `prefers-reduced-motion`, dynamic backgrounds pause and the default interface returns. On macOS, the background layer and descendants restore `-webkit-app-region: initial` so Electron does not treat the full-viewport portal as a no-drag region that subtracts the main window's drag area.

### Visual and accessibility

- All surfaces use DSH theme tokens; the interface follows DSH light/dark themes and switches between Simplified Chinese and English with DSH. Circular controls use `corner-shape: round`.
- Sliders, model lists, buttons and dialogs are keyboard operable and provide `aria-label` / `aria-valuetext` / `aria-busy`, visible focus rings, focus traps, and focus restoration after closing dialogs.
- GSAP core drives non-chart orchestration; ECharts 6 renders charts on demand, reads DSH theme tokens, repaints on theme changes, and merges updates. `prefers-reduced-motion` disables non-essential transitions and animations while data tables remain available in accessible dialogs.
- All surfaces use the plugin's own plain CSS and local `src/components/ui-kit.tsx`; there is no Tailwind and no runtime import of DSH UI primitives.

## Configuration

Open **Plugins → dsh-damping → Configuration**. The Host exports a schemastery `Config`; the Client persists through `configForms` namespace `damping` and applies changes immediately, with prompt prefix/suffix injected Host-side. Current groups and options:

- **Entry:** context panel placement (all / tabs only / sidebar only / hide); context insights visibility; Team tab visibility; session panel 星澜 card visibility.
- **View:** default overview range; timeline granularity (step / turn); display mode (total / delta); right-axis metric (duration / speed / cache hit rate / off); auto-overview steps (100 / 200 / 300 / off); context browser diff baseline (step / turn); tool-definition sorting; file-activity sorting; context-insight balance source.
- **Auto compaction:** turn-end precheck (on / off); idle fallback threshold (90% / 85% / 80% / off); buffer warning (on / off); structured summary (on / off); user-constraint channel (on / off).
- **Prompt:** system-prompt prefix and suffix, joined at the very start / end of every session's system prompt for all agents (subagents included); edits apply from the next turn.

## Data cost and privacy

- **Local data:** plugin-owned data lives only under `$DSH_HOME/data/dsh-damping/` (background media, handoff notes named by session SHA-256, and workspace-folder/permission configuration) and `$DSH_HOME/storages/dsh-damping/` caches (price book and overview cache). Usage aggregation, context projections, and history replay read the current DSH Host's session logs. Side-question children are DSH `origin: 'side'` sessions owned by DSH's own session storage; the plugin writes no extra data files for them.
- **Sessions and compaction:** DamPing does not directly rewrite session logs. Automatic compaction delegates through DSH's public `ctx.compaction` / `ctx.toolResultPruner` services; the official backend owns tool-result pruning, compaction events and summary writes, locks, retention policy, and overflow recovery. The supervisor resolves only the official services in the current Agent preset scope and does not duplicate summary or retention rules.
- **Prompt optimization:** the route accepts only the current session's `sessionId`, draft, and optional images; the model comes from that session's active Agent, never from client-supplied provider, model, or file paths. Draft images are validated and persisted by official `ctx.attachments.admitPromptContent`; prompt text and model output are neither persisted nor written to session logs. Failure or cancellation never sends a message.
- **`/recap` session review:** the authenticated same-origin POST `/api/dsh-damping/recap` accepts only `sessionId`, `scope` (`all` or a positive user-turn count), and `language` (`zh` / `en`). The Host reads the session's own events through official `sessionQuery.observeSession`, builds a bounded extract, and calls the current Agent's selected model. Transcripts and recaps are never written to disk, the session log, or later context; errors return stable codes without transcript text, model output, or internal paths.
- **`/handoff` session handoff:** the authenticated same-origin POST `/api/dsh-damping/handoff` accepts only `sessionId`, optional `extra` (2,000 characters max), `handoffId`, and `language`. The Host generates handoff notes from the session's own events, saves them to the existing handoff-note directory, then creates a same-workspace session and copies the notes. `handoffId` and the “notes saved / session created / complete” phases make retries idempotent; the old session log, model, and context are never touched. Completed handoff results (handoffId, request fingerprint, and language) persist with the source session's notes, so a retry with the same handoffId returns the original session after a Host restart; in-progress pending phases remain in Host memory. Memo reuse requires both the cursor and UI language to match, and file-only user turns count through a `[file]` placeholder.
- **`/damping btw` side questions:** no route is added. The Client uses public `ctx.sessions.fork({ origin: 'side' })` to create a hidden child Session, sends the question through the official `Session.prompt`, and embeds the official `conversation.content` / Chat view and composer in a plugin floating window. The Host makes every `origin: 'side'` child Agent read-only with `tools.restrict({ allow: [] })`, `tools.guard`, and a read-only system prompt; DSH owns the child log, and the main session log and context are never written or modified.
- **Route boundary:** Overview, Requests, Sessions, Context, and the context data plane are read-only same-origin routes. Backgrounds use `/api/dsh-damping/background` and `/meta`; `/api/dsh-damping/prompt/optimize`, `/api/dsh-damping/recap`, and `/api/dsh-damping/handoff` are authenticated same-origin POST routes; workspace folders use authenticated same-origin `GET` / `HEAD` / `PUT` `/api/dsh-damping/workspace-folders`, returning only directory paths, names, access, and primary state. The route never reads file contents, caps requests at 256 KiB and folders at 24, and only mutates projects present in the live workspace registry. All routes rely on DSH's live connection admission and source checks; the plugin adds no authentication or authorization logic of its own, and automatic compaction has no client HTTP trigger.
- **Cost and context accounting:** costs are **local estimates** computed from session-log tokens, model names, and request times, not official bills. Estimation uses public DeepSeek rate eras and Beijing peak windows in `src/core/pricing.ts` (09:00–12:00, 14:00–18:00; including 2026-08-17, 2026-09-10, and 2026-09-14 rules; unrecognized models are conservatively estimated as Pro), with cache writes charged at the uncached-input rate. Context composition is estimated by normalizing text lengths; treemap blocks below 6% hide text labels but remain in tooltips and the category table.
- The plugin never reads account balances, platform tokens, or external billing APIs, and never uploads session content, prompts, tool arguments, tool results, full cwd paths, or credentials. Fees and quotas remain subject to DeepSeek's official billing.

## Development and verification

Node.js 24+ is required; dependencies are locked by `package.json` and `package-lock.json`:

```sh
npm ci
npm run verify
```

`npm run verify` runs:

- `npm run typecheck`: strict TypeScript checking for Host, Client, and tests.
- `npm test`: Node's test runner with `tsx` and `jsdom`, currently **418 tests** covering model directories and effort derivation, slider geometry, pointer and keyboard interaction, GSAP cleanup, ECharts rendering and theme, teamwork, background formats and metadata, Host storage and same-origin routes, context folding / insights / surface registration, automatic compaction, prompt optimization (including image input, pause/resume, and the editable shortcut), side questions (native side-session controller, slash command, resource registration, floating-window drag/resize and header Minimize/Clear interaction, minimized-restore-button interaction, and read-only tool policy), `/recap` session review (turn selection, Host route, command declaration, copy / close / Escape / unmount cancellation / empty states), `/handoff` session handoff (idempotent phases, request fingerprints, concurrent submit guard, merged copy, additional notes, command and result overlay), and the real SlotCore contract.
- `npm run build`: clean, compile Host with `tsc`, bundle Client with `esbuild`, and write the DSH `window.__ModuleLoader__.load` wrapper.
- `node --check dist/index.js` and `node --check dist/client.js` check entry syntax.

Source is organized under `src/`: `components/` holds React UI (model selector, context / team views, browser, dialogs, side-question tab toolbar, local UI components); `core/` holds shared contracts, pricing, pure client controls, context folding / estimation, and prompt-optimization / side-question contracts; `hook/` holds shared hooks; `client/` holds the browser entry, stores, and controllers (including the side-question side-session controller); `i18n/messages.ts` holds the merged Chinese/English dictionaries; `styles/styles.ts` holds the single CSS string; `host/` holds Host aggregation, folding, persistence, compaction protection, prompt optimization, side-question read-only policy, and authenticated routes; `index.ts` is the Host entry. Read [AGENTS.md](AGENTS.md) and [`.agents/rules`](.agents/rules) before changing code.

Release automation lives in [`.github/workflows/release.yml`](.github/workflows/release.yml): after a version bump and bilingual README/changelog update are pushed to `main`, the workflow verifies, publishes to npm, packs the tarball, and creates the `v*` tag and bilingual GitHub Release. First-publish and Trusted Publishing setup are described in [`.github/RELEASING.md`](.github/RELEASING.md); the concise project positioning is in [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md).

## Changelog

Full version history: [CHANGELOG.md](CHANGELOG.md); English version: [CHANGELOG.en.md](CHANGELOG.en.md).

## License

Released under the [MIT License](LICENSE), Copyright © 2026 ParsonByte.

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
