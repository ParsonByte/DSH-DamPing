import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { OVERVIEW_ROUTE } from '../src/core/overview'
import { OverviewService, type OverviewCatalog, type OverviewObservation, type OverviewSource } from '../src/host/overview'
import { handleOverviewRequest } from '../src/host/overview-http'

const NOW = new Date(2026, 11, 16, 12, 30, 20).getTime()
const TODAY = new Date(NOW)
TODAY.setHours(0, 0, 0, 0)

function at(dayOffset: number, hour: number, minute = 0): number {
  const date = new Date(TODAY)
  date.setDate(date.getDate() + dayOffset)
  date.setHours(hour, minute, 0, 0)
  return date.getTime()
}

function usage(input: number, output: number, cacheRead: number, cacheWrite: number): Record<string, number> {
  return {
    inputTokens: input,
    outputTokens: output,
    cacheReadTokens: cacheRead,
    cacheWriteTokens: cacheWrite,
    totalTokens: input + output + cacheRead + cacheWrite,
  }
}

function messageEvent(
  time: number,
  tokens: unknown,
  provider = 'deepseek-account',
  model = 'deepseek-flash',
): Record<string, unknown> {
  return {
    type: 'assistant/message',
    time,
    data: {
      message: { role: 'assistant', source: { kind: 'model', provider, model } },
      usage: tokens,
    },
  }
}

function requestHeaderEvent(time: number, provider: string, model: string): Record<string, unknown> {
  return {
    type: 'request/header',
    time,
    data: { header: { config: { provider, model } } },
  }
}

function titleEvent(time: number, title: string): Record<string, unknown> {
  return { type: 'session/title', time, data: { title } }
}

function userEvent(time: number, text: string): Record<string, unknown> {
  return { type: 'user/message', time, data: { content: [{ type: 'text', text }] } }
}

interface FakeSession {
  readonly id: string
  readonly createdAt: number
  readonly cwd?: string
  readonly origin?: string
  readonly events: readonly Record<string, unknown>[]
}

function createSource(
  sessions: readonly FakeSession[],
  options: {
    readonly failObserve?: readonly string[]
    readonly failRead?: readonly string[]
    readonly catalog?: OverviewCatalog
  } = {},
) {
  let listCalls = 0
  const observed: string[] = []
  const disposed: string[] = []
  const source: OverviewSource = {
    async listSessions() {
      listCalls += 1
      return sessions.map(session => ({
        header: {
          id: session.id,
          createdAt: session.createdAt,
          cwd: session.cwd,
          ...(session.origin === undefined ? {} : { origin: session.origin }),
        },
      }))
    },
    async observeSession(sessionId) {
      observed.push(sessionId)
      if (options.failObserve?.includes(sessionId)) throw new Error(`cannot observe ${sessionId}`)
      const session = sessions.find(candidate => candidate.id === sessionId)
      if (session === undefined) throw new Error(`missing ${sessionId}`)
      const observation: OverviewObservation = {
        header: {
          id: session.id,
          createdAt: session.createdAt,
          cwd: session.cwd,
          ...(session.origin === undefined ? {} : { origin: session.origin }),
        },
        cursor: session.events.length - 1,
        data: {
          async readEvents(fromSeq = 0, toSeqExclusive = session.events.length) {
            if (options.failRead?.includes(sessionId)) throw new Error(`cannot read ${sessionId}`)
            return session.events.slice(fromSeq, toSeqExclusive)
          },
        },
        [Symbol.dispose]() { disposed.push(sessionId) },
      }
      return observation
    },
    catalog: options.catalog,
  }
  return {
    source,
    observed,
    disposed,
    get listCalls() { return listCalls },
  }
}

