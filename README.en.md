<p align="center">
  <img src="icon.svg" alt="DamPing icon: two stacked blue-violet rounded panes with a wave line" width="88" height="88">
</p>

<h1 align="center">DamPing · 星澜</h1>

<p align="center">
  <strong>Make DSH work better — and feel more like yours.</strong>
</p>

<p align="center">
  DamPing is a UI and interaction upgrade for DeepSeek Harness.<br>
  It brings model selection, a Codex-style reasoning slider, agent teamwork, persistent static or dynamic custom backgrounds, and the ECharts-powered DamPing usage workbench into one focused, polished experience.
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg">
  <img alt="DSH 0.3.0-rc.2" src="https://img.shields.io/badge/DSH-0.3.0--rc.2-5b6ef5.svg">
  <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-339933.svg">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7.0-3178C6.svg">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB.svg">
  <img alt="GSAP 3.15" src="https://img.shields.io/badge/GSAP-3.15-88CE02.svg">
  <img alt="ECharts 6" src="https://img.shields.io/badge/ECharts-6-5470C6.svg">
  <img alt="Runtime dependencies: none" src="https://img.shields.io/badge/runtime_deps-none-brightgreen.svg">
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.en.md"><strong>English</strong></a>
</p>

<p align="center">
  <a href="#what-is-damping">What it is</a> ·
  <a href="#core-capabilities">Core capabilities</a> ·
  <a href="#install-and-reload">Install &amp; reload</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#development">Development</a> ·
  <a href="CHANGELOG.en.md">Changelog</a>
</p>

## What is DamPing

DamPing is more than a reasoning slider. It is a focused enhancement layer for the everyday DeepSeek Harness interface: making frequent controls quicker to reach while letting the workspace feel more like your own.

It works across several high-traffic surfaces in DSH:

- **The model seat in the composer.** A Codex-style panel replaces the ordinary model menu and gathers model switching, reasoning effort, and agent teamwork in one place. Effort levels, names, models, and providers all come from DSH's directory snapshot—there is no local effort table and nothing is written for a capability the model did not publish.
- **Custom backgrounds in Settings.** A **Background** row in **Settings → General Settings → General** turns static images and dynamic media into a persistent DSH background, stored by the current Host and served over an authenticated same-origin endpoint.
- **The DamPing menu in the sidebar.** A global **星澜** (DamPing) entry with a linear monochrome mark sits below **More**. Activating it opens a floating submenu in DSH's menu material with four icon-and-text entries—**Overview**, **Requests**, **Sessions**, and **Context**—that switch the corresponding section of the DamPing main panel.
- **The DamPing usage workbench.** The sidebar's **星澜** menu exposes Overview, Requests, Sessions, and Context: **Overview** shows token usage, cache hits, estimated cost, period deltas, trends, Token mix, and period insights; **Requests** lists request details, model speeds and cost, plus 53-week daily usage; **Sessions** analyzes projects, models, tool usage, time-of-day patterns, and session shapes, with session profiles in a dialog; **Context** shows the context window, cache, a live hierarchical composition treemap, and a timeline with switchable metrics. Everything comes from local session records, and cost is a local estimate.

Every extension stays on DSH's public contracts: theming uses host tokens, model capabilities come from the directory snapshot, background assets live in their own data directory, and usage statistics are aggregated read-only in the Host process. DamPing never accesses account balances, platform tokens, or external billing APIs, and never uploads session content. DamPing shadows `conversation.input.model` at `priority: -1` without redeclaring its child slots, so extensions other plugins append to the official menu do not appear while DamPing owns the seat; disabling or uninstalling restores the official selector and extensions automatically.

It targets DSH `0.3.0-rc.2`; the npm package name is `dsh-damping`, the English product name is **DamPing**, and the Simplified Chinese UI displays it as **星澜**.

The icon stacks two blue-violet rounded panes to express 层澜 ("layered waves"): the pale back pane reads as a replaceable custom background, while the stronger front pane carries a white flowing wave and an interface stroke, like a carefully arranged DSH panel. It keeps the original blue-violet palette while expanding DamPing from a single reasoning slider into a multi-layer upgrade for the DSH interface.

