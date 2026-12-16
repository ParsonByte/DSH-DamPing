import type { Context } from '@deepseek-ai/cordis'
import {
  PROMPT_OPTIMIZE_MAX_INPUT,
  PROMPT_OPTIMIZE_MAX_OUTPUT,
  PROMPT_OPTIMIZE_ROUTE,
  PROMPT_OPTIMIZE_TIMEOUT_MS,
  buildPromptOptimizeMessages,
  buildPromptOptimizeUserParts,
  normalizePromptOptimizeImages,
} from '../core/prompt-optimize.js'
import { failure, mountPostRoute, readBody, reply } from './post-route.js'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

interface ModelSelectionLike {
  readonly provider?: unknown
  readonly model?: unknown
  readonly reasoningEffort?: unknown
}

interface AgentLike {
  readonly session?: { readonly id?: string }
  readonly id?: string
  readonly model?: { current?(): ModelSelectionLike | undefined }
  readonly options?: ModelSelectionLike
}

interface AgentsLike {
  get?(id: string): AgentLike | undefined
  list?(): readonly AgentLike[]
}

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
    messages: ReturnType<typeof buildPromptOptimizeMessages>
    maxTokens: number
    purpose: string
    signal: AbortSignal
  }): AsyncIterable<StreamChunkLike>
}

interface AttachmentsLike {
  admitPromptContent(content: readonly unknown[]): Promise<readonly unknown[]>
}

function agentOf(agents: AgentsLike, sessionId: string): AgentLike | undefined {
  if (typeof agents.get === 'function') {
    try {
      return agents.get(sessionId)
    } catch {}
  }
  if (typeof agents.list === 'function') {
    try {
      return agents.list().find(agent => agent.id === sessionId || agent.session?.id === sessionId)
    } catch {}
  }
  return undefined
}

function selectionOf(agent: AgentLike): { provider: string; model: string; reasoningEffort?: string } | null {
  let candidate: ModelSelectionLike | undefined
  try {
    candidate = agent.model?.current?.() ?? agent.options
  } catch {
    candidate = agent.options
  }
  if (candidate === undefined) return null
  if (typeof candidate.provider !== 'string' || candidate.provider === ''
    || typeof candidate.model !== 'string' || candidate.model === '') return null
  return {
    provider: candidate.provider,
    model: candidate.model,
    ...(typeof candidate.reasoningEffort === 'string' && candidate.reasoningEffort !== ''
      ? { reasoningEffort: candidate.reasoningEffort }
      : {}),
  }
}

export function watchPromptOptimize(ctx: Context): void {
  mountPostRoute({
    ctx,
    deps: ['connection', 'agents', 'llm'],
    path: PROMPT_OPTIMIZE_ROUTE,
    label: 'dsh-damping: prompt optimize route',
    handler: (c) => {
      const agents = c.get('agents') as AgentsLike | undefined
      const llm = c.get('llm') as LlmLike | undefined
      if (agents === undefined || llm === undefined) return

      return async (request: Request): Promise<Response> => {
        const read = await readBody(request)
        if (!read.ok) return read.response
        if (!isRecord(read.body)) return failure('dsh-damping/bad-request', 'body must be an object')
        const sessionId = read.body.sessionId
        const prompt = read.body.prompt
        if (typeof sessionId !== 'string' || sessionId.trim() === '' || sessionId.length > 256) {
          return failure('dsh-damping/bad-request', 'sessionId is required')
        }
        if (typeof prompt !== 'string' || prompt.trim() === '') {
          return failure('dsh-damping/bad-request', 'prompt is required')
        }
        if (prompt.length > PROMPT_OPTIMIZE_MAX_INPUT) {
          return failure('dsh-damping/prompt-too-long', `prompt exceeds ${PROMPT_OPTIMIZE_MAX_INPUT} characters`)
        }
        const agent = agentOf(agents, sessionId)
        if (agent === undefined) return failure('dsh-damping/session-unavailable', 'session is not active')
        const selection = selectionOf(agent)
        if (selection === null) return failure('dsh-damping/model-unavailable', 'session has no active model selection')
        const parsedImages = normalizePromptOptimizeImages(read.body.images)
        if (!parsedImages.ok) return failure(parsedImages.code, parsedImages.message)

        const controller = new AbortController()
        let timedOut = false
        const timer = setTimeout(() => {
          timedOut = true
          controller.abort()
        }, PROMPT_OPTIMIZE_TIMEOUT_MS)
        const cancel = (): void => { controller.abort() }
        if (request.signal.aborted) controller.abort()
        else request.signal.addEventListener('abort', cancel, { once: true })
        try {
          let userContent: readonly unknown[] = [{ type: 'text', text: prompt }]
          if (parsedImages.images.length > 0) {
            const attachments = c.get('attachments') as AttachmentsLike | undefined
            if (attachments === undefined || typeof attachments.admitPromptContent !== 'function') {
              return failure('dsh-damping/prompt-images-unavailable', 'image attachments are unavailable')
            }
            try {
              userContent = await attachments.admitPromptContent(buildPromptOptimizeUserParts(prompt, parsedImages.images))
            } catch {
              return failure('dsh-damping/prompt-images-invalid', 'images could not be admitted for prompt optimization')
            }
          }
          let output = ''
          let finishKind: string | undefined
          const stream = llm.stream({
            ...selection,
            messages: buildPromptOptimizeMessages(prompt, userContent),
            maxTokens: 4096,
            purpose: 'damping-prompt-optimize',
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
              ? failure('dsh-damping/prompt-optimize-timeout', 'prompt optimization timed out')
              : failure('dsh-damping/prompt-optimize-cancelled', 'prompt optimization was cancelled')
          }
          if (finishKind !== 'stop') {
            return failure('dsh-damping/prompt-optimize-incomplete', 'prompt optimization did not complete')
          }
          const optimized = output.trim()
          if (optimized === '') return failure('dsh-damping/prompt-optimize-empty', 'prompt optimization returned no text')
          if (optimized.length > PROMPT_OPTIMIZE_MAX_OUTPUT) {
            return failure('dsh-damping/prompt-optimize-too-long', 'optimized prompt is too long')
          }
          return reply({ ok: true, optimized })
        } catch {
          if (timedOut) return failure('dsh-damping/prompt-optimize-timeout', 'prompt optimization timed out')
          if (request.signal.aborted) return failure('dsh-damping/prompt-optimize-cancelled', 'prompt optimization was cancelled')
          return failure('dsh-damping/prompt-optimize-failed', 'prompt optimization failed')
        } finally {
          clearTimeout(timer)
          request.signal.removeEventListener('abort', cancel)
        }
      }
    },
  })
}
