import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import type { SessionsSnapshot, SessionUsageEntry } from '../src/core/sessions'
import { SessionsView } from '../src/components/sessions'
import { echarts } from '../src/core/echarts'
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

function sessionEntry(overrides: Partial<SessionUsageEntry> = {}): SessionUsageEntry {
  return {
    id: 's1',
    title: 'Alpha session',
    workspace: 'alpha',
    firstUsedAt: START,
    lastUsedAt: START + HOUR,
    activeMs: HOUR,
    calls: 3,
    toolCalls: 3,
    tokens: 900,
    inputTokens: 380,
    outputTokens: 70,
    cacheReadTokens: 450,
    cacheWriteTokens: 0,
    cacheHitRate: 450 / 830,
    models: [{
      provider: 'deepseek-account',
      providerName: 'DeepSeek Account',
      model: 'deepseek-flash',
      modelName: 'DeepSeek Flash',
      calls: 3,
      tokens: 900,
    }],
    ...overrides,
  }
}

function makeSnapshot(): SessionsSnapshot {
  const alpha = sessionEntry()
  const beta = sessionEntry({
    id: 's2',
    title: null,
    workspace: null,
    firstUsedAt: START - HOUR,
    lastUsedAt: START + 30 * 60_000,
    activeMs: 90 * 60_000,
    calls: 1,
    toolCalls: 1,
    tokens: 100,
    inputTokens: 20,
    outputTokens: 30,
    cacheReadTokens: 50,
    cacheHitRate: 50 / 70,
    models: [{
      provider: 'deepseek-account',
      providerName: 'DeepSeek Account',
      model: 'deepseek-flash',
      modelName: 'DeepSeek Flash',
      calls: 1,
      tokens: 100,
    }],
  })
  return {
    generatedAt: NOW,
    range: { id: 'today', from: TODAY.getTime(), to: NOW, unit: 'hour' },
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
    duration: { activeMs: HOUR, activeDays: 1 },
    tokenDistribution: { median: 500, p90: 900 },
    projects: [
      { workspace: 'alpha', sessions: 1, calls: 3, tokens: 900 },
      { workspace: 'beta', sessions: 1, calls: 1, tokens: 100 },
    ],
    models: [{
      provider: 'deepseek-account',
      providerName: 'DeepSeek Account',
      model: 'deepseek-flash',
      modelName: 'DeepSeek Flash',
      calls: 4,
      sessions: 2,
      tokens: 1000,
    }],
    tools: [
      { name: 'exec_command', calls: 3, sessions: 2 },
      { name: 'apply_patch', calls: 1, sessions: 1 },
    ],
    toolCalls: 4,
    toolSessions: 2,
    otherToolCalls: 0,
    hourly: Array.from({ length: 168 }, (_, index) => ({
      weekday: Math.floor(index / 24),
      hour: index % 24,
      calls: index === 2 * 24 + 9 ? 3 : index === 2 * 24 + 10 ? 1 : 0,
      tokens: index === 2 * 24 + 9 ? 900 : index === 2 * 24 + 10 ? 100 : 0,
    })),
    shape: { messages: [2, 0, 0, 0, 0, 0], toolCalls: [1, 1, 0, 0, 0, 0] },
    topSessions: [alpha, beta],
    sessions: [alpha, beta],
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

async function setInputValue(input: HTMLInputElement, value: string): Promise<void> {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
    setter?.call(input, value)
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
}

test('sessions view renders KPIs, distributions, tools, hourly heatmap, shape, top, and recent rows', async () => {
  const fetchStub = installFetch(async () => json(makeSnapshot()))
  const mounted = await mount(<SessionsView t={t} />)
  let capturedShape: HTMLElement | null = null
  try {
    await settle()
    assert.deepEqual(fetchStub.calls, ['/api/dsh-damping/sessions?range=today'])
    const header = mounted.container.querySelector('header.damping-overview-header')
    assert.ok(header)
    assert.equal(header.querySelector('h1')?.textContent, '星澜')
    assert.equal(header.querySelector('h2')?.textContent, '会话')
    assert.match(header.textContent ?? '', /按会话查看项目、模型、工具与用量/u)

    const kpis = [...mounted.container.querySelectorAll<HTMLElement>('.damping-requests-kpi')]
    assert.equal(kpis.length, 5)
    assert.match(kpis[0]?.textContent ?? '', /会话数/u)
    assert.match(kpis[0]?.textContent ?? '', /每会话：中位 500 · p90 900/u)
    assert.match(kpis[2]?.textContent ?? '', /53\.33%/u)
    assert.match(kpis[3]?.textContent ?? '', /1h/u)
    assert.match(kpis[3]?.textContent ?? '', /共 1 天/u)
    assert.match(kpis[4]?.textContent ?? '', /最活跃：alpha/u)

    const distributions = [...mounted.container.querySelectorAll('.damping-sessions-dist-card')]
    assert.equal(distributions.length, 2)
    const projectChart = distributions[0]?.querySelector<HTMLElement>('.damping-sessions-dist-chart')
    const modelChart = distributions[1]?.querySelector<HTMLElement>('.damping-sessions-dist-chart')
    assert.ok(projectChart && modelChart)
    assert.match(projectChart.getAttribute('aria-label') ?? '', /alpha/u)
    assert.match(projectChart.getAttribute('aria-label') ?? '', /900/u)
    assert.match(modelChart.getAttribute('aria-label') ?? '', /DeepSeek Flash/u)
    assert.match(modelChart.getAttribute('aria-label') ?? '', /1K/u)
    assert.ok(projectChart.querySelector('svg'))
    assert.ok(modelChart.querySelector('svg'))

    const tools = mounted.container.querySelector('.damping-sessions-tools')
    assert.ok(tools)
    assert.match(tools.textContent ?? '', /4 次调用 · 2 个会话/u)
    assert.match(tools.textContent ?? '', /exec_command/u)
    const toolsChart = tools.querySelector<HTMLElement>('.damping-sessions-tools-chart')
    assert.ok(toolsChart)
    assert.match(toolsChart.getAttribute('aria-label') ?? '', /exec_command/u)
    assert.match(toolsChart.getAttribute('aria-label') ?? '', /75%/u)
    assert.ok(toolsChart.querySelector('svg'))
    assert.ok(tools.querySelector('.damping-sessions-tool-stack-chart svg'))
    const toolsTrigger = tools.querySelector<HTMLButtonElement>('.damping-overview-data-trigger')
    assert.ok(toolsTrigger)
    await act(async () => { toolsTrigger.click() })
    const toolsDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(toolsDialog)
    assert.equal(toolsDialog.querySelectorAll('tbody tr').length, 2)
    await act(async () => { toolsDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)

    const hourly = mounted.container.querySelector('.damping-sessions-hourly')
    assert.ok(hourly)
    const grid = hourly.querySelector<HTMLElement>('.damping-sessions-hourly-chart')
    assert.ok(grid)
    assert.match(grid.getAttribute('aria-label') ?? '', /最忙：周三 09:00/u)
    assert.ok(grid.querySelector('svg'))
    const hourlyTrigger = hourly.querySelector<HTMLButtonElement>('.damping-overview-data-trigger')
    assert.ok(hourlyTrigger)
    assert.equal(hourlyTrigger.textContent, '按小时查看数据')
    await act(async () => { hourlyTrigger.click() })
    const hourlyDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(hourlyDialog)
    assert.equal(hourlyDialog.querySelectorAll('tbody tr').length, 7)
    await act(async () => { hourlyDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)

    const shape = mounted.container.querySelector<HTMLElement>('.damping-sessions-shape')
    assert.ok(shape)
    const shapeChart = shape.querySelector<HTMLElement>('.damping-sessions-shape-echart')
    assert.ok(shapeChart)
    capturedShape = shapeChart
    assert.match(shapeChart.getAttribute('aria-label') ?? '', /1–5 2 个会话/u)
    assert.ok(shapeChart.querySelector('svg'))
    assert.ok(echarts.getInstanceByDom(shapeChart))
    const shapeTabs = [...shape.querySelectorAll<HTMLButtonElement>('.damping-requests-chart-tab')]
    assert.equal(shapeTabs.length, 2)
    await act(async () => { shapeTabs[1]?.click() })
    assert.equal(shapeTabs[1]?.getAttribute('aria-pressed'), 'true')
    assert.match(shapeChart.getAttribute('aria-label') ?? '', /6–15 1 个会话/u)
    assert.match(shape.textContent ?? '', /横轴：每个会话的工具调用次数/u)

    const top = mounted.container.querySelector('.damping-sessions-top')
    assert.ok(top)
    assert.equal(top.querySelectorAll('.damping-sessions-top-row').length, 2)
    assert.match(top.textContent ?? '', /Alpha session/u)
    assert.match(top.textContent ?? '', /900 Token/u)

    const recent = mounted.container.querySelector('.damping-sessions-recent')
    assert.ok(recent)
    assert.equal(recent.querySelectorAll('.damping-sessions-recent-row').length, 2)
    assert.match(recent.textContent ?? '', /Alpha session/u)
    assert.match(recent.textContent ?? '', /未命名会话/u)
    const search = recent.querySelector<HTMLInputElement>('.damping-requests-search-input')
    assert.ok(search)
    await setInputValue(search, 'Alpha')
    assert.equal(recent.querySelectorAll('.damping-sessions-recent-row').length, 1)
    assert.match(recent.textContent ?? '', /Alpha session/u)
    await setInputValue(search, 'no-such-session')
    assert.match(recent.textContent ?? '', /没有匹配的会话/u)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
  assert.equal(echarts.getInstanceByDom(capturedShape ?? document.body), undefined)
})

test('sessions view shows an error with retry and an empty state', async () => {
  let fail = true
  const fetchStub = installFetch(async () => fail ? json({}, 500) : json(makeSnapshot()))
  const mounted = await mount(<SessionsView t={t} />)
  try {
    await settle()
    const alert = mounted.container.querySelector('[role="alert"]')
    assert.ok(alert)
    assert.match(alert.textContent ?? '', /会话数据暂时不可用/u)
    fail = false
    const retry = alert.querySelector<HTMLButtonElement>('.damping-overview-retry')
    await act(async () => { retry?.click() })
    await settle()
    assert.equal(mounted.container.querySelectorAll('.damping-requests-kpi').length, 5)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }

  const emptySnapshot: SessionsSnapshot = {
    ...makeSnapshot(),
    totals: { ...makeSnapshot().totals, calls: 0, sessions: 0, models: 0, tokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, inputTokens: 0, outputTokens: 0, cacheHitRate: null },
    projects: [],
    models: [],
    tools: [],
    toolCalls: 0,
    toolSessions: 0,
    otherToolCalls: 0,
    hourly: makeSnapshot().hourly.map(cell => ({ ...cell, calls: 0, tokens: 0 })),
    shape: { messages: [0, 0, 0, 0, 0, 0], toolCalls: [0, 0, 0, 0, 0, 0] },
    topSessions: [],
    sessions: [],
    duration: { activeMs: 0, activeDays: 0 },
    tokenDistribution: { median: 0, p90: 0 },
  }
  const emptyFetch = installFetch(async () => json(emptySnapshot))
  const empty = await mount(<SessionsView t={t} />)
  try {
    await settle()
    assert.match(empty.container.textContent ?? '', /所选时间范围内暂无会话记录/u)
    assert.equal(empty.container.querySelectorAll('.damping-requests-kpi').length, 0)
  } finally {
    await empty.unmount()
    emptyFetch.restore()
  }
})

test('sessions distribution and activity tabs swap visible cards without unmounting them', async () => {
  const fetchStub = installFetch(async () => json(makeSnapshot()))
  const mounted = await mount(<SessionsView t={t} />)
  try {
    await settle()
    const distributions = mounted.container.querySelector('.damping-sessions-distributions-card')
    assert.ok(distributions)
    const distTabs = [...distributions.querySelectorAll<HTMLButtonElement>('.damping-requests-chart-tab')]
    assert.equal(distTabs.length, 2)
    const distCards = [...distributions.querySelectorAll<HTMLElement>('.damping-sessions-dist-card')]
    assert.equal(distCards.length, 2)
    assert.equal(distCards[0]?.hasAttribute('hidden'), false)
    assert.equal(distCards[1]?.hasAttribute('hidden'), true)
    await act(async () => { distTabs[1]?.click() })
    assert.equal(distTabs[1]?.getAttribute('aria-pressed'), 'true')
    assert.equal(distCards[0]?.hasAttribute('hidden'), true)
    assert.equal(distCards[1]?.hasAttribute('hidden'), false)

    const activitySwitch = mounted.container.querySelector('.damping-sessions-activity-switch')
    assert.ok(activitySwitch)
    const activityTabs = [...activitySwitch.querySelectorAll<HTMLButtonElement>('.damping-requests-chart-tab')]
    assert.equal(activityTabs.length, 2)
    const tools = mounted.container.querySelector<HTMLElement>('.damping-sessions-tools')
    const hourly = mounted.container.querySelector<HTMLElement>('.damping-sessions-hourly')
    assert.ok(tools && hourly)
    assert.equal(tools.hasAttribute('hidden'), false)
    assert.equal(hourly.hasAttribute('hidden'), true)
    await act(async () => { activityTabs[1]?.click() })
    assert.equal(activityTabs[1]?.getAttribute('aria-pressed'), 'true')
    assert.equal(tools.hasAttribute('hidden'), true)
    assert.equal(hourly.hasAttribute('hidden'), false)
    assert.equal(mounted.container.querySelectorAll('.damping-panel-content').length, 1)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('the session tool stack chart updates through merged keyed series', async () => {
  let fetches = 0
  const fetchStub = installFetch(async () => {
    fetches += 1
    const base = makeSnapshot()
    if (fetches === 1) return json(base)
    return json({
      ...base,
      totals: { ...base.totals, calls: base.totals.calls + 2 },
      tools: base.tools.map((tool, index) => index === 0 ? { ...tool, calls: tool.calls + 2 } : tool),
      toolCalls: base.toolCalls + 2,
    })
  })
  const mounted = await mount(<SessionsView t={t} />)
  try {
    await settle()
    const stack = mounted.container.querySelector<HTMLElement>('.damping-sessions-tool-stack-chart')
    assert.ok(stack)
    const instance = echarts.getInstanceByDom(stack)
    assert.ok(instance)
    const patchable = instance as unknown as {
      setOption: (option: unknown, options?: { notMerge?: boolean; replaceMerge?: string[] }) => unknown
    }
    const original = patchable.setOption.bind(instance)
    const options: Array<{ notMerge?: boolean; replaceMerge?: string[] } | undefined> = []
    patchable.setOption = (option, nextOptions) => {
      options.push(nextOptions)
      return original(option, nextOptions)
    }
    const week = [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-overview-range')]
      .find(button => button.textContent === '7 天')
    assert.ok(week)
    await act(async () => { week.click() })
    await settle()
    const merged = options.find(option => Array.isArray(option?.replaceMerge))
    assert.ok(merged)
    assert.equal(merged.notMerge, false)
    assert.deepEqual(merged.replaceMerge, ['series'])
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})

test('sessions shows estimated cost and expands an inline session profile', async () => {
  const base = makeSnapshot()
  const enhanced: SessionsSnapshot = {
    ...base,
    totals: { ...base.totals, estimatedCost: 5.67 },
    projects: base.projects.map(project => ({ ...project, estimatedCost: 1.5 })),
    models: base.models.map(model => ({ ...model, estimatedCost: 2.5 })),
    sessions: base.sessions.map(session => ({
      ...session,
      estimatedCost: 0.12,
      models: session.models.map(model => ({ ...model, estimatedCost: 0.1 })),
    })),
    topSessions: base.topSessions.map(session => ({
      ...session,
      estimatedCost: 0.12,
      models: session.models.map(model => ({ ...model, estimatedCost: 0.1 })),
    })),
  }
  const fetchStub = installFetch(async () => json(enhanced))
  const mounted = await mount(<SessionsView t={t} />)
  try {
    await settle()
    assert.equal(mounted.container.querySelectorAll('.damping-requests-kpi').length, 6)
    assert.match(mounted.container.querySelector('.damping-requests-kpis')?.textContent ?? '', /¥5\.67/u)
    assert.match(mounted.container.querySelector('.damping-sessions-top')?.textContent ?? '', /¥0\.12/u)
    const trigger = mounted.container.querySelector<HTMLButtonElement>('.damping-sessions-recent-trigger')
    assert.ok(trigger)
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    await act(async () => { trigger.click() })
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    const profileDialog = mounted.container.querySelector<HTMLElement>('[role="dialog"]')
    assert.ok(profileDialog)
    assert.equal(profileDialog.querySelector('h2')?.textContent, '会话画像')
    assert.match(profileDialog.textContent ?? '', /会话画像/u)
    const profile = profileDialog.querySelector('.damping-sessions-profile')
    assert.ok(profile)
    assert.match(profile.textContent ?? '', /模型分布/u)
    assert.match(profile.textContent ?? '', /估算费用/u)
    assert.match(profile.textContent ?? '', /¥0\.12/u)
    assert.match(profile.textContent ?? '', /会话活跃|活跃时段|至/u)
    await act(async () => { profileDialog.querySelector<HTMLButtonElement>('.damping-modal-close')?.click() })
    await waitFor(() => mounted.container.querySelector('[role="dialog"]') === null)
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(mounted.container.querySelector('.damping-sessions-profile'), null)
  } finally {
    await mounted.unmount()
    fetchStub.restore()
  }
})