## Core capabilities

| Area | Where | What you can do |
| --- | --- | --- |
| Models and reasoning | Composer → model panel | Switch and search models, adjust reasoning effort by drag or keyboard, and reset to the model default. |
| Agent teamwork | Model panel top-right / composer left | Turn teamwork on in one click, disable it behind a risk acknowledgement, and see its active status in the composer. |
| Custom background | Settings → General Settings → General → Background | Choose, preview, apply, replace, and remove a persistent static or dynamic background. |
| DamPing menu | Global panel list → 星澜 | Open the floating submenu and switch between Overview, Requests, Sessions, and Context. |
| Overview | 星澜 → Overview | See tokens, cache, and estimated cost; compare with the previous period; switch Token / Cost / Calls trends; explore the Token mix donut, period insights, models used, and recent sessions. |
| Requests | 星澜 → Requests | Explore request / token / cost KPIs, a three-metric trend, model speeds and cost, the 53-week heatmap, and searchable request details. |
| Sessions | 星澜 → Sessions | Analyze session metrics, project and model distributions, tool usage and cost, the time-of-day heatmap, and session shapes; open a session profile dialog from any row. |
| Context | 星澜 → Context | Explore the context window, cache and estimated cost, a live hierarchical treemap, categorized items, and a Context / Output / Cache hit rate timeline. |
| Native feel and accessibility | Across all of the above | Follow DSH light/dark themes, use the keyboard, keep focus predictable, and respect reduced motion. |

### Models and reasoning control

- A reasoning slider that feels alive: a 20px track, 28px white knob, and 10px inset. Click, drag, or use `←` / `→` / `↑` / `↓`, `Home`, and `End`; dragging previews live, releasing snaps and commits.
- The fill gradient moves from a blue-cyan start through the current effort level, with a blue-violet peak layered on at the top level. Twenty-two deterministic stardust particles travel inside the filled layer behind the knob; their density and speed grow with effort.
- Models are grouped by provider with names, badges, and a checked current row. More than four models reveals a search field that supports arrow keys, `Home` / `End`, and `Enter`.
- Loading, empty catalogs, partial provider failures, directory failures, empty search results, and missing reasoning metadata each have their own state, explanation, and retry path. The reset button restores the current model's default effort.

### Agent teamwork

- The round teamwork button at the top-right of the model panel reads the standard `agentTeam` session projection and saves through `remote.agentTeams.setEnabled`. When teamwork is off, one click enables it; when it is on, another click opens the disable confirmation.
- The disable confirmation mirrors DSH's official risk confirmation with local markup and official theme tokens: warning icon, explanation, required acknowledgement checkbox, and primary action. It cannot be confirmed before "I understand these risks and want to continue" is checked.
- The dialog supports `Escape`, mask click, and cancel, traps and restores focus, locks while saving, and keeps failures inline. The button changes state only after the projection updates. While enabled, a standalone static "Teamwork" status label and icon appear in the left composer tool row.

### Custom DSH background

- Supports static `PNG / JPEG / WebP / AVIF / BMP / SVG / ICO` and dynamic `GIF / APNG / animated WebP / MP4 / WebM`. Formats come from actual file bytes rather than file extensions, and the limit is 25 MB per file.
- Ultra-wide and low-resolution media scale to cover and center-crop the window; dynamic media loops. Under `prefers-reduced-motion`, dynamic backgrounds pause and the default DSH surface returns.
- The picker accepts a dropped or selected local file and waits for a decoded preview before **Apply background** unlocks. You can replace the background or confirm before removing it. Pending saves can be cancelled and time out after 60 seconds; preview and save failures stay inline and never silently overwrite the current background.
- The current DSH Host stores the active asset under `$DSH_HOME/data/dsh-damping/background` and serves it over an authenticated same-origin route. It survives page reloads and restarts and is shared by browsers connected to that Host. Media travels only between the local Host and the current page and is never uploaded remotely.
- While a background is active, the interface reveals it through DSH theme token overrides. Scrim and label tokens are contrast-tested against pure-black/pure-white extremes so text stays readable in both themes.

