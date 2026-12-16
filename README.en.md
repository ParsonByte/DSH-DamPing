<p align="center">
  <img src="icon.svg" alt="DamPing icon: two stacked blue-violet rounded panes with a wave line" width="88" height="88">
</p>

<h1 align="center">DamPing · 星澜</h1>

<p align="center">
  <strong>Make DSH work better — and feel more like yours.</strong>
</p>

<p align="center">
  DamPing is a UI and interaction upgrade for DeepSeek Harness.<br>
  It brings model selection, a Codex-style reasoning slider, agent teamwork, and persistent static or dynamic custom backgrounds into one focused, polished experience.
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg">
  <img alt="DSH 0.3.0-rc.2" src="https://img.shields.io/badge/DSH-0.3.0--rc.2-5b6ef5.svg">
  <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-339933.svg">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7.0-3178C6.svg">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB.svg">
  <img alt="GSAP 3.15" src="https://img.shields.io/badge/GSAP-3.15-88CE02.svg">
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

It works across two high-traffic surfaces in DSH:

- **The model seat in the composer.** A Codex-style panel replaces the ordinary model menu and gathers model switching, reasoning effort, and agent teamwork in one place. Effort levels, names, models, and providers all come from DSH's directory snapshot—there is no local effort table and nothing is written for a capability the model did not publish.
- **Custom backgrounds in Settings.** A **Background** row in **Settings → General Settings → General** turns static images and dynamic media into a persistent DSH background, stored by the current Host and served over an authenticated same-origin endpoint.

Every extension stays on DSH's public contracts: theming uses host tokens, model capabilities come from the directory snapshot, and background assets live in their own data directory. DamPing shadows `conversation.input.model` at `priority: -1` without redeclaring its child slots, so extensions other plugins append to the official menu do not appear while DamPing owns the seat; disabling or uninstalling restores the official selector and extensions automatically.

It targets DSH `0.3.0-rc.2`; the npm package name is `dsh-damping`, the English product name is **DamPing**, and the Simplified Chinese UI displays it as **星澜**.

The icon stacks two blue-violet rounded panes to express 层澜 ("layered waves"): the pale back pane reads as a replaceable custom background, while the stronger front pane carries a white flowing wave and an interface stroke, like a carefully arranged DSH panel. It keeps the original blue-violet palette while expanding DamPing from a single reasoning slider into a multi-layer upgrade for the DSH interface.

## Core capabilities

| Area | Where | What you can do |
| --- | --- | --- |
| Models and reasoning | Composer → model panel | Switch and search models, adjust reasoning effort by drag or keyboard, and reset to the model default. |
| Agent teamwork | Model panel top-right / composer left | Turn teamwork on in one click, disable it behind a risk acknowledgement, and see its active status in the composer. |
| Custom background | Settings → General Settings → General → Background | Choose, preview, apply, replace, and remove a persistent static or dynamic background. |
| Native feel and accessibility | Across all of the above | Follow DSH light/dark themes, use the keyboard, keep focus predictable, and respect reduced motion. |

### Models and reasoning control

- A reasoning slider that feels alive: a 20px track, 28px white knob, and 10px inset. Click, drag, or use `←` / `→` / `↑` / `↓`, `Home`, and `End`; dragging previews live, releasing snaps and commits.
- The fill gradient moves from a blue-cyan start through the current effort level, with a blue-violet peak layered on at the top level. Twenty-two deterministic stardust particles travel inside the filled layer behind the knob; their density and speed grow with effort.
- Models are grouped by provider with names, badges, and a checked current row. More than four models reveals a search field that supports arrow keys, `Home` / `End`, and `Enter`.
- Loading, empty catalogs, partial provider failures, directory failures, empty search results, and missing reasoning metadata each have their own state, explanation, and retry path. The reset button restores the current model's default effort.

### Agent teamwork

- The round teamwork button at the top-right of the model panel reads the standard `agentTeam` session projection and saves through `remote.agentTeams.setEnabled`. When teamwork is off, one click enables it; when it is on, another click opens the disable confirmation.
- The disable confirmation mirrors DSH's official risk confirmation with local markup and official theme tokens: warning icon, explanation, required acknowledgement checkbox, and primary action. It cannot be confirmed before "I understand these risks and want to continue" is checked.
- The dialog supports `Escape`, mask click, and cancel, traps and restores focus, locks while saving, and keeps failures inline. The button changes state only after the projection updates. While enabled, a standalone "Teamwork" status label with a subtly breathing icon appears in the left composer tool row.

