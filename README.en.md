<p align="center">
  <img src="icon.svg" alt="星澜 icon: two blue-violet rounded windows with a wave" width="88" height="88">
</p>

<h1 align="center">DamPing · 星澜</h1>

<p align="center">
  <strong>Make DSH smoother — and more yours.</strong>
</p>

<p align="center">
  DamPing (星澜) is a UI, interaction, and local-insight plugin for DeepSeek Harness. It brings model and reasoning controls, agent teamwork, persistent custom backgrounds, the 星澜 usage workspace, and a replayable context / team workbench together in one restrained, theme-aware experience.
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
  <a href="#quick-start">Quick start</a> ·
  <a href="#what-it-is">What it is</a> ·
  <a href="#core-capabilities">Core capabilities</a> ·
  <a href="#the-star-workspace">Star workspace</a> ·
  <a href="#context-and-team">Context &amp; Team</a> ·
  <a href="#install-and-reload">Install</a> ·
  <a href="#development">Development</a>
</p>

## Quick start

**Requirements:** DSH `0.3.0-rc.2` (declared range `^0.3.0-rc.2`); local builds need Node.js 24+ and npm.

**Install**

1. In DSH open **Plugins → Add plugin**, enter `dsh-damping`, and install/enable it. You can also select this repository directory directly or install it through `plugin_manager`'s `install_bundle`.
2. CLI: `dsh plugin --profile <profile> add dsh-damping`. This checkout is currently linked into the `desktop` profile.

**Get started**

- Open the model panel at the bottom of the composer to switch models, drag or use the keyboard to change reasoning effort, and enable/disable **Agent teamwork**.
- Type a prompt and click the circular ✨ **Optimize prompt** button next to the model selector. Images in the draft are included; the optimized draft is revealed with a typewriter effect, then you can send it with the original send button or revert to the original.
- Under **Settings → General Settings → General → Background**, choose or remove a custom static or animated background.
- Open the **星澜** sidebar workspace for Overview, Requests, Sessions, and Context; conversation views also have **Context** and **Team** tabs, and the right sidebar has a **Context** panel.
- Adjust entry, view, auto-compaction, and system-prompt preferences under **Plugins → dsh-damping → Configuration**; changes apply immediately.

Full feature details follow below; development and verification commands are in the Development section.

## What it is

DamPing (星澜) is more than a reasoning slider: it is a layer of enhancements around the everyday DeepSeek Harness interface. It makes frequent controls more comfortable, usage and context reviewable, and the interface more personal.

It covers several high-frequency DSH entry points:

- **The model seat in the composer.** A Codex-style model panel that combines model switching, reasoning effort, and agent teamwork controls in one place. Effort levels, names, models, and providers come from DSH directory snapshots; there is no local effort table.
- **Prompt optimization.** The round ✨ button in the composer optimizes the draft with the current session model, with image-aware input, typewriter preview, confirmation via the original send button, and one-click revert. It never sends automatically.
- **Enhanced automatic context compaction.** Built on DSH's official compaction services and token metering: turn-end precheck, idle fallback, lightweight tool-result pruning, structured summary validation, sliding-window preservation, constraint protection, and history/notes recovery.
- **Custom backgrounds in Settings.** A Background row under **Settings → General Settings → General** for static images and animated media, persisted by the current Host and served through authenticated same-origin routes.
- **The 星澜 sidebar workspace.** A 星澜 entry below More in the sidebar opens a floating menu for **Overview / Requests / Sessions / Context**.
- **Context and Team workbenches in conversations.** Context and Team tabs at the top of the conversation views, a Context tab in the right sidebar, a collapsible 星澜 card in the session panel, and a context jump action on assistant replies.
- **The `/damping` modal.** Type `/damping` or pick 星澜 damping from the `/` menu to open a centered current-composition and context-browser modal.
- **Plugin preferences.** Under **Plugins → dsh-damping → Configuration** you can change panel placement, insight visibility, default views, sorting, balance source, and system-prompt prefix/suffix. Changes persist through DSH Config / `configForms` and apply immediately.

Every extension uses public DSH contracts: theme tokens for styling, directory snapshots for model capabilities, a dedicated data directory for backgrounds, and read-only aggregation of local session logs on the Host. DamPing never reads account balances, platform tokens, or external billing APIs, and never uploads conversation content. Its model selector shadows `conversation.input.model` at `priority: -1` without redeclaring the official child slots; disabling or removing the plugin restores the official selector automatically. Targets DSH `0.3.0-rc.2`. npm package: `dsh-damping`; Chinese product name: **星澜**; English product name: **DamPing**.

