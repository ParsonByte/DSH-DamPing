import type { Context } from '@deepseek-ai/cordis'
import {
  HANDOFF_ID_PATTERN,
  HANDOFF_MAX_EXTRA,
  HANDOFF_MAX_OUTPUT,
  HANDOFF_MAX_OUTPUT_TOKENS,
  HANDOFF_MAX_SESSION_ID,
  HANDOFF_ROUTE,
  HANDOFF_TIMEOUT_MS,
  buildHandoffMessages,
  handoffLanguageOf,
  handoffNoteWithExtra,
  type HandoffLanguage,
  type HandoffResult,
} from '../core/handoff.js'
import { agentOf, selectionOf, type AgentsLike, type AgentModelSelection } from './agent-selection.js'
import {
  HandoffNoteLimitError,
  HandoffNoteStore,
  resolveHandoffNotesDir,
  type HandoffCompletion,
  type HandoffMemo,
  type HandoffNoteState,
} from './handoff-notes.js'
import { buildRecapTranscript } from './recap-transcript.js'
import { failure, leaseOf, mountPostRoute, observeOf, readBody, reply } from './post-route.js'

interface StreamChunkLike {
  readonly type?: unknown
  readonly text?: unknown
  readonly reason?: unknown
}

interface LlmLike {
  stream(options: {
    provider: string
    model: string
    reasoningEffort?: string
    messages: ReturnType<typeof buildHandoffMessages>
    maxTokens: number
    purpose: string
    signal: AbortSignal
  }): AsyncIterable<StreamChunkLike>
}

interface ObservationLike {
  readonly cursor?: unknown
  readonly data?: { readEvents(fromSeq?: number, toSeqExclusive?: number): Promise<readonly unknown[]> }
  [Symbol.dispose]?: unknown
}

interface SessionControllerLike {
  create(request: { readonly cwd?: string; readonly workspaceId?: string }): Promise<{ readonly sessionId: string }>
}

interface WorkspaceLike {
  readonly id: string
  readonly sessionIds: readonly string[]
}

interface WorkspaceRegistryLike {
  list(): readonly WorkspaceLike[]
}

function workspaceIdOf(workspaceRegistry: WorkspaceRegistryLike | undefined, sessionId: string): string | undefined {
  try {
    const match = workspaceRegistry?.list().find(workspace =>
      typeof workspace.id === 'string' && workspace.id !== '' && workspace.sessionIds.includes(sessionId))
    return match?.id
  } catch {
    return undefined
  }
}

interface HandoffRecord {
  readonly sourceSessionId: string
  readonly handoffIds: readonly string[]
  readonly note: string
  readonly sourceNotes: readonly string[]
  readonly title: string
  readonly createdAt: number
  readonly cursor: number
  readonly reusedNote: boolean
  readonly truncated: boolean
  phase: 'note-saved' | 'session-created'
  newSessionId?: string
}

type HandoffOutcome =
  | { readonly ok: true; readonly result: HandoffResult }
  | { readonly ok: false; readonly code: string; readonly message: string; readonly noteSaved: boolean }

interface CompletedHandoff extends HandoffCompletion {
  readonly sourceSessionId: string
}

const PENDING_MAX = 32
const HANDOFF_MAX_NOTES = 20