test('overview aggregates tokens, cache use, models, sessions, and hourly buckets', async () => {
  const catalog: OverviewCatalog = {
    listProviders: () => [{ id: 'deepseek-account', name: 'DeepSeek Account' }],
    async listModels(provider) {
      return provider === 'deepseek-account'
        ? [
            { id: 'deepseek-flash', name: 'DeepSeek Flash' },
            { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro' },
          ]
        : []
    },
  }
  const fake = createSource([
    {
      id: 's1',
      createdAt: at(-1, 10),
      cwd: '/work/alpha',
      events: [
        titleEvent(at(-1, 10), 'Alpha things'),
        requestHeaderEvent(at(0, 9), 'deepseek-account', 'deepseek-flash'),
        messageEvent(at(0, 9), usage(100, 20, 800, 0), 'deepseek-account', 'deepseek-flash'),
        messageEvent(at(0, 10), usage(50, 10, 100, 5), 'deepseek-account', 'deepseek-v4-pro'),
      ],
    },
    {
      id: 's2',
      createdAt: at(0, 9),
      cwd: '/work/beta',
      events: [
        userEvent(at(0, 9), '  Hello   world  '),
        requestHeaderEvent(at(0, 9), 'deepseek-account', 'deepseek-flash'),
        messageEvent(at(0, 9, 30), usage(10, 5, 0, 0), 'deepseek-account', 'deepseek-flash'),
      ],
    },
  ], { catalog })
  const service = new OverviewService(fake.source, { now: () => NOW })
  const snapshot = await service.snapshot('today')
  assert.equal(snapshot.generatedAt, NOW)
  assert.equal(snapshot.range.id, 'today')
  assert.equal(snapshot.range.unit, 'hour')
  assert.equal(snapshot.range.from, TODAY.getTime())
  assert.equal(snapshot.range.to, NOW)
  assert.deepEqual(
    {
      tokens: snapshot.totals.tokens,
      inputTokens: snapshot.totals.inputTokens,
      outputTokens: snapshot.totals.outputTokens,
      cacheReadTokens: snapshot.totals.cacheReadTokens,
      cacheWriteTokens: snapshot.totals.cacheWriteTokens,
      calls: snapshot.totals.calls,
      sessions: snapshot.totals.sessions,
      models: snapshot.totals.models,
      skippedSessions: snapshot.skippedSessions,
    },
    {
      tokens: 1100,
      inputTokens: 160,
      outputTokens: 35,
      cacheReadTokens: 900,
      cacheWriteTokens: 5,
      calls: 3,
      sessions: 2,
      models: 2,
      skippedSessions: 0,
    },
  )
  assert.ok(snapshot.totals.cacheHitRate !== null)
  assert.ok(Math.abs(snapshot.totals.cacheHitRate - 900 / 1065) < 1e-12)
  assert.equal(snapshot.series.length, 24)
  assert.equal(snapshot.series.reduce((sum, bucket) => sum + bucket.tokens, 0), 1100)
  assert.equal(snapshot.series[9]?.tokens, 935)
  assert.equal(snapshot.series[10]?.tokens, 165)
  assert.ok(typeof snapshot.totals.estimatedCost === 'number' && snapshot.totals.estimatedCost > 0)
  assert.ok(typeof snapshot.totals.cacheSavings === 'number' && snapshot.totals.cacheSavings > 0)
  const costSum = snapshot.series.reduce((sum, bucket) => sum + (bucket.cost ?? 0), 0)
  assert.ok(Math.abs(costSum - (snapshot.totals.estimatedCost ?? 0)) < 1e-9)
  assert.deepEqual(snapshot.models.map(model => ({
    model: model.model,
    modelName: model.modelName,
    providerName: model.providerName,
    tokens: model.tokens,
    calls: model.calls,
    sessions: model.sessions,
  })), [
    { model: 'deepseek-flash', modelName: 'DeepSeek Flash', providerName: 'DeepSeek Account', tokens: 935, calls: 2, sessions: 2 },
    { model: 'deepseek-v4-pro', modelName: 'DeepSeek V4 Pro', providerName: 'DeepSeek Account', tokens: 165, calls: 1, sessions: 1 },
  ])
  assert.deepEqual(snapshot.sessions.map(session => ({
    id: session.id,
    title: session.title,
    workspace: session.workspace,
    tokens: session.tokens,
    calls: session.calls,
    models: session.models.map(model => model.model),
  })), [
    { id: 's1', title: 'Alpha things', workspace: 'alpha', tokens: 1085, calls: 2, models: ['deepseek-flash', 'deepseek-v4-pro'] },
    { id: 's2', title: 'Hello world', workspace: 'beta', tokens: 15, calls: 1, models: ['deepseek-flash'] },
  ])
  assert.deepEqual([...fake.disposed].sort(), ['s1', 's2'])
})

test('overview filters points by range and builds day or week buckets', async () => {
  const times = [at(0, 9), at(-2, 9), at(-10, 9), at(-40, 9)]
  const events = times.map(time => messageEvent(time, usage(60, 30, 10, 0)))
  const fake = createSource([
    { id: 's1', createdAt: times[3] ?? NOW, cwd: '/work/alpha', events },
  ])
  const service = new OverviewService(fake.source, { now: () => NOW })
  const today = await service.snapshot('today')
  assert.equal(today.totals.calls, 1)
  assert.equal(today.totals.tokens, 100)
  const day = await service.snapshot('24h')
  assert.equal(day.totals.calls, 1)
  assert.equal(day.series.reduce((sum, bucket) => sum + bucket.tokens, 0), 100)
  const week = await service.snapshot('7d')
  assert.equal(week.totals.calls, 2)
  assert.equal(week.range.unit, 'day')
  assert.equal(week.series.length, 7)
  assert.equal(week.series.reduce((sum, bucket) => sum + bucket.tokens, 0), 200)
  assert.equal(week.previous?.calls, 1)
  assert.equal(week.previous?.tokens, 100)
  const month = await service.snapshot('30d')
  assert.equal(month.totals.calls, 3)
  assert.equal(month.range.unit, 'day')
  assert.equal(month.series.length, 30)
  const all = await service.snapshot('all')
  assert.equal(all.totals.calls, 4)
  assert.equal(all.range.from, null)
  assert.equal(all.range.unit, 'day')
  assert.equal(all.series.length, 41)
  assert.equal(all.series.reduce((sum, bucket) => sum + bucket.tokens, 0), 400)
  assert.equal(all.previous, undefined)
})

test('overview excludes DSH side-conversation children from usage aggregates', async () => {
  const fake = createSource([
    {
      id: 'main',
      createdAt: at(0, 8),
      cwd: '/work/alpha',
      events: [messageEvent(at(0, 9), usage(100, 20, 0, 0))],
    },
    {
      id: 'side-1',
      origin: 'side',
      createdAt: at(0, 9),
      cwd: '/work/alpha',
      events: [messageEvent(at(0, 10), usage(999, 99, 0, 0))],
    },
  ])
  const service = new OverviewService(fake.source, { now: () => NOW })
  const snapshot = await service.snapshot('today')
  assert.deepEqual(snapshot.sessions.map(session => session.id), ['main'])
  assert.equal(snapshot.totals.sessions, 1)
  assert.equal(snapshot.totals.tokens, 120)
  assert.deepEqual(fake.observed, ['main'])
})

test('overview caches collection briefly and refreshes when asked or expired', async () => {
  const fake = createSource([
    {
      id: 's1',
      createdAt: at(0, 8),
      cwd: '/work/alpha',
      events: [messageEvent(at(0, 9), usage(10, 5, 0, 0))],
    },
  ])
  let clock = NOW
  const service = new OverviewService(fake.source, { now: () => clock, ttlMs: 1000 })
  await service.snapshot('today')
  assert.equal(fake.listCalls, 1)
  assert.deepEqual(fake.observed, ['s1'])
  clock += 500
  await service.snapshot('7d')
  assert.equal(fake.listCalls, 1)
  assert.deepEqual(fake.observed, ['s1'])
  clock += 2000
  await service.snapshot('today')
  assert.equal(fake.listCalls, 2)
  assert.equal(fake.observed.length, 2)
  await service.snapshot('today', { refresh: true })
  assert.equal(fake.listCalls, 3)
  assert.equal(fake.observed.length, 3)
})

test('overview skips unreadable sessions and invalid usage while disposing observations', async () => {
  const fake = createSource([
    {
      id: 's1',
      createdAt: at(0, 8),
      events: [
        messageEvent(at(0, 9), usage(20, 10, 0, 0)),
        messageEvent(at(0, 9, 1), { inputTokens: -5, outputTokens: 1 }),
        messageEvent(at(0, 9, 2), { inputTokens: 'bad' }),
        messageEvent(at(0, 9, 3), {}),
      ],
    },
    { id: 's2', createdAt: at(0, 8), events: [] },
    { id: 's3', createdAt: at(0, 8), events: [messageEvent(at(0, 9), usage(10, 10, 0, 0))] },
  ], { failObserve: ['s2'], failRead: ['s3'] })
  const service = new OverviewService(fake.source, { now: () => NOW })
  const snapshot = await service.snapshot('today')
  assert.equal(snapshot.totals.calls, 1)
  assert.equal(snapshot.totals.tokens, 30)
  assert.equal(snapshot.skippedSessions, 2)
  assert.deepEqual([...fake.disposed].sort(), ['s1', 's3'])
})

async function withServer(service: OverviewService, run: (base: string) => Promise<void>): Promise<void> {
  const errors: Error[] = []
  const server: Server = createServer((req, res) => {
    void handleOverviewRequest(req, res, service, { log: error => { errors.push(error) } })
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => { resolve() })
  })
  const { port } = server.address() as AddressInfo
  try {
    await run(`http://127.0.0.1:${port}`)
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve) => { server.close(() => { resolve() }) })
  }
  assert.deepEqual(errors, [])
}