### Custom DSH background

- Supports static `PNG / JPEG / WebP / AVIF / BMP / SVG / ICO` and dynamic `GIF / APNG / animated WebP / MP4 / WebM`. Formats come from actual file bytes rather than file extensions, and the limit is 25 MB per file.
- Ultra-wide and low-resolution media scale to cover and center-crop the window; dynamic media loops. Under `prefers-reduced-motion`, dynamic backgrounds pause and the default DSH surface returns.
- The picker accepts a dropped or selected local file and waits for a decoded preview before **Apply background** unlocks. You can replace the background or confirm before removing it. Pending saves can be cancelled and time out after 60 seconds; preview and save failures stay inline and never silently overwrite the current background.
- The current DSH Host stores the active asset under `$DSH_HOME/data/dsh-damping/background` and serves it over an authenticated same-origin route. It survives page reloads and restarts and is shared by browsers connected to that Host. Media travels only between the local Host and the current page and is never uploaded remotely.
- While a background is active, the interface reveals it through DSH theme token overrides. Scrim and label tokens are contrast-tested against pure-black/pure-white extremes so text stays readable in both themes.

### Native feel and accessibility

- Panels use DSH menu material, label tokens, and CSS anchor positioning; copy follows DSH between Simplified Chinese and English.
- The slider uses `role="slider"`, `aria-valuetext`, `aria-disabled`, `aria-busy`, and a visible focus ring. `Escape` backs out one layer at a time, and dialogs and panels return focus to their trigger.
- Orchestrated motion runs on GSAP core: slider and fill position, press feedback, stardust, peak fade, trigger chevron, panel transitions, teamwork confirmation, and background picker entrance. Under `prefers-reduced-motion`, motion jumps to its end state.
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

## Development

Requires Node.js 24+. Dependencies are locked by `package.json` and `package-lock.json`. Run the full check before handing off:

```sh
npm ci
npm run verify
```

`npm run verify` runs, in order:

- `npm run typecheck`: strict TypeScript checking for the Host, Client, and tests.
- `npm test`: Node's test runner with `tsx` and `jsdom`, covering model directories and effort derivation, slider geometry, pointer and keyboard interaction, GSAP cleanup, teamwork projections and confirmation, background formats and metadata, Host storage and same-origin routes, background settings and theme token contrast, and the real SlotCore contract.
- `npm run build`: `tsc` compiles the Host entry, then `esbuild` bundles the Client with the DSH `window.__ModuleLoader__.load` wrapper.
- `node --check dist/index.js` and `node --check dist/client.js` verify the final Host and Client entry syntax.

Client source lives in `src/client/`: `core/` holds `background-control.ts`, `model-control.ts`, and DSH boundary contracts in `types.ts`; `components/` contains `background.tsx` for the layer and settings dialog, `selector.tsx` for the model trigger and panel, and `reasoning-slider.tsx` for the slider and GSAP stardust; `hooks/`, `i18n/`, and `styles/` hold the motion hook, bilingual copy, and stylesheet. Host asset storage and authenticated routes live in `src/host/`, while shared format detection and metadata contracts live in `src/core/background.ts`. Read [AGENTS.md](AGENTS.md) and [`.agents/rules`](.agents/rules) before changing code. Live verification is separate from the automated suite; restore the background, model effort, teamwork, and appearance settings afterward, and confirm the official selector returns when the plugin is disabled.

Releases are automated by [`.github/workflows/release.yml`](.github/workflows/release.yml): bump `package.json`, add the matching sections to both changelogs, and push to `main`; the workflow verifies, publishes to npm, packs the tarball, and creates the `v*` tag with bilingual GitHub Release notes. See [`.github/RELEASING.md`](.github/RELEASING.md) for the one-time npm first-publish and Trusted Publishing setup.

## Changelog

See [CHANGELOG.en.md](CHANGELOG.en.md) for the full version history; 简体中文: [CHANGELOG.md](CHANGELOG.md).

## License

Released under the [MIT License](LICENSE). Copyright © 2026 ParsonByte.

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