## Core capabilities

| Module | Where | What you can do |
| --- | --- | --- |
| Models & reasoning | Composer → model panel | Switch and search models, drag or use keys to set reasoning effort, and restore the model default. |
| Prompt optimization | Round ✨ button beside the model selector | Improve the draft with the session model; attach images, preview progressively, then send with the original button or revert. |
| Enhanced automatic compaction | Automatic triggers / `compress_context` / auto-compaction preferences | Warn before the threshold, precheck at turn end and fall back at idle; structured summary validation, constraint protection, sliding windows, and history search. |
| Agent teamwork | Top-right of the model panel / left of composer | Enable in one click; confirm before disabling; see enabled status in the composer. |
| Custom background | Settings → General Settings → General → Background | Choose static or dynamic media, preview, apply, replace, and remove a persistent background. |
| 星澜 menu | Sidebar panel list → 星澜 | Open the floating menu and switch between Overview, Requests, Sessions, and Context. |
| 星澜 workspace | 星澜 → Overview / Requests / Sessions / Context | Explore token usage, cost estimates, trends, model speed, heatmaps, session profiles, context treemaps and timelines; four pages embed context insight cards. |
| Context & Team | Conversation tabs / right sidebar / `/damping` / session panel / assistant action | Inspect context composition, diffs, history, files and commands; view agent network, collaboration timeline and tasks; open context beside chat or in a modal. |
| Preferences | Plugins → dsh-damping → Configuration | Configure context entry placement, Team tab, session card, insight visibility, default range / granularity / metric, sorting, and system-prompt prefix/suffix. |
| Native feel & accessibility | All surfaces | Follows DSH light/dark themes; keyboard operable; predictable focus and dialogs; respects reduced motion. |

### Models and reasoning control

- A breathing blue-violet reasoning slider: 20px track, 28px white knob, 10px inset geometry; supports click, drag, and `←` / `→` / `↑` / `↓`, `Home`, `End`; snaps and commits on release.
- The fill gradient runs from bright blue-cyan at the lowest level toward blue-violet at the highest; 22 deterministic particles travel only inside the filled layer behind the knob, growing in density and speed with effort.
- The model list groups by provider and shows names, badges and the current selection. Search appears when there are more than 4 models, with Arrow keys, `Home` / `End`, and `Enter`.
- Loading, empty directory, partial provider failure, directory failure, no search results, and missing reasoning metadata each have distinct states, explanations and retry actions. Reset restores the current model's default effort.
- Model selection, effort and team state come from DSH session projections and directory services. The plugin stores no selection state of its own and never invents capabilities the model did not publish.

### Agent teamwork

- The round teamwork button at the top-right of the model panel reads the standard `agentTeam` session projection and saves through `remote.agentTeams.setEnabled`. When off, one click enables it; when on, clicking again opens the disable confirmation.
- The confirmation mirrors DSH's official risk dialog: warning icon, explanation, required acknowledgement checkbox and primary action, all built from local markup and official theme tokens. Disabling stays unavailable until “I understand these risks and want to continue” is checked.
- The dialog supports `Escape`, mask click and Cancel, traps and restores focus, locks while saving, and shows failures inline. The button changes only after the projection updates. While enabled, a static “Agent teamwork” label and icon appear to the left of the composer.

### Custom DSH background

- Static `PNG / JPEG / WebP / AVIF / BMP / SVG / ICO` and animated `GIF / APNG / animated WebP / MP4 / WebM` are supported. Formats are detected from actual bytes rather than extensions; each file is limited to 25 MB.
- Wide or low-resolution media covers the window and is center-cropped; animated media loops. With “Reduce motion” enabled, animation pauses and the default DSH interface returns.
- The picker supports drag-and-drop or local file selection, shows a decoded preview before **Apply background**, and supports Replace, confirmed Remove, Cancel-while-saving, and a 60-second timeout. Preview and save failures appear in place.
- The current DSH Host stores the background under `$DSH_HOME/data/dsh-damping/background` and serves it through authenticated same-origin routes. It survives reloads and restarts and is shared by browsers connected to the same Host. Media travels only between the local Host and the current page.
- While a background is active, the interface reveals it through DSH theme tokens. Scrim and label tokens are contrast-checked against pure-black / pure-white extremes so light and dark themes stay legible.

