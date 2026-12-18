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
- DamPing also has one authenticated workspace-folder configuration surface:
  - The exact same-origin `GET`/`HEAD`/`PUT` route `/api/dsh-damping/workspace-folders` is
    registered on DSH's `webServer` carrier with the default `required` admission. It adds no
    auth code, public route, or CORS broadening and serves `no-store` JSON.
  - The Host stores only plugin-owned workspace folder records under
    `$DSH_HOME/data/dsh-damping/workspace-folders.json`, written atomically. A record is keyed
    by an existing `workspaceRegistry` workspace id and contains zero to 24 canonical
    directories, each with one access mode (`read-only`, `write-only`, or `read-write`), plus
    zero or one primary folder. An empty folder list must have an empty primary path; the
    folder policy is then inactive and DSH's original workspace directory and default tool
    behavior remain in use. A nonempty list must name exactly one listed primary folder, and
    that primary folder is required to be `read-write`; invalid primary access is rejected with
    `primary-not-writable` and legacy stored records normalize the primary to `read-write` on
    load. Every
    requested folder is canonicalized with `realpath`, verified to be a directory, deduplicated
    by canonical path, and bounded by request size and field lengths. Unknown workspaces,
    malformed JSON, non-directory paths, duplicates, and invalid primary choices use stable
    error codes without Host paths, raw exceptions, or internal details.
  - Folder paths are intentionally returned only to the authenticated same-origin Client,
    because the editor must display and select the project's configured directories (the same
    paths DSH already exposes as Workspace paths). The route never reads or returns file
    contents and accepts no session ids, cwd overrides, or credentials.
  - Host-side agent policy is a tool-level permission gate, not an OS/kernel sandbox. It resolves
    each calling session to its workspace through `workspaceRegistry`, canonicalizes path-bearing
    tool arguments the way DSH resolves them (home-prefix expansion, on-disk path casing,
    symlinks, and every path in `apply_patch` with the official parser's whitespace-trimmed
    headers), allows reads and writes only according to folder access, denies paths outside
    explicitly configured folders, and denies command-execution tools (`bash`, `pwsh`,
    `terminal_open`, `terminal_send`, `run_code`, worktree entry/exit) whenever any configured
    folder is restricted. The guarded tools include the DSH file tools
    (`read`, `read_image`, `write`, `edit`, `apply_patch`, `glob`, `grep`,
    `str_replace_editor`), the Office tools (`document_render`, `document_convert`,
    `document_recalculate`, treated as reads of their `input` path), and `present` (read of each
    listed file). The check runs in `tools/pre-execute` and as a monotonic `tools.guard` so no
    earlier extensible listener can turn a denial into an allow. A non-local `exec.host` call is
    denied while a folder policy is active because local path checks cannot verify it. When the
    saved folder configuration cannot be loaded, guarded tools fail closed (a stable
    `DAMPING_WORKSPACE_FOLDER_DENIED` denial) until it can be read; the policy layer logs the
    failure once per failure episode. Only write-capable folders are registered with
    `sandboxPolicy.registerWritableRoot`; the policy does not weaken or bypass any existing DSH
    sandbox or approval. Other tools, including computer-use surfaces, remain governed by their
    own DSH policies and are not presented as covered by this folder-level fence.
  - When folders are configured, the primary folder is applied to new and blank sessions only
    through DSH's public `workingDirectory.set`; existing non-blank session directories are not
    rewritten. Folder permissions are also described to the model through a dynamic
    system-prompt context.
  - The editor's “移除工作区” action is disabled until the editor data is ready and requires an
    inline two-step confirmation before it calls DSH's public `workspaces.delete` for the
    edited workspace id. DamPing adds no deletion route and does not delete files, session logs,
    or workspace-folder records itself; the sidebar registration is removed by DSH.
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
- Model selection is delegated to DSH's public Client services. DamPing never reads provider
  credentials, calls provider APIs directly, collects analytics, or writes main-session logs
  directly (prompt optimization delegates only to official Host `ctx.llm.stream`; side questions
  delegate only to DSH's public side-session fork, session prompt, and native conversation UI).
  Its only Host-side Session-mutating path is the auto-compaction supervisor delegating to
  DSH's public `ctx.compaction` service; the official compaction backend owns the summary,
  events, locks, and persistence.

- DamPing also has a Host-only proactive compaction supervisor:
  - It adds no HTTP route, accepts no Client-supplied session id, range, prompt, or model, and is
    driven only by live DSH `agent/turn-stopping` / `agent/status` events plus validated Host
    Config fields (`autoCompactTurnEnd`, `autoCompactIdleThreshold`, `autoCompactWarning`). Its
    model-facing additions are a no-argument `compress_context` tool and the fixed-text
    `dsh-damping:compaction-warning` dynamic system context, registered only when public
    `tools` / `systemPrompt` services exist. All existing HTTP surfaces remain read-only; never
    add a compaction endpoint or let client input choose a range.
  - It never summarizes context, selects a private range, or mutates a Session itself. It calls
    only the official `ctx.compaction.compactIfNeeded(agent, 'pressure', signal)` at turn stop
    and `ctx.compaction.compactNow(agent, signal)` on an idle status, using `ctx.tokenMeter`
    measurements. Those services live in each Agent's preset group, so it resolves them through
    the public `agentPresets.serviceFor(agent, 'compaction' | 'toolResultPruner')` API rather
    than reading the Host root; it never supplies its own compaction implementation. It also
    optionally calls the resolved official `pruneSession` for lightweight pruning before idle
    summarization. The official backend owns the compaction lock, selection, model call,
    checkpoint persistence, and overflow recovery.
  - Triggering is gated by live Config: turn-end precheck defaults on; idle fallback thresholds
    are `90` (default), `85`, `80`, or `off`; the fixed-text warning context defaults on and the
    agent tool only records a WeakSet flag for the calling agent's own session. Unexpected tool
    arguments and missing agents fail inside the tool; external Clients cannot call it directly.
    Per-session growth and failure backoff prevent repeated attempts; expected busy/cancelled
    attempts are skipped without error logs. Logs contain generic operation and error-code text
    only: never session ids, prompt text, summaries, model output, or credentials. The warning
    context never includes session content or token values; it reads only token-meter ratios.
  - `compaction-protection.ts` may inspect only the calling session's own data: a `llm/stream`
    wrapper adds the static structured-summary contract to `purpose: 'compaction'` calls and
    validates them (including an official `ctx.llm.stream` semantic probe carrying only the
    conversation already in that compaction call plus the candidate summary), a
    `compaction/summary-error` listener delegates to official services, and
    `search_session_history` searches only the calling Agent's own session log. Handoff notes
    are session-scoped plugin data under `$DSH_HOME/data/dsh-damping/handoff-notes` with
    SHA-256 filenames, never path components from session ids; note content is untrusted model
    text rendered into system prompts, not HTML, and no HTTP route exposes it. Constraint text
    is extracted only from real `user/message` events and reintroduced as a dedicated system
    prompt section; never log or upload it. New prompt sections/tools keep the existing tool
    policy pipeline and must not accept client-supplied session ids or file paths.
  - The hard-truncation fallback (`compaction-hard-truncate.ts`) may only replace the selected
    oldest window with a fixed synthetic checkpoint user message and cite exactly the shadowed
    surface seqs; it never removes the durable log and must keep recent turns intact. Its
    `new_context` tool calls only official `sessionController.create` with the current session's
    cwd and copies only that session's own notes to the returned new session id.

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
  - The authenticated prompt-optimization POST `/api/dsh-damping/prompt/optimize` is registered
    through DSH's `connection.fetch.register` with default admission. It accepts only JSON
    `{sessionId, prompt, images?}`: a non-empty bounded session id, a non-empty prompt of at
    most 12,000 characters, and optional images. Each image must be an object with a media type
    limited to PNG/JPEG/WebP/GIF, non-empty base64 `data`, and an optional name of at most 200
    characters; at most 8 images and 24 MiB of total base64 characters are accepted. Reject
    other shapes before touching an Agent or model. It never accepts provider, model,
    reasoning effort, base URL, file paths, or credentials from the Client;
    the Host reads the active Agent's own `model.current()` selection (falling back to Agent
    options) for that session id. The Host forwards only a fixed system instruction, the
    user draft, and host-admitted image blocks to official `ctx.llm.stream` with purpose `damping-prompt-optimize`, 4,096 max
    tokens, a 45-second timeout, and an AbortSignal linked to the request. Images are passed
    only to official `ctx.attachments.admitPromptContent` (which verifies actual bytes against
    DSH's attachment policy, normalizes them, and returns durable normalized references) and
    then included as host-issued image blocks in the same request; never construct image
    references or paths from Client input directly. Accept only a
    `finish` reason `stop` and output no longer than 12,000 characters; reject
    incomplete/empty/oversized output with fixed error codes. Errors must not include prompt
    text, model output, provider diagnostics, or credentials. Never log, cache, persist, or
    write prompt or optimized text to session logs; the only response is the in-memory
    `{ok:true, optimized}` envelope. The Client sends only the current session id, draft, and
    image payloads serialized from the composer's current `attachmentIds` through official
    `conversation.resolveDraftAttachments` / `serializeDraftAttachments`; it writes the
    returned text through official `inputActions.setDraft`, keeps the original draft intact on
    failure, aborts pending requests on unmount, ignores stale responses, and never overwrites
    manual edits or attachment changes made while optimization is pending.
  - The authenticated recap POST `/api/dsh-damping/recap` is registered through DSH's
    `connection.fetch.register` carrier with its default admission. It accepts only JSON
    `{sessionId, scope?, language?}`: a non-empty bounded session id, scope either `all` or a
    positive integer user-turn count up to 10,000, and language `zh`/`en` (default English).
    Reject other shapes before touching an Agent or model. The Host reads the active Agent's
    own `model.current()` selection and the session's own durable events through official
    `sessionQuery.observeSession(..., {projectionMode:'none'})`, builds a bounded transcript of
    user and assistant messages plus tool and command names, and calls official
    `ctx.llm.stream` with purpose `damping-recap`, 32,768 max tokens, a 300-second timeout, and an
    AbortSignal linked to the request. Never accept provider, model, reasoning effort, prompt
    text, file paths, or credentials from the Client. Accept only a finish reason `stop` and
    output no longer than 20,000 characters; reject incomplete, empty, or oversized output with
    fixed error codes. Errors must not include transcript text, model output, provider
    diagnostics, or credentials. Never log, cache, persist, or write the transcript or recap to
    a Session log; the only response is the in-memory `{ok:true, text}` or empty-result
    envelope. The Client sends only the current session id, scope, and UI language, and renders
    the returned Markdown as React text in a plugin-owned session overlay; it never writes a
    `command/run` record or appends messages to the session.
  - The authenticated handoff POST `/api/dsh-damping/handoff` is registered through DSH's
    `connection.fetch.register` carrier with its default admission. It accepts only JSON
    `{sessionId, extra?, handoffId, language?}`: a non-empty bounded session id, optional
    additional notes of at most 2,000 characters, a bounded safe `handoffId`, and language
    `zh`/`en` (default English). Reject other shapes before touching an Agent, model, note
    store, or session controller. The Host reads the active Agent's own `model.current()`
    selection and the session's own durable events through official
    `sessionQuery.observeSession(..., {projectionMode:'none'})`, calls official
    `ctx.llm.stream` with purpose `damping-handoff`, 32,768 max tokens, a 300-second timeout, and
    an AbortSignal linked to the request, and accepts only finish reason `stop` plus at most
    12,000 characters. It then saves the structured note through the existing
    `HandoffNoteStore`, creates a same-workspace session with official
    `sessionController.create`, and merges only the notes into that session without overwriting
    manual notes already saved there. Idempotency phases keyed by source session and
    `handoffId` must reuse a saved note after a session-creation or note-copy failure. A repeated
    successful request may return the same result only while the request fingerprint and the
    source cursor still match; later source events or changed extra notes are a new handoff.
    Client attempt id/fingerprint pairs may persist only in per-tab sessionStorage and are cleared
    when a result arrives. Never duplicate notes, sessions, or the additional note. Never accept provider, model,
    reasoning effort, prompt text, file paths, or credentials from the Client. Never append a
    Session message or `command/run` event, and never touch the old session's history, model,
    or context. Errors must not include note text, transcript text, model output, provider
    diagnostics, credentials, or internal paths.
  - `/damping btw` side questions add no plugin HTTP route and no plugin-owned persistence.
    The Client asks official `ctx.sessions.fork` for an `origin: 'side'` child Session of the
    current main Session (DSH records `parentSession`, copies the conversation, hides it from
    the left list, and owns its storage). The controller keeps an in-memory window snapshot per
    main Session and shows a plugin-owned floating overlay window; the window embeds the plugin
    resource `dsh-resource://damping-btw/session/<childId>` through `useResource`. The resource
    provider retains only that addressed child with the `conversation` facet, keeps inherited
    history folded while mounted, and releases it when the window unmounts. The window embeds
    the official `conversation.content` factory with the Chat view and `conversation.session`
    slot; never build a plugin input, message renderer, or transcript from session text. The
    plugin owns only the window frame (drag header, bottom-right resize, header icons); it no
    longer registers or uses a right-Sidebar tab, and attach closes legacy `damping-btw`
    Sidebar tabs during migration.
    - The client controller maps a main Session to its existing side child for reuse and never
      accepts provider, model, reasoning effort, tools, file paths, or credentials from the
      Client. The initial question is sent only through the child Session's official
      `Session.prompt([{type:'text', text}], 'queue')`. Slash-menu picks return a DSH
      `CommandClaim` so DSH's composer collects the question in its native input before that
      submit. The `/damping btw` candidate shares the existing `damping` slash source and
      `星澜` section with `/damping`; `/btw` is accepted only as an alias.
    - The Host applies a read-only policy to every `origin: 'side'` Agent: on creation it
      calls the agent-scope `tools.restrict({ allow: [] })` to remove all inherited tools, and
      a monotonic `tools.guard` denies any residual tool call from a side Agent with
      `DAMPING_BTW_READ_ONLY`. A dedicated system-prompt section states the read-only rule.
      The child Agent may answer through its normal model route and is persisted by DSH as a
      side conversation; it must never modify the main Session, main Session surfaces, main
      context, model, preset, or tools. Never log or upload side question or answer text.
    - **Minimize** is the header's horizontal-line icon button. It only marks the in-memory
      window snapshot minimized and hides the window; it must not open, dock, collapse, or
      otherwise alter the DSH right Sidebar. A root `shell.overlay` “旁问” restore pill next to
      the bottom-right right-Sidebar entry restores the same side child; the state is keyed to
      `sidebarRight.mounted` and contains no question/answer text. It focuses the main Session
      composer through `conversation.input.for(binding.ctx).focus()` with a blur fallback.
      **Clear and close** is the header's × icon button: it removes the window snapshot and child
      mapping immediately so the window truly closes, then stops/archives the old child through
      official `uiWorkspace.archiveSession(..., { stopActivity: true })` when available
      (otherwise it calls the official session cancel). The next `/damping btw` forks a fresh
      side child. The window's initial rect is roomy and
      right-centered in memory; no route, disk write, or persisted question/answer store belongs
      to this flow.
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
