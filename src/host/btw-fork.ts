import type { Context } from '@deepseek-ai/cordis'
import { BTW_FORK_ROUTE } from '../core/btw.js'
import { failure, mountPostRoute, readBody, reply } from './post-route.js'

const BTW_FORK_MAX_SESSION_ID = 256
const BTW_FORK_MAX_TITLE = 80
const BTW_FORK_DEFAULT_TITLE = 'Side question'

interface ForkSourceLike {
  readonly header?: {
    readonly id?: unknown
    readonly origin?: unknown
  }
}

interface ForkAgentLike {
  readonly inbox?: { clear?(): void }
  readonly session?: unknown
}

interface MutableSessionLike {
  readonly inheritedEventCount?: number
  readEvents?(fromSeq?: number, toSeqExclusive?: number): Promise<readonly EventLike[]>
  append?(type: string, data: unknown): unknown
}

interface EventLike {
  readonly type?: unknown
  readonly data?: unknown
}

interface SessionProjectionsLike {
  getProjections(subject: unknown, keys: readonly string[]): { readonly values?: Record<string, unknown> }
}

interface SessionTitleLike {
  rename?(session: unknown, title: string): unknown
}

interface ForkPlanLike {
  readonly cut: { readonly kind: 'latest-started' }
  readonly meta: { readonly origin: 'side'; readonly parentSession: string }
  readonly beforePresetMount?: (ctx: unknown, agent: ForkAgentLike) => void | Promise<void>
  readonly afterPresetMount?: (ctx: unknown, agent: ForkAgentLike) => void | Promise<void>
}

type ForkPlannerLike = (source: ForkSourceLike) => ForkPlanLike

interface SessionControllerLike {
  forkSession(sessionId: string, plan: ForkPlannerLike): Promise<{ readonly sessionId?: unknown }>
}

