# Code Style Rules

These rules apply to all source code in the repository, whatever the language or framework.

## Structure

- Organize code by feature. Do not create catch-all `util`, `common`, or `misc` modules; share
  code only after a second concrete use and give it a narrowly named home.
- Keep the Host half (`src/index.ts`, `src/host/`, and shared contracts/pricing in `src/core/`)
  and the browser half (`src/client/index.ts`, `src/components/`, client controls/charts in
  `src/core/`, `src/hook/`, `src/i18n/`, and `src/styles/`) separate. Host code must not import
  browser-only modules from `src/components/` or `src/client/`; Client code must not assume
  Node APIs.
- Keep pure model, label, palette, and slider math in `src/core/model-control.ts` so it
  can be tested without React. Components stay focused on rendering and event wiring.
- Keep DSH boundary shapes in `src/core/types.ts`; do not let component props become the
  de facto protocol definition.
- Keep mutable state out of module-level singletons. Static palettes, dictionary constants, and
  CSS strings are immutable values and are fine.
- Do not create empty modules, packages, or directories, or abstractions for hypothetical
  callers.

## Naming

- Use intention-revealing names. Prefer a rename over a comment that explains a poor name.
- Use English for identifiers, comments, and commit messages.
- Use kebab-case for TypeScript source, style, and test filenames. Keep framework-reserved
  filenames such as `package.json`, `tsconfig.json`, and `tsconfig.*.json` unchanged.
- Name files, types, and functions after what they represent or do, not after the layer that
  contains them. Do not prefix type or file names with the product name. CSS class names and
  custom properties use the `damping-` prefix to keep the global stylesheet collision-free.

## Code

- Prefer immutability. Build types that make illegal states unrepresentable, and model mutually
  exclusive UI states as a discriminated union rather than booleans that can disagree.
- Keep functions small and focused on one level of abstraction.
- Prefer explicit code over clever code.
- Do not return `null` for a collection or array; return an empty value. Use an optional or result
  type only when absence is a real outcome.
- Never mutate a DSH store snapshot or an object received through props. Derive new values.
- Do not leave dead code, unused parameters, unused imports, or commented-out code. Delete it;
  version control keeps the history.
- Catch the narrowest error type possible; never swallow errors or discard their causes. A load
  call whose failure is already published on the directory store may be left to that surface.
- Use the project's logging facility where logging is needed; never print to standard output or
  standard error in shipped code. Follow `.agents/rules/comment.md` before adding any comment.

## React and TypeScript

- Use function components and hooks at the top level only. Do not add a state manager or data
  fetching library.
- TypeScript runs with `strict`, `noUncheckedIndexedAccess` where practical, `verbatimModuleSyntax`,
  and no implicit `any`. Do not use type assertions to silence an error at a boundary; validate
  or narrow the value.
- A component may read or write DOM only through its own refs and its own rendered subtree.
  Keydown, outside-click, resize, and pointer listeners registered on `document`/`window` must
  be removed in the same effect cleanup.
- Use `useId()` for ARIA relationships and `useSyncExternalStore` for DSH snapshot stores.
- Derive displayed values from props and the store during render; do not mirror them into state
  unless they are temporary UI state such as a drag preview or search query.

## Formatting

- Match the surrounding source style: two-space indentation, single quotes, no semicolons, and
  trailing commas in multiline literals. Use plain CSS selectors scoped under `damping-` class
  names, not inline color literals in components.
- There is no linter or formatter committed. Do not add one without an explicit decision recorded
  in `AGENTS.md`; TypeScript strict checking is the static gate.
- Do not reformat or rename unrelated code.

## Dependencies

- Add a dependency only for a concrete, present need. Do not add a second library for a capability
  the standard library or an existing dependency already provides.
- Follow `.agents/rules/dependencies.md`; state why a new dependency is required in the change
  description.
