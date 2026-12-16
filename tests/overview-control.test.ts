import assert from 'node:assert/strict'
import test from 'node:test'
import type { OverviewSnapshot } from '../src/core/overview'
import {
  formatBucketDetail,
  formatBucketLabel,
  formatClock,
  formatCount,
  formatDateTime,
  formatPercentage,
  formatShare,
  formatTokenCount,
  isOverviewSnapshot,
  requestOverviewSnapshot,
} from '../src/core/overview-control'

function snapshot(): OverviewSnapshot {
  return {
    generatedAt: 1_800_000_000_000,
    range: { id: 'today', from: 1_799_999_000_000, to: 1_800_000_000_000, unit: 'hour' },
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
    series: [{ start: 1_799_999_000_000, end: 1_799_999_360_000, tokens: 1000, calls: 4 }],
    models: [{
      provider: 'deepseek-account',
      providerName: 'DeepSeek Account',
      model: 'deepseek-flash',
      modelName: 'DeepSeek Flash',
      calls: 4,
      tokens: 1000,
      inputTokens: 400,
      outputTokens: 100,
      cacheReadTokens: 480,
      cacheWriteTokens: 20,
      sessions: 2,
    }],
    sessions: [{
      id: 's1',
      title: 'Demo',
      workspace: 'demo',
      createdAt: 1_799_990_000_000,
      lastUsedAt: 1_799_999_000_000,
      calls: 2,
      tokens: 600,
      inputTokens: 240,
      outputTokens: 60,
      cacheReadTokens: 280,
      cacheWriteTokens: 20,
      models: [{ provider: 'deepseek-account', model: 'deepseek-flash', modelName: 'DeepSeek Flash', calls: 2, tokens: 600 }],
    }],
    skippedSessions: 0,
  }
}

test('overview snapshot validation accepts the wire shape and rejects malformed responses', () => {
  assert.equal(isOverviewSnapshot(snapshot()), true)
  const wrongTotals = { ...snapshot(), totals: { ...snapshot().totals, calls: '4' } }
  assert.equal(isOverviewSnapshot(wrongTotals), false)
  const wrongRange = { ...snapshot(), range: { ...snapshot().range, id: 'year' } }
  assert.equal(isOverviewSnapshot(wrongRange), false)
  const wrongModel = { ...snapshot(), models: [{ ...snapshot().models[0], provider: 3 }] }
  assert.equal(isOverviewSnapshot(wrongModel), false)
  const wrongSession = { ...snapshot(), sessions: [{ ...snapshot().sessions[0], models: [{ provider: 'p' }] }] }
  assert.equal(isOverviewSnapshot(wrongSession), false)
  assert.equal(isOverviewSnapshot(null), false)
})

test('overview request builds the range URL and maps failures to displayable codes', async () => {
  let requested = ''
  let requestedInit: RequestInit | undefined
  const fetched = await requestOverviewSnapshot('7d', {
    refresh: true,
    fetch: async (input, init) => {
      requested = input
      requestedInit = init
      return new Response(JSON.stringify(snapshot()), { status: 200 })
    },
  })
  assert.equal(requested, '/api/dsh-damping/overview?range=7d&refresh=1')
  assert.equal(requestedInit?.method, 'GET')
  assert.equal(requestedInit?.credentials, 'same-origin')
  assert.equal(fetched.ok, true)

  const httpFailure = await requestOverviewSnapshot('today', {
    fetch: async () => new Response('{}', { status: 500 }),
  })
  assert.deepEqual(httpFailure, { ok: false, error: 'unavailable' })

  const badJson = await requestOverviewSnapshot('today', {
    fetch: async () => new Response('not-json', { status: 200 }),
  })
  assert.deepEqual(badJson, { ok: false, error: 'invalid' })

  const invalidShape = await requestOverviewSnapshot('today', {
    fetch: async () => new Response(JSON.stringify({ nope: true }), { status: 200 }),
  })
  assert.deepEqual(invalidShape, { ok: false, error: 'invalid' })

  const network = await requestOverviewSnapshot('today', {
    fetch: async () => { throw new TypeError('offline') },
  })
  assert.deepEqual(network, { ok: false, error: 'network' })

  const timeout = await requestOverviewSnapshot('today', {
    timeoutMs: 5,
    fetch: async (_input, init) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => { reject(new DOMException('aborted', 'AbortError')) }, { once: true })
    }),
  })
  assert.deepEqual(timeout, { ok: false, error: 'timeout' })

  const preAborted = new AbortController()
  preAborted.abort()
  let called = false
  const cancelled = await requestOverviewSnapshot('today', {
    signal: preAborted.signal,
    fetch: async () => { called = true; return new Response('{}') },
  })
  assert.equal(called, false)
  assert.deepEqual(cancelled, { ok: false, error: 'cancelled' })
})

test('overview formatting matches compact token, percentage, and clock semantics', () => {
  assert.equal(formatTokenCount(0), '0')
  assert.equal(formatTokenCount(999), '999')
  assert.equal(formatTokenCount(1000), '1K')
  assert.equal(formatTokenCount(1234), '1.2K')
  assert.equal(formatTokenCount(73_800), '73.8K')
  assert.equal(formatTokenCount(2_400_000), '2.4M')
  assert.equal(formatTokenCount(225_000_000), '225M')
  assert.equal(formatTokenCount(1_000_000_000), '1B')
  assert.equal(formatPercentage(null), '—')
  assert.equal(formatPercentage(0.9905), '99.05%')
  assert.equal(formatPercentage(1), '100.00%')
  assert.equal(formatShare(25, 100), '25%')
  assert.equal(formatShare(1, 0), '0%')
  assert.equal(formatCount(12), '12')
  const time = new Date(2026, 0, 2, 3, 4, 5).getTime()
  assert.equal(formatClock(time), '03:04')
  assert.equal(formatDateTime(time), '1/2 03:04')
  assert.equal(formatBucketLabel(time, 'hour'), '03:00')
  assert.equal(formatBucketLabel(time, 'day'), '1/2')
  assert.equal(formatBucketDetail(time, 'hour'), '1/2 03:00')
  assert.equal(formatBucketDetail(time, 'day'), '2026-01-02')
})
