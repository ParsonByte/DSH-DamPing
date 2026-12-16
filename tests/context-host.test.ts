import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { CONTEXT_ROUTE } from '../src/core/context'
import { OverviewService, type OverviewCatalog, type OverviewObservation, type OverviewSource } from '../src/host/overview'
import { handleContextRequest } from '../src/host/context-http'

const NOW = new Date(2026, 11, 16, 12, 0, 0).getTime()
const T0 = new Date(2026, 11, 16, 9, 0, 0).getTime()
const T1 = T0 + 60_000
const T2 = T0 + 120_000
const T3 = T0 - 3_600_000
const SYSTEM_TEXT = `${'S'.repeat(50)}SECRET_SYSTEM`
const TOOL_TEXT = `${'T'.repeat(100)}SECRET_TOOL`
const TOOL_DEFS = [{ name: 'bash', description: 'D'.repeat(20) }]
const TOOL_DEF_CHARS = JSON.stringify(TOOL_DEFS).length

function message(time: number, input: number, output: number, cacheRead: number, cacheWrite: number, content: unknown[] = []): Record<string, unknown> {
  return {
    type: 'assistant/message',
    time,
    data: {
      message: { role: 'assistant', content, source: { kind: 'model', provider: 'deepseek-account', model: 'deepseek-flash' } },
      usage: { inputTokens: input, outputTokens: output, cacheReadTokens: cacheRead, cacheWriteTokens: cacheWrite },
    },
  }
}

const S1_EVENTS: readonly Record<string, unknown>[] = [
  { type: 'request/context', time: T0, data: { provider: 'deepseek-account', model: 'deepseek-flash', contextWindow: 1000 } },
  { type: 'request/header', time: T0, data: { header: { config: { provider: 'deepseek-account', model: 'deepseek-flash' }, tools: TOOL_DEFS } } },
  {
    type: 'system/message',
    time: T0,
    data: {
      message: {
        role: 'system',
        content: [{ type: 'text', text: SYSTEM_TEXT }, { type: 'text', text: TOOL_TEXT }],
        source: { kind: 'system-prompt', sections: [{ name: 'harness:identity', contentIndex: 0 }, { name: 'tool:bash', contentIndex: 1 }] },
      },
    },
  },
  { type: 'turn/start', time: T0, data: { turn: 1 } },
  { type: 'user/message', time: T0, data: { content: [{ type: 'text', text: 'U'.repeat(20) }] } },
  message(T1, 10, 5, 300, 20, [{ type: 'reasoning', text: 'R'.repeat(10) }, { type: 'tool-call', arguments: 'A'.repeat(10) }]),
  { type: 'tool/call', time: T1, data: { callId: 'c1', name: 'run_code', arguments: 'SECRET_ARGUMENT' } },
  { type: 'tool/result', time: T1 + 1000, data: { message: { toolCallId: 'c1', source: { kind: 'tool', callId: 'c1' }, content: [{ type: 'text', text: `${'X'.repeat(40)}SECRET_RESULT` }] } } },
  { type: 'turn/start', time: T2, data: { turn: 2 } },
  { type: 'user/message', time: T2, data: { content: [{ type: 'text', text: 'V'.repeat(30) }] } },
  message(T2 + 1000, 5, 5, 400, 0, [{ type: 'text', text: 'Z'.repeat(15) }]),
]

const S2_EVENTS: readonly Record<string, unknown>[] = [
  { type: 'request/context', time: T3, data: { provider: 'deepseek-account', model: 'deepseek-flash', contextWindow: 2000 } },
  { type: 'turn/start', time: T3, data: { turn: 1 } },
  { type: 'user/message', time: T3, data: { content: [{ type: 'text', text: 'Q'.repeat(10) }] } },
  message(T3 + 1000, 5, 5, 200, 0, [{ type: 'text', text: 'Y'.repeat(5) }]),
]

const catalog: OverviewCatalog = {
  listProviders: () => [{ id: 'deepseek-account', name: 'DeepSeek Account' }],
  async listModels(provider) {
    return provider === 'deepseek-account' ? [{ id: 'deepseek-flash', name: 'DeepSeek Flash' }] : []
  },
}

function createSource(): { source: OverviewSource; get listCalls(): number; readonly disposed: string[] } {
  const sessions = [
    { id: 's1', createdAt: T0, cwd: '/work/alpha', events: S1_EVENTS },
    { id: 's2', createdAt: T3, cwd: '/work/beta', events: S2_EVENTS },
  ]
  let listCalls = 0
  const disposed: string[] = []
  const source: OverviewSource = {
    async listSessions() {
      listCalls += 1
      return sessions.map(session => ({ header: { id: session.id, createdAt: session.createdAt, cwd: session.cwd } }))
    },
    async observeSession(sessionId) {
      const session = sessions.find(candidate => candidate.id === sessionId)
      if (session === undefined) throw new Error('missing')
      const observation: OverviewObservation = {
        header: { id: session.id, createdAt: session.createdAt, cwd: session.cwd },
        cursor: session.events.length - 1,
        data: { async readEvents(from = 0, to = session.events.length) { return session.events.slice(from, to) } },
        [Symbol.dispose]() { disposed.push(sessionId) },
      }
      return observation
    },
    catalog,
  }
  return { source, disposed, get listCalls() { return listCalls } }
}

