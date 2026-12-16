import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { REQUESTS_ROUTE } from '../src/core/requests'
import { OverviewService, type OverviewCatalog, type OverviewObservation, type OverviewSource } from '../src/host/overview'
import { handleRequestsRequest } from '../src/host/requests-http'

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
  tokens: Record<string, number>,
  options: {
    readonly turn?: number
    readonly step?: number
    readonly streamStart?: number
    readonly provider?: string
    readonly model?: string
  } = {},
): Record<string, unknown> {
  const provider = options.provider ?? 'deepseek-account'
  const model = options.model ?? 'deepseek-flash'
  return {
    type: 'assistant/message',
    time,
    data: {
      turn: options.turn,
      step: options.step,
      message: { role: 'assistant', source: { kind: 'model', provider, model } },
      usage: tokens,
      stream: options.streamStart === undefined
        ? []
        : [{ type: 'chunk', time: options.streamStart, chunk: { type: 'block-start', index: 0, blockType: 'reasoning' } }],
    },
  }
}

function stepStartEvent(time: number, turn: number, step: number): Record<string, unknown> {
  return { type: 'step/start', time, data: { turn, step } }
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
  readonly events: readonly Record<string, unknown>[]
}

function createSource(
  sessions: readonly FakeSession[],
  options: {
    readonly failObserve?: readonly string[]
    readonly catalog?: OverviewCatalog
  } = {},
) {
  let listCalls = 0
  const disposed: string[] = []
  const source: OverviewSource = {
    async listSessions() {
      listCalls += 1
      return sessions.map(session => ({
        header: { id: session.id, createdAt: session.createdAt, cwd: session.cwd },
      }))
    },
    async observeSession(sessionId) {
      if (options.failObserve?.includes(sessionId)) throw new Error(`cannot observe ${sessionId}`)
      const session = sessions.find(candidate => candidate.id === sessionId)
      if (session === undefined) throw new Error(`missing ${sessionId}`)
      const observation: OverviewObservation = {
        header: { id: session.id, createdAt: session.createdAt, cwd: session.cwd },
        cursor: session.events.length - 1,
        data: {
          async readEvents(fromSeq = 0, toSeqExclusive = session.events.length) {
            return session.events.slice(fromSeq, toSeqExclusive)
          },
        },
        [Symbol.dispose]() { disposed.push(sessionId) },
      }
      return observation
    },
    catalog: options.catalog,
  }
  return { source, disposed, get listCalls() { return listCalls } }
}