### Native feel and accessibility

- Panels use DSH menu material, label tokens, and CSS anchor positioning; copy follows DSH between Simplified Chinese and English.
- The slider uses `role="slider"`, `aria-valuetext`, `aria-disabled`, `aria-busy`, and a visible focus ring. `Escape` backs out one layer at a time, and dialogs and panels return focus to their trigger.
- Non-chart orchestrated motion runs on GSAP core: slider and fill position, press feedback, stardust, peak fade, trigger chevron, panel transitions, teamwork confirmation, background picker, and data-dialog entrance. Charts are rendered by ECharts 6—trend bar charts, usage heatmaps, session distributions and shape, the Token mix donut, the context treemap, and the request timeline. They read DSH theme tokens, repaint when the theme changes, merge data updates smoothly, skip unchanged refreshes without replaying entrance animations, and disable transitions under `prefers-reduced-motion`; data tables remain available in accessible dialogs.
- While loading, the trigger chevron stays in place and a fine ring lights around it. Failed, interrupted, or closed operations never leave stale previews or a fabricated saved state.

## Install and reload

In DSH open **Plugins** → **Add plugin**, enter the package name `dsh-damping`, and install it from npm. You can also pick this directory directly or ask an Agent to install it through `plugin_manager`'s `install_bundle`. Once installed, DamPing appears under **Installed plugins** on the **Plugins** page. From the CLI: `dsh plugin --profile <profile> add dsh-damping`.

This plugin is linked into the current `desktop` profile from this checkout. After changing source, rebuild first:

```sh
npm ci
npm run verify
```

Then ask an Agent to call `plugin_manager`'s `set_plugin` with target `include:damping` and `enabled: true`, which recomposes the running DSH and loads the fresh Client bundle. If the UI does not update immediately, follow DSH's prompt to restart.

## Usage

### Models and reasoning

1. Click the model selector at the bottom of the composer (current model name, reasoning effort, and chevron) to open the model panel.
2. Drag or click the slider, or use the arrow keys, `Home`, and `End`, to choose a reasoning effort; each change is committed to the current session and applies to the next request.
3. Click the effort title / model name at the top to open the model list; choosing a model returns to the reasoning panel.
4. Click the reset button on the left to restore the current model's default effort.
5. Click the teamwork icon at the top right to enable agent teamwork directly. Click it again while it is on to open the disable confirmation, then check "I understand these risks and want to continue" and click **Disable**, or cancel / press `Escape` / click the mask to keep teamwork on.
6. Press `Escape`: in the model list it returns to the reasoning panel; in the disable confirmation it closes only the dialog; in the reasoning panel it closes and returns to the trigger. Clicking outside also closes it.

### Custom background

1. Open **Settings → General Settings → General** and find **Background** in the default preferences group.
2. Select **Choose background**, then drop a local file into the picker or select **Choose file** to use the system file dialog. The picker detects static or dynamic media and shows a decoded preview before applying.
3. Select **Apply background**. Use **Change background** to replace it, or select **Remove** and confirm to restore DSH's default background. While saving, select **Cancel** or press `Escape` to abort the upload.

Supported formats: static PNG / JPEG / WebP / AVIF / BMP / SVG / ICO and dynamic GIF / APNG / animated WebP / MP4 / WebM. The limit is 25 MB per file. The current DSH Host owns the background and shares it with browsers connected to that Host; media travels only between the local Host and the current page and is never uploaded remotely.

### DamPing menu

1. Select **星澜**, directly below **More** in the sidebar, to open the floating submenu.
2. Choose **Overview**, **Requests**, **Sessions**, or **Context** to open that section of the DamPing main panel; select **星澜** again to switch to another section.

### Overview

**Overview** summarizes token usage from local session history. The top cards show total tokens, input/output, cache reads and hit rate, sessions with recorded usage, call count, and **estimated cost**, with a previous-period delta where comparable. **Token usage trend** switches among Tokens, Cost, and Calls; the **Token mix** donut compares uncached input, cache read, cache write, and output; **Period insights** highlights the top model, top session, cache savings, and average cost per call. Models used (with estimated cost) and recent sessions follow; recent sessions show five rows by default with show-more pagination.

