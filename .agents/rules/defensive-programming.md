# Defensive Programming Rules

These rules restrict defensive programming to real boundaries. They apply to production code,
test code, and code review.

## Principle

- Validate once at the boundary and trust the value after it. Boundaries here are DSH Client
  service payloads, the ModelDirectory snapshot, locale messages, and browser events.
- Fail loudly where a violated invariant would otherwise silently show the wrong model. An
  impossible state is a defect; surface it where it is detected instead of converting it into a
  default value, an empty result, or a log line.
- Every guard must name the concrete input or state that reaches it. If no such input exists
  today, delete the guard.

## Prohibited

- Null or presence checks on values that cannot be absent: injected collaborators, objects
  created in the same function, and values already enforced by a type or the DSH contract.
- Guards that only restate a required parameter.
- `try`/`catch` that logs and continues, returns a fallback, or rethrows the same error.
- Catching the broadest exception type outside a boundary handler; empty catch blocks; ignored
  errors.
- Defaults that hide failure: inventing effort levels, faking a successful selection, retrying
  without bound, or swallowing a rejected `select` result.
- Reimplementing model-catalog merging, provider ordering, or selection persistence that
  `ctx.modelDirectories` already owns.
- Optional or nullable wrappers used only to avoid a check the type system already covers.
- Parameters, overloads, flags, and abstractions added for hypothetical callers.
- Hardening of code the task does not touch: new guards, retries, or fallbacks on unrelated paths.

## Required

- Treat DSH-provided snapshots as immutable and copy only what is mutated. Derive rendered levels
  from the model's published `reasoning.efforts` and the current selection; never hardcode a
  model's effort ids.
- When a guard is necessary at a geometric or input boundary, throw or return an explicit
  rejected/failure state naming the violated invariant and the offending value.
- Clamp pointer coordinates to the rail before converting them to a fraction; handle a zero or
  not-yet-measured rail width without dividing by zero. Keep the knob and fill geometry on one
  shared, clamped position value.
- Handle a failed selection in the layer that can act on it: show the store/Remote failure message
  in the popover and restore the displayed level to the committed snapshot. Do not leave a drag
  preview behind after cancel, close, or failure.
- `directory.load()` may reject when the store already exposes the error; if you intentionally
  observe that rejection only to avoid an unhandled rejection, say so at the call site. Never
  swallow a selection failure.
- Return an empty collection only when empty is a valid answer; never use it as an error mask.
- Do not test states the types or schema make impossible; test boundary rejection instead.

## Review

- For every added condition, `try`/`catch`, presence check, default, and retry, ask which
  concrete input reaches it. Remove it when the answer is hypothetical.
- Report each removed guard and the failure it claimed to prevent.
