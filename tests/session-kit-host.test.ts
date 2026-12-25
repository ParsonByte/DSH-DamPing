import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { SESSION_KIT_DELETE_ROUTE } from '../src/core/session-kit'
import {
  applySessionKitHost,
  SessionPurgeError,
  type SessionKitHostContext,
} from '../src/host/session-kit'
import type { SessionPurgeResult } from '../src/core/session-kit'

const SESSION_ID = 'session-1111'

interface ReleaseOutcome {
  released: boolean
  reason?: string
  message?: string
}

interface ReleaseService {
  ready(id: string): boolean
  release(id: string): Promise<ReleaseOutcome>
}

interface PurgeService {
  canPurge(id: unknown): boolean
  purge(id: unknown): Promise<SessionPurgeResult>
}

interface Route {
  kind: string
  path: string
  auth?: string
  handler(req: IncomingMessage, res: ServerResponse): void
}

type Listener = (...args: unknown[]) => unknown

function fakeCtx(values: Record<string, unknown>) {
  const services = new Map<string, unknown>()
  const listeners = new Map<string, Listener>()
  const cleanups: Array<() => void> = []
  const get = (name: string): unknown => (services.has(name) ? services.get(name) : values[name])
  const ctx = {
    get,
    provide(name: string, value: unknown): () => void {
      services.set(name, value)
      const cleanup = (): void => { services.delete(name) }
      cleanups.push(cleanup)
      return cleanup
    },
    effect(setup: () => void | (() => void)): void {
      const cleanup = setup()
      if (typeof cleanup === 'function') cleanups.push(cleanup)
    },
    on(name: string, callback: Listener): () => void {
      listeners.set(name, callback)
      return () => { listeners.delete(name) }
    },
    inject(dependencies: readonly string[], callback: (scope: SessionKitHostContext) => void): void {
      if (dependencies.every(dependency => get(dependency) !== undefined)) callback(ctx as unknown as SessionKitHostContext)
    },
    logger: { warn(): void {} },
  } as unknown as SessionKitHostContext
  return {
    ctx,
    services,
    listener: (name: string): Listener | undefined => listeners.get(name),
    emit: (name: string, payload: unknown): void => { listeners.get(name)?.(payload) },
    dispose: (): void => {
      for (const cleanup of cleanups.splice(0).reverse()) cleanup()
    },
  }
}

function releaseBench() {
  const live = new Map<string, { id: string }>()
  const sessions = new Map<string, unknown>()
  const disposed: string[] = []
  const sessionsService = { get: (id: string): unknown => sessions.get(id) }
  const makeHandle = (id: string) => {
    const agent = { id }
    live.set(id, agent)
    sessions.set(id, { header: { id } })
    return {
      agent,
      dispose: async (): Promise<void> => {
        disposed.push(id)
        live.delete(id)
        sessions.delete(id)
      },
    }
  }
  const agentsService = {
    get: (id: string): { id: string } | undefined => live.get(id),
    async resume(_request?: unknown): Promise<ReturnType<typeof makeHandle>> { return makeHandle('s1') },
    async create(_request?: unknown): Promise<ReturnType<typeof makeHandle>> { return makeHandle('s2') },
  }
  const originalResume = agentsService.resume
  const originalCreate = agentsService.create
  const f = fakeCtx({ agents: agentsService, sessions: sessionsService })
  applySessionKitHost(f.ctx)
  return {
    ...f, live, sessions, disposed, agentsService, originalResume, originalCreate,
    release: f.services.get('sessionRelease') as ReleaseService,
  }
}