### Native feel and accessibility

- Surfaces use DSH menu materials, label tokens and CSS anchor positioning. Copy follows the DSH Simplified Chinese / English setting.
- Sliders use `role="slider"`, `aria-valuetext`, `aria-disabled`, `aria-busy` and visible focus rings. `Escape` steps back through layers, and dialogs and panels return focus to their trigger.
- GSAP core drives non-chart choreography; ECharts 6 renders charts on demand, reads DSH theme tokens, repaints on theme changes, merges animated data updates, and skips animation when an unchanged refresh has the same option signature. Under `prefers-reduced-motion`, transitions stop while data tables remain available in accessible dialogs.
- While loading, the trigger arrow stays in place with a thin ring around it. Failed requests, interrupted selections, or closing during a selection never leave stale previews or fake saved state.

## The 星澜 workspace

### Sidebar entry and Overview

- A 星澜 entry with a line-style monochrome icon sits below **More** in the sidebar panel list. It opens a floating menu in the same material as DSH menus, with **Overview / Requests / Sessions / Context** entries and icons.
- **Overview** shows total tokens, input/output, cache reads and hit rate, sessions, calls, and **estimated cost**, with period-over-period deltas where comparable. **Token usage trend** switches between Tokens, Cost, and Calls. The **Token mix** donut breaks down uncached input, cache reads, cache writes, and output. **Period insights** summarizes the top model, busiest session, cache savings, and average cost per call. Models used and recent sessions follow.
- Five ranges are supported: Today / 24 hours / 7 days / 30 days / All, with manual refresh and background refresh every 15 seconds. ECharts renders trend bars with tooltips for period, tokens, calls and estimated cost; data tables open in centered dialogs.
- Visited sections stay mounted, preserving range, filters, expansion and scroll position. Range switches or failed refreshes keep the last data; background failures show a retryable non-blocking alert. Silent refresh pauses while the pointer or keyboard focus rests in content, or while the section is hidden.

### Requests and Sessions

- **Requests:** six cards show request count, tokens, cache hit rate, output speed, average duration, and estimated cost. Trends switch among Tokens / Cost / Requests. **Model speed** summarizes output speed, first-token latency, average duration and estimated cost. The **usage heatmap** covers the last 53 weeks for tokens or requests and opens a 371-day table. Request details support search, model filtering, 40-row show-more batches, and a latest-200 limit; on narrow containers rows become labelled card grids.
- **Sessions:** cards show session count with median / p90 per-session tokens, tokens, cache reads, active time, projects, and estimated cost. **Projects & models**, **Tool usage / By time of day**, and **Session shape** use ECharts and stay mounted when tabs switch. **Top sessions** and **Project sessions** cards open a **Session profile** dialog with token/call/tool/cache/duration/cost stats, token breakdown, and model shares.
- Request duration, first-token latency and speed are derived from `assistant/message`, `step/start` and stream timestamps; missing timing data renders as “—”. DSH session logs contain no official bills, failures or retry status, and the pages never fabricate them.

### Context insight cards embedded in the four pages

- **Overview** includes a native **Activity** card: a fluid 26-week calendar heatmap that fills the card width, aligns month and weekday labels, and shows the covered range and active days in the footer.
- **Sessions** embeds **Skills loaded** and **Commands run** tallies (first 6 rows plus a remaining count) and searchable, sortable, groupable **Project sessions** cards. Project sessions list all top-level sessions by workspace project (subagent usage folds into its parent and is not shown as separate rows) and do not follow the page usage range.
- **Context** embeds a per-session **Token Stats** billing-composition donut for system prompt, tool definitions, user messages, injected context, skill injection, tool calls, reasoning and answers.
- These cards use native 星澜 card styling with no separate heading, range bar, or divider. They render only after the page snapshot exists, show a synchronized busy state while the page or insights refresh, and refetch when page auto-refresh invalidates the overview source.

## Context and Team

### Conversation tabs and the right sidebar

- The conversation views gain two top tabs: **Context** and **Team**.
  - **Context:** session stats, token stats, timing stats, current context, a per-request timeline, context browser (expandable prompts, messages, reasoning, tool arguments and results, system-prompt sections and diffs), context events, file activity, and command runs.
  - **Team:** agent network, cross-agent collaboration timeline, collaboration tasks, and event inspection, with a native stats bar for running agents, messages, and related numbers.