function completedKey(sourceSessionId: string, handoffId: string): string {
  return JSON.stringify([sourceSessionId, handoffId])
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function firstText(content: unknown): string {
  if (!Array.isArray(content)) return ''
  for (const block of content) {
    if (!isRecord(block) || block.type !== 'text' || typeof block.text !== 'string') continue
    const text = block.text.trim()
    if (text !== '') return text
  }
  return ''
}

function titleOfEvents(events: readonly unknown[]): string {
  let title = ''
  let firstUser = ''
  for (const raw of events) {
    if (!isRecord(raw)) continue
    const type = raw.type
    const data = isRecord(raw.data) ? raw.data : null
    if (type === 'session/title' && data !== null && typeof data.title === 'string') {
      const value = data.title.trim()
      if (value !== '') title = value
      continue
    }
    if (type !== 'user/message' || firstUser !== '' || data === null) continue
    const source = isRecord(data.source) ? data.source : null
    if (source?.kind !== undefined && source.kind !== 'user') continue
    firstUser = firstText(data.content).replace(/\s+/gu, ' ').slice(0, 60)
  }
  return title || firstUser || 'Handoff'
}

async function currentCursorOf(
  observe: NonNullable<ReturnType<typeof observeOf>>,
  sessionId: string,
  signal: AbortSignal,
): Promise<number | undefined> {
  let observation: unknown
  try {
    observation = await observe(sessionId, { projectionMode: 'none', signal })
  } catch {
    return undefined
  }
  try {
    if (!isRecord(observation)) return undefined
    const cursor = observation.cursor
    return typeof cursor === 'number' && Number.isFinite(cursor) && cursor >= 0 ? cursor : undefined
  } finally {
    if (isRecord(observation)) leaseOf(observation)()
  }
}

function trimPending(pending: Map<string, HandoffRecord>): void {
  while (pending.size > PENDING_MAX) {
    const oldest = pending.keys().next().value
    if (oldest === undefined) break
    pending.delete(oldest)
  }
}

export interface HandoffWatchOptions {
  readonly notes?: HandoffNoteStore
}

export function watchHandoff(ctx: Context, options: HandoffWatchOptions = {}): void {
  const notes = options.notes ?? new HandoffNoteStore(resolveHandoffNotesDir())
  const completed = new Map<string, CompletedHandoff>()
  const pending = new Map<string, HandoffRecord>()
  const inFlight = new Map<string, Promise<HandoffOutcome>>()

  const generateNote = async (
    agents: AgentsLike,
    llm: LlmLike,
    observe: NonNullable<ReturnType<typeof observeOf>>,
    sessionId: string,
    extra: string,
    language: HandoffLanguage,
    prior: HandoffMemo | undefined,
    requestSignal: AbortSignal,
  ): Promise<{ note: string; title: string; cursor: number; reused: boolean; truncated: boolean } | HandoffOutcome> => {
    const agent = agentOf(agents, sessionId)
    if (agent === undefined) {
      return { ok: false, code: 'dsh-damping/session-unavailable', message: 'session is not active', noteSaved: false }
    }
    const selection: AgentModelSelection | null = selectionOf(agent)
    if (selection === null) {
      return { ok: false, code: 'dsh-damping/model-unavailable', message: 'session has no active model selection', noteSaved: false }
    }
    let observation: unknown
    try {
      observation = await observe(sessionId, { projectionMode: 'none', signal: requestSignal })
    } catch {
      return { ok: false, code: 'dsh-damping/session-unavailable', message: 'session history is unavailable', noteSaved: false }
    }
    let transcript: ReturnType<typeof buildRecapTranscript>
    try {
      if (!isRecord(observation) || !isRecord(observation.data)
        || typeof observation.data.readEvents !== 'function') {
        return { ok: false, code: 'dsh-damping/session-unavailable', message: 'session history is unavailable', noteSaved: false }
      }
      const cursor = observation.cursor
      if (typeof cursor !== 'number' || !Number.isFinite(cursor) || cursor < 0) {
        return { ok: false, code: 'dsh-damping/handoff-empty', message: 'session has no messages to hand off', noteSaved: false }
      }
      const events = await observation.data.readEvents(0, cursor + 1)
      const title = titleOfEvents(events)
      if (prior !== undefined && prior.cursor >= 0 && prior.cursor === cursor && prior.language === language) {
        return {
          note: handoffNoteWithExtra(prior.note, extra),
          title,
          cursor,
          reused: true,
          truncated: prior.truncated === true,
        }
      }
      transcript = buildRecapTranscript(events, 'all')
      if (transcript.userTurns === 0) {
        return { ok: false, code: 'dsh-damping/handoff-empty', message: 'session has no user messages to hand off', noteSaved: false }
      }
      const controller = new AbortController()
      let timedOut = false
      const timer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, HANDOFF_TIMEOUT_MS)
      const cancel = (): void => { controller.abort() }
      if (requestSignal.aborted) controller.abort()
      else requestSignal.addEventListener('abort', cancel, { once: true })
      try {
        let output = ''
        let finishKind: string | undefined
        const stream = llm.stream({
          ...selection,
          messages: buildHandoffMessages(transcript.text, language),
          maxTokens: HANDOFF_MAX_OUTPUT_TOKENS,
          purpose: 'damping-handoff',
          signal: controller.signal,
        })
        for await (const chunk of stream) {
          if (chunk.type === 'text-delta' && typeof chunk.text === 'string') output += chunk.text
          if (chunk.type === 'finish' && isRecord(chunk.reason) && typeof chunk.reason.kind === 'string') {
            finishKind = chunk.reason.kind
          }
        }
        if (controller.signal.aborted) {
          return {
            ok: false,
            code: timedOut ? 'dsh-damping/handoff-timeout' : 'dsh-damping/handoff-cancelled',
            message: timedOut ? 'handoff note timed out' : 'handoff note was cancelled',
            noteSaved: false,
          }
        }
        if (finishKind !== 'stop') {
          return { ok: false, code: 'dsh-damping/handoff-incomplete', message: 'handoff note did not complete', noteSaved: false }
        }
        const base = output.trim()
        if (base === '') {
          return { ok: false, code: 'dsh-damping/handoff-empty-output', message: 'handoff note returned no text', noteSaved: false }
        }
        if (base.length > HANDOFF_MAX_OUTPUT) {
          return { ok: false, code: 'dsh-damping/handoff-too-long', message: 'handoff note is too long', noteSaved: false }
        }
        return {
          note: handoffNoteWithExtra(base, extra),
          title,
          cursor,
          reused: false,
          truncated: transcript.truncated,
        }
      } catch {
        if (timedOut) {
          return { ok: false, code: 'dsh-damping/handoff-timeout', message: 'handoff note timed out', noteSaved: false }
        }
        if (requestSignal.aborted) {
          return { ok: false, code: 'dsh-damping/handoff-cancelled', message: 'handoff note was cancelled', noteSaved: false }
        }
        return { ok: false, code: 'dsh-damping/handoff-failed', message: 'handoff note failed', noteSaved: false }
      } finally {
        clearTimeout(timer)
        requestSignal.removeEventListener('abort', cancel)
      }
    } catch {
      return { ok: false, code: 'dsh-damping/handoff-failed', message: 'session history could not be read', noteSaved: false }
    } finally {
      if (isRecord(observation)) leaseOf(observation)()
    }
  }

  const runOnce = async (
    agents: AgentsLike,
    llm: LlmLike,
    observe: NonNullable<ReturnType<typeof observeOf>>,
    sessionController: SessionControllerLike,
    workspaceRegistry: WorkspaceRegistryLike | undefined,
    input: { sessionId: string; extra: string; handoffId: string; language: HandoffLanguage; signal: AbortSignal },
  ): Promise<HandoffOutcome> => {
    let state: HandoffNoteState
    try {
      state = await notes.loadState(input.sessionId)
    } catch {
      return { ok: false, code: 'dsh-damping/handoff-notes-failed', message: 'handoff notes could not be loaded', noteSaved: false }
    }
    // Always compare against the current source cursor, including when a
    // previous attempt left a pending record. A retry after the user kept
    // working must not silently reuse the stale note.
    const generated = await generateNote(
      agents, llm, observe, input.sessionId, input.extra, input.language, state.handoff, input.signal,
    )
    if ('ok' in generated) return generated
    if (input.signal.aborted) {
      return { ok: false, code: 'dsh-damping/handoff-cancelled', message: 'handoff was cancelled', noteSaved: false }
    }
    let saved: HandoffNoteState
    try {
      saved = await notes.replaceAutomaticNote(input.sessionId, {
        note: generated.note,
        cursor: generated.cursor,
        language: input.language,
        ...(generated.truncated ? { truncated: true } : {}),
      }, HANDOFF_MAX_NOTES)
    } catch (error) {
      if (error instanceof HandoffNoteLimitError) {
        return { ok: false, code: 'dsh-damping/handoff-note-limit', message: 'handoff notes are limited to 20 entries', noteSaved: false }
      }
      return { ok: false, code: 'dsh-damping/handoff-notes-failed', message: 'handoff notes could not be saved', noteSaved: false }
    }
    const current = pending.get(input.sessionId)
    const handoffIds = current === undefined || current.handoffIds.includes(input.handoffId)
      ? current?.handoffIds ?? [input.handoffId]
      : [...current.handoffIds, input.handoffId]
    let record: HandoffRecord = {
      ...(current ?? { phase: 'note-saved' as const }),
      sourceSessionId: input.sessionId,
      handoffIds,
      note: generated.note,
      sourceNotes: [...saved.notes],
      title: generated.title,
      createdAt: current?.createdAt ?? Date.now(),
      cursor: generated.cursor,
      reusedNote: generated.reused,
      truncated: generated.truncated,
    }
    pending.set(input.sessionId, record)
    trimPending(pending)
    if (input.signal.aborted) {
      return { ok: false, code: 'dsh-damping/handoff-cancelled', message: 'handoff was cancelled', noteSaved: true }
    }
    if (record.phase === 'note-saved') {
      let created: { readonly sessionId: string }
      try {
        const agent = agentOf(agents, input.sessionId)
        const cwd = typeof agent?.session?.header?.cwd === 'string' ? agent.session.header.cwd : undefined
        const workspaceId = workspaceIdOf(workspaceRegistry, input.sessionId)
        created = await sessionController.create(workspaceId !== undefined
          ? { workspaceId }
          : cwd === undefined ? {} : { cwd })
      } catch {
        return { ok: false, code: 'dsh-damping/handoff-session-failed', message: 'new session could not be created', noteSaved: true }
      }
      record = { ...record, phase: 'session-created', newSessionId: created.sessionId }
      pending.set(input.sessionId, record)
    }
    if (record.newSessionId === undefined) {
      return { ok: false, code: 'dsh-damping/handoff-session-failed', message: 'new session is unavailable', noteSaved: true }
    }
    let copiedNotes = [...record.sourceNotes]
    try {
      const latest = await notes.loadState(input.sessionId)
      if (latest.notes.includes(record.note)) copiedNotes = [...latest.notes]
    } catch {}
    let savedNotes = copiedNotes
    try {
      const merged = await notes.mergeCopiedNotes(record.newSessionId, copiedNotes, {
        note: record.note,
        cursor: -1,
        language: input.language,
        ...(record.truncated ? { truncated: true } : {}),
      }, HANDOFF_MAX_NOTES)
      savedNotes = [...merged.notes]
    } catch {
      return { ok: false, code: 'dsh-damping/handoff-note-copy-failed', message: 'handoff notes could not be copied to the new session', noteSaved: true }
    }
    const result: HandoffResult = {
      sessionId: record.newSessionId,
      title: record.title,
      noteSaved: true,
      copiedNotes: savedNotes.length,
      ...(record.reusedNote ? { reusedNote: true } : {}),
      coveredThroughSeq: record.cursor,
      ...(record.truncated ? { transcriptTruncated: true } : {}),
    }
    pending.delete(input.sessionId)
    const completions: HandoffCompletion[] = record.handoffIds.map(handoffId => ({
      handoffId,
      result,
      extra: input.extra,
      language: input.language,
    }))
    for (const completion of completions) {
      completed.set(completedKey(input.sessionId, completion.handoffId), {
        ...completion,
        sourceSessionId: input.sessionId,
      })
    }
    try {
      await notes.recordCompleted(input.sessionId, completions)
    } catch {}
    return { ok: true, result }
  }

  const run = async (
    agents: AgentsLike,
    llm: LlmLike,
    observe: NonNullable<ReturnType<typeof observeOf>>,
    sessionController: SessionControllerLike,
    workspaceRegistry: WorkspaceRegistryLike | undefined,
    input: { sessionId: string; extra: string; handoffId: string; language: HandoffLanguage; signal: AbortSignal },
  ): Promise<HandoffOutcome> => {
    const doneKey = completedKey(input.sessionId, input.handoffId)
    let done = completed.get(doneKey)
    if (done === undefined) {
      try {
        const state = await notes.loadState(input.sessionId)
        const saved = state.completed?.find(entry => entry.handoffId === input.handoffId)
        if (saved !== undefined) {
          done = { ...saved, sourceSessionId: input.sessionId }
          completed.set(doneKey, done)
        }
      } catch {}
    }
    while (done !== undefined && done.sourceSessionId === input.sessionId
      && done.extra === input.extra && done.language === input.language) {
      const covered = done.result.coveredThroughSeq
      const cursor = await currentCursorOf(observe, input.sessionId, input.signal)
      if (covered === undefined || cursor === undefined || cursor <= covered) {
        return { ok: true, result: { ...done.result, alreadyExisted: true } }
      }
      const latest = completed.get(doneKey)
      if (latest !== done) {
        done = latest
        continue
      }
      completed.delete(doneKey)
      break
    }
    const active = inFlight.get(input.sessionId)
    if (active !== undefined) {
      return { ok: false, code: 'dsh-damping/handoff-busy', message: 'another handoff is in progress', noteSaved: pending.has(input.sessionId) }
    }
    const operation = runOnce(agents, llm, observe, sessionController, workspaceRegistry, input)
    inFlight.set(input.sessionId, operation)
    try {
      return await operation
    } finally {
      if (inFlight.get(input.sessionId) === operation) inFlight.delete(input.sessionId)
    }
  }

  mountPostRoute({
    ctx,
    deps: ['connection', 'agents', 'llm', 'sessionQuery', 'sessionController', 'workspaceRegistry'],
    path: HANDOFF_ROUTE,
    label: 'dsh-damping: handoff route',
    handler: (c) => {
      const agents = c.get('agents') as AgentsLike | undefined
      const llm = c.get('llm') as LlmLike | undefined
      const observe = observeOf(c)
      const sessionController = c.get('sessionController') as SessionControllerLike | undefined
      const workspaceRegistry = c.get('workspaceRegistry') as WorkspaceRegistryLike | undefined
      if (agents === undefined || llm === undefined || observe === undefined || sessionController === undefined) return
      return async (request: Request): Promise<Response> => {
        const read = await readBody(request)
        if (!read.ok) return read.response
        if (!isRecord(read.body)) return failure('dsh-damping/bad-request', 'body must be an object')
        const sessionId = read.body.sessionId
        if (typeof sessionId !== 'string' || sessionId.trim() === '' || sessionId.length > HANDOFF_MAX_SESSION_ID) {
          return failure('dsh-damping/bad-request', 'sessionId is required')
        }
        const handoffId = read.body.handoffId
        if (typeof handoffId !== 'string' || !HANDOFF_ID_PATTERN.test(handoffId)) {
          return failure('dsh-damping/bad-request', 'handoffId is required')
        }
        const rawExtra = read.body.extra
        if (rawExtra !== undefined && typeof rawExtra !== 'string') {
          return failure('dsh-damping/bad-request', 'extra must be a string')
        }
        const extra = rawExtra === undefined ? '' : rawExtra.trim()
        if (extra.length > HANDOFF_MAX_EXTRA) {
          return failure('dsh-damping/bad-request', 'extra is too long')
        }
        const languageValue = read.body.language
        if (languageValue !== undefined && languageValue !== 'zh' && languageValue !== 'en') {
          return failure('dsh-damping/bad-request', 'language must be zh or en')
        }
        const language = handoffLanguageOf(languageValue)
        let outcome: HandoffOutcome
        try {
          outcome = await run(agents, llm, observe, sessionController, workspaceRegistry, {
            sessionId, extra, handoffId, language, signal: request.signal,
          })
        } catch {
          return failure('dsh-damping/handoff-failed', 'handoff failed')
        }
        if (!outcome.ok) {
          return reply({ ok: false, error: { code: outcome.code, message: outcome.message, noteSaved: outcome.noteSaved } })
        }
        return reply({ ok: true, result: outcome.result })
      }
    },
  })
}
