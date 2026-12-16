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
  General Settings gains a persistent static/dynamic custom background row.
- The plugin targets DSH `0.3.0-rc.2` (`engines.dsh: ^0.3.0-rc.2`). It is installed into the
  `desktop` profile from this checkout.
- The package is a Host bundle row plus a Client module. The Host half serves the single custom
  background through DSH's authenticated web-server carrier; product UI remains in the Client.
- DamPing has one narrow HTTP surface for that background and no database, telemetry, or
  analytics. It never adds authentication or authorization logic: the Host routes use
  `webServer.register` with the default `required` admission and rely on DSH's live Peer and
  source checks. Do not broaden these surfaces ahead of a concrete need. When one is introduced,
  record its design in this file and add the matching security rule first.
- Do not rebuild the earlier skeleton or any older implementation from memory. The current
  files are the source of truth.

## Current State

- `src/index.ts` registers the optional Host background routes when `webServer` is present.
  `src/client/` is the browser-side implementation: it shadows `conversation.input.model` at
  `priority: -1` and uses the public `ctx.modelDirectories`, `ctx.sessions`, `ctx.locale`,
  `ctx.theme`, and `ctx.slots` client services.
- The Client bundle is built from TypeScript with esbuild and wrapped in the
  `window.__ModuleLoader__.load({ id, factory })` contract. React is required from the host
  module table at runtime and is never bundled.
- DamPing deliberately does not redeclare the official seat's child slots
  (`conversation.input.model.label`, `.options`, `.pane`). Shadowing keeps the official
  registration on the ledger, but child-slot contributions are not rendered while DamPing owns
  the seat. This known limitation is documented in `README.md` and must be revisited if DSH
  adds a supported way to inherit those declarations.
- Model data comes from the shared per-session ModelDirectory. DamPing does not call Remote
  RPC directly, does not write Session logs, and does not keep durable selection state of its
  own. A drag preview is temporary client state only.
- Effort levels and names come from the directory's `reasoning.efforts`; there is no local
  effort table. The DeepSeek `off`-hiding filter mirrors the official model menu. Do not invent
  an `ultra` (or any other) level: if a model publishes it, the generic level logic shows it.
- The plugin is linked into `desktop` from this checkout. Rebuilding local files does not update
  a published copy; use the recompose and live-verification steps below.
- The agent teamwork control is DamPing's own implementation. The icon button at the trailing
  edge of the effort header consumes the standard `useProjection('agentTeam')`, `useSession`,
  and `useSessions` props, and calls `remote.agentTeams.setEnabled(sessionId, enabled)` through
  the optional `ctx.inject(['remote', 'remote.agentTeams'], ...)` capability. The button is
  hidden for subagent sessions and when the projection is absent. Clicking it while teamwork is
  off enables it directly; clicking it while on opens the disable confirmation before the save
  call. The dialog mirrors DSH's official warning RiskConfirmation with local markup and theme
  tokens (no runtime DSH UI imports), requires its acknowledgement checkbox, traps and restores
  focus, and keeps save failures inside the dialog. The plain-text status label for an enabled
  team is registered in the session-scoped `conversation.input.left` list slot with id
  `damping-team`, not inside the model trigger, and stays hidden for subagents or when the
  projection is absent.
- The custom background lives in Settings → General Settings → general preferences
  (`settings.general.item`, id `damping-background`, order 12). Static and dynamic media are
  detected from bytes. The single active asset and its metadata are stored on the Host under
  `$DSH_HOME/data/dsh-damping/background` as content-addressed files plus `meta.json`; files are
  written atomically and served only by the authenticated same-origin routes
  `/api/dsh-damping/background` and `/api/dsh-damping/background/meta`. This keeps the asset
  across Desktop's random loopback port changes and across browsers connected to the same Host.
- The background layer is rendered through `useDocumentPortal` into its own fixed, z-index -1
  subtree at the document body. It never reads or edits another plugin's DOM. The main DSH
  canvas is made translucent only through `ctx.theme.overrideTokens`; the override layer is
  installed only while an effective background is visible and is removed with the layer.
  Static and dynamic media use `object-fit: cover` with center positioning. Dynamic media is
  hidden and the override is removed under `prefers-reduced-motion: reduce`.

## Stack

- Node.js 24+; the verified build environment is Node 26.15.0 with npm 11.21.3. DSH Desktop
  runs its own Node 24 process inside Electron.
- TypeScript 7.0.x with strict checking; React 19.3.1 is host-provided at runtime and installed
  only for types and tests; esbuild builds the browser bundle; tests use Node's test runner
  with `tsx` and `jsdom`.
- GSAP 3.15.x core is the single animation runtime. It is a devDependency bundled into the
  Client by esbuild; import only `gsap`, never GSAP plugins or host modules.
- npm only. `package.json` and `package-lock.json` are the single dependency-management
  location; do not add another lockfile or a second package manager.
- Runtime npm dependencies stay empty. Type-only and development packages follow
  `.agents/rules/dependencies.md`.

## Layout

Client modules are grouped by responsibility under `src/client/`: `core/` holds pure logic and
DSH contracts, `components/` holds React UI, `hooks/` holds shared hooks, `i18n/` holds copy,
and `styles/` holds the stylesheet string.

| Path | Role |
| --- | --- |
| `src/index.ts` | Host entry; registers optional authenticated background routes |
| `src/core/background.ts` | Shared background metadata, format detection, limits, and route constants |
| `src/host/background-store.ts` | Host-side content-addressed asset storage under the DSH home data directory |
| `src/host/background-http.ts` | Authenticated background upload, metadata, removal, and asset responses |
| `src/client/index.ts` | Client plugin registration and locale dictionary setup |
| `src/client/core/background-control.ts` | Background selection store, validation, persistence calls, and theme override map |
| `src/client/core/model-control.ts` | Pure model/effort derivation, labels, palettes, slider math |
| `src/client/core/types.ts` | Narrow runtime contracts for DSH Client services and directory state |
| `src/client/components/background.tsx` | Background layer, Settings row, picker dialog, and previews |
| `src/client/components/selector.tsx` | Composer trigger and popover state machine |
| `src/client/components/reasoning-slider.tsx` | Codex-style slider with pointer and keyboard input |
| `src/client/components/model-list.tsx` | Provider-grouped model list and search |
| `src/client/components/agent-team.tsx` | Agent teamwork header icon, official-style disable confirmation dialog, and composer-left status |
| `src/client/components/icons.tsx` | Self-drawn inline SVG icons |
| `src/client/hooks/use-reduced-motion.ts` | Shared `useReducedMotion` media-query hook for GSAP effects |
| `src/client/i18n/messages.ts` | Client-side zh/en copy |
| `src/client/styles/styles.ts` | Scoped stylesheet string |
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
- Never import DSH Client packages at runtime (including UI primitives). Require only React
  from the module table and write local markup, icons, and CSS. Do not read another plugin's
  DOM, classes, or stylesheets; keep DOM work inside your own React subtree and refs.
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
  entrance. Hover/focus/checked color transitions and loading spinners may stay in CSS. Do not
  add another animation runtime or GSAP plugins. Run GSAP work from component refs/effects and
  kill or revert it on cleanup; honor `useReducedMotion()` in JS and the
  `prefers-reduced-motion` CSS rules so motion jumps to the end state and particles stay hidden.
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