test('the overview route validates methods and range, supports HEAD, and forces refresh', async () => {
  const fake = createSource([
    {
      id: 's1',
      createdAt: at(0, 8),
      events: [messageEvent(at(0, 9), usage(10, 5, 0, 0))],
    },
  ])
  const service = new OverviewService(fake.source, { now: () => NOW })
  await withServer(service, async (base) => {
    let response = await fetch(base + OVERVIEW_ROUTE)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/u)
    let body = await response.json() as Record<string, unknown>
    assert.equal((body['range'] as Record<string, unknown>)['id'], 'today')
    assert.equal(fake.listCalls, 1)

    response = await fetch(`${base}${OVERVIEW_ROUTE}?range=7d`)
    assert.equal(response.status, 200)
    body = await response.json() as Record<string, unknown>
    assert.equal((body['range'] as Record<string, unknown>)['id'], '7d')
    assert.equal(fake.listCalls, 1)

    response = await fetch(`${base}${OVERVIEW_ROUTE}?range=today&refresh=1`)
    assert.equal(response.status, 200)
    assert.equal(fake.listCalls, 2)

    response = await fetch(`${base}${OVERVIEW_ROUTE}?range=bogus`)
    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), { error: 'invalid-range' })

    response = await fetch(base + OVERVIEW_ROUTE, { method: 'POST' })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET, HEAD')
    assert.deepEqual(await response.json(), { error: 'method-not-allowed' })

    response = await fetch(`${base}${OVERVIEW_ROUTE}?range=today`, { method: 'HEAD' })
    assert.equal(response.status, 200)
    assert.equal(await response.text(), '')
    assert.ok(Number(response.headers.get('content-length')) > 0)
  })
})
