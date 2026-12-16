import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import type { ContextSnapshot, ContextWindowSummary } from '../src/core/context'
import { ContextView } from '../src/components/context'
import { CONTEXT_AUTO_REFRESH_MS } from '../src/core/context-control'
import { echarts } from '../src/core/echarts'
import { zh } from '../src/i18n/messages'
import { flush, installDom, mount, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)
const NOW = new Date(2026, 11, 16, 12, 0, 0).getTime()

function current(sessionId: string): ContextWindowSummary {
  const first = sessionId === 's1'
  if (first) {
    return {
      sessionId: 's1',
      title: 'Alpha session',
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
      requestCount: 3,
      estimatedCost: 0.42,
      categories: [
        { id: 'system', tokens: 50 },
        { id: 'tools', tokens: 100 },
        { id: 'toolResults', tokens: 80 },
        { id: 'conversation', tokens: 175 },
        { id: 'remaining', tokens: 595 },
      ],
      items: [
        { id: 'system', kind: 'system', name: null, turn: null, tokens: 50, calls: null },
        { id: 'tools', kind: 'tools', name: null, turn: null, tokens: 100, calls: null },
        { id: 'toolResult:run_code', kind: 'toolResult', name: 'run_code', turn: null, tokens: 80, calls: 12 },
        ...[50, 40, 30, 25, 15, 15].map((tokens, index) => ({
          id: `turn:${index + 1}`, kind: 'conversation' as const, name: null, turn: index + 1, tokens, calls: null,
        })),
      ],
      requests: [
        { id: 's1:1', time: NOW - 3000, promptTokens: 100, outputTokens: 5, cacheHitRate: 80 / 100 },
        { id: 's1:2', time: NOW - 2000, promptTokens: 330, outputTokens: 5, cacheHitRate: 300 / 330 },
        { id: 's1:3', time: NOW - 1000, promptTokens: 405, outputTokens: 5, cacheHitRate: 400 / 405 },
      ],
    }
  }
  return {
    sessionId: 's2',
    title: 'Beta session',
    workspace: 'beta',
    provider: 'deepseek-account',
    providerName: 'DeepSeek Account',
    model: 'deepseek-flash',
    modelName: 'DeepSeek Flash',
    contextWindow: 2000,
    usedTokens: 205,
    remainingTokens: 1795,
    usedShare: 205 / 2000,
    cacheHitRate: 200 / 205,
    latestRequestAt: NOW - 3_600_000,
    requestCount: 1,
    estimatedCost: 0.2,
    categories: [
      { id: 'system', tokens: 0 },
      { id: 'tools', tokens: 0 },
      { id: 'toolResults', tokens: 0 },
      { id: 'conversation', tokens: 205 },
      { id: 'remaining', tokens: 1795 },
    ],
    items: [{ id: 'turn:1', kind: 'conversation', name: null, turn: 1, tokens: 205, calls: null }],
    requests: [{ id: 's2:1', time: NOW - 3_600_000, promptTokens: 205, outputTokens: 5, cacheHitRate: 200 / 205 }],
  }
}

function makeSnapshot(sessionId = 's1'): ContextSnapshot {
  return {
    generatedAt: NOW,
    sessions: [
      { id: 's1', title: 'Alpha session', workspace: 'alpha', lastUsedAt: NOW, contextWindow: 1000, usedTokens: 405 },
      { id: 's2', title: 'Beta session', workspace: 'beta', lastUsedAt: NOW - 3_600_000, contextWindow: 2000, usedTokens: 205 },
    ],
    current: current(sessionId),
    skippedSessions: 0,
  }
}

function installFetch(handler: (url: URL) => Promise<Response>): { readonly calls: string[]; readonly restore: () => void } {
  const original = globalThis.fetch
  const calls: string[] = []
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(String(input), 'http://localhost')
    calls.push(`${url.pathname}${url.search}`)
    return await handler(url)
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

async function setSelectValue(select: HTMLSelectElement, value: string): Promise<void> {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')?.set
    setter?.call(select, value)
    select.dispatchEvent(new window.Event('change', { bubbles: true }))
  })
}

