import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import type { OverviewRangeId, OverviewSnapshot } from '../src/core/overview'
import { OverviewView } from '../src/components/overview'
import { OVERVIEW_AUTO_REFRESH_MS } from '../src/core/overview-control'
import { echarts } from '../src/core/echarts'
import { zh } from '../src/i18n/messages'
import { flush, installDom, mount, stubMatchMedia, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)
const BASE_TIME = new Date(2026, 11, 16, 9, 0, 0).getTime()
const HOUR = 3_600_000

function makeSnapshot(range: OverviewRangeId = 'today', tokenScale = 1): OverviewSnapshot {
  const tokens = 2_400_000 * tokenScale
  return {
    generatedAt: BASE_TIME + 2 * HOUR,
    range: {
      id: range,
      from: range === 'all' ? null : BASE_TIME,
      to: BASE_TIME + 2 * HOUR,
      unit: 'hour',
    },
    totals: {
      tokens,
      inputTokens: 2_100_000 * tokenScale,
      outputTokens: 235_000 * tokenScale,
      cacheReadTokens: 225_000_000 * tokenScale,
      cacheWriteTokens: 12_000 * tokenScale,
      calls: 426,
      sessions: 2,
      models: 2,
      cacheHitRate: 0.9905,
    },
    series: [
      { start: BASE_TIME, end: BASE_TIME + HOUR, tokens: 1_800_000 * tokenScale, calls: 120 },
      { start: BASE_TIME + HOUR, end: BASE_TIME + 2 * HOUR, tokens: 0, calls: 0 },
      { start: BASE_TIME + 2 * HOUR, end: BASE_TIME + 3 * HOUR, tokens: 600_000 * tokenScale, calls: 306 },
    ],
    models: [
      {
        provider: 'deepseek-account',
        providerName: 'DeepSeek Account',
        model: 'deepseek-flash',
        modelName: 'DeepSeek Flash',
        calls: 300,
        tokens: 2_000_000 * tokenScale,
        inputTokens: 1_800_000 * tokenScale,
        outputTokens: 200_000 * tokenScale,
        cacheReadTokens: 100_000 * tokenScale,
        cacheWriteTokens: 0,
        sessions: 2,
      },
      {
        provider: 'deepseek-account',
        providerName: 'DeepSeek Account',
        model: 'deepseek-v4-pro',
        modelName: null,
        calls: 126,
        tokens: 400_000 * tokenScale,
        inputTokens: 300_000 * tokenScale,
        outputTokens: 35_000 * tokenScale,
        cacheReadTokens: 65_000 * tokenScale,
        cacheWriteTokens: 0,
        sessions: 1,
      },
    ],
    sessions: [
      {
        id: 's1',
        title: 'Alpha session',
        workspace: 'alpha',
        createdAt: BASE_TIME - HOUR,
        lastUsedAt: BASE_TIME + HOUR,
        calls: 300,
        tokens: 2_000_000 * tokenScale,
        inputTokens: 1_800_000 * tokenScale,
        outputTokens: 200_000 * tokenScale,
        cacheReadTokens: 100_000 * tokenScale,
        cacheWriteTokens: 0,
        models: [
          { provider: 'deepseek-account', model: 'deepseek-flash', modelName: 'DeepSeek Flash', calls: 300, tokens: 2_000_000 * tokenScale },
        ],
      },
      {
        id: 's2',
        title: null,
        workspace: null,
        createdAt: BASE_TIME,
        lastUsedAt: BASE_TIME,
        calls: 126,
        tokens: 400_000 * tokenScale,
        inputTokens: 300_000 * tokenScale,
        outputTokens: 35_000 * tokenScale,
        cacheReadTokens: 65_000 * tokenScale,
        cacheWriteTokens: 0,
        models: [
          { provider: 'deepseek-account', model: 'deepseek-v4-pro', modelName: null, calls: 100, tokens: 300_000 * tokenScale },
          { provider: 'deepseek-account', model: 'deepseek-flash', modelName: 'DeepSeek Flash', calls: 26, tokens: 100_000 * tokenScale },
        ],
      },
    ],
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
  return {
    calls,
    restore: () => { globalThis.fetch = original },
  }
}

async function settle(): Promise<void> {
  await flush()
  await flush()
}

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })
}

