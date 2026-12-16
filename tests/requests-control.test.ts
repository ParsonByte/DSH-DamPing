import assert from 'node:assert/strict'
import test from 'node:test'
import type { RequestsSnapshot, RequestLogEntry } from '../src/core/requests'
import { REQUESTS_HEATMAP_DAYS, REQUESTS_ROW_LIMIT } from '../src/core/requests'
import {
  formatDurationMs,
  formatHeatmapDate,
  formatHeatmapDay,
  formatRequestTime,
  formatSpeed,
  isRequestsSnapshot,
  requestRequestsSnapshot,
} from '../src/core/requests-control'

const START = new Date(2026, 11, 16, 9, 0, 0).getTime()
const HOUR = 3_600_000

function entry(): RequestLogEntry {
  return {
    id: 's1:1',
    time: START,
    sessionId: 's1',
    sessionTitle: 'Alpha session',
    workspace: 'alpha',
    provider: 'deepseek-account',
    providerName: 'DeepSeek Account',
    model: 'deepseek-flash',
    modelName: 'DeepSeek Flash',
    tokens: 1000,
    inputTokens: 400,
    outputTokens: 100,
    cacheReadTokens: 480,
    cacheWriteTokens: 20,
    cacheHitRate: 480 / 900,
    durationMs: 800,
    firstTokenMs: 300,
    speed: 125,
  }
}

function snapshot(): RequestsSnapshot {
  return {
    generatedAt: START + HOUR,
    range: { id: 'today', from: START, to: START + HOUR, unit: 'hour' },
    totals: {
      tokens: 1000,
      inputTokens: 400,
      outputTokens: 100,
      cacheReadTokens: 480,
      cacheWriteTokens: 20,
      calls: 1,
      sessions: 1,
      models: 1,
      cacheHitRate: 480 / 900,
    },
    performance: {
      measuredCalls: 1,
      firstTokenCalls: 1,
      averageDurationMs: 800,
      averageFirstTokenMs: 300,
      averageSpeed: 125,
    },
    series: [{ start: START, end: START + HOUR, tokens: 1000, calls: 1 }],
    models: [{
      provider: 'deepseek-account',
      providerName: 'DeepSeek Account',
      model: 'deepseek-flash',
      modelName: 'DeepSeek Flash',
      calls: 1,
      tokens: 1000,
      inputTokens: 400,
      outputTokens: 100,
      cacheReadTokens: 480,
      cacheWriteTokens: 20,
      sessions: 1,
      averageDurationMs: 800,
      averageFirstTokenMs: 300,
      speed: 125,
    }],
    requests: [entry()],
    heatmap: Array.from({ length: REQUESTS_HEATMAP_DAYS }, (_, index) => ({
      day: START + index * 86_400_000,
      tokens: index === 0 ? 1000 : 0,
      calls: index === 0 ? 1 : 0,
    })),
    skippedSessions: 0,
  }
}

test('requests snapshot validation accepts the wire shape and rejects malformed responses', () => {
  assert.equal(isRequestsSnapshot(snapshot()), true)
  const wrongRange = { ...snapshot(), range: { ...snapshot().range, id: 'year' } }
  assert.equal(isRequestsSnapshot(wrongRange), false)
  const wrongTotals = { ...snapshot(), totals: { ...snapshot().totals, calls: '1' } }
  assert.equal(isRequestsSnapshot(wrongTotals), false)
  const wrongPerformance = { ...snapshot(), performance: { ...snapshot().performance, averageSpeed: 'fast' } }
  assert.equal(isRequestsSnapshot(wrongPerformance), false)
  const wrongModel = { ...snapshot(), models: [{ ...snapshot().models[0], speed: 'fast' }] }
  assert.equal(isRequestsSnapshot(wrongModel), false)
  const wrongRequest = { ...snapshot(), requests: [{ ...entry(), durationMs: 'slow' }] }
  assert.equal(isRequestsSnapshot(wrongRequest), false)
  const tooManyRequests = {
    ...snapshot(),
    requests: Array.from({ length: REQUESTS_ROW_LIMIT + 1 }, (_, index) => ({ ...entry(), id: `s1:${index}` })),
  }
  assert.equal(isRequestsSnapshot(tooManyRequests), false)
  const shortHeatmap = { ...snapshot(), heatmap: snapshot().heatmap.slice(1) }
  assert.equal(isRequestsSnapshot(shortHeatmap), false)
  const wrongHeatmap = {
    ...snapshot(),
    heatmap: snapshot().heatmap.map((day, index) => index === 0 ? { ...day, calls: '1' } : day),
  }
  assert.equal(isRequestsSnapshot(wrongHeatmap), false)
  assert.equal(isRequestsSnapshot(null), false)
})

test('requests client builds the route URL and maps failures to displayable codes', async () => {
  let requested = ''
  let requestedInit: RequestInit | undefined
  const fetched = await requestRequestsSnapshot('7d', {
    refresh: true,
    fetch: async (input, init) => {
      requested = input
      requestedInit = init
      return new Response(JSON.stringify(snapshot()), { status: 200 })
    },
  })
  assert.equal(requested, '/api/dsh-damping/requests?range=7d&refresh=1')
  assert.equal(requestedInit?.method, 'GET')
  assert.equal(requestedInit?.credentials, 'same-origin')
  assert.equal(fetched.ok, true)

  const httpFailure = await requestRequestsSnapshot('today', {
    fetch: async () => new Response('{}', { status: 500 }),
  })
  assert.deepEqual(httpFailure, { ok: false, error: 'unavailable' })

  const invalid = await requestRequestsSnapshot('today', {
    fetch: async () => new Response(JSON.stringify({ nope: true }), { status: 200 }),
  })
  assert.deepEqual(invalid, { ok: false, error: 'invalid' })

  const network = await requestRequestsSnapshot('today', {
    fetch: async () => { throw new TypeError('offline') },
  })
  assert.deepEqual(network, { ok: false, error: 'network' })

  const preAborted = new AbortController()
  preAborted.abort()
  const cancelled = await requestRequestsSnapshot('today', { signal: preAborted.signal })
  assert.deepEqual(cancelled, { ok: false, error: 'cancelled' })
})

test('requests formatting covers durations, speeds, clocks, and heatmap days', () => {
  assert.equal(formatDurationMs(null), '—')
  assert.equal(formatDurationMs(0), '0ms')
  assert.equal(formatDurationMs(450), '450ms')
  assert.equal(formatDurationMs(1266.666), '1.3s')
  assert.equal(formatDurationMs(65_000), '1m5s')

  assert.equal(formatSpeed(null), '—')
  assert.equal(formatSpeed(0), '0.00 token/s')
  assert.equal(formatSpeed(5.556), '5.56 token/s')
  assert.equal(formatSpeed(13.888), '13.9 token/s')
  assert.equal(formatSpeed(208.2), '208 token/s')
  assert.equal(formatSpeed(1200), '1.2K token/s')

  const time = new Date(2026, 11, 16, 9, 5, 7).getTime()
  assert.equal(formatRequestTime(time, false), '09:05:07')
  assert.equal(formatRequestTime(time, true), '12/16 09:05:07')
  assert.equal(formatHeatmapDay(time), '12/16')
  assert.equal(formatHeatmapDate(time), '2026-12-16')
})
