import type { Context } from '@deepseek-ai/cordis'
import type { Config } from './config.js'
import type { ToggleOnOff } from '../core/context-types.js'
import { isToggleOnOff } from '../core/compaction-policy.js'
import {
  extractVerbatimConstraints,
  missingStructuredSummaryFields,
  STRUCTURED_SUMMARY_INSTRUCTION,
} from '../core/compaction-guards.js'
import { HandoffNoteLimitError, HandoffNoteStore, resolveHandoffNotesDir } from './handoff-notes.js'
import { readLiveChoice } from './live-config.js'

export interface CompactionProtectionOptions {
  notes?: HandoffNoteStore
}

interface LoggerLike {
  info(message: string): void
  warn(message: string): void
}

interface SessionLike {
  readonly id: string
  readonly header?: { readonly cwd?: unknown }
  readonly surface: { readonly replaceGeneration: number }
  readEvents(): Promise<readonly unknown[]>
}

interface AgentLike {
  readonly session: SessionLike
}

interface AgentsLike {
  list(): readonly AgentLike[]
}

interface AgentPresetsLike {
  serviceFor(agent: AgentLike, name: string): unknown
}

interface SessionControllerLike {
  create(request: { readonly cwd?: string }): Promise<{ readonly sessionId: string }>
}

interface ToolResultPrunerLike {
  pruneSession(session: SessionLike): { readonly pruned: readonly unknown[] }
}

interface ContentBlockLike {
  readonly type?: unknown
  readonly text?: unknown
  readonly arguments?: unknown
}

interface ToolRunContextLike {
  readonly agent?: AgentLike
  readonly signal: AbortSignal
}

interface ToolAction {
  readonly name: string
  readonly description: string
  readonly parameters: Record<string, unknown>
  readonly output: {
    readonly schema: Record<string, unknown>
    render(args: unknown, value: string): Array<{ type: 'text'; text: string }>
  }
  execute(args: unknown, exec: ToolRunContextLike): Promise<string>
}

interface ToolsLike {
  register(tool: ToolAction): () => void
}

interface PromptSectionEntry {
  readonly name: string
  readonly order: number
  readonly text: (context: { readonly session?: SessionLike }) => string
  readonly interpolate?: boolean
  readonly replacement?: string
}

interface SystemPromptLike {
  section(entry: PromptSectionEntry): () => void
  getSectionOrder(name: string): number
}

interface RequestMessageLike {
  readonly role?: unknown
  readonly content?: unknown
  [key: string]: unknown
}

interface GenerateOptionsLike {
  readonly purpose?: unknown
  readonly provider?: unknown
  readonly model?: unknown
  readonly signal?: AbortSignal
  readonly sessionId?: unknown
  messages: RequestMessageLike[]
  [key: string]: unknown
}

interface StreamChunkLike {
  readonly type?: unknown
  readonly text?: unknown
  readonly reason?: unknown
  readonly block?: unknown
  [key: string]: unknown
}

interface SummaryErrorPayload {
  readonly session: SessionLike
  readonly error: unknown
}

interface LlmServiceLike {
  stream(options: GenerateOptionsLike & Record<string, unknown>): AsyncIterable<StreamChunkLike>
}

interface ProtectionScope {
  readonly agents: AgentsLike
  readonly agentPresets: AgentPresetsLike
  readonly tools: ToolsLike
  readonly systemPrompt: SystemPromptLike
  readonly llm: LlmServiceLike
  readonly logger?: LoggerLike
  on(
    name: 'session/event',
    listener: (session: SessionLike, event: unknown) => void,
    options?: { readonly global?: boolean },
  ): () => void
  on(
    name: 'session/created',
    listener: (session: SessionLike) => void,
    options?: { readonly global?: boolean },
  ): () => void
  on(
    name: 'llm/stream',
    listener: (options: GenerateOptionsLike, next: () => AsyncIterable<StreamChunkLike>) => AsyncIterable<StreamChunkLike>,
  ): () => void
  on(
    name: 'compaction/summary-error',
    listener: (payload: SummaryErrorPayload, next: () => boolean) => boolean,
  ): () => void
}