test('context view renders window metrics, composition, filterable items, timeline, and session switching', async () => {
  const fetchStub = installFetch(async (url) => json(makeSnapshot(url.searchParams.get('session') ?? 's1')))
  const mounted = await mount(<ContextView t={t} />)
  try {
    await settle()
    assert.deepEqual(fetchStub.calls, ['/api/dsh-damping/context'])
    const header = mounted.container.querySelector('header.damping-overview-header')
    assert.ok(header)
    assert.equal(header.querySelector('h2')?.textContent, '上下文')
    assert.match(header.textContent ?? '', /当前会话的上下文窗口与内容构成/u)
    const selector = mounted.container.querySelector<HTMLSelectElement>('.damping-context-session-select')
    assert.ok(selector)
    assert.equal(selector.value, 's1')
    assert.equal(selector.options.length, 2)

    const windowCard = mounted.container.querySelector<HTMLElement>('.damping-context-window')
    assert.ok(windowCard)
    assert.match(windowCard.textContent ?? '', /Alpha session/u)
    assert.match(windowCard.textContent ?? '', /DeepSeek Flash/u)
    assert.match(windowCard.textContent ?? '', /405/u)
    assert.match(windowCard.textContent ?? '', /\/ 1K token/u)
    assert.match(windowCard.textContent ?? '', /已用 40\.5% · 剩余 595/u)
    assert.match(windowCard.textContent ?? '', /98\.77%/u)
    assert.match(windowCard.textContent ?? '', /本会话估算费用/u)
    assert.match(windowCard.textContent ?? '', /¥0\.42/u)
    assert.match(windowCard.textContent ?? '', /按日志文本长度估算/u)
    const map = windowCard.querySelector<HTMLElement>('.damping-context-map-chart')
    assert.ok(map)
    assert.match(map.getAttribute('aria-label') ?? '', /系统提示 50/u)
    assert.match(map.getAttribute('aria-label') ?? '', /剩余空间 595/u)
    assert.ok(map.querySelector('svg'))
    const mapInstance = echarts.getInstanceByDom(map)
    assert.ok(mapInstance)
    const mapOption = mapInstance.getOption() as {
      series?: Array<{ type?: string; data?: Array<{
        name?: string
        label?: { show?: boolean }
        children?: Array<{ name?: string; label?: { show?: boolean } }>
      }> }>
    }
    const treemap = mapOption.series?.find(series => series.type === 'treemap')
    assert.ok(treemap)
    assert.equal(treemap.data?.some(node => node.name === '剩余空间'), false)
    assert.equal(treemap.data?.length, 4)
    assert.equal(treemap.data?.find(node => node.name === '会话内容')?.children?.length, 6)
    const smallLeaves = treemap.data?.find(node => node.name === '会话内容')?.children
      ?.filter(child => child.label?.show === false) ?? []
    assert.equal(smallLeaves.length, 2)
    assert.equal(windowCard.querySelectorAll('.damping-context-category-item').length, 4)
    const categoryTrigger = windowCard.querySelector<HTMLButtonElement>('.damping-overview-data-trigger')
    assert.ok(categoryTrigger)
    assert.equal(categoryTrigger.textContent, '按类别查看数据')
    await act(async () => { categoryTrigger.click() })
    const categoryDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(categoryDialog)
    const categoryRows = categoryDialog.querySelectorAll('tbody tr')
    assert.equal(categoryRows.length, 5)
    assert.match(categoryRows[0]?.textContent ?? '', /系统提示/u)
    assert.match(categoryDialog.querySelector('thead')?.textContent ?? '', /Token/u)
    assert.equal((categoryDialog.textContent ?? '').includes('requests.chart.columnTokens'), false)
    await act(async () => { categoryDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)

    const items = mounted.container.querySelector('.damping-context-items')
    assert.ok(items)
    assert.match(items.textContent ?? '', /9 项/u)
    assert.equal(items.querySelectorAll('.damping-context-item-row').length, 8)
    const showAll = items.querySelector<HTMLButtonElement>('.damping-requests-more')
    assert.ok(showAll)
    assert.match(showAll.textContent ?? '', /显示全部 9 项/u)
    await act(async () => { showAll.click() })
    assert.equal(items.querySelectorAll('.damping-context-item-row').length, 9)
    const filterTabs = [...items.querySelectorAll<HTMLButtonElement>('.damping-context-filter-tabs .damping-requests-chart-tab')]
    assert.equal(filterTabs.length, 5)
    await act(async () => { filterTabs[3]?.click() })
    assert.equal(items.querySelectorAll('.damping-context-item-row').length, 1)
    assert.match(items.textContent ?? '', /run_code/u)
    assert.match(items.textContent ?? '', /×12/u)
    await act(async () => { filterTabs[4]?.click() })
    assert.equal(items.querySelectorAll('.damping-context-item-row').length, 6)
    await act(async () => { filterTabs[0]?.click() })
    assert.equal(items.querySelectorAll('.damping-context-item-row').length, 8)

    const timeline = mounted.container.querySelector('.damping-context-timeline-card')
    assert.ok(timeline)
    assert.match(timeline.textContent ?? '', /本会话请求/u)
    const timelineChart = timeline.querySelector<HTMLElement>('.damping-context-timeline-chart')
    assert.ok(timelineChart)
    assert.match(timelineChart.getAttribute('aria-label') ?? '', /最新请求：输入 405 Token · 输出 5 Token/u)
    assert.ok(timelineChart.querySelector('svg'))
    const timelineInstance = echarts.getInstanceByDom(timelineChart)
    assert.ok(timelineInstance)
    const timelineOption = timelineInstance.getOption() as {
      xAxis?: Array<{ show?: boolean }>
      yAxis?: Array<{ show?: boolean }>
      series?: Array<{ data?: unknown[] }>
    }
    assert.equal(timelineOption.xAxis?.[0]?.show, true)
    assert.equal(timelineOption.yAxis?.[0]?.show, true)
    const timelineData = timelineOption.series?.[0]?.data
    assert.ok(Array.isArray(timelineData))
    const latestPoint = timelineData.at(-1) as { label?: { show?: boolean } } | undefined
    assert.equal(latestPoint?.label?.show, true)
    const timelineTabs = [...timeline.querySelectorAll<HTMLButtonElement>('.damping-requests-chart-tab')]
    assert.equal(timelineTabs.length, 3)
    await act(async () => { timelineTabs[1]?.click() })
    assert.equal(timelineTabs[1]?.getAttribute('aria-pressed'), 'true')
    assert.match(timelineChart.getAttribute('aria-label') ?? '', /最新请求：输出 5 Token/u)
    await act(async () => { timelineTabs[2]?.click() })
    assert.match(timelineChart.getAttribute('aria-label') ?? '', /98\.77%/u)
    assert.match(timeline.textContent ?? '', /最新请求：缓存命中 98\.77%/u)
    const timelineTrigger = timeline.querySelector<HTMLButtonElement>('.damping-overview-data-trigger')
    assert.ok(timelineTrigger)
    await act(async () => { timelineTrigger.click() })
    const timelineDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(timelineDialog)
    assert.equal(timelineDialog.querySelectorAll('tbody tr').length, 3)
    await act(async () => { timelineDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)

    await setSelectValue(selector, 's2')
    await settle()
    assert.equal(fetchStub.calls.at(-1), '/api/dsh-damping/context?session=s2')
    assert.equal(mounted.container.querySelector<HTMLSelectElement>('.damping-context-session-select')?.value, 's2')
    assert.match(mounted.container.querySelector('.damping-context-window')?.textContent ?? '', /Beta session/u)
    assert.match(mounted.container.querySelector('.damping-context-window')?.textContent ?? '', /\/ 2K token/u)
    const mapAfterSwitch = mounted.container.querySelector<HTMLElement>('.damping-context-map-chart')
    assert.ok(mapAfterSwitch)
    assert.match(mapAfterSwitch.getAttribute('aria-label') ?? '', /会话内容 205/u)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('context composition refreshes live through ECharts merge without remounting', async () => {
  let snapshot = makeSnapshot('s1')
  const fetchStub = installFetch(async () => json(snapshot))
  const originalSetInterval = window.setInterval
  const originalClearInterval = window.clearInterval
  const intervals = new Map<number, () => void>()
  const delays: number[] = []
  let nextId = 1
  window.setInterval = ((handler: TimerHandler, timeout?: number) => {
    if (typeof handler === 'function') intervals.set(nextId, handler as () => void)
    delays.push(timeout ?? 0)
    return nextId++
  }) as typeof window.setInterval
  window.clearInterval = ((id?: number) => {
    if (id !== undefined) intervals.delete(id)
  }) as typeof window.clearInterval
  const mounted = await mount(<ContextView t={t} />)
  try {
    await settle()
    assert.deepEqual(delays, [CONTEXT_AUTO_REFRESH_MS])
    const map = mounted.container.querySelector<HTMLElement>('.damping-context-map-chart')
    assert.ok(map)
    const instance = echarts.getInstanceByDom(map)
    assert.ok(instance)
    assert.equal(fetchStub.calls.at(-1), '/api/dsh-damping/context')

    const base = makeSnapshot('s1')
    snapshot = {
      ...base,
      current: {
        ...base.current!,
        usedTokens: 425,
        categories: base.current!.categories.map(category =>
          category.id === 'conversation' ? { ...category, tokens: category.tokens + 20 } : category),
        items: base.current!.items.map(item =>
          item.id === 'turn:1' ? { ...item, tokens: item.tokens + 20 } : item),
      },
    }
    const tick = [...intervals.values()][0]
    assert.ok(tick)
    await act(async () => {
      tick()
      await Promise.resolve()
    })
    await settle()
    assert.equal(fetchStub.calls.at(-1), '/api/dsh-damping/context?session=s1&refresh=1')
    const after = mounted.container.querySelector<HTMLElement>('.damping-context-map-chart')
    assert.equal(after, map)
    assert.equal(echarts.getInstanceByDom(map), instance)
    const option = instance.getOption() as {
      series?: Array<{ type?: string; data?: Array<{ name?: string; value?: number }> }>
    }
    const node = option.series?.find(series => series.type === 'treemap')?.data
      ?.find(item => item.name === '会话内容')
    assert.equal(node?.value, 195)
  } finally {
    await mounted.unmount()
    window.setInterval = originalSetInterval
    window.clearInterval = originalClearInterval
    fetchStub.restore()
  }
})
