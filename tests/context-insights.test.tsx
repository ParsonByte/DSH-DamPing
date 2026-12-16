import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { makeViewKit } from '../src/client/context-viewkit'
import { zh as DICT_ZH } from '../src/i18n/messages'
import { createContextSettings } from '../src/client/context-settings'
import { makeInsightsComposition, makeInsightsOverview, makeInsightsSessions } from '../src/components/context-insights-panels'
import type { ClientCtx } from '../src/client/context-services'
import { flush, installDom, mount, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })


beforeEach(() => {
  globalThis.fetch = (async () => new Response('{}', { status: 500 })) as typeof fetch
})

function translator() {
  return (key: string, params?: Record<string, string | number>): string => {
    let text = (DICT_ZH as Record<string, string>)[key] ?? key
    if (params !== undefined) {
      for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
    }
    return text
  }
}

function deps() {
  const t = translator()
  const locale = {
    getLocale: () => ({ active: 'zh' }),
    subscribe: () => () => {},
  }
  const ctx = { locale, get: () => undefined } as unknown as ClientCtx
  return { ctx, kit: makeViewKit(t, locale as never), settings: createContextSettings() }
}

test('the overview page renders the activity heatmap as a native overview card', async () => {
  const Overview = makeInsightsOverview(deps())
  const mounted = await mount(<Overview />)
  await flush()
  try {
    const text = mounted.container.textContent ?? ''
    assert.match(text, /活跃度/)
    assert.ok(mounted.container.querySelector('.damping-overview-card.damping-overview-activity-card') !== null)
    assert.equal(mounted.container.querySelector('.damping-insights-section'), null)
    assert.equal(text.includes('上下文洞察'), false)
  } finally {
    await mounted.unmount()
  }
})

test('the sessions page renders skill and command tallies and the session list inside the native card flow', async () => {
  const Sessions = makeInsightsSessions(deps())
  const mounted = await mount(<Sessions />)
  await flush()
  try {
    const text = mounted.container.textContent ?? ''
    assert.match(text, /技能加载/)
    assert.match(text, /命令执行/)
    assert.match(text, /会话/)
    const list = mounted.container.querySelector('.damping-overview-card.damping-sessions-insight-list')
    assert.ok(list !== null)
    assert.ok(list?.querySelector('.damping-requests-search-input') !== null)
    assert.ok(list?.querySelector('.damping-requests-chart-tabs') !== null)
    assert.equal(mounted.container.querySelector('.damping-insights-section'), null)
  } finally {
    await mounted.unmount()
  }
})

test('the context page renders the billing token donut as a native overview card', async () => {
  const Composition = makeInsightsComposition(deps())
  const mounted = await mount(<Composition />)
  await flush()
  try {
    assert.match(mounted.container.textContent ?? '', /Token 统计/)
    assert.ok(mounted.container.querySelector('.damping-overview-card.damping-context-composition-card') !== null)
    assert.equal(mounted.container.querySelector('.damping-insights-section'), null)
  } finally {
    await mounted.unmount()
  }
})

test('the billing composition summary follows the selected session', async () => {
  const bodies: string[] = []
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    bodies.push(typeof init?.body === 'string' ? init.body : '')
    return new Response('{}', { status: 500 })
  }) as typeof fetch
  const Composition = makeInsightsComposition(deps())
  const mounted = await mount(<Composition sessionId="session-123" />)
  try {
    await waitFor(() => bodies.some(body => body.includes('"part":"summary"') && body.includes('"sessionId":"session-123"')))
  } finally {
    await mounted.unmount()
  }
})

test('the sessions insight list requests all project sessions rather than the page usage range', async () => {
  const bodies: string[] = []
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    bodies.push(typeof init?.body === 'string' ? init.body : '')
    return new Response('{}', { status: 500 })
  }) as typeof fetch
  const Sessions = makeInsightsSessions(deps())
  const mounted = await mount(<Sessions />)
  try {
    await waitFor(() => bodies.some(body => body.includes('"part":"page"') && body.includes('"range":{"start":1')))
    assert.equal(bodies.some(body => body.includes('"part":"page"') && body.includes('"range":"today"')), false)
  } finally {
    await mounted.unmount()
  }
})

test('insight cards expose the page refresh state through aria-busy and a status label', async () => {
  const Composition = makeInsightsComposition(deps())
  const mounted = await mount(<Composition busy />)
  try {
    const card = mounted.container.querySelector('.damping-context-composition-card')
    assert.equal(card?.getAttribute('aria-busy'), 'true')
    assert.match(mounted.container.textContent ?? '', /正在刷新/)
  } finally {
    await mounted.unmount()
  }
})
