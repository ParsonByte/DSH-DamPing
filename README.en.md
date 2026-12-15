<p align="center">
  <img src="icon.svg" alt="DamPing" width="88" height="88">
</p>

<h1 align="center">DamPing</h1>

<p align="center">
  <strong>Make every model choice feel effortless — and beautiful.</strong>
</p>

<p align="center">
  A blue-violet reasoning slider dusted with starlight, bringing models, thinking depth, and agent teamwork into one calm panel.<br>
  DamPing is a Codex-style model selector and reasoning-effort panel for DeepSeek Harness.
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg">
  <img alt="DSH 0.3.0-rc.2" src="https://img.shields.io/badge/DSH-0.3.0--rc.2-5b6ef5.svg">
  <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-339933.svg">
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-3178C6.svg">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB.svg">
  <img alt="GSAP 3.15" src="https://img.shields.io/badge/GSAP-3.15-88CE02.svg">
  <img alt="Runtime dependencies: none" src="https://img.shields.io/badge/runtime_deps-none-brightgreen.svg">
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.en.md"><strong>English</strong></a>
</p>

<p align="center">
  <a href="#what-is-damping">What it is</a> ·
  <a href="#highlights">Highlights</a> ·
  <a href="#install-and-reload">Install &amp; reload</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#development">Development</a> ·
  <a href="CHANGELOG.en.md">Changelog</a>
</p>

## What is DamPing

DamPing takes over the model seat in the DeepSeek Harness composer and folds models, thinking effort, and agent teamwork into one small panel built around a reasoning slider. Effort levels, names, models, and providers all come from DSH's directory snapshot—there is no local effort table and nothing is written for a capability the model did not publish.

DamPing shadows `conversation.input.model` at `priority: -1` without redeclaring its child slots, so extensions other plugins append to the official menu do not appear while it owns the seat; disabling or uninstalling restores the official selector and extensions automatically.

It targets DSH `0.3.0-rc.2`; the npm package name is `dsh-damping`, the English product name is **DamPing**, and the Simplified Chinese UI displays it as **星澜**.

## Highlights

- **A reasoning slider that feels alive.** A 20px track, 28px white knob, and 10px inset; click, drag, or use `←` / `→` / `↑` / `↓`, `Home`, and `End` to choose. Dragging previews live, releasing snaps and commits.
- **Blue-violet light and stardust.** The fill runs from a fixed blue to the current level's end color, with a blue-violet peak gradient layered on at the top level. Twenty-two deterministic particles drift leftward from behind the knob inside the filled layer only; their count and speed grow with effort, and they stay light `#eaf0ff`.
- **Motion orchestrated with GSAP.** Slider position, press scale, stardust, peak fade, trigger chevron, popover open/close, direction-aware pane entrances, and the teamwork disable dialog entrance are all driven by GSAP core. `prefers-reduced-motion` jumps straight to the end state and hides the stardust. While loading, the chevron stays put and a fine ring lights around it.
- **Model list and search.** Models are grouped by provider with badges and a checked current row. With more than four models, a search field with a magnifier appears, supporting arrow keys, `Home` / `End`, and `Enter`, alongside loading, empty, retryable failure, and disabled states.
- **Agent teamwork.** The round teamwork icon in the top-right of the effort panel reads the `agentTeam` session projection and saves through `remote.agentTeams.setEnabled`: when off, one click turns it on; when on, another click opens a risky-action dialog matching DSH's official risk confirmation. The warning icon, copy, required acknowledgement checkbox, and primary action are recreated with local markup and official theme tokens; turning teamwork off stays unavailable until "I understand these risks and want to continue" is checked. The dialog supports `Escape`, mask click, and cancel, traps and restores focus, locks while saving, and keeps failures inline. The button changes state only after the projection updates. While enabled, a standalone "Teamwork" status label with a subtle breathing icon appears in the left composer tool row.
- **Native material and accessibility.** The panel uses DSH's menu material, label tokens, and CSS anchor positioning. `role="slider"`, `aria-valuetext`, `aria-disabled`, `aria-busy`, a visible focus ring, stepwise `Escape` handling, and focus restoration are covered; UI copy follows DSH between Simplified Chinese and English.
- **Complete, restrained feedback.** The reset button restores the model default; rapid edits settle on the last selection; directory failures, provider failures, empty catalogs, empty search results, and models without reasoning metadata each get their own message and retry path.

