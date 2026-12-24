# Testing Rules

These rules apply to all test changes.

## Required Coverage

- Add or update tests for every behavior change. A bug fix must include a regression test that
  demonstrates the failure.
- Do not weaken, delete, or skip a test merely to make a build pass.
- Treat smoke tests and context-loading tests as wiring checks, not as coverage for application
  behavior.
- Cover the failure paths of boundaries: a directory load error, a rejected selection, a session
  that cannot select, a model with no reasoning metadata, an unknown effort id, an empty catalog,
  and a search with no results.
- Cover the user-visible interaction rules: pointer clicks and drags, keyboard arrows/Home/End,
  Escape/back behavior, focus restoration, commit payloads, no-op changes, and cleanup.

## Framework and Layout

- Use Node's built-in test runner (`node --test`) through `tsx`; DOM tests use `jsdom` with
  `react`/`react-dom`. Do not add a second test runner or assertion library.
- Mirror production modules in `tests/` and name test files after the unit under test:
  `tests/model-control.test.ts`, `tests/reasoning-slider.test.tsx`,
  `tests/model-list.test.tsx`, `tests/selector.test.tsx`,
  `tests/slot-registration.test.ts`, and so on.
- The SlotCore contract test loads the real `@deepseek-ai/dsh-client-ui-slots` implementation
  at `0.4.0-alpha.1` with a stubbed `window.__ModuleLoader__`, registers an official-style entry at
  priority 0 and DamPing's registration at priority -1, and verifies the winner, the ledger, and
  restoration after disposal. Do not replace that with a handwritten mock of slot priority rules.
- Name tests after the behavior and condition, not after the implementation.

## Test Design

- Prefer a plain unit test when the unit can be isolated. Use component tests when the subject is
  React state, events, focus, or ARIA output.
- Keep tests deterministic and independent. Do not depend on execution order, wall-clock time,
  shared mutable files, or a live network. Do not use sleep-based waiting; flush microtasks and
  use `act()`/observable conditions.
- Build a fresh fake directory store and fake `select` per test. Reset the DOM between tests.
- Assert observable behavior and exact values or error states. Do not assert private
  implementation details or use a bare not-null assertion as the only outcome check.
- Do not test states the TypeScript contract makes impossible except at a deliberate boundary.

## Commands and Completion

- Run the full repository verification documented in `AGENTS.md` before handing off:

```text
npm ci
npm run verify
```

- Run the documented live verification steps separately; automated tests do not prove what the
  running DSH page renders. Report only checks that actually ran, and mention checks that could
  not run and why.
- A task is done only when every applicable check passes or the user explicitly waives it.