test('context selects the latest session and estimates composition without leaking content', async () => {
  const fake = createSource()
  const service = new OverviewService(fake.source, { now: () => NOW })
  const snapshot = await service.contextSnapshot(null)
  assert.deepEqual(snapshot.sessions.map(session => session.id), ['s1', 's2'])
  assert.deepEqual(snapshot.sessions.map(session => [session.contextWindow, session.usedTokens]), [[1000, 405], [2000, 205]])
  const current = snapshot.current
  assert.ok(current)
  assert.equal(current.sessionId, 's1')
  assert.equal(current.title, 'U'.repeat(20))
  assert.equal(current.workspace, 'alpha')
  assert.equal(current.providerName, 'DeepSeek Account')
  assert.equal(current.modelName, 'DeepSeek Flash')
  assert.equal(current.contextWindow, 1000)
  assert.equal(current.usedTokens, 405)
  assert.equal(current.remainingTokens, 595)
  assert.equal(current.usedShare, 0.405)
  assert.equal(current.requestCount, 2)
  assert.ok(current.cacheHitRate !== null && Math.abs(current.cacheHitRate - 400 / 405) < 1e-12)
  assert.equal(current.requests.length, 2)
  assert.deepEqual(current.requests.map(point => [point.promptTokens, point.outputTokens]), [[330, 5], [405, 5]])
  assert.ok(current.requests[0]?.cacheHitRate !== null && Math.abs((current.requests[0]?.cacheHitRate ?? 0) - 300 / 330) < 1e-12)
  const systemWeight = SYSTEM_TEXT.length
  const toolSystemWeight = TOOL_TEXT.length
  const toolResultWeight = 40 + 'SECRET_RESULT'.length
  const totalWeight = systemWeight + toolSystemWeight + TOOL_DEF_CHARS + toolResultWeight + 85
  const systemTokens = Math.floor(405 * systemWeight / totalWeight)
  const toolsTokens = Math.floor(405 * (toolSystemWeight + TOOL_DEF_CHARS) / totalWeight)
  const toolResultTokens = Math.floor(405 * toolResultWeight / totalWeight)
  const conversationTokens = 405 - systemTokens - toolsTokens - toolResultTokens
  assert.deepEqual(current.categories, [
    { id: 'system', tokens: systemTokens },
    { id: 'tools', tokens: toolsTokens },
    { id: 'toolResults', tokens: toolResultTokens },
    { id: 'conversation', tokens: conversationTokens },
    { id: 'remaining', tokens: 595 },
  ])
  assert.equal(current.categories.reduce((sum, category) => sum + category.tokens, 0), 1000)
  assert.ok(typeof current.estimatedCost === 'number' && current.estimatedCost > 0)
  assert.ok(current.requests.every(point => typeof point.estimatedCost === 'number' && point.estimatedCost >= 0))
  assert.equal(current.items.reduce((sum, item) => sum + item.tokens, 0), 405)
  const byKind = new Map(current.items.map(item => [item.kind, item]))
  assert.equal(byKind.get('system')?.tokens, systemTokens)
  assert.equal(byKind.get('tools')?.tokens, toolsTokens)
  assert.equal(byKind.get('toolResult')?.name, 'run_code')
  assert.equal(byKind.get('toolResult')?.calls, 1)
  assert.equal(byKind.get('toolResult')?.tokens, toolResultTokens)
  assert.deepEqual(current.items.filter(item => item.kind === 'conversation').map(item => item.turn).sort(), [1, 2])
  const serialized = JSON.stringify(snapshot)
  for (const secret of ['SECRET_SYSTEM', 'SECRET_TOOL', 'SECRET_RESULT', 'SECRET_ARGUMENT']) {
    assert.equal(serialized.includes(secret), false)
  }

  const second = await service.contextSnapshot('s2')
  assert.equal(second.current?.sessionId, 's2')
  assert.equal(second.current?.contextWindow, 2000)
  assert.equal(second.current?.usedTokens, 205)
  assert.equal(second.current?.items.length, 1)
  assert.equal(second.current?.items[0]?.turn, 1)
  const missing = await service.contextSnapshot('does-not-exist')
  assert.equal(missing.current, null)
  assert.equal(missing.sessions.length, 2)
  assert.deepEqual([...fake.disposed].sort(), ['s1', 's2'])
})

async function withServer(service: OverviewService, run: (base: string) => Promise<void>): Promise<void> {
  const errors: Error[] = []
  const server: Server = createServer((req, res) => {
    void handleContextRequest(req, res, service, { log: error => { errors.push(error) } })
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

test('the context route validates session parameters, methods, and supports refresh and HEAD', async () => {
  const fake = createSource()
  const service = new OverviewService(fake.source, { now: () => NOW })
  await withServer(service, async (base) => {
    let response = await fetch(base + CONTEXT_ROUTE)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    let body = await response.json() as Record<string, unknown>
    assert.equal((body['current'] as Record<string, unknown>)['sessionId'], 's1')
    assert.equal(fake.listCalls, 1)

    response = await fetch(`${base}${CONTEXT_ROUTE}?session=s2`)
    assert.equal(response.status, 200)
    body = await response.json() as Record<string, unknown>
    assert.equal((body['current'] as Record<string, unknown>)['sessionId'], 's2')
    assert.equal(fake.listCalls, 1)

    response = await fetch(`${base}${CONTEXT_ROUTE}?refresh=1&session=s2`)
    assert.equal(response.status, 200)
    assert.equal(fake.listCalls, 2)

    response = await fetch(`${base}${CONTEXT_ROUTE}?session=missing`)
    assert.equal(response.status, 404)
    assert.deepEqual(await response.json(), { error: 'session-not-found' })

    response = await fetch(`${base}${CONTEXT_ROUTE}?session=`)
    assert.equal(response.status, 400)
    assert.deepEqual(await response.json(), { error: 'invalid-session' })

    response = await fetch(base + CONTEXT_ROUTE, { method: 'POST' })
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET, HEAD')

    response = await fetch(`${base}${CONTEXT_ROUTE}?session=s2`, { method: 'HEAD' })
    assert.equal(response.status, 200)
    assert.equal(await response.text(), '')
  })
})
