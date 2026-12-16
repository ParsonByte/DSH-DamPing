# Changelog

Notable changes to DamPing are documented here. 简体中文: [CHANGELOG.md](CHANGELOG.md).

## [Unreleased]

### New Features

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