function close(actual: number | null, expected: number): void {
  assert.ok(actual !== null)
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`)
}

test('requests aggregate per-call rows, timings, speeds, heatmap, and model labels', async () => {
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
  const nine = at(0, 9)
  const ten = at(0, 10)
  const nineThirty = at(0, 9, 30)
  const fake = createSource([
    {
      id: 's1',
      createdAt: at(-1, 10),
      cwd: '/work/alpha',
      events: [
        titleEvent(at(-1, 10), 'Alpha things'),
        stepStartEvent(nine - 800, 1, 1),
        messageEvent(nine, usage(100, 20, 800, 0), { turn: 1, step: 1, streamStart: nine - 500 }),
        stepStartEvent(ten - 2000, 1, 2),
        messageEvent(ten, usage(50, 10, 100, 5), {
          turn: 1,
          step: 2,
          streamStart: ten - 1500,
          model: 'deepseek-v4-pro',
        }),
      ],
    },
    {
      id: 's2',
      createdAt: at(0, 9),
      cwd: '/work/beta',
      events: [
        userEvent(at(0, 9), '  Hello   world  '),
        stepStartEvent(nineThirty - 1000, 1, 1),
        messageEvent(nineThirty, usage(10, 5, 0, 0), { turn: 1, step: 1, streamStart: nineThirty - 750 }),
      ],
    },
    { id: 'bad', createdAt: at(0, 8), events: [] },
  ], { catalog, failObserve: ['bad'] })
  const service = new OverviewService(fake.source, { now: () => NOW })
  const snapshot = await service.requestsSnapshot('today')
  assert.equal(snapshot.generatedAt, NOW)
  assert.equal(snapshot.range.id, 'today')
  assert.equal(snapshot.totals.calls, 3)
  assert.equal(snapshot.totals.tokens, 1100)
  assert.equal(snapshot.totals.sessions, 2)
  assert.equal(snapshot.totals.models, 2)
  assert.equal(snapshot.skippedSessions, 1)
  assert.equal(snapshot.series.length, 24)
  assert.equal(snapshot.series.reduce((sum, bucket) => sum + bucket.tokens, 0), 1100)
  assert.deepEqual(fake.disposed.sort(), ['s1', 's2'])

  assert.equal(snapshot.requests.length, 3)
  assert.deepEqual(snapshot.requests.map(entry => ({
    sessionId: entry.sessionId,
    title: entry.sessionTitle,
    workspace: entry.workspace,
    providerName: entry.providerName,
    model: entry.model,
    modelName: entry.modelName,
    tokens: entry.tokens,
    durationMs: entry.durationMs,
    firstTokenMs: entry.firstTokenMs,
  })), [
    {
      sessionId: 's1', title: 'Alpha things', workspace: 'alpha', providerName: 'DeepSeek Account',
      model: 'deepseek-v4-pro', modelName: 'DeepSeek V4 Pro', tokens: 165, durationMs: 2000, firstTokenMs: 500,
    },
    {
      sessionId: 's2', title: 'Hello world', workspace: 'beta', providerName: 'DeepSeek Account',
      model: 'deepseek-flash', modelName: 'DeepSeek Flash', tokens: 15, durationMs: 1000, firstTokenMs: 250,
    },
    {
      sessionId: 's1', title: 'Alpha things', workspace: 'alpha', providerName: 'DeepSeek Account',
      model: 'deepseek-flash', modelName: 'DeepSeek Flash', tokens: 920, durationMs: 800, firstTokenMs: 300,
    },
  ])
  assert.equal(new Set(snapshot.requests.map(entry => entry.id)).size, 3)
  close(snapshot.requests[0]?.speed ?? null, 5)
  close(snapshot.requests[1]?.speed ?? null, 5)
  close(snapshot.requests[2]?.speed ?? null, 25)
  close(snapshot.requests[0]?.cacheHitRate ?? null, 100 / 155)
  close(snapshot.requests[2]?.cacheHitRate ?? null, 800 / 900)

  assert.equal(snapshot.performance.measuredCalls, 3)
  assert.equal(snapshot.performance.firstTokenCalls, 3)
  close(snapshot.performance.averageDurationMs, 3800 / 3)
  close(snapshot.performance.averageFirstTokenMs, 350)
  close(snapshot.performance.averageSpeed, 35 / 3.8)

  assert.deepEqual(snapshot.models.map(model => ({
    model: model.model,
    modelName: model.modelName,
    calls: model.calls,
    tokens: model.tokens,
  })), [
    { model: 'deepseek-flash', modelName: 'DeepSeek Flash', calls: 2, tokens: 935 },
    { model: 'deepseek-v4-pro', modelName: 'DeepSeek V4 Pro', calls: 1, tokens: 165 },
  ])
  close(snapshot.models[0]?.averageDurationMs ?? null, 900)
  close(snapshot.models[0]?.averageFirstTokenMs ?? null, 275)
  close(snapshot.models[0]?.speed ?? null, 25 / 1.8)
  close(snapshot.models[1]?.averageDurationMs ?? null, 2000)
  close(snapshot.models[1]?.averageFirstTokenMs ?? null, 500)
  close(snapshot.models[1]?.speed ?? null, 5)

  assert.equal(snapshot.heatmap.length, 371)
  const todayCell = snapshot.heatmap.find(day => day.day === TODAY.getTime())
  assert.equal(todayCell?.day, TODAY.getTime())
  assert.equal(todayCell?.tokens, 1100)
  assert.equal(todayCell?.calls, 3)
  assert.ok(typeof todayCell?.estimatedCost === 'number' && todayCell.estimatedCost > 0)
  assert.equal(snapshot.heatmap.reduce((sum, day) => sum + day.calls, 0), 3)
})

test('requests filter by range, expose only the newest 200 rows, and leave timing empty without stream data', async () => {
  const count = 205
  const events: Record<string, unknown>[] = [
    messageEvent(at(-2, 9), usage(10, 10, 0, 0)),
  ]
  for (let index = 0; index < count; index += 1) {
    events.push(messageEvent(TODAY.getTime() + 1000 + index * 1000, usage(1, 1, 0, 0)))
  }
  const fake = createSource([{ id: 's1', createdAt: TODAY.getTime(), events }])
  const service = new OverviewService(fake.source, { now: () => NOW })
  const today = await service.requestsSnapshot('today')
  assert.equal(today.totals.calls, count)
  assert.equal(today.requests.length, 200)
  assert.equal(today.requests[0]?.time, TODAY.getTime() + 1000 + 204_000)
  assert.equal(today.requests.at(-1)?.time, TODAY.getTime() + 6000)
  assert.equal(today.performance.measuredCalls, 0)
  assert.equal(today.performance.averageDurationMs, null)
  assert.equal(today.performance.averageFirstTokenMs, null)
  assert.equal(today.performance.averageSpeed, null)
  assert.equal(today.requests[0]?.durationMs, null)
  assert.equal(today.requests[0]?.firstTokenMs, null)
  assert.equal(today.requests[0]?.speed, null)
  assert.equal(today.heatmap.length, 371)
  assert.equal(today.heatmap.reduce((sum, day) => sum + day.calls, 0), count + 1)

  const week = await service.requestsSnapshot('7d')
  assert.equal(week.range.unit, 'day')
  assert.equal(week.totals.calls, count + 1)
  assert.equal(week.requests.length, 200)
  assert.equal(week.heatmap.reduce((sum, day) => sum + day.calls, 0), count + 1)
})

async function withServer(service: OverviewService, run: (base: string) => Promise<void>): Promise<void> {
  const errors: Error[] = []
  const server: Server = createServer((req, res) => {
    void handleRequestsRequest(req, res, service, { log: error => { errors.push(error) } })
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

test('the requests route validates methods and range, supports HEAD, and forces refresh', async () => {
  const fake = createSource([
    { id: 's1', createdAt: at(0, 8), events: [messageEvent(at(0, 9), usage(10, 5, 0, 0))] },
  ])
  const service = new OverviewService(fake.source, { now: () => NOW })
  await withServer(service, async (base) => {
    let response = await fetch(base + REQUESTS_ROUTE)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/u)
    let body = await response.json() as Record<string, unknown>
    assert.equal((body['range'] as Record<string, unknown>)['id'], 'today')
    assert.ok(Array.isArray(body['requests']))
    assert.ok(Array.isArray(body['heatmap']))
    assert.equal(fake.listCalls, 1)

    response = await fetch(`${base}${REQUESTS_ROUTE}?range=7d`)
    assert.equal(response.status, 200)
    body = await response.json() as Record<string, unknown>
    assert.equal((body['range'] as Record<string, unknown>)['id'], '7d')
    assert.equal(fake.listCalls, 1)

    response = await fetch(`${base}${REQUESTS_ROUTE}?range=today&refresh=1`)
    assert.equal(response.status, 200)
    assert.equal(fake.listCalls, 2)

    response = await fetch(`${base}${REQUESTS_ROUTE}?range=bogus`)
    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), { error: 'invalid-range' })

    response = await fetch(base + REQUESTS_ROUTE, { method: 'POST' })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET, HEAD')
    assert.deepEqual(await response.json(), { error: 'method-not-allowed' })

    response = await fetch(`${base}${REQUESTS_ROUTE}?range=today`, { method: 'HEAD' })
    assert.equal(response.status, 200)
    assert.equal(await response.text(), '')
    assert.ok(Number(response.headers.get('content-length')) > 0)
  })
})
