import assert from 'node:assert/strict'
import test from 'node:test'
import type { SessionsSnapshot } from '../src/core/sessions'
import {
  formatLongDuration,
  isSessionsSnapshot,
  requestSessionsSnapshot,
} from '../src/core/sessions-control'

const START = new Date(2026, 11, 16, 9, 0, 0).getTime()
const NOW = new Date(2026, 11, 16, 12, 30, 20).getTime()

function snapshot(): SessionsSnapshot {
  return {
    generatedAt: NOW,
    range: { id: 'today', from: new Date(2026, 11, 16).getTime(), to: NOW, unit: 'hour' },
    totals: {
      tokens: 1000,
      inputTokens: 400,
      outputTokens: 100,
      cacheReadTokens: 480,
      cacheWriteTokens: 20,
      calls: 4,
      sessions: 2,
      models: 1,
      cacheHitRate: 480 / 900,
    },
    duration: { activeMs: 3_600_000, activeDays: 1 },
    tokenDistribution: { median: 500, p90: 900 },
    projects: [{ workspace: 'alpha', sessions: 2, calls: 4, tokens: 1000 }],
    models: [{
      provider: 'deepseek-account',
      providerName: 'DeepSeek Account',
      model: 'deepseek-flash',
      modelName: 'DeepSeek Flash',
      calls: 4,
      sessions: 2,
      tokens: 1000,
    }],
    tools: [{ name: 'exec_command', calls: 3, sessions: 2 }],
    toolCalls: 3,
    toolSessions: 2,
    otherToolCalls: 0,
    hourly: Array.from({ length: 168 }, (_, index) => ({
      weekday: Math.floor(index / 24),
      hour: index % 24,
      calls: index === 9 ? 4 : 0,
      tokens: index === 9 ? 1000 : 0,
    })),
    shape: { messages: [2, 0, 0, 0, 0, 0], toolCalls: [2, 0, 0, 0, 0, 0] },
    topSessions: [],
    sessions: [{
      id: 's1',
      title: 'Alpha session',
      workspace: 'alpha',
      firstUsedAt: START,
      lastUsedAt: START + 3_600_000,
      activeMs: 3_600_000,
      calls: 4,
      toolCalls: 3,
      tokens: 1000,
      inputTokens: 400,
      outputTokens: 100,
      cacheReadTokens: 480,
      cacheWriteTokens: 20,
      cacheHitRate: 480 / 900,
      models: [{
        provider: 'deepseek-account',
        providerName: 'DeepSeek Account',
        model: 'deepseek-flash',
        modelName: 'DeepSeek Flash',
        calls: 4,
        tokens: 1000,
      }],
    }],
    skippedSessions: 0,
  }
}

test('sessions snapshot validation accepts the wire shape and rejects malformed responses', () => {
  assert.equal(isSessionsSnapshot(snapshot()), true)
  assert.equal(isSessionsSnapshot({ ...snapshot(), range: { ...snapshot().range, id: 'year' } }), false)
  assert.equal(isSessionsSnapshot({ ...snapshot(), totals: { ...snapshot().totals, sessions: '2' } }), false)
  assert.equal(isSessionsSnapshot({ ...snapshot(), duration: { activeMs: 1 } }), false)
  assert.equal(isSessionsSnapshot({ ...snapshot(), projects: [{ workspace: 'alpha', tokens: 1 }] }), false)
  assert.equal(isSessionsSnapshot({ ...snapshot(), tools: [{ name: 'x', calls: '3', sessions: 1 }] }), false)
  assert.equal(isSessionsSnapshot({
    ...snapshot(),
    tools: Array.from({ length: 9 }, (_, index) => ({ name: `t${index}`, calls: 1, sessions: 1 })),
  }), false)
  assert.equal(isSessionsSnapshot({ ...snapshot(), hourly: snapshot().hourly.slice(1) }), false)
  assert.equal(isSessionsSnapshot({
    ...snapshot(),
    hourly: snapshot().hourly.map((cell, index) => index === 0 ? { ...cell, hour: 24 } : cell),
  }), false)
  assert.equal(isSessionsSnapshot({ ...snapshot(), shape: { messages: [1], toolCalls: [1] } }), false)
  assert.equal(isSessionsSnapshot({
    ...snapshot(),
    sessions: [{ ...snapshot().sessions[0], models: [{ provider: 'p' }] }],
  }), false)
  assert.equal(isSessionsSnapshot(null), false)
})

test('sessions client builds the route URL and maps failures to displayable codes', async () => {
  let requested = ''
  const fetched = await requestSessionsSnapshot('7d', {
    refresh: true,
    fetch: async (input) => {
      requested = input
      return new Response(JSON.stringify(snapshot()), { status: 200 })
    },
  })
  assert.equal(requested, '/api/dsh-damping/sessions?range=7d&refresh=1')
  assert.equal(fetched.ok, true)
  const failed = await requestSessionsSnapshot('today', {
    fetch: async () => new Response('{}', { status: 500 }),
  })
  assert.deepEqual(failed, { ok: false, error: 'unavailable' })
  const invalid = await requestSessionsSnapshot('today', {
    fetch: async () => new Response(JSON.stringify({ nope: true }), { status: 200 }),
  })
  assert.deepEqual(invalid, { ok: false, error: 'invalid' })
})

test('sessions formatting renders long durations compactly', () => {
  assert.equal(formatLongDuration(null), '—')
  assert.equal(formatLongDuration(0), '—')
  assert.equal(formatLongDuration(450), '450ms')
  assert.equal(formatLongDuration(4200), '4s')
  assert.equal(formatLongDuration(125_000), '2m 5s')
  assert.equal(formatLongDuration(3_600_000), '1h')
  assert.equal(formatLongDuration(3_960_000), '1h 6m')
})
