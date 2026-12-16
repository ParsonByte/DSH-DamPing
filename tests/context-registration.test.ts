import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { applyContextClient } from '../src/client/context-register'
import { en, zh } from '../src/i18n/messages'

interface Registration {
  name?: string
  id?: string
  key?: string
  order?: number
  locale?: string
  label?: () => string
  [name: string]: unknown
}

function harness() {
  const registrations: { options: Registration; component: unknown }[] = []
  const effects: (() => void)[] = []
  const injections = new Map<string, ((scope: unknown) => unknown)[]>()
  const dictionaries: Record<string, Record<string, Record<string, string>>> = { damping: { zh, en } }
  const sidebarTabs: unknown[] = []
  const sidebarTitleRegistrations: { options: Registration; component: unknown }[] = []
  const ctx: Record<string, unknown> = {}
  const locale = {
    register(namespace: string, dicts: Record<string, Record<string, string>>) {
      dictionaries[namespace] = dicts
      return () => {}
    },
    bind(namespace: string) {
      return (key: string, params?: Record<string, string | number>) => {
        let text = dictionaries[namespace]?.['zh']?.[key] ?? key
        if (params !== undefined) {
          for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
        }
        return text
      }
    },
    resolveText(text: string | Record<string, string>) {
      return typeof text === 'string' ? text : text['zh'] ?? text['en'] ?? ''
    },
  }
  const slots = {
    inject(_name: string, callback: () => void) { callback() },
    register(options: Registration, component: unknown) {
      registrations.push({ options, component })
      if (options.name === 'sidebar.right.pane.tab.title') sidebarTitleRegistrations.push({ options, component })
      return () => {}
    },
  }
  Object.assign(ctx, {
    effect(callback: () => void | (() => void)) {
      const dispose = callback()
      if (typeof dispose === 'function') effects.push(dispose)
    },
    locale,
    slots,
    get() { return undefined },
    inject(deps: string[], callback: (scope: unknown) => unknown) {
      const key = deps.join(',')
      const list = injections.get(key) ?? []
      list.push(callback)
      injections.set(key, list)
    },
    theme: { overrideTokens: () => () => {} },
    layout: { selectPanel() {} },
  })
  const runtime = applyContextClient(ctx)
  return { ctx, runtime, registrations, effects, injections, locale, sidebarTabs, sidebarTitleRegistrations }
}

test('context client registers the context and team conversation views with localized labels', () => {
  const h = harness()
  const views = h.registrations.filter(entry => entry.options.name === 'conversation.view')
  const context = views.find(entry => entry.options.id === 'damping-context')
  const team = views.find(entry => entry.options.id === 'damping-team')
  assert.ok(context, 'context tab registered')
  assert.ok(team, 'team tab registered')
  assert.equal(context.options.order, 20)
  assert.equal(team.options.order, 30)
  assert.equal(typeof context.component, 'function')
  assert.equal(typeof team.component, 'function')
  assert.equal(context.options.label?.(), '上下文')
  assert.equal(team.options.label?.(), '团队')
  assert.equal(context.options.locale, 'damping')
})

test('context client registers a right sidebar context tab through the optional sidebar service', () => {
  const h = harness()
  const callbacks = h.injections.get('sidebarRightTabs') ?? []
  assert.equal(callbacks.length, 1)
  const callback = callbacks[0]
  assert.ok(callback)
  callback({
    ...h.ctx,
    sidebarRightTabs: {
      register(definition: unknown) {
        h.sidebarTabs.push(definition)
        return () => {}
      },
    },
  })
  const tab = h.sidebarTabs[0] as { id?: string; kind?: string; title?: () => string; guide?: unknown[] } | undefined
  assert.ok(tab)
  assert.equal(tab.id, 'dsh-damping')
  assert.equal(tab.kind, 'dsh-damping')
  assert.equal(tab.title?.(), '上下文')
  assert.equal(tab.guide?.length, 1)
  const body = h.registrations.find(entry => entry.options.name === 'sidebar.right.pane.tab')
  const title = h.sidebarTitleRegistrations[0]
  assert.ok(body, 'sidebar tab body registered')
  assert.equal(body.options.key, 'dsh-damping')
  assert.equal(typeof body.component, 'function')
  assert.ok(title, 'sidebar tab title registered')
  assert.equal(typeof title.component, 'function')
})

test('the context runtime exposes the three insights section factories', () => {
  const h = harness()
  assert.equal(typeof h.runtime.InsightsOverview, 'function')
  assert.equal(typeof h.runtime.InsightsSessions, 'function')
  assert.equal(typeof h.runtime.InsightsComposition, 'function')
  assert.equal(typeof h.runtime.kit.t, 'function')
  assert.equal(h.runtime.settings.defaultOverviewRange(), '30d')
})

test('context route constants use the plugin-owned damping namespace', () => {
  const constants = h0Routes()
  for (const entry of constants) {
    assert.ok(entry.path.startsWith('/api/dsh-damping/context/'), `${entry.name} uses damping namespace`)
    assert.equal(entry.path.includes('/api/dsh-damping/context/'), true)
  }
})

function h0Routes(): { name: string; path: string }[] {
  const dir = fileURLToPath(new URL('../src/host/', import.meta.url))
  const routes: { name: string; path: string }[] = []
  for (const file of readdirSync(dir).filter(name => name.endsWith('.ts'))) {
    const text = readFileSync(join(dir, file), 'utf8')
    for (const match of text.matchAll(/export const (\w+_ROUTE) = '([^']+)'/g)) {
      routes.push({ name: match[1] ?? '', path: match[2] ?? '' })
    }
  }
  assert.ok(routes.length >= 12)
  return routes
}
