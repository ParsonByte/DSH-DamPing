import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { SESSIONS_ROUTE } from '../src/core/sessions'
import { OverviewService, type OverviewCatalog, type OverviewObservation, type OverviewSource } from '../src/host/overview'
import { handleSessionsRequest } from '../src/host/sessions-http'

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

function toolCallEvent(time: number, name: string): Record<string, unknown> {
  return { type: 'tool/call', time, data: { name, arguments: '{"secret":"must-not-leak"}' } }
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
  options: { readonly failObserve?: readonly string[]; readonly catalog?: OverviewCatalog } = {},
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

test('sessions aggregate distributions, tools, hourly activity, shapes, and session rows', async () => {
  const fake = createSource([
    {
      id: 's1',
      createdAt: at(-1, 10),
      cwd: '/work/alpha',
      events: [
        titleEvent(at(-1, 10), 'Alpha things'),
        messageEvent(at(0, 9), usage(100, 20, 800, 0)),
        toolCallEvent(at(0, 9), 'exec_command'),
        toolCallEvent(at(0, 9), 'exec_command'),
        messageEvent(at(0, 10), usage(50, 10, 100, 5), 'deepseek-account', 'deepseek-v4-pro'),
        toolCallEvent(at(0, 10), 'apply_patch'),
      ],
    },
    {
      id: 's2',
      createdAt: at(0, 9),
      cwd: '/work/beta',
      events: [
        userEvent(at(0, 9), '  Hello   world  '),
        messageEvent(at(0, 9, 30), usage(10, 5, 0, 0)),
        toolCallEvent(at(0, 9, 30), 'list_agents'),
      ],
    },
    {
      id: 's3',
      createdAt: at(0, 11),
      events: [
        userEvent(at(0, 11), 'Many tiny things'),
        ...Array.from({ length: 7 }, (_, index) =>
          messageEvent(at(0, 11, index), usage(1, 1, 0, 0))),
      ],
    },
    { id: 's4', createdAt: at(0, 8), events: [] },
  ], { catalog, failObserve: ['s4'] })
  const service = new OverviewService(fake.source, { now: () => NOW })
  const snapshot = await service.sessionsSnapshot('today')
  assert.equal(snapshot.generatedAt, NOW)
  assert.equal(snapshot.range.id, 'today')
  assert.equal(snapshot.totals.calls, 10)
  assert.equal(snapshot.totals.sessions, 3)
  assert.equal(snapshot.totals.tokens, 1114)
  assert.equal(snapshot.skippedSessions, 1)
  assert.deepEqual(fake.disposed.sort(), ['s1', 's2', 's3'])
  assert.deepEqual(snapshot.duration, { activeMs: 3_960_000, activeDays: 1 })
  assert.deepEqual(snapshot.tokenDistribution, { median: 15, p90: 1085 })
  assert.deepEqual(snapshot.projects.map(project => ({
    workspace: project.workspace, tokens: project.tokens, calls: project.calls, sessions: project.sessions,
  })), [
    { workspace: 'alpha', tokens: 1085, calls: 2, sessions: 1 },
    { workspace: 'beta', tokens: 15, calls: 1, sessions: 1 },
    { workspace: null, tokens: 14, calls: 7, sessions: 1 },
  ])
  assert.deepEqual(snapshot.models.map(model => ({
    model: model.model, modelName: model.modelName, tokens: model.tokens, calls: model.calls, sessions: model.sessions,
  })), [
    { model: 'deepseek-flash', modelName: 'DeepSeek Flash', tokens: 949, calls: 9, sessions: 3 },
    { model: 'deepseek-v4-pro', modelName: 'DeepSeek V4 Pro', tokens: 165, calls: 1, sessions: 1 },
  ])
  assert.deepEqual(snapshot.tools, [
    { name: 'exec_command', calls: 2, sessions: 1 },
    { name: 'apply_patch', calls: 1, sessions: 1 },
    { name: 'list_agents', calls: 1, sessions: 1 },
  ])
  assert.equal(snapshot.toolCalls, 4)
  assert.equal(snapshot.toolSessions, 2)
  assert.equal(snapshot.otherToolCalls, 0)
  assert.equal(snapshot.hourly.length, 168)
  const nine = snapshot.hourly[2 * 24 + 9]
  const ten = snapshot.hourly[2 * 24 + 10]
  const eleven = snapshot.hourly[2 * 24 + 11]
  assert.equal(nine?.weekday, 2)
  assert.equal(nine?.hour, 9)
  assert.equal(nine?.calls, 2)
  assert.equal(nine?.tokens, 935)
  assert.equal(ten?.calls, 1)
  assert.equal(ten?.tokens, 165)
  assert.equal(eleven?.calls, 7)
  assert.equal(eleven?.tokens, 14)
  assert.ok(typeof nine?.estimatedCost === 'number' && nine.estimatedCost > 0)
  assert.deepEqual(snapshot.shape.messages, [2, 1, 0, 0, 0, 0])
  assert.deepEqual(snapshot.shape.toolCalls, [2, 0, 0, 0, 0, 0])
  assert.deepEqual(snapshot.topSessions.map(session => session.id), ['s1', 's2', 's3'])
  assert.deepEqual(snapshot.sessions.map(session => session.id), ['s3', 's1', 's2'])
  const alpha = snapshot.sessions.find(session => session.id === 's1')
  assert.ok(alpha)
  assert.equal(alpha.title, 'Alpha things')
  assert.equal(alpha.workspace, 'alpha')
  assert.equal(alpha.calls, 2)
  assert.equal(alpha.toolCalls, 3)
  assert.equal(alpha.activeMs, 3_600_000)
  assert.equal(alpha.tokens, 1085)
  assert.deepEqual(alpha.models.map(model => [model.model, model.modelName, model.tokens]), [
    ['deepseek-flash', 'DeepSeek Flash', 920],
    ['deepseek-v4-pro', 'DeepSeek V4 Pro', 165],
  ])
  const beta = snapshot.sessions.find(session => session.id === 's2')
  assert.equal(beta?.title, 'Hello world')
  const many = snapshot.sessions.find(session => session.id === 's3')
  assert.equal(many?.title, 'Many tiny things')
  assert.equal(many?.workspace, null)
  assert.equal(JSON.stringify(snapshot).includes('must-not-leak'), false)
})

test('sessions filter by range, share the collection cache, and limit tool rows', async () => {
  const times = [at(0, 9), at(-2, 9), at(-10, 9), at(-40, 9)]
  const events = [
    ...times.map(time => messageEvent(time, usage(60, 30, 10, 0))),
    ...Array.from({ length: 9 }, (_, index) => toolCallEvent(at(0, 9), `tool_${index}`)),
  ]
  const fake = createSource([{ id: 's1', createdAt: times[3] ?? NOW, cwd: '/work/alpha', events }])
  const service = new OverviewService(fake.source, { now: () => NOW, ttlMs: 1000 })
  await service.snapshot('today')
  assert.equal(fake.listCalls, 1)
  const today = await service.sessionsSnapshot('today')
  assert.equal(fake.listCalls, 1)
  assert.equal(today.totals.calls, 1)
  assert.equal(today.sessions.length, 1)
  assert.equal(today.toolCalls, 9)
  assert.equal(today.tools.length, 8)
  assert.equal(today.otherToolCalls, 1)
  assert.equal(today.shape.messages[0], 1)
  const week = await service.sessionsSnapshot('7d')
  assert.equal(week.totals.calls, 2)
  assert.equal(week.toolCalls, 9)
  assert.equal(week.range.unit, 'day')
  const month = await service.sessionsSnapshot('30d')
  assert.equal(month.totals.calls, 3)
  const all = await service.sessionsSnapshot('all', { refresh: true })
  assert.equal(all.totals.calls, 4)
  assert.equal(all.range.from, null)
  assert.equal(fake.listCalls, 2)
})

async function withServer(service: OverviewService, run: (base: string) => Promise<void>): Promise<void> {
  const errors: Error[] = []
  const server: Server = createServer((req, res) => {
    void handleSessionsRequest(req, res, service, { log: error => { errors.push(error) } })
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

test('the sessions route validates methods and range, supports HEAD, and forces refresh', async () => {
  const fake = createSource([
    { id: 's1', createdAt: at(0, 8), events: [messageEvent(at(0, 9), usage(10, 5, 0, 0))] },
  ])
  const service = new OverviewService(fake.source, { now: () => NOW })
  await withServer(service, async (base) => {
    let response = await fetch(base + SESSIONS_ROUTE)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/u)
    let body = await response.json() as Record<string, unknown>
    assert.equal((body['range'] as Record<string, unknown>)['id'], 'today')
    assert.ok(Array.isArray(body['sessions']))
    assert.ok(Array.isArray(body['hourly']))
    assert.equal(fake.listCalls, 1)

    response = await fetch(`${base}${SESSIONS_ROUTE}?range=7d`)
    assert.equal(response.status, 200)
    body = await response.json() as Record<string, unknown>
    assert.equal((body['range'] as Record<string, unknown>)['id'], '7d')
    assert.equal(fake.listCalls, 1)

    response = await fetch(`${base}${SESSIONS_ROUTE}?range=today&refresh=1`)
    assert.equal(response.status, 200)
    assert.equal(fake.listCalls, 2)

    response = await fetch(`${base}${SESSIONS_ROUTE}?range=bogus`)
    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), { error: 'invalid-range' })

    response = await fetch(base + SESSIONS_ROUTE, { method: 'POST' })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET, HEAD')
    assert.deepEqual(await response.json(), { error: 'method-not-allowed' })

    response = await fetch(`${base}${SESSIONS_ROUTE}?range=today`, { method: 'HEAD' })
    assert.equal(response.status, 200)
    assert.equal(await response.text(), '')
    assert.ok(Number(response.headers.get('content-length')) > 0)
  })
})
