import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import type { OverviewRangeId } from '../src/core/overview'
import type { RequestsSnapshot, RequestLogEntry } from '../src/core/requests'
import { RequestsView } from '../src/components/requests'
import { echarts } from '../src/core/echarts'
import { OVERVIEW_AUTO_REFRESH_MS, formatCount, formatPercentage, formatTokenCount } from '../src/core/overview-control'
import { zh } from '../src/i18n/messages'
import { flush, installDom, mount, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)
const START = new Date(2026, 11, 16, 9, 0, 0).getTime()
const NOW = new Date(2026, 11, 16, 12, 30, 20).getTime()
const TODAY = new Date(2026, 11, 16)
TODAY.setHours(0, 0, 0, 0)
const HOUR = 3_600_000
const SECOND = 1000

function entry(overrides: Partial<RequestLogEntry> = {}): RequestLogEntry {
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
    tokens: 920,
    inputTokens: 100,
    outputTokens: 20,
    cacheReadTokens: 800,
    cacheWriteTokens: 0,
    cacheHitRate: 800 / 900,
    durationMs: 800,
    firstTokenMs: 300,
    speed: 25,
    ...overrides,
  }
}

function makeHeatmap(): RequestsSnapshot['heatmap'] {
  return Array.from({ length: 371 }, (_, index) => ({
    day: TODAY.getTime() + (index - 370) * 86_400_000,
    tokens: index === 370 ? 1100 : 0,
    calls: index === 370 ? 3 : 0,
  }))
}

function makeSnapshot(range: OverviewRangeId = 'today', requestCount = 3): RequestsSnapshot {
  const pro = entry({
    id: 's1:3', time: START + HOUR, sessionId: 's1', sessionTitle: 'Alpha session', workspace: 'alpha',
    model: 'deepseek-v4-pro', modelName: 'DeepSeek V4 Pro', tokens: 165, inputTokens: 50, outputTokens: 10,
    cacheReadTokens: 100, cacheWriteTokens: 5, cacheHitRate: 100 / 155, durationMs: 2000, firstTokenMs: 500, speed: 5,
  })
  const hello = entry({
    id: 's2:2', time: START + 30 * 60_000, sessionId: 's2', sessionTitle: 'Hello world', workspace: 'beta',
    tokens: 15, inputTokens: 10, outputTokens: 5, cacheReadTokens: 0, cacheWriteTokens: 0, cacheHitRate: 0,
    durationMs: 1000, firstTokenMs: 250, speed: 5,
  })
  const base = [pro, hello, entry()]
  const extras = Array.from({ length: Math.max(0, requestCount - base.length) }, (_, index) => entry({
    id: `s1:extra-${index}`,
    time: START - (index + 1) * 60_000,
    tokens: 100,
    inputTokens: 50,
    outputTokens: 10,
    cacheReadTokens: 40,
    cacheWriteTokens: 0,
    cacheHitRate: 40 / 90,
    durationMs: 500,
    firstTokenMs: 100,
    speed: 20,
  }))
  return {
    generatedAt: NOW,
    range: {
      id: range,
      from: range === 'all' ? null : TODAY.getTime(),
      to: NOW,
      unit: range === 'today' || range === '24h' ? 'hour' : 'day',
    },
    totals: {
      tokens: 1100,
      inputTokens: 160,
      outputTokens: 35,
      cacheReadTokens: 900,
      cacheWriteTokens: 5,
      calls: requestCount,
      sessions: 2,
      models: 2,
      cacheHitRate: 900 / 1065,
    },
    performance: {
      measuredCalls: 3,
      firstTokenCalls: 3,
      averageDurationMs: 3800 / 3,
      averageFirstTokenMs: 350,
      averageSpeed: 35 / 3.8,
    },
    series: [
      { start: START, end: START + HOUR, tokens: 935, calls: 2 },
      { start: START + HOUR, end: START + 2 * HOUR, tokens: 0, calls: 0 },
      { start: START + 2 * HOUR, end: START + 3 * HOUR, tokens: 165, calls: 1 },
    ],
    models: [
      {
        provider: 'deepseek-account',
        providerName: 'DeepSeek Account',
        model: 'deepseek-flash',
        modelName: 'DeepSeek Flash',
        calls: 2,
        tokens: 935,
        inputTokens: 110,
        outputTokens: 25,
        cacheReadTokens: 800,
        cacheWriteTokens: 0,
        sessions: 2,
        averageDurationMs: 900,
        averageFirstTokenMs: 275,
        speed: 25 / 1.8,
      },
      {
        provider: 'deepseek-account',
        providerName: 'DeepSeek Account',
        model: 'deepseek-v4-pro',
        modelName: 'DeepSeek V4 Pro',
        calls: 1,
        tokens: 165,
        inputTokens: 50,
        outputTokens: 10,
        cacheReadTokens: 100,
        cacheWriteTokens: 5,
        sessions: 1,
        averageDurationMs: 2000,
        averageFirstTokenMs: 500,
        speed: 5,
      },
    ],
    requests: requestCount === 0 ? [] : [...base, ...extras],
    heatmap: makeHeatmap(),
    skippedSessions: 0,
  }
}