class BtwForkRefusal extends Error {
  constructor() {
    super('a subagent or side conversation cannot start another side conversation')
    this.name = 'BtwForkRefusal'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function errorCodeOf(error: unknown): string | undefined {
  if (!isRecord(error)) return undefined
  if (typeof error.code === 'string') return error.code
  const rpc = error.rpcError
  if (isRecord(rpc) && typeof rpc.code === 'string') return rpc.code
  return undefined
}

function forkErrorDetailsOf(error: unknown): Record<string, unknown> | undefined {
  if (!isRecord(error)) return undefined
  if (isRecord(error.details)) return error.details
  const rpc = error.rpcError
  return isRecord(rpc) && isRecord(rpc.details) ? rpc.details : undefined
}

function appendEvent(session: MutableSessionLike, type: string, data: unknown): void {
  try {
    session.append?.(type, data)
  } catch {
  }
}

function applyInitialTitle(session: MutableSessionLike, title: string, titles: SessionTitleLike | undefined): void {
  try {
    if (titles !== undefined && typeof titles.rename === 'function') {
      titles.rename(session, title)
      return
    }
  } catch {
  }
  appendEvent(session, 'session/title', { title, messageSeqs: [], source: { kind: 'user' } })
}

async function dropInheritedState(
  session: MutableSessionLike,
  projections: SessionProjectionsLike | undefined,
): Promise<void> {
  let inherited: readonly EventLike[] = []
  if (typeof session.readEvents === 'function' && typeof session.inheritedEventCount === 'number') {
    try {
      inherited = await session.readEvents(0, session.inheritedEventCount)
    } catch {
    }
  }
  const lastTodo = [...inherited].reverse().find(event => event.type === 'todo/write')
  const inheritedTodos = isRecord(lastTodo?.data) && Array.isArray(lastTodo.data.todos) ? lastTodo.data.todos : []
  const hasUnfinishedTodo = inheritedTodos.some(todo => isRecord(todo) && todo.status !== 'completed')

  let values: Record<string, unknown> = {}
  if (projections !== undefined) {
    try {
      values = projections.getProjections(session, ['todos', 'plan', 'goal']).values ?? {}
    } catch {
    }
  }
  const todos = Array.isArray(values.todos) ? values.todos : []
  if (todos.length > 0 || hasUnfinishedTodo) appendEvent(session, 'todo/write', { todos: [] })

  const plan = values.plan
  if (isRecord(plan) && (plan.active === true || plan.pending === true)) {
    appendEvent(session, 'plan/mode', { active: false })
  }

  const goal = values.goal
  if (isRecord(goal) && isRecord(goal.goal)
    && typeof goal.goal.id === 'string' && typeof goal.goal.revision === 'number') {
    const updatedAt = typeof goal.updatedAt === 'number' ? goal.updatedAt : Date.now()
    appendEvent(session, 'goal/change', {
      kind: 'goal/change',
      version: 1,
      operation: 'clear',
      cleared: { id: goal.goal.id, revision: goal.goal.revision + 1 },
      clearedAt: Math.max(Date.now(), updatedAt),
    })
  }
}

export function btwForkPlan(
  source: ForkSourceLike,
  options: {
    readonly title: string
    readonly titles?: SessionTitleLike
    readonly projections?: SessionProjectionsLike
  },
): ForkPlanLike {
  const origin = source.header?.origin
  if (origin === 'subagent' || origin === 'side') throw new BtwForkRefusal()
  const parentSession = source.header?.id
  if (typeof parentSession !== 'string' || parentSession === '') throw new BtwForkRefusal()
  return {
    cut: { kind: 'latest-started' },
    meta: { origin: 'side', parentSession },
    beforePresetMount: (_agentCtx, agent) => {
      const inbox = agent.inbox
      if (inbox !== undefined && typeof inbox.clear === 'function') inbox.clear()
      if (isRecord(agent.session)) applyInitialTitle(agent.session, options.title, options.titles)
    },
    afterPresetMount: async (_agentCtx, agent) => {
      if (!isRecord(agent.session)) return
      await dropInheritedState(agent.session, options.projections)
    },
  }
}

export function watchBtwFork(ctx: Context): void {
  mountPostRoute({
    ctx,
    deps: ['connection', 'sessionController'],
    path: BTW_FORK_ROUTE,
    label: 'dsh-damping: btw fork route',
    handler: (c) => {
      const controller = c.get('sessionController') as unknown as SessionControllerLike | undefined
      if (controller === undefined || typeof controller.forkSession !== 'function') return undefined
      const titles = c.get('sessionTitle') as unknown as SessionTitleLike | undefined
      const projections = c.get('sessionProjections') as unknown as SessionProjectionsLike | undefined
      return async (request: Request): Promise<Response> => {
        const read = await readBody(request)
        if (!read.ok) return read.response
        if (!isRecord(read.body)) return failure('dsh-damping/bad-request', 'body must be an object')
        const sessionId = read.body.sessionId
        if (typeof sessionId !== 'string' || sessionId.trim() === '' || sessionId.length > BTW_FORK_MAX_SESSION_ID) {
          return failure('dsh-damping/bad-request', 'sessionId is required')
        }
        const rawTitle = read.body.title
        const title = typeof rawTitle === 'string' && rawTitle.trim() !== ''
          ? rawTitle.trim().slice(0, BTW_FORK_MAX_TITLE)
          : BTW_FORK_DEFAULT_TITLE
        try {
          const forked = await controller.forkSession(sessionId, source => btwForkPlan(source, {
            title,
            titles,
            projections,
          }))
          const childId = forked?.sessionId
          if (typeof childId !== 'string' || childId === '') {
            return failure('dsh-damping/btw-failed', 'the side conversation was not created')
          }
          return reply({ ok: true, sessionId: childId })
        } catch (error) {
          const code = errorCodeOf(error)
          if (code === 'session/workspace-attach-failed') {
            const childId = forkErrorDetailsOf(error)?.sessionId
            if (typeof childId === 'string' && childId !== '') return reply({ ok: true, sessionId: childId })
          }
          if (code === 'session/fork-unavailable') {
            return failure('dsh-damping/btw-no-conversation', 'the source conversation has no started turn')
          }
          if (code === 'gateway/bad-request' || code === 'session/not-found'
            || error instanceof BtwForkRefusal) {
            return failure('dsh-damping/btw-unavailable', 'this conversation cannot start a side conversation')
          }
          return failure('dsh-damping/btw-failed', 'the side conversation could not be started')
        }
      }
    },
  })
}