test('overview view renders KPIs, trend bars, models, and sessions after loading', async () => {
  const fetchStub = installFetch(async () => json(makeSnapshot()))
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    assert.deepEqual(fetchStub.calls, ['/api/dsh-damping/overview?range=today'])
    const text = mounted.container.textContent ?? ''
    const header = mounted.container.querySelector('header.damping-overview-header')
    assert.ok(header)
    assert.equal(header.querySelector('h1')?.textContent, '星澜')
    assert.equal(header.querySelector('h2')?.textContent, '概览')
    assert.match(header.textContent ?? '', /本地会话与模型 Token 用量/u)
    assert.ok(header.querySelector('.damping-overview-toolbar'))
    assert.match(text, /总 Token/u)
    assert.match(text, /2\.4M/u)
    assert.match(text, /输入\u00a02\.1M · 输出\u00a0235K/u)
    assert.match(text, /99\.05%/u)
    assert.match(text, /225M/u)
    assert.match(text, /426/u)
    assert.equal(mounted.container.querySelectorAll('.damping-overview-range').length, 5)
    assert.equal(mounted.container.querySelector('.damping-overview-range[aria-pressed="true"]')?.textContent, '今天')
    const trendChart = mounted.container.querySelector<HTMLElement>('.damping-overview-chart-canvas')
    assert.ok(trendChart)
    assert.ok(trendChart.querySelector('svg'))
    assert.match(trendChart.getAttribute('aria-label') ?? '', /1\.8M/u)
    const dataTrigger = mounted.container.querySelector<HTMLButtonElement>(
      '.damping-overview-chart .damping-overview-data-trigger',
    )
    assert.ok(dataTrigger)
    assert.equal(dataTrigger.textContent, '按时间段查看数据')
    await act(async () => { dataTrigger.click() })
    const dataDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(dataDialog)
    assert.equal(dataDialog.getAttribute('aria-modal'), 'true')
    assert.equal(dataDialog.querySelector('h2')?.textContent, '按时间段查看数据')
    assert.equal(dataDialog.querySelectorAll('tbody tr').length, 3)
    assert.deepEqual(
      [...(dataDialog.querySelector('tbody tr')?.querySelectorAll('th, td') ?? [])].map(cell => cell.tagName),
      ['TH', 'TD', 'TD'],
    )
    await act(async () => { dataDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)
    assert.match(text, /DeepSeek Flash/u)
    assert.match(text, /DeepSeek Account · deepseek-v4-pro/u)
    assert.match(text, /Alpha session/u)
    assert.match(text, /未命名会话/u)
    assert.match(text, /无工作区/u)
    assert.match(text, /更新于 11:00/u)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('overview view switches ranges and refreshes through the route', async () => {
  let resolveRefresh: ((response: Response) => void) | null = null
  const fetchStub = installFetch(async (url) => {
    const range = url.searchParams.get('range') as OverviewRangeId
    if (url.searchParams.get('refresh') === '1' && resolveRefresh === null) {
      return await new Promise<Response>((resolve) => { resolveRefresh = resolve })
    }
    return json(makeSnapshot(range, range === '7d' ? 2 : 1))
  })
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    const ranges = [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-overview-range')]
    const week = ranges.find(button => button.textContent === '7 天')
    assert.ok(week)
    await act(async () => {
      week.click()
      await Promise.resolve()
    })
    await settle()
    assert.equal(fetchStub.calls.at(-1), '/api/dsh-damping/overview?range=7d')
    assert.equal(week.getAttribute('aria-pressed'), 'true')
    assert.match(mounted.container.textContent ?? '', /4\.8M/u)

    const refresh = mounted.container.querySelector<HTMLButtonElement>('.damping-overview-refresh')
    assert.ok(refresh)
    await act(async () => {
      refresh.click()
      await Promise.resolve()
    })
    assert.equal(refresh.disabled, true)
    assert.match(mounted.container.textContent ?? '', /正在刷新/u)
    await act(async () => {
      resolveRefresh?.(json(makeSnapshot('7d', 2)))
      await Promise.resolve()
    })
    await settle()
    assert.equal(fetchStub.calls.at(-1), '/api/dsh-damping/overview?range=7d&refresh=1')
    assert.equal(refresh.disabled, false)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('overview view shows a localized error and retries into data', async () => {
  let succeed = false
  const fetchStub = installFetch(async () => {
    if (!succeed) return json({ error: 'query-failed' }, 500)
    return json(makeSnapshot())
  })
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    const alert = mounted.container.querySelector('[role="alert"]')
    assert.ok(alert)
    assert.match(alert.textContent ?? '', /概览数据暂时不可用/u)
    const retry = mounted.container.querySelector<HTMLButtonElement>('.damping-overview-retry')
    assert.ok(retry)
    succeed = true
    await act(async () => {
      retry.click()
      await Promise.resolve()
    })
    await settle()
    assert.equal(mounted.container.querySelector('[role="alert"]'), null)
    assert.match(mounted.container.textContent ?? '', /2\.4M/u)
    assert.equal(fetchStub.calls.at(-1), '/api/dsh-damping/overview?range=today&refresh=1')
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('overview view renders an empty state and rejects malformed responses', async () => {
  const fetchStub = installFetch(async () => {
    const empty = makeSnapshot()
    return json({
      ...empty,
      totals: { ...empty.totals, tokens: 0, calls: 0, sessions: 0, models: 0, cacheHitRate: null },
      series: empty.series.map(bucket => ({ ...bucket, tokens: 0, calls: 0 })),
      models: [],
      sessions: [],
    })
  })
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    assert.match(mounted.container.textContent ?? '', /所选时间范围内暂无用量记录/u)
    assert.equal(mounted.container.querySelector('.damping-overview-chart-canvas'), null)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }

  const malformed = installFetch(async () => json({ nope: true }))
  const second = await mount(<OverviewView t={t} />)
  try {
    await settle()
    assert.match(second.container.querySelector('[role="alert"]')?.textContent ?? '', /概览数据格式无效/u)
  } finally {
    await second.unmount()
    malformed.restore()
  }
})

test('trend chart renders through ECharts, respects reduced motion, and disposes cleanly', async () => {
  const fetchStub = installFetch(async () => json(makeSnapshot()))
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    const wrapper = mounted.container.querySelector<HTMLElement>('.damping-overview-chart-canvas')
    assert.ok(wrapper)
    assert.equal(wrapper.getAttribute('role'), 'img')
    assert.match(wrapper.getAttribute('aria-label') ?? '', /1\.8M/u)
    assert.ok(wrapper.querySelector('svg'))
    const instance = echarts.getInstanceByDom(wrapper)
    assert.ok(instance)
    const option = instance.getOption() as {
      animation?: boolean
      animationDuration?: number
      animationDurationUpdate?: number
      animationEasingUpdate?: string
      series?: Array<{ type?: string; data?: unknown[] }>
    }
    assert.equal(option.animation, true)
    assert.equal(option.animationDuration, 420)
    assert.equal(option.animationDurationUpdate, 360)
    assert.equal(option.animationEasingUpdate, 'cubicOut')
    assert.equal(option.series?.[0]?.type, 'bar')
    assert.deepEqual(option.series?.[0]?.data, [1_800_000, 0, 600_000])
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
  assert.equal(echarts.getInstanceByDom(mounted.container.querySelector('.damping-overview-chart-canvas') ?? document.body), undefined)

  const restore = stubMatchMedia(true)
  const reducedFetch = installFetch(async () => json(makeSnapshot()))
  const reduced = await mount(<OverviewView t={t} />)
  try {
    await settle()
    const wrapper = reduced.container.querySelector<HTMLElement>('.damping-overview-chart-canvas')
    assert.ok(wrapper)
    const instance = echarts.getInstanceByDom(wrapper)
    assert.ok(instance)
    assert.equal((instance.getOption() as { animation?: boolean }).animation, false)
  } finally {
    await reduced.unmount()
    reducedFetch.restore()
    restore()
  }
})

test('overview view refreshes in the background every 15 seconds and clears its timer', async () => {
  let scale = 1
  const fetchStub = installFetch(async (url) => {
    const range = url.searchParams.get('range') as OverviewRangeId
    return json(makeSnapshot(range, scale))
  })
  const originalSetInterval = window.setInterval
  const originalClearInterval = window.clearInterval
  const intervals = new Map<number, () => void>()
  const cleared: number[] = []
  let nextId = 1
  let configuredDelay: number | undefined
  window.setInterval = ((handler: TimerHandler, timeout?: number) => {
    if (typeof handler === 'function') intervals.set(nextId, handler as () => void)
    configuredDelay = timeout
    return nextId++
  }) as typeof window.setInterval
  window.clearInterval = ((id?: number) => {
    if (id !== undefined) {
      intervals.delete(id)
      cleared.push(id)
    }
  }) as typeof window.clearInterval
  let mounted: Awaited<ReturnType<typeof mount>> | null = null
  try {
    mounted = await mount(<OverviewView t={t} />)
    await settle()
    assert.equal(configuredDelay, OVERVIEW_AUTO_REFRESH_MS)
    assert.equal(intervals.size, 1)
    assert.equal(fetchStub.calls.length, 1)
    scale = 2
    const tick = [...intervals.values()][0]
    assert.ok(tick)
    await act(async () => {
      tick()
      await Promise.resolve()
    })
    await settle()
    assert.equal(fetchStub.calls.at(-1), '/api/dsh-damping/overview?range=today')
    assert.match(mounted.container.textContent ?? '', /4\.8M/u)
    assert.match(mounted.container.textContent ?? '', /更新于/u)
    await mounted.unmount()
    mounted = null
    assert.equal(intervals.size, 0)
    assert.equal(cleared.length, 1)
  } finally {
    if (mounted !== null) await mounted.unmount()
    window.setInterval = originalSetInterval
    window.clearInterval = originalClearInterval
    fetchStub.restore()
  }
})

test('overview shows estimated cost, period deltas, token mix, and insights with ECharts', async () => {
  const base = makeSnapshot()
  const enhanced: OverviewSnapshot = {
    ...base,
    totals: { ...base.totals, estimatedCost: 1.23, cacheSavings: 2.34 },
    previous: {
      ...base.totals,
      tokens: Math.round(base.totals.tokens / 2),
      calls: Math.max(0, base.totals.calls - 1),
      estimatedCost: 0.5,
    },
    series: base.series.map((bucket, index) => ({ ...bucket, cost: index + 1 })),
    models: base.models.map((model, index) => ({ ...model, estimatedCost: 0.5 + index })),
    sessions: base.sessions.map((session, index) => ({ ...session, estimatedCost: 0.2 + index })),
  }
  const fetchStub = installFetch(async () => json(enhanced))
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    assert.equal(mounted.container.querySelectorAll('.damping-overview-kpi').length, 5)
    const text = mounted.container.textContent ?? ''
    assert.match(text, /估算费用/u)
    assert.match(text, /¥1\.23/u)
    assert.match(text, /缓存节省 ¥2\.34/u)
    assert.ok(mounted.container.querySelectorAll('.damping-overview-kpi-delta').length >= 2)
    assert.match(mounted.container.querySelector('.damping-overview-kpi-delta')?.textContent ?? '', /↑/u)
    assert.match(text, /约 ¥0\.50/u)

    const mix = mounted.container.querySelector<HTMLElement>('.damping-overview-mix-echart')
    assert.ok(mix)
    assert.ok(mix.querySelector('svg'))
    assert.match(mix.getAttribute('aria-label') ?? '', /未命中输入/u)
    const insights = mounted.container.querySelector('.damping-overview-insights')
    assert.ok(insights)
    assert.match(insights.textContent ?? '', /用量最高模型/u)
    assert.match(insights.textContent ?? '', /缓存节省/u)
    assert.match(insights.textContent ?? '', /¥2\.34/u)
    assert.match(insights.textContent ?? '', /官方账单为准/u)

    const chart = mounted.container.querySelector('.damping-overview-chart')
    assert.ok(chart)
    const tabs = [...chart.querySelectorAll<HTMLButtonElement>('.damping-requests-chart-tab')]
    assert.equal(tabs.length, 3)
    await act(async () => { tabs[1]?.click() })
    assert.equal(tabs[1]?.getAttribute('aria-pressed'), 'true')
    assert.match(chart.textContent ?? '', /峰值 ¥3\.00/u)
    assert.match(
      chart.querySelector('.damping-overview-chart-canvas')?.getAttribute('aria-label') ?? '',
      /峰值 ¥3\.00/u,
    )
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('overview keeps old data visible while a range switch is loading', async () => {
  const weekResolvers: Array<(response: Response) => void> = []
  const fetchStub = installFetch(async (url) => {
    const range = url.searchParams.get('range') as OverviewRangeId
    if (range === '7d' && weekResolvers.length === 0) {
      return await new Promise<Response>((resolve) => { weekResolvers.push(resolve) })
    }
    return json(makeSnapshot(range, range === '7d' ? 2 : 1))
  })
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    assert.match(mounted.container.textContent ?? '', /2\.4M/u)
    const week = [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-overview-range')]
      .find(button => button.textContent === '7 天')
    assert.ok(week)
    await act(async () => { week.click() })
    assert.match(mounted.container.textContent ?? '', /2\.4M/u)
    const section = mounted.container.querySelector('.damping-panel-content')
    assert.equal(section?.getAttribute('aria-busy'), 'true')
    assert.ok(mounted.container.querySelector('.damping-overview-kpis'))
    assert.equal(mounted.container.querySelector('.damping-overview-state'), null)
    const finishWeek = weekResolvers[0]
    assert.ok(finishWeek)
    await act(async () => { finishWeek(json(makeSnapshot('7d', 2))) })
    await settle()
    assert.match(mounted.container.textContent ?? '', /4\.8M/u)
    assert.equal(section?.getAttribute('aria-busy'), null)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('overview paginates recent sessions instead of rendering every row', async () => {
  const base = makeSnapshot()
  const first = base.sessions[0]
  assert.ok(first)
  const sessions = Array.from({ length: 7 }, (_, index) => ({
    ...first,
    id: `s${index + 1}`,
    title: `Session ${index + 1}`,
    lastUsedAt: BASE_TIME + index * 1000,
  }))
  const fetchStub = installFetch(async () => json({ ...base, sessions }))
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    const card = [...mounted.container.querySelectorAll<HTMLElement>('.damping-overview-card')]
      .find(section => section.getAttribute('aria-label') === zh['overview.sessions.title'])
    assert.ok(card)
    assert.equal(card.querySelectorAll('.damping-overview-session-row').length, 5)
    const more = card.querySelector<HTMLButtonElement>('.damping-requests-more')
    assert.ok(more)
    assert.match(more.textContent ?? '', /显示更多 \(2\)/u)
    await act(async () => { more.click() })
    assert.equal(card.querySelectorAll('.damping-overview-session-row').length, 7)
    assert.equal(card.querySelector('.damping-requests-more'), null)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('overview labels stale data after a range failure and retries from the same chip', async () => {
  let failWeek = true
  const requestedRanges: string[] = []
  const fetchStub = installFetch(async (url) => {
    const range = url.searchParams.get('range') as OverviewRangeId
    requestedRanges.push(range)
    if (range === '7d' && failWeek) return json({}, 500)
    return json(makeSnapshot(range, range === '7d' ? 2 : 1))
  })
  const mounted = await mount(<OverviewView t={t} />)
  try {
    await settle()
    const week = [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-overview-range')]
      .find(button => button.textContent === '7 天')
    assert.ok(week)
    await act(async () => { week.click() })
    await settle()
    const alert = mounted.container.querySelector('[role="alert"]')
    assert.ok(alert)
    assert.match(alert.textContent ?? '', /当前仍显示「今天」的数据/u)
    assert.match(mounted.container.textContent ?? '', /2\.4M/u)

    failWeek = false
    await act(async () => { week.click() })
    await settle()
    assert.match(mounted.container.textContent ?? '', /4\.8M/u)
    assert.equal(mounted.container.querySelector('[role="alert"]'), null)
    assert.deepEqual(requestedRanges, ['today', '7d', '7d'])
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})