interface ProtectionHost {
  readonly logger?: LoggerLike
  inject(dependencies: readonly string[], callback: (scope: object) => void): void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function failureCodeOf(error: unknown): string {
  if (isRecord(error)) {
    if (typeof error.code === 'string' && error.code.length > 0) return error.code
    if (typeof error.name === 'string' && error.name.length > 0) return error.name
  }
  return 'unknown'
}

function contentText(content: unknown): string {
  if (!Array.isArray(content)) return ''
  const parts: string[] = []
  for (const block of content) {
    if (!isRecord(block)) continue
    const candidate = block as ContentBlockLike
    if (typeof candidate.text === 'string') parts.push(candidate.text)
    else if (candidate.type === 'tool-call' && typeof candidate.arguments === 'string') parts.push(candidate.arguments)
  }
  return parts.join('\n')
}

function eventText(raw: unknown): string {
  if (!isRecord(raw)) return ''
  const type = typeof raw.type === 'string' ? raw.type : ''
  const data = isRecord(raw.data) ? raw.data : {}
  if (type === 'user/message' || type === 'developer/message' || type === 'system/message') {
    return contentText(data.content)
  }
  if (type === 'assistant/message' || type === 'tool/result') {
    const message = isRecord(data.message) ? data.message : {}
    return contentText(message.content)
  }
  if (type === 'tool/call') {
    const name = typeof data.name === 'string' ? data.name : ''
    const args = typeof data.arguments === 'string' ? data.arguments : ''
    return `${name}\n${args}`
  }
  if (type === 'compaction/summary') return contentText(data.summary)
  return ''
}

function userTextOfEvent(event: Record<string, unknown>): string | undefined {
  if (event.type !== 'user/message') return undefined
  const data = isRecord(event.data) ? event.data : undefined
  if (data === undefined) return undefined
  const source = isRecord(data.source) ? data.source : undefined
  if (source?.kind !== 'user') return undefined
  return contentText(data.content)
}

function withStructuredInstruction(messages: readonly RequestMessageLike[]): RequestMessageLike[] | undefined {
  let index = -1
  for (let cursor = messages.length - 1; cursor >= 0; cursor -= 1) {
    if (messages[cursor]?.role === 'user') {
      index = cursor
      break
    }
  }
  if (index < 0) return undefined
  const target = messages[index]
  if (target === undefined || !Array.isArray(target.content)) return undefined
  const alreadyStructured = target.content.some((block) => (
    isRecord(block) && typeof block.text === 'string' && block.text.includes('ADDITIONAL OUTPUT CONTRACT')
  ))
  if (alreadyStructured) return undefined
  const next: RequestMessageLike = {
    ...target,
    content: [...target.content, { type: 'text', text: STRUCTURED_SUMMARY_INSTRUCTION }],
  }
  return [...messages.slice(0, index), next, ...messages.slice(index + 1)]
}

async function* validateSummaryStream(
  stream: AsyncIterable<StreamChunkLike>,
  probe: ((summary: string) => Promise<void>) | undefined,
): AsyncIterable<StreamChunkLike> {
  const buffered: StreamChunkLike[] = []
  let text = ''
  let toolCall = false
  let finishKind: string | undefined
  for await (const chunk of stream) {
    buffered.push(chunk)
    if (chunk.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
    if (chunk.type === 'tool-call-delta') toolCall = true
    if (chunk.type === 'block-end' && isRecord(chunk.block) && chunk.block.type === 'tool-call') toolCall = true
    if (chunk.type === 'finish' && isRecord(chunk.reason) && typeof chunk.reason.kind === 'string') {
      finishKind = chunk.reason.kind
    }
  }
  if (finishKind === 'tool-calls' || toolCall) {
    throw new Error('compaction summary probe rejected tool-call output')
  }
  if (finishKind === 'stop') {
    const missing = missingStructuredSummaryFields(text)
    if (missing.length > 0) {
      throw new Error(`compaction summary probe rejected output missing sections: ${missing.join(', ')}`)
    }
    if (probe !== undefined) await probe(text)
  }
  for (const chunk of buffered) yield chunk
}

async function probeSummaryWithLlm(
  llm: LlmServiceLike,
  original: GenerateOptionsLike,
  summaryText: string,
): Promise<void> {
  if (typeof original.provider !== 'string' || typeof original.model !== 'string') return
  const head = original.messages.slice(0, -1)
  const auditInstruction = [
    'A candidate compaction checkpoint is proposed below for the conversation above.',
    'Audit whether it preserves progress, decisions, constraints, important facts, and next steps without inventing facts.',
    'Reply with exactly PASS or FAIL: <short reason>.',
    '',
    '<candidate_checkpoint>',
    summaryText,
    '</candidate_checkpoint>',
  ].join('\n')
  const stream = llm.stream({
    provider: original.provider,
    model: original.model,
    messages: [...head, { role: 'user', content: [{ type: 'text', text: auditInstruction }] }],
    maxTokens: 256,
    purpose: 'compaction-probe',
    ...(original.sessionId === undefined ? {} : { sessionId: original.sessionId }),
    ...(original.signal === undefined ? {} : { signal: original.signal }),
  })
  let response = ''
  let finish: string | undefined
  for await (const chunk of stream) {
    if (chunk.type === 'text-delta' && typeof chunk.text === 'string') response += chunk.text
    if (chunk.type === 'finish' && isRecord(chunk.reason) && typeof chunk.reason.kind === 'string') {
      finish = chunk.reason.kind
    }
  }
  if (finish !== 'stop' || !/^\s*PASS\b/i.test(response)) {
    throw new Error('compaction summary semantic probe rejected the candidate')
  }
}

function searchArgsOf(args: unknown): { readonly query: string; readonly limit: number } {
  if (!isRecord(args)) throw new Error('search_session_history requires an object argument')
  for (const key of Object.keys(args)) {
    if (key !== 'query' && key !== 'limit') throw new Error(`search_session_history does not accept "${key}"`)
  }
  if (typeof args.query !== 'string' || args.query.trim().length === 0 || args.query.length > 200) {
    throw new Error('search_session_history query must be 1-200 characters')
  }
  const limit = args.limit === undefined ? 5 : args.limit
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new Error('search_session_history limit must be an integer from 1 to 20')
  }
  return { query: args.query, limit }
}

function noteArgOf(args: unknown): string {
  if (!isRecord(args)) throw new Error('write_handoff_note requires an object argument')
  const keys = Object.keys(args)
  if (keys.length !== 1 || keys[0] !== 'note') throw new Error('write_handoff_note requires only "note"')
  if (typeof args.note !== 'string' || args.note.trim().length === 0 || args.note.length > 2000) {
    throw new Error('write_handoff_note note must be 1-2000 characters')
  }
  return args.note.trim()
}

function hasNoArguments(args: unknown): boolean {
  if (args === undefined) return true
  return isRecord(args) && Object.keys(args).length === 0
}

export function watchCompactionProtection(
  ctx: Context,
  config: Config,
  options: CompactionProtectionOptions = {},
): void {
  const host = ctx as unknown as ProtectionHost
  const store = options.notes ?? new HandoffNoteStore(resolveHandoffNotesDir())
  const readStructured = readLiveChoice<ToggleOnOff>(config.structuredCompaction, isToggleOnOff, 'on')
  const readConstraints = readLiveChoice<ToggleOnOff>(config.protectConstraints, isToggleOnOff, 'on')

  host.inject(['tools', 'agents', 'sessionController'], (raw) => {
    const scope = raw as {
      readonly tools: ToolsLike
      readonly agents: AgentsLike
      readonly sessionController: SessionControllerLike
    }
    scope.tools.register({
      name: 'new_context',
      description: 'Start a fresh conversation session for the same working directory and copy this session’s saved handoff notes into it. Use when the user wants a clean context window without condensing this one; the returned session id can be opened as the next conversation.',
      parameters: {
        type: 'object',
        properties: {
          handoff_note: {
            type: 'string',
            description: 'Optional concise handoff note to append before copying the notes to the new session.',
          },
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args, exec) {
        if (!isRecord(args)) throw new Error('new_context requires an object argument')
        for (const key of Object.keys(args)) {
          if (key !== 'handoff_note') throw new Error(`new_context does not accept "${key}"`)
        }
        const extra = args.handoff_note
        if (extra !== undefined && (typeof extra !== 'string' || extra.trim().length === 0 || extra.length > 2000)) {
          throw new Error('handoff_note must be 1-2000 characters')
        }
        const agent = exec.agent
        if (agent === undefined) throw new Error('new_context requires an active agent session')
        exec.signal.throwIfAborted()
        const notes = await store.load(agent.session.id)
        const next = [...notes]
        if (typeof extra === 'string' && !next.includes(extra.trim())) next.push(extra.trim())
        const cwd = typeof agent.session.header?.cwd === 'string' ? agent.session.header.cwd : undefined
        const created = await scope.sessionController.create(cwd === undefined ? {} : { cwd })
        await store.save(created.sessionId, next)
        return `Started new context session ${created.sessionId}${cwd === undefined ? '' : ` for ${cwd}`}; copied ${next.length} handoff note${next.length === 1 ? '' : 's'}. Open that session to continue with a clean context window.`
      },
    })
  })

  host.inject(['agents', 'agentPresets', 'tools', 'systemPrompt', 'llm'], (raw) => {
    const scope = raw as ProtectionScope
    const logger = scope.logger ?? host.logger
    const constraints = new WeakMap<SessionLike, string[]>()
    const notes = new WeakMap<SessionLike, string[]>()
    const notesLoading = new WeakMap<SessionLike, Promise<void>>()
    const seeded = new WeakSet<SessionLike>()

    const ensureNotes = (session: SessionLike): Promise<void> => {
      const existing = notesLoading.get(session)
      if (existing !== undefined) return existing
      const loading = store.load(session.id).then((loaded) => {
        notes.set(session, loaded)
      }).catch((error: unknown) => {
        notes.set(session, [])
        logger?.warn(`dsh-damping: handoff note load failed (${failureCodeOf(error)})`)
      }).finally(() => {
        notesLoading.delete(session)
      })
      notesLoading.set(session, loading)
      return loading
    }

    const rememberConstraints = (session: SessionLike, event: unknown): void => {
      if (!isRecord(event)) return
      const text = userTextOfEvent(event)
      if (text === undefined) return
      const found = extractVerbatimConstraints(text)
      if (found.length === 0) return
      const current = constraints.get(session) ?? []
      const next = [...current]
      for (const item of found) if (!next.includes(item)) next.push(item)
      if (next.length > 24) next.splice(0, next.length - 24)
      constraints.set(session, next)
    }

    const seedSession = async (session: SessionLike): Promise<void> => {
      if (seeded.has(session)) return
      seeded.add(session)
      try {
        const events = await session.readEvents()
        for (const event of events) rememberConstraints(session, event)
      } catch (error) {
        logger?.warn(`dsh-damping: constraint seed failed (${failureCodeOf(error)})`)
      }
      void ensureNotes(session)
    }

    for (const agent of scope.agents.list()) void seedSession(agent.session)

    // Session-scoped event carriers do not reach a root plugin without the global option.
    scope.on('session/created', (session) => { void seedSession(session) }, { global: true })
    scope.on('session/event', (session, event) => {
      rememberConstraints(session, event)
      if (!seeded.has(session)) void seedSession(session)
      else if (!notes.has(session) && !notesLoading.has(session)) void ensureNotes(session)
    }, { global: true })

    scope.on('llm/stream', (requestOptions, next) => {
      if (requestOptions.purpose !== 'compaction' || readStructured() !== 'on') return next()
      const original = requestOptions
      const messages = withStructuredInstruction(requestOptions.messages)
      if (messages === undefined) return next()
      requestOptions.messages = messages
      return validateSummaryStream(next(), async (summary) => {
        await probeSummaryWithLlm(scope.llm, original, summary)
      })
    })

    scope.on('compaction/summary-error', (payload, next) => {
      const agent = scope.agents.list().find(item => item.session === payload.session || item.session.id === payload.session.id)
      if (agent === undefined) return next()
      const pruner = scope.agentPresets.serviceFor(agent, 'toolResultPruner') as ToolResultPrunerLike | undefined
      if (pruner === undefined) return next()
      const before = payload.session.surface.replaceGeneration
      try {
        const result = pruner.pruneSession(payload.session)
        if (result.pruned.length > 0 && payload.session.surface.replaceGeneration > before) {
          logger?.info(`dsh-damping: summary probe fallback pruned ${result.pruned.length} tool results`)
          return true
        }
      } catch (error) {
        logger?.warn(`dsh-damping: summary probe fallback failed (${failureCodeOf(error)})`)
      }
      return next()
    })

    scope.systemPrompt.section({
      name: 'dsh-damping:protected-constraints',
      order: scope.systemPrompt.getSectionOrder('PLAN_POLICY') - 10,
      interpolate: false,
      replacement: 'Protected user constraints updated.',
      text: ({ session }) => {
        if (session === undefined || readConstraints() !== 'on') return ''
        const items = constraints.get(session) ?? []
        if (items.length === 0) return ''
        return ['Protected user constraints (verbatim; preserve and reapply):', ...items.map(item => `- ${item}`)].join('\n')
      },
    })

    scope.systemPrompt.section({
      name: 'dsh-damping:handoff-notes',
      order: scope.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX') - 50,
      interpolate: false,
      replacement: 'Handoff notes updated.',
      text: ({ session }) => {
        if (session === undefined) return ''
        const items = store.peek?.(session.id)?.notes ?? notes.get(session) ?? []
        if (items.length === 0) return ''
        return ['Handoff notes saved for this session:', ...items.map(item => `- ${item}`)].join('\n')
      },
    })

    scope.tools.register({
      name: 'search_session_history',
      description: 'Search this session’s complete durable history, including user/assistant messages, tool calls, tool results, and compaction summaries that were shadowed out of the visible context. Use to recover details lost from view after compaction. Returns bounded snippets with event sequence numbers.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Case-insensitive literal text to find.' },
          limit: { type: 'integer', minimum: 1, maximum: 20, description: 'Maximum matching events to return (default 5).' },
        },
        required: ['query'],
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args, exec) {
        const { query, limit } = searchArgsOf(args)
        const agent = exec.agent
        if (agent === undefined) throw new Error('search_session_history requires an active agent session')
        exec.signal.throwIfAborted()
        const events = await agent.session.readEvents()
        const needle = query.toLowerCase()
        const matches: string[] = []
        for (const raw of events) {
          if (matches.length >= limit) break
          if (!isRecord(raw)) continue
          const text = eventText(raw)
          if (text.length === 0) continue
          const index = text.toLowerCase().indexOf(needle)
          if (index < 0) continue
          const start = Math.max(0, index - 120)
          const end = Math.min(text.length, index + query.length + 180)
          const snippet = text.slice(start, end).replace(/\s+/g, ' ').trim()
          const seq = typeof raw.seq === 'number' ? raw.seq : '?'
          const type = typeof raw.type === 'string' ? raw.type : 'event'
          matches.push(`[seq ${seq} · ${type}] ${start > 0 ? '…' : ''}${snippet}${end < text.length ? '…' : ''}`)
        }
        exec.signal.throwIfAborted()
        return matches.length === 0
          ? `No matches for "${query}" in the full session history.`
          : `Matches for "${query}" in the full session history:\n${matches.join('\n')}`
      },
    })

    scope.tools.register({
      name: 'write_handoff_note',
      description: 'Append a durable handoff note for this session. Notes survive compaction and are injected as protected context after the visible history is condensed. Keep each note concise and self-contained.',
      parameters: {
        type: 'object',
        properties: {
          note: { type: 'string', description: 'A concise, self-contained fact, decision, or next step to preserve across context windows.' },
        },
        required: ['note'],
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args, exec) {
        const note = noteArgOf(args)
        const agent = exec.agent
        if (agent === undefined) throw new Error('write_handoff_note requires an active agent session')
        try {
          const result = await store.appendNote(agent.session.id, note, 20)
          notes.set(agent.session, [...result.state.notes])
          if (!result.added) return `Handoff note already saved (${result.state.notes.length} total).`
          return `Handoff note saved (${result.state.notes.length} total).`
        } catch (error) {
          if (error instanceof HandoffNoteLimitError) throw new Error('handoff notes are limited to 20 entries')
          throw error
        }
      },
    })

    scope.tools.register({
      name: 'read_handoff_notes',
      description: 'Read the durable handoff notes saved for this session.',
      parameters: { type: 'object', properties: {} },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args, exec) {
        if (!hasNoArguments(args)) throw new Error('read_handoff_notes takes no arguments')
        const agent = exec.agent
        if (agent === undefined) throw new Error('read_handoff_notes requires an active agent session')
        const state = await store.loadState(agent.session.id)
        notes.set(agent.session, [...state.notes])
        const current = state.notes
        if (current.length === 0) return 'No handoff notes saved for this session.'
        return current.map((note, index) => `${index + 1}. ${note}`).join('\n')
      },
    })
  })
}
