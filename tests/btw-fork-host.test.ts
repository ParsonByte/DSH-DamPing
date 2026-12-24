import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BTW_FORK_ROUTE } from '../src/core/btw'
import { watchBtwFork } from '../src/host/btw-fork'

type Plan = {
  cut: { kind: string }
  meta: { origin: string; parentSession: string }
  beforePresetMount?: (ctx: unknown, agent: unknown) => void | Promise<void>
  afterPresetMount?: (ctx: unknown, agent: unknown) => void | Promise<void>
}
type Planner = (source: { header: { id: string; origin?: string } }) => Plan

interface HarnessOptions {
  sourceOrigin?: string
  forkError?: unknown
}

function harness(options: HarnessOptions = {}) {
  const routes: Array<{ fetch: (request: Request) => Response | Promise<Response> }> = []
  const forks: Array<{ sessionId: string; plan: Plan }> = []
  const titles: Array<{ session: unknown; title: string }> = []
  const appended: Array<{ session: unknown; type: string; data: unknown }> = []
  const cleared: unknown[] = []
  const projections: Array<{ values: Record<string, unknown> }> = [{
    values: {
      todos: [{ content: 'old', status: 'pending' }],
      plan: { active: true },
      goal: { goal: { id: 'goal-1', revision: 1 }, updatedAt: 5 },
    },
  }]
  const inheritedTodos = [{ content: 'old', status: 'pending' }]
  const session = {
    id: 'main',
    header: { id: 'main', origin: options.sourceOrigin },
    inheritedEventCount: 1,
    readEvents: async () => [{ type: 'todo/write', data: { todos: inheritedTodos } }],
    append(type: string, data: unknown) {
      appended.push({ session, type, data })
    },
  }
  const sessionController = {
    async forkSession(sessionId: string, plan: Planner): Promise<{ sessionId: string }> {
      if (options.forkError !== undefined) throw options.forkError
      const source = { header: { id: sessionId, origin: options.sourceOrigin } }
      const selected = plan(source)
      forks.push({ sessionId, plan: selected })
      await selected.beforePresetMount?.(undefined, { inbox: { clear: () => { cleared.push(sessionId) } }, session })
      await selected.afterPresetMount?.(undefined, { inbox: { clear: () => {} }, session })
      return { sessionId: 'side-1' }
    },
  }
  const sessionTitle = {
    rename(target: unknown, title: string) {
      titles.push({ session: target, title })
    },
  }
  const sessionProjections = {
    getProjections() {
      return projections.shift() ?? { values: {} }
    },
  }
  const connection = {
    fetch: {
      register(route: { fetch: (request: Request) => Response | Promise<Response> }) {
        routes.push(route)
        return () => {}
      },
    },
  }
  const services: Record<string, unknown> = { connection, sessionController, sessionTitle, sessionProjections }
  const ctx = {
    inject(_deps: string[], callback: (scope: unknown) => unknown) {
      return callback({
        get: (name: string) => services[name],
        effect: (effect: () => () => void) => effect(),
      })
    },
  }
  watchBtwFork(ctx as never)
  const route = routes[0]
  assert.ok(route)
  return { route, forks, titles, appended, cleared, sessionController, session, services }
}

function post(body: unknown): Request {
  return new Request(`http://localhost${BTW_FORK_ROUTE}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('btw fork route creates a side child through sessionController.forkSession', async () => {
  const h = harness()
  const response = await h.route.fetch(post({ sessionId: 'main', title: 'Side question' }))
  assert.deepEqual(await response.json(), { ok: true, sessionId: 'side-1' })
  assert.equal(h.forks.length, 1)
  assert.equal(h.forks[0]?.sessionId, 'main')
  assert.deepEqual(h.forks[0]?.plan.cut, { kind: 'latest-started' })
  assert.deepEqual(h.forks[0]?.plan.meta, { origin: 'side', parentSession: 'main' })
  assert.deepEqual(h.cleared, ['main'])
  assert.deepEqual(h.titles, [{ session: h.session, title: 'Side question' }])
  assert.deepEqual(h.appended.map(event => event.type).sort(), ['goal/change', 'plan/mode', 'todo/write'])
  const goal = h.appended.find(event => event.type === 'goal/change')?.data as { cleared?: { id?: string } }
  assert.equal(goal.cleared?.id, 'goal-1')
})

test('btw fork route rejects malformed requests and maps Host refusals to stable codes', async () => {
  const h = harness()
  for (const [body, code] of [
    ['not-an-object', 'dsh-damping/bad-request'],
    [{}, 'dsh-damping/bad-request'],
    [{ sessionId: '   ' }, 'dsh-damping/bad-request'],
    [{ sessionId: 'x'.repeat(257) }, 'dsh-damping/bad-request'],
  ] as const) {
    const result = await (await h.route.fetch(post(body))).json() as { ok?: boolean; error?: { code?: string } }
    assert.equal(result.ok, false)
    assert.equal(result.error?.code, code)
  }
  assert.equal(h.forks.length, 0)

  for (const [error, code] of [
    [{ code: 'session/fork-unavailable' }, 'dsh-damping/btw-no-conversation'],
    [{ code: 'gateway/bad-request' }, 'dsh-damping/btw-unavailable'],
    [{ code: 'session/not-found' }, 'dsh-damping/btw-unavailable'],
    [new Error('boom'), 'dsh-damping/btw-failed'],
  ] as const) {
    const failure = harness({ forkError: error })
    const result = await (await failure.route.fetch(post({ sessionId: 'main' }))).json() as { error?: { code?: string } }
    assert.equal(result.error?.code, code)
  }

  const refused = harness({ sourceOrigin: 'subagent' })
  const refusedResult = await (await refused.route.fetch(post({ sessionId: 'main' }))).json() as { error?: { code?: string } }
  assert.equal(refusedResult.error?.code, 'dsh-damping/btw-unavailable')
})

test('btw fork route returns a child that was created before workspace attachment failed', async () => {
  const h = harness()
  h.sessionController.forkSession = (() => Promise.reject({
    code: 'session/workspace-attach-failed',
    details: { sessionId: 'side-created', workspaceId: 'workspace-1' },
  })) as unknown as typeof h.sessionController.forkSession
  const response = await h.route.fetch(post({ sessionId: 'main' }))
  assert.deepEqual(await response.json(), { ok: true, sessionId: 'side-created' })
})
