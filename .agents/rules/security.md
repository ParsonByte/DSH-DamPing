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
- DamPing also has one read-only overview surface:
  - The exact same-origin `GET`/`HEAD` route `/api/dsh-damping/overview` is registered with the
    default `required` admission. Its only inputs are the validated `range` enum
    (`today`, `24h`, `7d`, `30d`, `all`) and the optional `refresh=1` flag; responses are
    `no-store` JSON. It adds no auth code, public route, or CORS broadening.
  - The Host aggregates only token counts, model ids and display names, session titles, the
    workspace basename derived from cwd, timestamps, and call counts from DSH `sessionQuery`
    and `llm` services. Never return full cwd paths, raw session event bodies, credentials, or
    arbitrary log text. Per-session read failures collapse into a skipped count; Host logs keep
    only generic errors and never include session identifiers.
  - Overview names and titles are untrusted display data and are rendered as React text only.
    The route serves no media, accepts no request body, and must stay read-only.
- DamPing also has one read-only request-log aggregate surface:
  - The exact same-origin `GET`/`HEAD` route `/api/dsh-damping/requests` uses the default
    `required` admission. Its only inputs are the validated `range` enum and optional
    `refresh=1`; responses are `no-store` JSON. It adds no auth code, public route, or CORS
    broadening.
  - The Host returns only derived request telemetry from `assistant/message` usage plus optional
    `step/start` and stream timestamps: times, token counts, cache rates, duration, time to first
    chunk, tokens-per-second, session title/id, workspace basename, and model ids/display names.
    It never returns raw event bodies, assistant text, stream contents, reasoning, tool
    arguments, full cwd paths, or credentials. At most the newest 200 request rows are returned;
    the UI labels that limit. Host logs stay generic and never include session identifiers.
  - Session titles and model labels on this surface are untrusted display data, rendered as
    React text only. The route accepts no request body and must stay read-only.
- DamPing also has one read-only session aggregate surface:
  - The exact same-origin `GET`/`HEAD` route `/api/dsh-damping/sessions` uses the default
    `required` admission. Its only inputs are the validated `range` enum and optional
    `refresh=1`; responses are `no-store` JSON. It adds no auth code, public route, or CORS
    broadening.
  - The Host returns derived per-session usage, project/workspace labels, model labels,
    `tool/call` names with call counts, local weekday×hour aggregates, session-shape bins, and
    session distributions. Tool names are capped display labels; no tool arguments, message
    text, stream contents, full cwd paths, or credentials are returned. Host logs stay generic
    and never include session identifiers.
  - Session titles, project names, tool names, and model labels are untrusted display data
    rendered as React text only. The route accepts no request body and must stay read-only.
- DamPing also has one read-only context-window surface:
  - The exact same-origin `GET`/`HEAD` route `/api/dsh-damping/context` uses the default
    `required` admission. Its inputs are the validated optional `session` id (matched only
    against session ids already enumerated by `sessionQuery`, never a path) and `refresh=1`;
    responses are `no-store` JSON. Unknown selected sessions return 404 without details.
  - The Host returns the selected session's context window and latest usage totals, cache hit
    rate, text-length-derived category estimates, grouped tool-result counts, per-turn
    estimates, and request timeline totals. It never returns system prompt text, tool
    arguments, message bodies, or raw tool results; only lengths, counts, ids, and labels leave
    the Host. Titles, tool names, and labels remain untrusted React text.
- Model selection is delegated to DSH's public Client services. DamPing never reads credentials,
  calls provider APIs, collects analytics, or writes session logs.

- DamPing also carries the context/fleet data plane under `/api/dsh-damping/context/*`:
  - These POST routes are registered on DSH's `connection.fetch.register` carrier with its
    default admission (`required`); they add no auth logic, CORS broadening, or public route.
  - Read-only aggregation/query routes (`detail`, `delta`, `facts`, `history`, `heads`,
    `commands`, `snapshot`, `overview`, `fleet`, `skills`) serve derived context/fleet data from
    the caller's own DSH session logs: token composition, timing, request/event pages, titles,
    tool names, file paths as DSH workspace addresses, command programs, attachment references
    and model labels. The Context browser intentionally returns the requested session's own
    prompt, message, reasoning, tool arguments and tool results to the authenticated
    same-origin Client so it can render them as React text; never inject that content as HTML,
    and never serve another session's data or raw log envelopes. Request bodies, session ids
    and attachment ids are validated at the Host boundary; failures return stable codes without
    Host paths or internal error text.
  - `attachment` serves a read-only preview for the requested session attachment under the same
    admission and never accepts a Host filesystem path from the Client. `backfill` only starts
    a bounded Host-side fold pass; it is not a generic write API.
  - Host-owned external catalogues stay server-side: the models.dev price book and npm version
    lookup are fetched by the Host with a TTL and persisted under
    `$DSH_HOME/storages/dsh-damping/`; the browser never receives the price table. The
    overview cache and attachment preview cache live under the same plugin-owned DSH home
    directories. No provider account, balance, sponsor, telemetry, or analytics endpoint is
    registered (the optional version/balance/recom watchers remain disabled, while prompt injection is active for the preferences card's prefix/suffix settings).
  - Context views read and write only their own React subtree and refs. Host-DOM lookups such
    as `[data-conversation-scroll]` / `[data-session-panel]` and surface markers are not used;
    keep it that way.
  - The `/damping` command modal, session panel Context card, assistant reply jump button,
    and plugin preferences card render only data already served by these authenticated routes.
    The preferences card writes only the plugin's own `Config` fields through DSH's
    `configForms`; `promptPrefix` / `promptSuffix` are applied Host-side by the prompt
    injection section, which registers a system-prompt section and accepts only strings.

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
