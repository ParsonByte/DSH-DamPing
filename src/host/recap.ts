
import type { Context } from '@deepseek-ai/cordis'
import {
  RECAP_MAX_OUTPUT,
  RECAP_MAX_OUTPUT_TOKENS,
  RECAP_MAX_SESSION_ID,
  RECAP_ROUTE,
  RECAP_TIMEOUT_MS,
  buildRecapMessages,
  normalizeRecapScope,
  recapLanguageOf,
  type RecapMessage,
} from '../core/recap.js'
import { agentOf, selectionOf, type AgentsLike } from './agent-selection.js'
import { failure, leaseOf, mountPostRoute, observeOf, readBody, reply } from './post-route.js'
import { buildRecapTranscript } from './recap-transcript.js'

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
    messages: readonly RecapMessage[]
    maxTokens: number
    purpose: string
    signal: AbortSignal
  }): AsyncIterable<StreamChunkLike>
}

interface ObservationLike {
  readonly cursor?: unknown
  readonly data?: { readEvents(fromSeq?: number, toSeqExclusive?: number): Promise<readonly unknown[]> }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isObservation(value: unknown): value is ObservationLike {
  return isRecord(value)
}

export function watchRecap(ctx: Context): void {
  mountPostRoute({
    ctx,
    deps: ['connection', 'agents', 'llm', 'sessionQuery'],
    path: RECAP_ROUTE,
    label: 'dsh-damping: recap route',
    handler: (c) => {
      const agents = c.get('agents') as AgentsLike | undefined
      const llm = c.get('llm') as LlmLike | undefined
      const observe = observeOf(c)
      if (agents === undefined || llm === undefined || observe === undefined) return

      return async (request: Request): Promise<Response> => {
        const read = await readBody(request)
        if (!read.ok) return read.response
        if (!isRecord(read.body)) return failure('dsh-damping/bad-request', 'body must be an object')
        const sessionId = read.body.sessionId
        if (typeof sessionId !== 'string' || sessionId.trim() === '' || sessionId.length > RECAP_MAX_SESSION_ID) {
          return failure('dsh-damping/bad-request', 'sessionId is required')
        }
        const scopeValue = read.body.scope
        const scope = scopeValue === undefined ? 'all' : normalizeRecapScope(scopeValue)
        if (scope === undefined) {
          return failure('dsh-damping/bad-request', 'scope must be all or a positive user-turn count')
        }
        const languageValue = read.body.language
        if (languageValue !== undefined && languageValue !== 'zh' && languageValue !== 'en') {
          return failure('dsh-damping/bad-request', 'language must be zh or en')
        }
        const language = recapLanguageOf(languageValue)
        const cancelled = (): Response => failure('dsh-damping/recap-cancelled', 'recap was cancelled')
        if (request.signal.aborted) return cancelled()
        const agent = agentOf(agents, sessionId)
        if (agent === undefined) return failure('dsh-damping/session-unavailable', 'session is not active')
        const selection = selectionOf(agent)
        if (selection === null) return failure('dsh-damping/model-unavailable', 'session has no active model selection')

        let observation: unknown
        try {
          observation = await observe(sessionId, { projectionMode: 'none', signal: request.signal })
        } catch {
          if (request.signal.aborted) return cancelled()
          return failure('dsh-damping/session-unavailable', 'session history is unavailable')
        }
        const release = leaseOf(observation)
        let transcript: ReturnType<typeof buildRecapTranscript>
        try {
          if (request.signal.aborted) return cancelled()
          if (!isObservation(observation) || observation.data === undefined) {
            return failure('dsh-damping/session-unavailable', 'session history is unavailable')
          }
          const cursor = observation.cursor
          if (typeof cursor !== 'number' || !Number.isFinite(cursor) || cursor < 0) {
            return failure('dsh-damping/recap-empty', 'session has no messages to recap')
          }
          const events = await observation.data.readEvents(0, cursor + 1)
          if (request.signal.aborted) return cancelled()
          transcript = buildRecapTranscript(events, scope)
        } catch {
          if (request.signal.aborted) return cancelled()
          return failure('dsh-damping/recap-failed', 'session history could not be read')
        } finally {
          release()
        }
        if (transcript.userTurns === 0) {
          return failure('dsh-damping/recap-empty', 'session has no user messages to recap')
        }
        if (request.signal.aborted) return cancelled()

        const controller = new AbortController()
        let timedOut = false
        const timer = setTimeout(() => {
          timedOut = true
          controller.abort()
        }, RECAP_TIMEOUT_MS)
        const cancel = (): void => { controller.abort() }
        if (request.signal.aborted) controller.abort()
        else request.signal.addEventListener('abort', cancel, { once: true })
        try {
          let output = ''
          let finishKind: string | undefined
          const stream = llm.stream({
            ...selection,
            messages: buildRecapMessages(transcript.text, language, scope, transcript.selectedUserTurns, transcript.truncated),
            maxTokens: RECAP_MAX_OUTPUT_TOKENS,
            purpose: 'damping-recap',
            signal: controller.signal,
          })
          for await (const chunk of stream) {
            if (chunk.type === 'text-delta' && typeof chunk.text === 'string') output += chunk.text
            if (chunk.type === 'finish' && isRecord(chunk.reason) && typeof chunk.reason.kind === 'string') {
              finishKind = chunk.reason.kind
            }
          }
          if (controller.signal.aborted) {
            return timedOut
              ? failure('dsh-damping/recap-timeout', 'recap timed out')
              : failure('dsh-damping/recap-cancelled', 'recap was cancelled')
          }
          if (finishKind !== 'stop') return failure('dsh-damping/recap-incomplete', 'recap did not complete')
          const text = output.trim()
          if (text === '') return failure('dsh-damping/recap-empty-output', 'recap returned no text')
          if (text.length > RECAP_MAX_OUTPUT) return failure('dsh-damping/recap-too-long', 'recap is too long')
          return reply({ ok: true, text, truncated: transcript.truncated })
        } catch {
          if (timedOut) return failure('dsh-damping/recap-timeout', 'recap timed out')
          if (request.signal.aborted) return failure('dsh-damping/recap-cancelled', 'recap was cancelled')
          return failure('dsh-damping/recap-failed', 'recap failed')
        } finally {
          clearTimeout(timer)
          request.signal.removeEventListener('abort', cancel)
        }
      }
    },
  })
}
