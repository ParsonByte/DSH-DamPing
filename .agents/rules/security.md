# Security Rules

Security is a product concern. These rules apply to every change, with extra scrutiny on code
that handles identity, credentials, secrets, or authorization decisions.

## Current Surface

- DamPing has one user-initiated custom-background surface:
  - Storage is Host-local under `$DSH_HOME/data/dsh-damping/background` (content-addressed asset
    files plus `meta.json`), written atomically. The Client never receives the Host path.
    Display names are sanitized data, never path components; asset filenames come from a
    SHA-256 revision and a fixed MIME-to-extension table.
  - HTTP is registered on DSH's existing `webServer` carrier as exact same-origin paths
    `/api/dsh-damping/background` and `/api/dsh-damping/background/meta`, with the default
    `required` admission. DamPing adds no auth code, server, public route, or bypass and relies
    on DSH's live Peer and source checks.
  - Uploads accept only `PUT` raw bytes up to 25 MiB. Detect the format from actual bytes;
    never trust the browser MIME or extension. Reject unknown, empty, mismatched, or oversized
    content with stable error codes and no Host path or internal error text. Remove requests
    delete only DamPing's own metadata and content-addressed assets.
  - Media responses are authenticated, same-origin, `nosniff`, carry a sandboxing CSP
    (`default-src 'none'; style-src 'unsafe-inline'; sandbox`), and use revision-keyed immutable
    caching. Metadata responses are `no-store`.
- Model selection is delegated to DSH's public Client services. DamPing never reads credentials,
  calls provider APIs, collects analytics, or writes session logs.

## Baseline

- Follow least privilege and deny by default. Do not add a capability the plugin does not need.
- Treat every external input as untrusted: catalog strings, provider names, model names, effort
  names, error messages, and stored selections. Render them as text through React; never build
  HTML strings or inject them into `innerHTML`, `eval`, or a URL.
- Background upload bytes, MIME values, filenames, metadata, and HTTP error codes are untrusted
  until validated at the Host/Client boundary. Never use an uploaded filename in a path, never
  echo raw exceptions or filesystem paths, and never serve uploaded bytes without the headers
  above. Do not add URL-based fetching of remote backgrounds; selection is user-file only.
- Background persistence must keep the recorded design: fixed DSH data directory, single
  active asset, byte validation at the Host, authenticated routes, and same-origin responses.
  Do not add telemetry, remote loading, or a broader upload API.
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
