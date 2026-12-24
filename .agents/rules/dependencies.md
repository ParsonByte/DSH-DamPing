# Dependency and Library Rules

These rules apply whenever a dependency, build tool, or test library is added, replaced, or
removed.

## Selection

- Use one library per concern. Do not add a second HTTP client, state manager, styling system,
  date library, test runner, or bundler alongside an approved one.
- Before adding a dependency, confirm the platform and existing dependencies do not already
  provide the capability, and state why they are insufficient.
- Prefer the standard library over a dependency for thin capabilities. Reuse the DSH baseline
  shared atoms before writing local components; do not add a second component library.
- Runtime imports from DSH Client packages are limited to the host module table's baseline:
  React and `@deepseek-ai/dsh-client-ui-primitives` (resolved by the client shell and kept
  external by esbuild; never list it in `dsh.client.external`). Pinned exact
  `0.4.0-alpha.1`, with `@deepseek-ai/dsh-client-store` available as its type dependency. This
  is a deliberate, documented exception to the general dsh-doc plugin guidance against
  requiring ui-primitives, made to reuse native controls instead of maintaining copies. Do not
  runtime-import another feature Client package.
- Test-only dependencies follow the same approval rule.

## Approved Set

The complete approved set lives in `package.json` and is locked by `package-lock.json`:

- Type checking: `typescript`; Cordis and Node type declarations for the Host entry.
- Client build: `esbuild` only, invoked by `scripts/build-client.mjs` to produce the DSH module
  loader bundle. TypeScript alone cannot emit the required single-file CommonJS factory wrapper.
- Tests: Node's built-in `node:test` runner executed through `tsx`, `jsdom` (with `@types/jsdom`)
  for the DOM, `react`/`react-dom` (with their type packages) at the same major as the host, and
  the matching `@deepseek-ai/dsh-client-ui-slots` package for the real SlotCore contract test.
  These are development-only; React is never bundled into `dist/client.js`.
- Shared browser UI baseline: `@deepseek-ai/dsh-client-ui-primitives` (`0.4.0-alpha.1`) and its
  type-only `@deepseek-ai/dsh-client-store` dependency are pinned devDependencies used for
  types/tests. The native browser shell supplies the runtime module; esbuild must leave the bare
  package name external and `dsh.client.external` must not repeat this implicit baseline.
- Animation: `gsap` core only, installed as a devDependency and bundled into `dist/client.js` by
  esbuild for slider/fill/knob position, stardust, chevron, and popover/pane motion. Do not import
  GSAP plugins or expose GSAP through the DSH host module table.
- Charts: `echarts` (Apache ECharts 6) as a devDependency bundled into the client by esbuild.
  Import only the needed chart types, components, and renderer from the tree-shakable
  `echarts/core` entry; do not add a second charting library or chart wrapper package. Charts
  use ECharts' own transitions/tooltips; GSAP remains for non-chart orchestrated motion.
- Runtime dependencies: `zod` (`^4.6.7`) only for the DSH session projection unit state/view
  schemas registered with `sessionProjections`; `@deepseek-ai/schemastery` (`^3.20.2-alpha.3`) only for
  the exported Host plugin `Config` schema consumed by DSH config forms. Do not add other
  runtime dependencies without changing this rule and `AGENTS.md`.
- Dev/type/peer: `@deepseek-ai/dsh-session` and `@deepseek-ai/dsh-session-projection`
  (`0.4.0-alpha.1`) provide types for the Host fold and projection units; the session
  package is also a peerDependency for runtime version detection. `diff` (`^9.0.0`) is bundled
  into the Client for prompt/system-prompt diffs (never imported by the Host build or required
  at runtime); `react-dom` is externalized and supplied by DSH's host module table.

## Versions

- Declare every version in `package.json`; `package-lock.json` is the only lockfile and the only
  dependency-management location. Do not add another package manager.
- Keep DSH-facing packages at the running DSH version (`0.4.0-alpha.1`) so contract tests exercise
  the same slot implementation the desktop profile loads.

## Governance

- Do not add a library outside the approved set without an explicit rule change recorded in this
  file and in `AGENTS.md`.
- State the concrete need for a new dependency in the change description. Remove a dependency in
  the same change that makes it unnecessary.
