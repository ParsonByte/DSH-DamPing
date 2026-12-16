import assert from 'node:assert/strict'
import test from 'node:test'
import type { ContextSnapshot } from '../src/core/context'
import { isContextSnapshot, requestContextSnapshot } from '../src/core/context-control'

const NOW = new Date(2026, 11, 16, 12, 0, 0).getTime()

function snapshot(): ContextSnapshot {
  return {
    generatedAt: NOW,
    sessions: [{
      id: 's1', title: 'Alpha', workspace: 'alpha', lastUsedAt: NOW, contextWindow: 1000, usedTokens: 405,
    }],
    current: {
      sessionId: 's1',
      title: 'Alpha',
      workspace: 'alpha',
      provider: 'deepseek-account',
      providerName: 'DeepSeek Account',
      model: 'deepseek-flash',
      modelName: 'DeepSeek Flash',
      contextWindow: 1000,
      usedTokens: 405,
      remainingTokens: 595,
      usedShare: 0.405,
      cacheHitRate: 400 / 405,
      latestRequestAt: NOW,
      requestCount: 2,
      categories: [
        { id: 'system', tokens: 50 },
        { id: 'tools', tokens: 100 },
        { id: 'toolResults', tokens: 80 },
        { id: 'conversation', tokens: 175 },
        { id: 'remaining', tokens: 595 },
      ],
      items: [{
        id: 'toolResult:run_code', kind: 'toolResult', name: 'run_code', turn: null, tokens: 80, calls: 12,
      }],
      requests: [{ id: 's1:1', time: NOW - 1000, promptTokens: 330, outputTokens: 5, cacheHitRate: 300 / 330 }],
    },
    skippedSessions: 0,
  }
}

test('context snapshot validation accepts the wire shape and rejects malformed responses', () => {
  assert.equal(isContextSnapshot(snapshot()), true)
  const base = snapshot()
  assert.equal(isContextSnapshot({ ...base, generatedAt: 'now' }), false)
  assert.equal(isContextSnapshot({ ...base, sessions: [{ id: 's1' }] }), false)
  assert.equal(isContextSnapshot({
    ...base,
    current: { ...base.current!, categories: [{ id: 'unknown', tokens: 1 }] },
  }), false)
  assert.equal(isContextSnapshot({
    ...base,
    current: { ...base.current!, items: [{ id: 'x', kind: 'nope' }] },
  }), false)
  assert.equal(isContextSnapshot({
    ...base,
    current: { ...base.current!, requests: [{ id: 'r', time: 1, promptTokens: '1', outputTokens: 1, cacheHitRate: null }] },
  }), false)
  assert.equal(isContextSnapshot({ ...base, current: { ...base.current!, usedShare: null } }), false)
  assert.equal(isContextSnapshot({ ...base, current: null }), true)
  assert.equal(isContextSnapshot(null), false)
})

test('context client builds the session URL and maps failures to displayable codes', async () => {
  const requested: string[] = []
  const handler = async (input: string) => {
    requested.push(input)
    return new Response(JSON.stringify(snapshot()), { status: 200 })
  }
  assert.equal((await requestContextSnapshot(null, { fetch: handler })).ok, true)
  assert.equal((await requestContextSnapshot('s2', { refresh: true, fetch: handler })).ok, true)
  assert.deepEqual(requested, [
    '/api/dsh-damping/context',
    '/api/dsh-damping/context?session=s2&refresh=1',
  ])
  const http = await requestContextSnapshot('s2', { fetch: async () => new Response('{}', { status: 404 }) })
  assert.deepEqual(http, { ok: false, error: 'unavailable' })
  const invalid = await requestContextSnapshot(null, { fetch: async () => new Response('{}', { status: 200 }) })
  assert.deepEqual(invalid, { ok: false, error: 'invalid' })
  const aborted = new AbortController()
  aborted.abort()
  assert.deepEqual(await requestContextSnapshot(null, { signal: aborted.signal }), { ok: false, error: 'cancelled' })
})
