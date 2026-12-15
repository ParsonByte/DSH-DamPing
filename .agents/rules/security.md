# Security Rules

Security is a product concern. These rules apply to every change, with extra scrutiny on code
that handles identity, credentials, secrets, or authorization decisions.

## Current Surface

- DamPing has no authentication, authorization, network, storage, or telemetry surface. It must
  not add one without an explicit product requirement, a recorded design in `AGENTS.md`, and the
  matching rule.
- Model selection is delegated to DSH's public Client services. DamPing never reads credentials,
  calls provider APIs, collects analytics, or writes session logs.

## Baseline

- Follow least privilege and deny by default. Do not add a capability the plugin does not need.
- Treat every external input as untrusted: catalog strings, provider names, model names, effort
  names, error messages, and stored selections. Render them as text through React; never build
  HTML strings or inject them into `innerHTML`, `eval`, or a URL.
- Do not trust client-supplied data for security decisions. The Host remains authoritative for
  which models exist, which efforts are valid, and whether a session allows selection.
- Do not disable, bypass, or weaken an existing security control to make a test or a flow pass.

## Secrets

- Never commit secrets, private keys, tokens, credentials, or environment-specific values.
- Never log secrets, tokens, passwords, session identifiers, or full request/response bodies.
- Do not hardcode fallback credentials or development backdoors.

## Review

- For every change, ask what untrusted value reaches the DOM, a Remote call, or a log line.
- Confirm no credential, token, or personal data reaches logs, error messages, URLs, or output.
- Confirm the plugin only calls public DSH services and never bypasses the session's model
  availability or selection checks.
