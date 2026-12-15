# Logging Rules

These rules apply whenever code writes a log statement.

## Levels

- ERROR: a failure that prevented the requested outcome and needs operator attention.
- WARN: a recoverable anomaly or a degraded path that still completes.
- INFO: lifecycle and security-relevant events such as startup, shutdown, or task state
  transitions.
- DEBUG: diagnostic detail, disabled by default, and never the only trace of a failure.
- Do not log expected control flow at WARN or ERROR.

## Format and Facility

- Use the Host logging facility (`ctx.logger`) when a log is genuinely needed. Do not use raw
  `console.log`, `console.warn`, or `console.error` in shipped source.
- Write one English, declarative line per event. No banners, separators, or multi-line messages.
- Render correlation fields such as session ids as structured key=value pairs or logging
  context, not embedded in prose.

## Content

- Never log secrets, tokens, passwords, session identifiers, full request or response bodies, or
  personal data that operations do not require.
- Log a failure once, in the layer that handles it. Do not log and rethrow.
- Include what an operator needs to act: operation, target identifier, and outcome.
- User-visible failures in the composer belong in the popover's localized error/status surface,
  not the browser console. There is currently no Host logging in DamPing; the Host entry exists
  only for bundle discovery.

## Prohibited

- Direct stdout or stderr printing in service code.
- Logging inside tight loops without sampling or aggregation.
- Logging request headers, cookies, credentials, or model-provider secrets.
- Leaving diagnostic logging enabled in the shipped Client bundle.