- **Right sidebar Context panel:** choose Context in the right sidebar tab guide to open the same context panel beside chat. It shares its data source with the conversation view and can switch placement as needed.
- **Session panel 星澜 card:** collapsible, showing current context usage, a percentage pill, delta / timeline steps, and a four-column tool / command / skill / sub-agent summary for quick review during a session.

### Command, modal, and reply jump

- Type `/damping` or choose it from the `/` menu to open a centered command modal that reuses the current context composition and context browser. The title is 星澜; it uses the brand's multi-hue category palette and consistent rounded cards.
- Each assistant reply's action row has a context jump button that opens the context side panel or Context tab at the matching step.
- All data tables and detail dialogs share the same accessible interaction: `role="dialog"`, `aria-modal="true"`, mask / close button / `Escape` dismissal, a Tab focus trap, and focus restoration on close; content scrolls inside the dialog without shifting the page.

### Enhanced automatic compaction

- **Unified metering and multiple triggers.** The Host evaluates occupancy with the official `ctx.tokenMeter` (messages, tool schemas, and fixed material counted once). At `agent/turn-stopping` it calls the official `compactIfNeeded(agent, 'pressure', signal)` precheck, keeping the official threshold, retained tail, and tool-result pruning. When an idle session reaches the selected threshold (90% default / 85% / 80% / off), it calls official `compactNow` through `runMaintenance`. Official overflow recovery and `/compact` keep working alongside it.
- **Buffer warning and agent-initiated compaction.** At ten percentage points before the trigger, a separate `dsh-damping:compaction-warning` dynamic context tells the agent that compaction is available (can be disabled in preferences). The no-argument `compress_context` tool first runs official `compactRegion` on a turn-boundary sliding window; when no safe range is available or the attempt is busy it schedules official `compactNow` at idle. It works even when automatic modes are off or the official backend is `auto: false` manual-only.
- **Structured summaries and validation fallback.** Via the official `llm/stream` waterfall, compaction-purpose summary requests receive a field contract (`task_overview / current_state / important_discoveries / next_steps / context_to_preserve`). Structural validation rejects tool calls, empty output, and missing sections, then a second `purpose: 'compaction-probe'` semantic PASS/FAIL review checks whether the candidate faithfully keeps progress, decisions, constraints, facts, and next steps; official FinishReason handling still rejects truncated output. On rejection the official `compaction/summary-error` hook runs light tool-result pruning and asks the official engine to retry; if recovery is impossible the pruned result remains and no false summary is committed.
- **Light-to-heavy pipeline and sliding window.** Turn-end and idle fallback paths run official `toolResultPruner.pruneSession` first when available and remeasure; below-threshold pressure stops before summarization. The turn-end and `compress_context` paths choose a turn-boundary window that preserves the last two user turns by default; range validation, tool call/result pairing, system prompt/tool exclusion, shrinking/non-empty summary checks, locking, and persistence remain owned by the official compaction backend.
- **Protection, recovery, and backoff.** Verbatim constraints from real user messages are re-injected through a separate system prompt section (can be disabled); `search_session_history` searches the complete durable log (including compacted-away messages, tool calls/results, and summaries); `write_handoff_note` / `read_handoff_notes` persist and re-inject handoff notes; `new_context` creates a fresh same-workspace session through official `sessionController.create` and copies the notes (returns the new session id to open). When a turn-path or `compress_context` official summary transaction fails, a DSH-valid `user/message` replacement hard-truncates only the oldest preserved-window groups while leaving history searchable. Idle fallback requires ≥2% growth (minimum 1024 tokens), backs off exponentially from 1 minute to 15 minutes on failures, and skips busy/cancelled attempts. Automatic triggers pause when the official backend sets `auto: false`.

### Prompt optimization