function installFetch(
  handler: (url: URL, init?: RequestInit) => Promise<Response>,
): { readonly calls: string[]; readonly restore: () => void } {
  const original = globalThis.fetch
  const calls: string[] = []
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost')
    calls.push(`${url.pathname}${url.search}`)
    return await handler(url, init)
  }) as typeof fetch
  return { calls, restore: () => { globalThis.fetch = original } }
}

async function settle(): Promise<void> {
  await flush()
  await flush()
}

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })
}

async function setInputValue(input: HTMLInputElement, value: string): Promise<void> {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
    setter?.call(input, value)
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
}

async function setSelectValue(select: HTMLSelectElement, value: string): Promise<void> {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')?.set
    setter?.call(select, value)
    select.dispatchEvent(new window.Event('change', { bubbles: true }))
  })
}

test('requests view renders KPIs, chart modes, model speeds, heatmap, and request rows', async () => {
  const fetchStub = installFetch(async () => json(makeSnapshot()))
  const mounted = await mount(<RequestsView t={t} />)
  try {
    await settle()
    assert.deepEqual(fetchStub.calls, ['/api/dsh-damping/requests?range=today'])
    const header = mounted.container.querySelector('header.damping-overview-header')
    assert.ok(header)
    assert.equal(header.querySelector('h1')?.textContent, '星澜')
    assert.equal(header.querySelector('h2')?.textContent, '请求')
    assert.match(header.textContent ?? '', /逐条模型请求、Token 与耗时/u)
    assert.equal(header.querySelectorAll('.damping-overview-range').length, 5)
    assert.equal(header.querySelector('.damping-overview-range[aria-pressed="true"]')?.textContent, '今天')

    const kpis = [...mounted.container.querySelectorAll<HTMLElement>('.damping-requests-kpi')]
    assert.equal(kpis.length, 5)
    assert.match(kpis[0]?.textContent ?? '', /请求次数/u)
    assert.match(kpis[0]?.textContent ?? '', /2 个会话 · 2 个模型/u)
    assert.match(kpis[1]?.textContent ?? '', /2\.4M|1\.1K/u)
    assert.match(kpis[2]?.textContent ?? '', /84\.51%/u)
    assert.match(kpis[3]?.textContent ?? '', /9\.21 token\/s/u)
    assert.match(kpis[3]?.textContent ?? '', /3 次计时/u)
    assert.match(kpis[4]?.textContent ?? '', /1\.3s/u)
    assert.match(kpis[4]?.textContent ?? '', /首字 350ms/u)

    const chart = mounted.container.querySelector<HTMLElement>('.damping-overview-chart')
    assert.ok(chart)
    assert.match(chart.getAttribute('aria-label') ?? '', /请求趋势/u)
    assert.match(chart.textContent ?? '', /峰值 935/u)
    const trendChart = chart.querySelector<HTMLElement>('.damping-overview-chart-canvas')
    assert.ok(trendChart)
    assert.ok(trendChart.querySelector('svg'))
    const chartTabs = [...chart.querySelectorAll<HTMLButtonElement>('.damping-requests-chart-tab')]
    assert.equal(chartTabs.length, 3)
    await act(async () => { chartTabs[2]?.click() })
    assert.equal(chartTabs[2]?.getAttribute('aria-pressed'), 'true')
    assert.match(chart.textContent ?? '', /峰值 2/u)
    assert.match(trendChart.getAttribute('aria-label') ?? '', /峰值 2/u)

    const modelRows = [...mounted.container.querySelectorAll('.damping-requests-models-table tbody tr')]
    assert.equal(modelRows.length, 2)
    assert.match(modelRows[0]?.textContent ?? '', /DeepSeek Flash/u)
    assert.match(modelRows[0]?.textContent ?? '', /13\.9 token\/s/u)
    assert.match(modelRows[0]?.textContent ?? '', /275ms/u)
    assert.match(modelRows[0]?.textContent ?? '', /900ms/u)
    assert.match(modelRows[1]?.textContent ?? '', /DeepSeek V4 Pro/u)
    assert.match(modelRows[1]?.textContent ?? '', /5\.00 token\/s/u)

    const heatmap = mounted.container.querySelector<HTMLElement>('.damping-requests-heatmap-chart')
    assert.ok(heatmap)
    assert.match(heatmap.getAttribute('aria-label') ?? '', /最近 53 周每日 Token 用量热力图/u)
    assert.match(heatmap.getAttribute('aria-label') ?? '', /合计 1\.1K Token、3 次请求/u)
    assert.ok(heatmap.querySelector('svg'))
    assert.equal(mounted.container.querySelectorAll('.damping-requests-heatmap-legend .damping-requests-heatmap-cell').length, 5)
    const heatmapTabs = [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-requests-heatmap-card .damping-requests-chart-tab')]
    await act(async () => { heatmapTabs[1]?.click() })
    assert.match(heatmap.getAttribute('aria-label') ?? '', /每日请求次数热力图/u)
    const heatmapTrigger = mounted.container.querySelector<HTMLButtonElement>(
      '.damping-requests-heatmap-card .damping-overview-data-trigger',
    )
    assert.ok(heatmapTrigger)
    assert.equal(heatmapTrigger.textContent, '按日期查看数据')
    await act(async () => { heatmapTrigger.click() })
    const heatmapDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(heatmapDialog)
    assert.equal(heatmapDialog.querySelector('h2')?.textContent, '按日期查看数据')
    const heatmapRows = [...heatmapDialog.querySelectorAll('tbody tr')]
    assert.equal(heatmapRows.length, 371)
    assert.match(heatmapRows.at(-1)?.textContent ?? '', /2026-12-16/u)
    assert.ok((heatmapRows.at(-1)?.textContent ?? '').includes(formatCount(1100)))
    assert.match(heatmapRows.at(-1)?.textContent ?? '', /3/u)
    await act(async () => { heatmapDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)

    const logRows = [...mounted.container.querySelectorAll('.damping-requests-log-table tbody tr')]
    assert.equal(logRows.length, 3)
    assert.equal(mounted.container.querySelectorAll('.damping-requests-log-table colgroup col').length, 9)
    assert.match(logRows[0]?.textContent ?? '', /10:00:00/u)
    assert.match(logRows[0]?.textContent ?? '', /Alpha session/u)
    assert.match(logRows[0]?.textContent ?? '', /DeepSeek V4 Pro/u)
    assert.match(logRows[0]?.textContent ?? '', new RegExp(formatPercentage(100 / 155), 'u'))
    assert.match(logRows[0]?.textContent ?? '', /5\.00 token\/s/u)
    assert.match(logRows[0]?.textContent ?? '', /2\.0s/u)
    assert.ok((logRows[0]?.textContent ?? '').includes(formatTokenCount(155)))

    const search = mounted.container.querySelector<HTMLInputElement>('.damping-requests-search-input')
    assert.ok(search)
    await setInputValue(search, 'Hello')
    assert.equal(mounted.container.querySelectorAll('.damping-requests-log-table tbody tr').length, 1)
    assert.match(mounted.container.querySelector('.damping-requests-log-table tbody')?.textContent ?? '', /Hello world/u)
    await setInputValue(search, '')

    const select = mounted.container.querySelector<HTMLSelectElement>('.damping-requests-select')
    assert.ok(select)
    await setSelectValue(select, 'deepseek-account\u001fdeepseek-v4-pro')
    assert.equal(mounted.container.querySelectorAll('.damping-requests-log-table tbody tr').length, 1)
    assert.match(mounted.container.querySelector('.damping-requests-log-table tbody')?.textContent ?? '', /DeepSeek V4 Pro/u)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('requests view loads more rows and switches range through the route', async () => {
  const fetchStub = installFetch(async (url) => {
    const range = url.searchParams.get('range') as OverviewRangeId
    return json(makeSnapshot(range, range === '7d' ? 45 : 45))
  })
  const mounted = await mount(<RequestsView t={t} />)
  try {
    await settle()
    assert.equal(mounted.container.querySelectorAll('.damping-requests-log-table tbody tr').length, 40)
    const more = mounted.container.querySelector<HTMLButtonElement>('.damping-requests-more')
    assert.ok(more)
    assert.match(more.textContent ?? '', /显示更多/u)
    assert.match(more.textContent ?? '', /5/u)
    await act(async () => { more.click() })
    assert.equal(mounted.container.querySelectorAll('.damping-requests-log-table tbody tr').length, 45)
    assert.equal(mounted.container.querySelector('.damping-requests-more'), null)
    assert.match(mounted.container.querySelector('.damping-requests-log-card .damping-overview-card-aside')?.textContent ?? '', /45/u)

    const week = [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-overview-range')]
      .find(button => button.textContent === '7 天')
    assert.ok(week)
    await act(async () => { week.click() })
    await settle()
    assert.equal(fetchStub.calls.at(-1), '/api/dsh-damping/requests?range=7d')
    const active = mounted.container.querySelector('.damping-overview-range[aria-pressed="true"]')
    assert.equal(active?.textContent, '7 天')
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('silent refresh with unchanged chart data updates ECharts in place without remounting', async () => {
  let snapshot = makeSnapshot()
  const fetchStub = installFetch(async () => json(snapshot))
  const mounted = await mount(<RequestsView t={t} />)
  try {
    await settle()
    const chart = mounted.container.querySelector<HTMLElement>('.damping-overview-chart-canvas')
    assert.ok(chart)
    const instance = echarts.getInstanceByDom(chart)
    assert.ok(instance)
    snapshot = { ...makeSnapshot(), generatedAt: NOW + 1000 }
    const refresh = mounted.container.querySelector<HTMLButtonElement>('.damping-overview-refresh')
    await act(async () => { refresh?.click() })
    await settle()
    const after = mounted.container.querySelector<HTMLElement>('.damping-overview-chart-canvas')
    assert.equal(after, chart)
    assert.equal(echarts.getInstanceByDom(chart), instance)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('requests view shows an error with retry, an empty state, and refreshes in the background', async () => {
  let fail = true
  const fetchStub = installFetch(async () => fail ? json({}, 500) : json(makeSnapshot()))
  const mounted = await mount(<RequestsView t={t} />)
  try {
    await settle()
    const alert = mounted.container.querySelector('[role="alert"]')
    assert.ok(alert)
    assert.match(alert.textContent ?? '', /请求数据暂时不可用/u)
    fail = false
    const retry = alert.querySelector<HTMLButtonElement>('.damping-overview-retry')
    await act(async () => { retry?.click() })
    await settle()
    assert.equal(mounted.container.querySelectorAll('.damping-requests-kpi').length, 5)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }

  const emptyFetch = installFetch(async () => json(makeSnapshot('today', 0)))
  const empty = await mount(<RequestsView t={t} />)
  try {
    await settle()
    assert.match(empty.container.textContent ?? '', /所选时间范围内暂无请求记录/u)
    assert.equal(empty.container.querySelectorAll('.damping-requests-kpi').length, 0)
  } finally {
    await empty.unmount()
    emptyFetch.restore()
  }

  let tickCount = 0
  const refreshFetch = installFetch(async () => {
    tickCount += 1
    return json(makeSnapshot('today', tickCount === 1 ? 3 : 4))
  })
  const originalSetInterval = window.setInterval
  const originalClearInterval = window.clearInterval
  const intervals = new Map<number, () => void>()
  let nextId = 1
  let delay: number | undefined
  window.setInterval = ((handler: TimerHandler, timeout?: number) => {
    if (typeof handler === 'function') intervals.set(nextId, handler as () => void)
    delay = timeout
    return nextId++
  }) as typeof window.setInterval
  window.clearInterval = ((id?: number) => { if (id !== undefined) intervals.delete(id) }) as typeof window.clearInterval
  let live: Awaited<ReturnType<typeof mount>> | null = null
  try {
    live = await mount(<RequestsView t={t} />)
    await settle()
    assert.equal(delay, OVERVIEW_AUTO_REFRESH_MS)
    assert.equal(intervals.size, 1)
    const tick = [...intervals.values()][0]
    assert.ok(tick)
    await act(async () => {
      tick()
      await Promise.resolve()
    })
    await settle()
    assert.equal(refreshFetch.calls.length, 2)
    assert.equal(live.container.querySelectorAll('.damping-requests-log-table tbody tr').length, 4)
    const count = live.container.querySelector('.damping-requests-kpi .damping-requests-kpi-value')
    assert.ok((count?.textContent ?? '').includes(formatCount(4)))
    await live.unmount()
    live = null
    assert.equal(intervals.size, 0)
  } finally {
    if (live !== null) await live.unmount()
    window.setInterval = originalSetInterval
    window.clearInterval = originalClearInterval
    refreshFetch.restore()
  }
})

test('requests shows estimated cost in KPIs, model speed, request log, and trend', async () => {
  const base = makeSnapshot()
  const enhanced: RequestsSnapshot = {
    ...base,
    totals: { ...base.totals, estimatedCost: 1.23 },
    series: base.series.map(bucket => ({ ...bucket, cost: 0.4 })),
    models: base.models.map(model => ({ ...model, estimatedCost: 0.6 })),
    requests: base.requests.map(entry => ({ ...entry, estimatedCost: 0.1 })),
    heatmap: base.heatmap.map(day => ({ ...day, estimatedCost: 0.01 })),
  }
  const fetchStub = installFetch(async () => json(enhanced))
  const mounted = await mount(<RequestsView t={t} />)
  try {
    await settle()
    assert.equal(mounted.container.querySelectorAll('.damping-requests-kpi').length, 6)
    assert.match(mounted.container.querySelector('.damping-requests-kpis')?.textContent ?? '', /估算费用/u)
    assert.match(mounted.container.querySelector('.damping-requests-kpis')?.textContent ?? '', /¥1\.23/u)
    const modelRows = [...mounted.container.querySelectorAll('.damping-requests-models-table tbody tr')]
    assert.equal(modelRows.length, 2)
    assert.match(modelRows[0]?.textContent ?? '', /¥0\.60/u)

    const logRows = [...mounted.container.querySelectorAll('.damping-requests-log-table tbody tr')]
    assert.equal(logRows.length, 3)
    assert.equal(mounted.container.querySelectorAll('.damping-requests-log-table thead th').length, 9)
    assert.match(logRows[0]?.textContent ?? '', /¥0\.10/u)
    assert.match(mounted.container.querySelector('.damping-requests-log-table thead')?.textContent ?? '', /费用 \(估\)/u)
    assert.ok(logRows[0]?.querySelector('[data-label="输入（含缓存）"]'))
    const logSection = mounted.container.querySelector('.damping-requests-log-card')
    const modelSection = mounted.container.querySelector('.damping-requests-model-card')
    assert.ok(logSection && modelSection)
    assert.ok(logSection.compareDocumentPosition(modelSection) & Node.DOCUMENT_POSITION_FOLLOWING)

    const chart = mounted.container.querySelector('.damping-overview-chart')
    assert.ok(chart)
    const tabs = [...chart.querySelectorAll<HTMLButtonElement>('.damping-requests-chart-tab')]
    assert.equal(tabs.length, 3)
    await act(async () => { tabs[1]?.click() })
    assert.equal(tabs[1]?.getAttribute('aria-pressed'), 'true')
    assert.match(chart.textContent ?? '', /峰值 ¥0\.40/u)

    const trendTrigger = chart.querySelector<HTMLButtonElement>('.damping-overview-data-trigger')
    assert.ok(trendTrigger)
    await act(async () => { trendTrigger.click() })
    const trendDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(trendDialog)
    assert.match(trendDialog.querySelector('thead')?.textContent ?? '', /估算费用/u)
    assert.match(trendDialog.querySelector('tbody tr')?.textContent ?? '', /¥0\.40/u)
    await act(async () => { trendDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)

    const heatmapTrigger = mounted.container.querySelector<HTMLButtonElement>(
      '.damping-requests-heatmap-card .damping-overview-data-trigger',
    )
    assert.ok(heatmapTrigger)
    await act(async () => { heatmapTrigger.click() })
    const heatmapDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(heatmapDialog)
    assert.match(heatmapDialog.querySelector('thead')?.textContent ?? '', /估算费用/u)
    assert.match(heatmapDialog.querySelector('tbody tr')?.textContent ?? '', /¥0\.01/u)
    await act(async () => { heatmapDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})