## Install and reload

In DSH open **Plugins** → **Add plugin**, enter the package name `dsh-damping`, and install it from npm. You can also pick this directory directly or ask an Agent to install it through `plugin_manager`'s `install_bundle`. Once installed, DamPing appears under **Installed plugins** on the **Plugins** page. From the CLI: `dsh plugin --profile <profile> add dsh-damping`.

This plugin is linked into the current `desktop` profile from this checkout. After changing source, rebuild first:

```sh
npm ci
npm run verify
```

Then ask an Agent to call `plugin_manager`'s `set_plugin` with target `include:damping` and `enabled: true`, which recomposes the running DSH and loads the fresh Client bundle. If the UI does not update immediately, follow DSH's prompt to restart.

## Usage

1. Click the model selector at the bottom of the composer (current model name, reasoning effort, and chevron) to open the reasoning panel.
2. Drag or click the slider, or use the arrow keys, `Home`, and `End`, to choose a reasoning effort; each change is committed to the current session and applies to the next request.
3. Click the effort title / model name at the top to open the model list; choosing a model returns to the reasoning panel.
4. Click the reset button on the left to restore the current model's default effort.
5. Click the teamwork icon at the top right to enable agent teamwork directly. Click it again while it is on to open the disable confirmation, then check "I understand these risks and want to continue" and click **Disable**, or cancel / press `Escape` / click the mask to keep teamwork on.
6. Press `Escape`: in the model list it returns to the reasoning panel; in the disable confirmation it closes only the dialog; in the reasoning panel it closes and returns to the trigger. Clicking outside also closes it.

## Development

Requires Node.js 24+. Dependencies are locked by `package.json` and `package-lock.json`. Run the full check before handing off:

```sh
npm ci
npm run verify
```

`npm run verify` runs, in order:

- `npm run typecheck`: strict TypeScript checking for the Host, Client, and tests.
- `npm test`: Node's test runner with `tsx` and `jsdom`, covering effort derivation, slider geometry and contrast, pointer and keyboard interaction, menu presence lifecycle, GSAP timeScale and cleanup, reduced motion, chevron mount stability, and the real SlotCore contract.
- `npm run build`: `tsc` compiles the Host entry, then `esbuild` bundles the Client with the DSH `window.__ModuleLoader__.load` wrapper.
- `node --check dist/index.js` and `node --check dist/client.js` verify the final Host and Client entry syntax.

The source lives in `src/client/`: `core/` holds `model-control.ts` with the pure effort, palette, and geometry functions and `types.ts` with the DSH boundary contracts; `components/` contains `selector.tsx` for the trigger and panel plus `reasoning-slider.tsx` for the slider and GSAP stardust; `hooks/`, `i18n/`, and `styles/` hold the motion hook, bilingual copy, and stylesheet. Read [AGENTS.md](AGENTS.md) and [`.agents/rules`](.agents/rules) before changing code. Live verification is separate from the automated suite; restore model effort, teamwork, and appearance settings afterward, and confirm the official selector returns when the plugin is disabled.

Releases are automated by [`.github/workflows/release.yml`](.github/workflows/release.yml): bump `package.json`, add the matching sections to both changelogs, and push to `main`; the workflow verifies, publishes to npm, packs the tarball, and creates the `v*` tag with bilingual GitHub Release notes. See [`.github/RELEASING.md`](.github/RELEASING.md) for the one-time npm first-publish and Trusted Publishing setup.

## Changelog

See [CHANGELOG.en.md](CHANGELOG.en.md) for the full version history; 简体中文: [CHANGELOG.md](CHANGELOG.md).

## License

Released under the [MIT License](LICENSE). Copyright © 2026 ParsonByte.

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