Switch between **Today**, **24 hours**, **7 days**, **30 days**, and **All**, or select **Refresh** to re-read the current session history; while the page is visible it also refreshes silently every 15 seconds. Range changes and failed refreshes keep the last snapshot instead of collapsing the page; silent refresh pauses while the pointer or focus rests in the content, and switching sections preserves the chosen range and filters. Trend bars are rendered with ECharts; hovering a bar shows its time period, tokens, call count, and estimated cost, and **View data by period** opens its table in a centered dialog without pushing the page. The data is aggregated on the local DSH Host through its authenticated same-origin route; nothing is uploaded, and provider accounts, balances, bills, or quota data are never read.

### Requests

**Requests** expands each model call into filterable details. Six cards summarize request count, tokens, cache hit rate, output speed, average duration, and estimated cost. **Request trend** switches between Tokens, Cost, and Requests; request details follow, with search, model filtering, and 40-row show-more batches; **Model speed** lists each model's output speed, first-token time, average duration, and estimated cost; **Usage heatmap** shows daily usage over the last 53 weeks, switches between Tokens and Requests, shows estimated daily cost in its tooltip, and opens its 371-day table in a centered dialog from **View data by date**. Chart and heatmap data tables include estimated cost when present.

Request details can be searched by session, model, or provider and filtered by model, and include a **Cost (est.)** column. Each expansion shows 40 rows, while the Host returns only the latest 200 requests in the selected range; totals and charts cover every request. At wide widths the log uses a fixed nine-column layout; below a 1020px container each row becomes a labelled card grid without horizontal scrolling. The page supports Today / 24 hours / 7 days / 30 days / All, manual refresh, background refresh every 15 seconds, and keeps the old snapshot when refresh fails. Duration, first-token latency, and speed are derived from `assistant/message` `step/start` and stream timestamps, and render as “—” when those timestamps are missing. Cost is a local estimate; DSH session records do not include official bills, failures, or retry status, so the page does not fabricate them.

### Sessions

**Sessions** summarizes usage per conversation. Six cards show the session count with median and p90 per-session tokens, total tokens, cache reads, active time, projects, and estimated cost. A **Projects & models** card switches between project and model token-share bars; **Tool usage** and **By time of day** share a tabbed analysis card. Tool usage counts `tool/call` names, calls, and sessions from session logs and adds a stacked summary; By time of day is a 7×24 heatmap of local-time weekday×hour calls whose **View data by hour** dialog shows all 24 columns (00–23). Switching tabs keeps both charts mounted.

**Session shape** shows the distribution of messages or tool calls per session as a bar chart; **Top session** lists the three sessions with the most tokens; **Recent sessions** can be searched by session, project, or model and expands in batches of 10. Clicking any top or recent session row opens a centered **Session profile** dialog with token/call/tool/cache/duration/cost stats, token breakdown, and model share bars; no card grows or breaks column alignment. Tool and hourly data tables also open in dialogs. The page supports five time ranges, manual refresh, and automatic refresh every 15 seconds. Projects, models, tools, and hourly activity are derived from local session events; skill-call and official billing fields do not exist in session logs and are never fabricated.

### Context

**Context** shows the selected session's context window. The Host reads the window size from the recorded `request/context` event and derives used context, remaining space, and prompt cache hit rate from the latest `assistant/message` input including cache. A session selector switches between sessions with a recorded context window; after the first successful load the selected session is pinned, so background refreshes never switch it, and selecting the displayed session also pins it.