- A standalone circular ✨ icon button sits before the send button (the `conversation.input.activity` slot right of the model selector), kept separate from the native send/stop control; the official send/stop button's size, radius, gap, and click logic are never modified. In the normal state the button reuses the native primary button tokens exactly: `--dsw-alias-button-info-fill` for blue, `--dsw-alias-button-info-hover` on hover, and `--dsw-alias-label-on-color` for the white icon, with the same 32 px circle, radius, native toolbar gap, and alignment, with no custom gradient or outline. Only while optimizing, the button shows a 2 px translucent white border that slowly breathes brighter and dimmer on a 1.8-second ease-in-out loop; after completion, failure, or revert it returns to the normal borderless state, and the breathing animation is disabled under `prefers-reduced-motion`. Clicking it reads the current draft and asks the current session's selected model for an improved version without sending a message or replacing another composer's draft.
- The authenticated same-origin route `/api/dsh-damping/prompt/optimize` validates `sessionId` and the prompt (12,000-character limit), reads provider/model/effort from the active Agent, and calls official `ctx.llm.stream` (purpose `damping-prompt-optimize`, 45-second timeout). It returns at most 12,000 characters and never persists bodies, writes session logs, or records prompts/model output. On the Client, the current draft's `attachmentIds` are resolved through official `conversation.resolveDraftAttachments` / `serializeDraftAttachments`; only images (PNG/JPEG/WebP/GIF, at most 8, total base64 ≤ 24 MiB) are sent with the draft. The Host validates and references them through official `ctx.attachments.admitPromptContent` and sends multimodal content to the current model. The system instruction forbids describing the attachment itself, filenames, dimensions, resolution, or screenshot quality; it requires combining the user's goal with the relevant icon/UI elements in the image (shape, details, color, hierarchy, spacing, state, target effect) and turning them into professional, natural, conversational instructions that an AI can execute directly. Images are stored by DSH's official attachment service while prompt text and generated output remain unpersisted.
- The result replaces the draft with a typewriter reveal (instant under `prefers-reduced-motion`); a revert button restores the original draft, while the existing send button confirms sending. Manual edits made while optimization is pending are never overwritten; failures keep the original draft and show localized feedback. Empty drafts, locked composers, and submitting composers cannot trigger optimization.

### Folding, history, and replay

- The Host reads session logs with one event-shape-driven fold and registers three `sessionProjections` units: `dampingContextTimeline`, `dampingContextHeaders`, and `dampingContextActivity`.
- Compaction, pruning and replacement events archive removed context nodes and keep each request's historical composition. Complete historical requests, events, surface nodes, archives, file operations, commands and spans are backfilled on demand from durable logs through paged detail / history / delta / facts routes.
- The context data plane stays read-only and none of its HTTP routes write logs; the automatic-compaction enhancement delegates only through the Host's official compaction service. After the first successful load the selected session stays pinned, so the 8-second background refresh never jumps to another session. Switching sessions or refresh failures keep the previous data with the displayed scope labelled and allow retry.
- All surfaces use DamPing's own plain CSS and local UI components (`src/components/ui-kit.tsx`); styles live in the single `src/styles/styles.ts`, and copy in the single `src/i18n/messages.ts`. There is no Tailwind and no runtime import of DSH UI primitives.

### Preferences

The **Plugins → dsh-damping → Configuration** card provides these preferences, persisted through DSH Config / `configForms` and applied immediately:

- **Entry:** context panel placement (all / tabs only / sidebar only / hide), context insights visibility, Team tab visibility, session panel 星澜 card visibility.
- **View:** default overview range, timeline granularity (step / turn), display mode (total / delta), right-axis metric (duration / speed / cache hit rate / off), auto-overview steps (100 / 200 / 300 / off), context browser diff baseline (step / turn), tool-definition sorting, file-activity sorting, context-insight balance source.
- **Auto compaction:** turn-end precheck (on / off); idle fallback threshold (90% / 85% / 80% / off); buffer warning and structured summary switches; user-constraint channel switch.
- **Prompt:** system-prompt prefix and suffix, joined at the very start / end of every session's system prompt for all agents (subagents included); edits apply from the next turn.

## Install and reload

In DSH's **Plugins** page choose **Add plugin** and enter `dsh-damping` to install and enable it from npm; alternatively select this directory directly or let an agent install it through `plugin_manager`'s `install_bundle`. CLI: `dsh plugin --profile <profile> add dsh-damping`.

The plugin is linked into the current `desktop` profile from this checkout. After changing source, build and verify:

```sh
npm ci
npm run verify
```

Then run `plugin_manager`'s `set_plugin` with target `include:damping` and `enabled: true` so the running DSH recomposes and loads the new Client bundle. If it does not take effect immediately, restart as DSH suggests.

## Data, cost, and privacy