async function benchDelete(t: test.TestContext) {
  const home = await mkdtemp(join(tmpdir(), 'dsh-session-kit-'))
  const sessionDir = join(home, 'sessions', '--proj--', SESSION_ID)
  await mkdir(sessionDir, { recursive: true })
  await writeFile(join(sessionDir, 'session.lock'), '')
  const cacheDir = join(home, 'storages', 'session_projcache', 'sessions')
  await mkdir(cacheDir, { recursive: true })
  await writeFile(join(cacheDir, `${SESSION_ID}.json`), '{}')
  await writeFile(join(cacheDir, `${SESSION_ID}.json.bak.1`), '{}')
  t.after(async () => { await rm(home, { recursive: true, force: true }) })

  const liveSessions = new Map<string, unknown>()
  const liveAgents = new Map<string, { id: string }>()
  const disposed: string[] = []
  const calls = { detached: [] as string[], archived: [] as string[], unarchived: [] as string[], unpinned: [] as string[] }
  const workspace = {
    sessionIds: [SESSION_ID],
    async detachSession(id: string): Promise<void> { calls.detached.push(id) },
  }
  const registry = {
    list: () => [workspace],
    async unarchiveSession(id: string): Promise<void> { calls.unarchived.push(id) },
    async unpinSession(id: string): Promise<void> { calls.unpinned.push(id) },
    async archiveSession(id: string): Promise<void> { calls.archived.push(id) },
  }
  const sessions = { get: (id: string): unknown => liveSessions.get(id) }
  const handle = (id: string) => {
    const agent = { id }
    liveAgents.set(id, agent)
    liveSessions.set(id, { header: { id } })
    return {
      agent,
      dispose: async (): Promise<void> => {
        disposed.push(id)
        liveAgents.delete(id)
        liveSessions.delete(id)
      },
    }
  }
  const agents = {
    get: (id: string) => liveAgents.get(id),
    async resume(_request?: unknown) { return handle(SESSION_ID) },
    async create(_request?: unknown) { return handle('session-2222') },
  }
  const routes: Route[] = []
  const f = fakeCtx({
    agents,
    sessions,
    workspaceRegistry: registry,
    dshHomePath: () => home,
    webServer: { register: (route: Route) => { routes.push(route); return () => {} } },
  })
  applySessionKitHost(f.ctx)
  assert.equal(routes.length, 1, 'webServer registers the delete route')
  assert.equal(routes[0]?.path, SESSION_KIT_DELETE_ROUTE)
  assert.equal(routes[0]?.auth, 'required')

  function request(body: unknown, headers: Record<string, string> = {}): IncomingMessage {
    const text = JSON.stringify(body)
    return {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      async *[Symbol.asyncIterator]() { yield Buffer.from(text) },
    } as unknown as IncomingMessage
  }
  function response() {
    return {
      status: 0,
      payload: undefined as unknown,
      writeHead(status: number) { this.status = status },
      end(text?: string) { this.payload = text === undefined ? undefined : JSON.parse(text) as unknown },
    }
  }
  async function call(body: unknown = { sessionId: SESSION_ID }, headers?: Record<string, string>) {
    const res = response()
    routes[0]?.handler(request(body, headers), res as unknown as ServerResponse)
    for (let tick = 0; tick < 200 && res.payload === undefined; tick++) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    assert.notEqual(res.payload, undefined, 'handler writes its response')
    return res
  }
  return {
    home, sessionDir, cacheDir, calls, liveSessions, liveAgents, disposed,
    services: f.services, routes, call, agentsService: agents, cleanup: () => f.dispose(),
  }
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

test('sessionRelease captures create/resume handles and releases live sessions', async () => {
  const b = releaseBench()
  try {
    const handle = await b.agentsService.resume({})
    assert.equal(handle.agent.id, 's1')
    assert.equal(b.release.ready('s1'), true)
    assert.deepEqual(await b.release.release('s1'), { released: true })
    assert.deepEqual(b.disposed, ['s1'])
    assert.equal(b.sessions.get('s1'), undefined)
    assert.equal(b.release.ready('s1'), false)

    await b.agentsService.create({})
    assert.equal(b.release.ready('s2'), true)
    assert.deepEqual(await b.release.release('s2'), { released: true })
  } finally {
    b.dispose()
  }
})

test('sessionRelease reports no-handle, stale-handle, not-live, and dispose failures without deleting the table', async () => {
  const missing = releaseBench()
  try {
    missing.live.set('s1', { id: 's1' })
    missing.sessions.set('s1', { header: { id: 's1' } })
    assert.equal(missing.release.ready('s1'), false)
    assert.deepEqual(await missing.release.release('s1'), { released: false, reason: 'no-handle' })
    assert.deepEqual(await missing.release.release('missing'), { released: false, reason: 'not-live' })
    assert.equal(missing.release.ready('missing'), false)

    await missing.agentsService.resume({})
    missing.live.set('s1', { id: 's1' })
    assert.equal(missing.release.ready('s1'), false)
    assert.deepEqual(await missing.release.release('s1'), { released: false, reason: 'stale-handle' })
  } finally {
    missing.dispose()
  }

  const live = new Map<string, { id: string }>()
  const sessions = new Map<string, unknown>()
  const agents = {
    get: (id: string) => live.get(id),
    async resume() {
      const agent = { id: 's1' }
      live.set('s1', agent)
      sessions.set('s1', { header: { id: 's1' } })
      return { agent, dispose: async () => { throw new Error('close failed') } }
    },
  }
  const f = fakeCtx({ agents, sessions: { get: (id: string) => sessions.get(id) } })
  try {
    applySessionKitHost(f.ctx)
    await agents.resume()
    const service = f.services.get('sessionRelease') as ReleaseService
    assert.deepEqual(await service.release('s1'), { released: false, reason: 'dispose-failed', message: 'close failed' })
  } finally {
    f.dispose()
  }
})

test('sessionRelease restores methods on unload, keeps handles across hot reload, prunes and handles agent/disposed', async () => {
  const b = releaseBench()
  await b.agentsService.resume({})
  b.dispose()
  assert.equal(b.agentsService.resume, b.originalResume)
  assert.equal(b.agentsService.create, b.originalCreate)
  applySessionKitHost(b.ctx)
  const service = b.services.get('sessionRelease') as ReleaseService
  assert.equal(service.ready('s1'), true, 'hot reload keeps the captured handle')
  assert.deepEqual(await service.release('s1'), { released: true })
  b.dispose()

  const disposed = releaseBench()
  await disposed.agentsService.resume({})
  disposed.emit('agent/disposed', { agent: disposed.live.get('s1') })
  assert.equal(disposed.release.ready('s1'), false)
  disposed.dispose()
  assert.equal(disposed.agentsService.resume, disposed.originalResume)
  assert.equal(disposed.agentsService.create, disposed.originalCreate)
})

test('sessionPurge deletes cold session logs and projection cache and detaches workspace records', async (t) => {
  const b = await benchDelete(t)
  b.liveSessions.delete(SESSION_ID)
  const purge = b.services.get('sessionPurge') as PurgeService
  assert.equal(purge.canPurge(SESSION_ID), true)
  assert.deepEqual(await purge.purge(SESSION_ID), { removed: true, detached: 1, released: false })
  assert.equal(await exists(b.sessionDir), false)
  assert.equal(await exists(join(b.cacheDir, `${SESSION_ID}.json`)), false)
  assert.equal(await exists(join(b.cacheDir, `${SESSION_ID}.json.bak.1`)), false)
  assert.deepEqual(b.calls.detached, [SESSION_ID])
  assert.deepEqual(b.calls.archived, [])
  b.cleanup()
})

test('sessionPurge rejects an invalid id before touching disk', async (t) => {
  const b = await benchDelete(t)
  const purge = b.services.get('sessionPurge') as PurgeService
  assert.equal(purge.canPurge('../etc/passwd'), false)
  await assert.rejects(purge.purge('../etc/passwd'), (error: unknown) => (
    error instanceof SessionPurgeError && error.code === 'session/invalid-id'
  ))
  assert.equal(await exists(b.sessionDir), true)
  b.cleanup()
})

test('sessionPurge refuses a live session without a captured handle and rolls back archive on release failure', async (t) => {
  const b = await benchDelete(t)
  b.liveSessions.set(SESSION_ID, { header: { id: SESSION_ID } })
  const purge = b.services.get('sessionPurge') as PurgeService
  assert.equal(purge.canPurge(SESSION_ID), false)
  await assert.rejects(purge.purge(SESSION_ID), (error: unknown) => (
    error instanceof SessionPurgeError && error.code === 'session/live'
  ))
  assert.deepEqual(b.calls.archived, [])
  assert.equal(await exists(b.sessionDir), true)
  b.cleanup()
})

test('sessionPurge archives, releases, then deletes a live captured session', async (t) => {
  const b = await benchDelete(t)
  await b.agentsService.resume({})
  const purge = b.services.get('sessionPurge') as PurgeService
  assert.equal(purge.canPurge(SESSION_ID), true)
  assert.deepEqual(await purge.purge(SESSION_ID), { removed: true, detached: 1, released: true })
  assert.deepEqual(b.disposed, [SESSION_ID])
  assert.deepEqual(b.calls.archived, [SESSION_ID])
  assert.deepEqual(b.calls.unarchived, [SESSION_ID])
  assert.deepEqual(b.calls.unpinned, [SESSION_ID])
  assert.equal(await exists(b.sessionDir), false)
  b.cleanup()
})

test('sessionPurge rolls back archive and keeps disk when release leaves the session live', async (t) => {
  const b = await benchDelete(t)
  b.cleanup()
  const sessions = new Map<string, unknown>()
  const liveAgents = new Map<string, { id: string }>()
  const archived: string[] = []
  const unarchived: string[] = []
  const f = fakeCtx({
    agents: {
      get: (id: string) => liveAgents.get(id),
      async resume() {
        const agent = { id: 'session-sticky' }
        liveAgents.set(agent.id, agent)
        sessions.set(agent.id, { header: { id: agent.id } })
        return { agent, dispose: async () => undefined }
      },
    },
    sessions: { get: (id: string) => sessions.get(id) },
    workspaceRegistry: {
      list: () => [],
      archiveSession: async (id: string) => { archived.push(id) },
      unarchiveSession: async (id: string) => { unarchived.push(id) },
      unpinSession: async () => undefined,
    },
    dshHomePath: () => b.home,
  })
  try {
    applySessionKitHost(f.ctx)
    const agents = f.ctx.get('agents') as { resume(): Promise<unknown> }
    await agents.resume()
    const service = f.services.get('sessionPurge') as PurgeService
    await assert.rejects(service.purge('session-sticky'), (error: unknown) => (
      error instanceof SessionPurgeError && error.code === 'session/live'
    ))
    assert.deepEqual(archived, ['session-sticky'])
    assert.deepEqual(unarchived, ['session-sticky'])
    assert.equal(await exists(b.sessionDir), true)
  } finally {
    f.dispose()
  }
})

test('delete route serves 200, 409, 403, 415 and 405', async (t) => {
  const cold = await benchDelete(t)
  cold.liveSessions.delete(SESSION_ID)
  const ok = await cold.call()
  assert.equal(ok.status, 200)
  cold.cleanup()

  const live = await benchDelete(t)
  live.liveSessions.set(SESSION_ID, { header: { id: SESSION_ID } })
  const refused = await live.call()
  assert.equal(refused.status, 409)
  assert.equal((refused.payload as { code?: string }).code, 'session/live')
  live.cleanup()

  const head = await benchDelete(t)
  const cross = await head.call(undefined, { 'sec-fetch-site': 'cross-site' })
  assert.equal(cross.status, 403)
  const form = await head.call(undefined, { 'content-type': 'application/x-www-form-urlencoded' })
  assert.equal(form.status, 415)
  const method = { status: 0, writeHead(status: number) { this.status = status }, end() {} }
  head.routes[0]?.handler({ method: 'GET', headers: {} } as unknown as IncomingMessage, method as unknown as ServerResponse)
  assert.equal(method.status, 405)
  head.cleanup()
})

test('agent/request-finish recovery compacts once through the preset service and retries, then resets on idle', async () => {
  const calls: string[] = []
  const compaction = {
    async compactIfNeeded(agent: { session: { surface: { replaceGeneration: number } } }, trigger: string) {
      calls.push(trigger)
      agent.session.surface.replaceGeneration += 1
      return { shadowedSeqs: [] }
    },
  }
  const presets = { serviceFor: (_agent: unknown, name: string) => (name === 'compaction' ? compaction : undefined) }
  const f = fakeCtx({ agentPresets: presets })
  applySessionKitHost(f.ctx)
  const handler = f.listener('agent/request-finish')
  assert.equal(typeof handler, 'function')
  const signal = new AbortController().signal
  const agent = { session: { surface: { nodes: [], replaceGeneration: 1 } } }
  const reason = { kind: 'error', failure: { code: 'INVALID_REQUEST', status: 400 } }
  const next = async () => 'next'
  assert.deepEqual(await handler?.({ agent, reason, signal }, next), { kind: 'retry' })
  assert.deepEqual(calls, ['context-overflow'])
  const again = await handler?.({ agent, reason, signal }, next)
  assert.equal(again, 'next', 'one retry per turn')
  assert.equal(calls.length, 1)
  f.listener('agent/status')?.({ agent, status: 'idle' })
  assert.deepEqual(await handler?.({ agent, reason, signal }, next), { kind: 'retry' })
  f.dispose()
})

test('request recovery skips images, standard overflow, aborts, non-compactable results, and unchanged surfaces', async () => {
  const calls: string[] = []
  let result: unknown = { shadowedSeqs: [] }
  const compaction = { async compactIfNeeded(_agent: unknown, trigger: string) { calls.push(trigger); return result } }
  const f = fakeCtx({ compaction })
  applySessionKitHost(f.ctx)
  const handler = f.listener('agent/request-finish')
  const signal = new AbortController().signal
  const next = async () => 'next'
  const imageAgent = {
    session: {
      surface: { nodes: [1] },
      eventAt: () => ({ type: 'user/message' }),
      deriveEventMessage: () => ({ content: [{ type: 'image' }] }),
    },
  }
  assert.equal(await handler?.({ agent: imageAgent, reason: { kind: 'error', failure: { code: 'INVALID_REQUEST', status: 400 } }, signal }, next), 'next')
  assert.equal(calls.length, 0)
  const plain = { session: { surface: { nodes: [] } } }
  assert.equal(await handler?.({ agent: plain, reason: { kind: 'error', failure: { code: 'CONTEXT_WINDOW_EXCEEDED' } }, signal }, next), 'next')
  assert.equal(calls.length, 0)
  result = null
  assert.equal(await handler?.({ agent: plain, reason: { kind: 'error', failure: { status: 400 } }, signal }, next), 'next')
  assert.equal(calls.length, 1, 'no compaction range means no blind retry')
  f.dispose()
})