**Composition** estimates the shares of system prompt, tool definitions, tool results, and conversation content from logged text lengths and normalizes them to the latest request's context total; the page labels this as estimated and only uses lengths—prompt text, tool arguments, and tool result bodies are never displayed. The map is an ECharts **hierarchical treemap** (disk-usage style): tool results expand by tool name and conversation content expands by turn, with category colors and saturation-shaded levels; free remaining space no longer dominates the map and is shown in the scope note and data table instead. Leaves under 6% of used tokens hide their labels, keeping detail in tooltips and the category table. **Contents** can be filtered by category and is sorted by estimated tokens. The window card also shows the session's estimated cost plus approximate cache-read and uncached tokens derived from the latest request's hit rate. **Requests in this session** shows the latest 200 requests on a timeline with time/value axes and a labelled latest point; it switches among Context, Output, and Cache hit rate, its summary follows the selected metric, and the tooltip shows estimated cost. Category and request data tables open in centered dialogs. A **Live** pill marks the page's 8-second forced refresh; tiles animate smoothly as new requests arrive, and background refresh pauses while the pointer or focus rests in the content. Sessions without a recorded context window are not offered in the selector.

Every data dialog shares the same accessible behavior: `role="dialog"`, `aria-modal="true"`, mask/close-button dismissal, `Escape` to close, a Tab focus trap, and focus restoration on close; content scrolls inside the dialog, so the page never shifts or breaks column alignment.

### Cost estimates and data scope

Cost is a **local estimate** computed only from token usage, model names, and request time in session logs; no account, balance, or billing API is accessed. Estimates use the public DeepSeek pricing eras and peak windows in `src/core/pricing.ts` (Beijing 09:00–12:00 and 14:00–18:00; peak/off-peak from 2026-08-17, new Flash rates and weekday-only peaks from 2026-09-10, v4-pro billed at Flash rates from 2026-09-14, unrecognized models conservatively priced as Pro). Cache writes are charged at the input-miss rate. Discounts, grants, official bills, and quota always follow DeepSeek; every cost in the UI is labeled as an estimate. This plugin remains local, read-only, and credential-free.

## Development

Requires Node.js 24+. Dependencies are locked by `package.json` and `package-lock.json`. Run the full check before handing off:

```sh
npm ci
npm run verify
```

`npm run verify` runs, in order:

- `npm run typecheck`: strict TypeScript checking for the Host, Client, and tests.
- `npm test`: Node's test runner with `tsx` and `jsdom`, covering model directories and effort derivation, slider geometry, pointer and keyboard interaction, GSAP cleanup, ECharts rendering and theme colors, teamwork projections and confirmation, background formats and metadata, Host storage and same-origin routes, background settings and theme token contrast, and the real SlotCore contract.
- `npm run build`: `tsc` compiles the Host entry, then `esbuild` bundles the Client with the DSH `window.__ModuleLoader__.load` wrapper.
- `node --check dist/index.js` and `node --check dist/client.js` verify the final Host and Client entry syntax.

Source is organized under `src/`: `components/` holds React UI (such as `background.tsx`, `selector.tsx`, `reasoning-slider.tsx`, and `echart.tsx`), `core/` combines shared contracts/pricing with pure client controls (such as `overview.ts`, `pricing.ts`, `background-control.ts`, `model-control.ts`, `echarts.ts`, `chart-theme.ts`, and `types.ts`), `hook/use-reduced-motion.ts` is the shared hook, `client/index.ts` is the browser entry, `i18n/messages.ts` holds bilingual copy, `styles/styles.ts` holds the stylesheet string, `host/` holds Host aggregation and authenticated routes, and `index.ts` is the Host entry. Read [AGENTS.md](AGENTS.md) and [`.agents/rules`](.agents/rules) before changing code. Live verification is separate from the automated suite; restore the background, model effort, teamwork, and appearance settings afterward, and confirm the official selector returns when the plugin is disabled.

Releases are automated by [`.github/workflows/release.yml`](.github/workflows/release.yml): bump `package.json`, add the matching sections to both changelogs, and push to `main`; the workflow verifies, publishes to npm, packs the tarball, and creates the `v*` tag with bilingual GitHub Release notes. See [`.github/RELEASING.md`](.github/RELEASING.md) for the one-time npm first-publish and Trusted Publishing setup.

## Changelog

See [CHANGELOG.en.md](CHANGELOG.en.md) for the full version history; 简体中文: [CHANGELOG.md](CHANGELOG.md).

## License

Released under the [MIT License](LICENSE). Copyright © 2026 ParsonByte.

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