- **Local processing, official compaction.** Usage aggregation, context projections and history replay read session logs from the current DSH Host. Plugin-owned data lives only under `$DSH_HOME/data/dsh-damping/` (background media, session-hash-named handoff notes, caches). The automatic-compaction enhancement delegates only through DSH's public Host `ctx.compaction` / `ctx.toolResultPruner` services: the official backend owns tool-result pruning, compaction events and summary writes, locks, retention policy, and overflow recovery. DamPing adds no compaction write route and does not edit session logs directly. It never reads account balances, platform tokens or external billing APIs, and never uploads session content, prompts, tool arguments, tool results, full cwd paths or credentials.
- **Host route boundary.** Overview, requests, sessions and context expose four authenticated same-origin read-only routes: `/api/dsh-damping/overview`, `/requests`, `/sessions`, and `/context`. Background media is served through `/api/dsh-damping/background` and `/meta`, and the context data plane provides read-only routes under `/api/dsh-damping/context/*`. The authenticated same-origin POST `/api/dsh-damping/prompt/optimize` accepts only a session id and current draft, forwards them to that session's selected model, and returns the optimized text in memory without persisting it or writing session logs. All routes rely on DSH's live connection admission and source checks and add no auth logic of their own; automatic compaction adds no client HTTP trigger.
- **Estimated cost.** Cost is a **local estimate** computed from token usage, model names and request times in session logs; it never reads any DeepSeek bill. Estimates use the public pricing eras and Beijing peak windows in `src/core/pricing.ts` (09:00–12:00 and 14:00–18:00; peak/off-peak from 2026-08-17, new Flash rates and weekday peak hours from 2026-09-10, v4-pro billed at Flash rates from 2026-09-14, unrecognized models conservatively priced as Pro), with cache writes charged at the input-miss rate. Discounts, grants, official bills and quota always follow DeepSeek; every cost in the UI is labelled an estimate.
- **Context basis.** The window comes from recorded `request/context` events; used / remaining tokens and cache hit rate come from the latest `assistant/message` input. Composition percentages are **estimates** normalized from logged text lengths. The context treemap hides text labels on leaves under 6% of used tokens; details remain in tooltips and the category table.

## Development

Requires Node.js 24+. Dependencies are locked by `package.json` and `package-lock.json`:

```sh
npm ci
npm run verify
```

`npm run verify` runs:

- `npm run typecheck`: strict TypeScript checking for Host, Client, and tests.
- `npm test`: Node's test runner with `tsx` and `jsdom`; **257 tests** cover model directories and effort derivation, slider geometry, pointer and keyboard interaction, GSAP cleanup, ECharts rendering and theme colors, teamwork projections and confirmation, background formats and metadata, Host storage and same-origin routes, context folding / insights / surface registration, automatic compaction policy and the preferences card, prompt optimization UI and image-aware route behavior, and the real SlotCore contract.
- `npm run build`: `npm run clean`, then `tsc` compiles the Host and `esbuild` bundles the Client in DSH's `window.__ModuleLoader__.load` wrapper.
- `node --check dist/index.js` and `node --check dist/client.js` check final entry syntax.

Source is organized under `src/`: `components/` holds React UI (context and team views, browser, modals, and local UI components); `core/` holds shared contracts, pricing, pure client controls, and context folding / estimation logic; `hook/` holds shared hooks; `client/` holds the browser entry plus context stores and controllers; `i18n/messages.ts` holds the single merged Chinese/English dictionary; `styles/styles.ts` holds the single CSS string; `host/` holds Host aggregation, folding, persistence and authenticated routes; `index.ts` is the Host entry. Read [AGENTS.md](AGENTS.md) and [`.agents/rules`](.agents/rules) before changing code. Live verification is separate from the automated suite; afterward restore the background, model effort, teamwork and appearance settings, and confirm the official selector returns when the plugin is disabled.

Releases are automated by [`.github/workflows/release.yml`](.github/workflows/release.yml): bump `package.json`, complete both changelogs, and push to `main`. The workflow verifies, publishes to npm, packs the tarball, and creates the `v*` tag with bilingual GitHub Release notes. See [`.github/RELEASING.md`](.github/RELEASING.md) for the one-time npm first-publish and Trusted Publishing setup.

## Changelog

See [CHANGELOG.en.md](CHANGELOG.en.md) for the full version history; 简体中文: [CHANGELOG.md](CHANGELOG.md).

## License

Released under the [MIT License](LICENSE). Copyright © 2026 ParsonByte.

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
