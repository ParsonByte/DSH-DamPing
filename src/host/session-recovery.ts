// DSH 0.4 reports finished requests on agent/request-finish, so recovery hooks that waterfall.

const OVERFLOW_CODE = 'CONTEXT_WINDOW_EXCEEDED'
const REJECTED_CODES = new Set(['INVALID_REQUEST'])
const REJECTED_STATUSES = new Set([400, 413, 415, 422])
const MAX_RETRIES = 1

export interface RequestFailureLike {
  readonly code?: unknown
  readonly status?: unknown
}

export interface RequestFinishReasonLike {
  readonly kind?: unknown
  readonly failure?: RequestFailureLike | undefined
}

interface ImageBlockLike {
  readonly type?: unknown
  readonly offloaded?: unknown
}

interface DerivedMessageLike {
  readonly content?: readonly ImageBlockLike[]
}

interface RecoverySessionLike {
  readonly surface?: {
    readonly nodes?: readonly unknown[]
    readonly replaceGeneration?: number
  }
  eventAt?(seq: number): unknown
  deriveEventMessage?(event: unknown): unknown
}

interface RecoveryAgentLike {
  readonly session?: RecoverySessionLike
}

interface CompactionLike {
  compactIfNeeded(
    agent: RecoveryAgentLike,
    trigger: 'context-overflow',
    signal: AbortSignal,
  ): Promise<unknown> | unknown
}

interface AgentPresetsLike {
  serviceFor(agent: RecoveryAgentLike, name: 'compaction'): unknown
}

export interface RequestFinishPayloadLike {
  readonly agent: RecoveryAgentLike
  readonly reason?: RequestFinishReasonLike
  readonly signal?: AbortSignal
}

export type RequestFinishAction = { readonly kind: 'retry'; readonly beforeResend?: () => Promise<void> } | undefined
type RequestFinishListener = (
  payload: RequestFinishPayloadLike,
  next: () => Promise<RequestFinishAction>,
) => Promise<RequestFinishAction> | RequestFinishAction
type StatusListener = (payload: { readonly agent: unknown; readonly status?: unknown }) => void

export interface SessionRecoveryContext {
  get(name: string): unknown
  on(name: 'agent/request-finish', listener: RequestFinishListener): unknown
  on(name: 'agent/status', listener: StatusListener): unknown
  logger?: { warn(message: string): void }
}

// Whether a failed request is the route-level rejection that compaction may recover.
export function rejectsBody(failure: RequestFailureLike | undefined): boolean {
  if (failure === undefined) return false
  if (failure.code === OVERFLOW_CODE) return false
  if (typeof failure.code === 'string' && REJECTED_CODES.has(failure.code)) return true
  return typeof failure.status === 'number' && REJECTED_STATUSES.has(failure.status)
}

// Whether the next request still carries an input image that has not been offloaded.
export function retainsInputImage(session: RecoverySessionLike | undefined): boolean {
  if (session === undefined) return false
  const nodes = session?.surface?.nodes
  const eventAt = session.eventAt
  const deriveEventMessage = session.deriveEventMessage
  if (!Array.isArray(nodes) || typeof eventAt !== 'function' || typeof deriveEventMessage !== 'function') {
    return false
  }
  for (const seq of nodes) {
    if (typeof seq !== 'number') continue
    let event: unknown
    try {
      event = eventAt.call(session, seq)
    } catch {
      continue
    }
    if (event === undefined || event === null) continue
    const type = (event as { type?: unknown }).type
    if (type !== 'user/message' && type !== 'tool/result') continue
    let message: unknown
    try {
      message = deriveEventMessage.call(session, event)
    } catch {
      continue
    }
    const content = (message as DerivedMessageLike | null | undefined)?.content
    if (!Array.isArray(content)) continue
    if (content.some(block => block?.type === 'image' && block.offloaded !== true)) return true
  }
  return false
}

// Install the request-finish recovery waterfall; returns its cleanup.
export function installRequestRecovery(ctx: SessionRecoveryContext): () => void {
  if (ctx === null || ctx === undefined || typeof ctx.on !== 'function') return () => {}
  const retries = new WeakMap<object, number>()
  const offFinish = ctx.on('agent/request-finish', async ({ agent, reason, signal }, next) => {
    const advance = (): Promise<RequestFinishAction> => (
      typeof next === 'function' ? next() : Promise.resolve(undefined)
    )
    if (signal?.aborted === true) return advance()
    if (signal === undefined) return advance()
    if (reason?.kind !== 'error' || !rejectsBody(reason.failure)) return advance()
    if (retainsInputImage(agent?.session)) return advance()
    const presets = ctx.get('agentPresets') as AgentPresetsLike | undefined
    const compaction = (presets?.serviceFor?.(agent, 'compaction') ?? ctx.get('compaction')) as CompactionLike | undefined
    if (compaction === undefined || compaction === null || typeof compaction.compactIfNeeded !== 'function') {
      return advance()
    }
    const key = agent as object
    const used = retries.get(key) ?? 0
    if (used >= MAX_RETRIES) return advance()
    retries.set(key, used + 1)

    const session = agent?.session
    const generation = session?.surface?.replaceGeneration
    let result: unknown
    try {
      result = await compaction.compactIfNeeded(agent, 'context-overflow', signal)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      ctx.logger?.warn(`[dsh-damping] request recovery compaction failed: ${message}`)
      return advance()
    }
    if (result === null || result === undefined) return advance()
    if (typeof generation === 'number' && typeof session?.surface?.replaceGeneration === 'number'
      && session.surface.replaceGeneration <= generation) {
      return advance()
    }
    ctx.logger?.warn('[dsh-damping] request rejected after a route-level body error; compacted once and retrying')
    return { kind: 'retry' }
  })
  const offStatus = ctx.on('agent/status', ({ agent, status }) => {
    if (status === 'idle' && agent !== null && typeof agent === 'object') retries.delete(agent)
  })
  return () => {
    try {
      if (typeof offFinish === 'function') offFinish()
      if (typeof offStatus === 'function') offStatus()
    } catch {
      // Cleanup must not break plugin disposal.
    }
  }
}
