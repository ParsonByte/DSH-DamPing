import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyContextClient, type ContextRuntime } from '../src/client/context-register'
import { en, zh } from '../src/i18n/messages'
import { modalStoreOf, type ModalStore } from '../src/client/context-modal-store'
import { disposeRetention } from '../src/client/context-retention'
import { handoffStoreOf, type HandoffStore } from '../src/client/handoff-store'
import { recapStoreOf, type RecapStore } from '../src/client/recap-store'
import { Config } from '../src/host/config'

interface Registration {
  name?: string
  id?: string
  key?: string
  order?: number
  label?: () => string
  inject?: (...args: unknown[]) => unknown
  [name: string]: unknown
}

interface Harness {
  runtime: ContextRuntime
  registrations: { options: Registration; component: unknown }[]
  injections: Map<string, ((scope: unknown) => unknown)[]>
  dictionaries: Record<string, Record<string, Record<string, string>>>
}

function harness(): Harness {
  const registrations: { options: Registration; component: unknown }[] = []
  const injections = new Map<string, ((scope: unknown) => unknown)[]>()
  const dictionaries: Record<string, Record<string, Record<string, string>>> = { damping: { zh, en } }
  const ctx: Record<string, unknown> = {
    effect(callback: () => void | (() => void)) {
      callback()
    },
    locale: {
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
      getLocale: () => ({ active: 'zh' }),
      resolveText(text: string | Record<string, string>) {
        return typeof text === 'string' ? text : text['zh'] ?? text['en'] ?? ''
      },
    },
    slots: {
      inject(_name: string, callback: () => unknown) { return callback() },
      register(options: Registration, component: unknown) {
        registrations.push({ options, component })
        return () => {}
      },
    },
    get() { return undefined },
    inject(deps: string[], callback: (scope: unknown) => unknown) {
      const key = deps.join(',')
      const list = injections.get(key) ?? []
      list.push(callback)
      injections.set(key, list)
    },
    theme: { overrideTokens: () => () => {} },
    layout: { selectPanel() {} },
  }
  const runtime = applyContextClient(ctx)
  return { runtime, registrations, injections, dictionaries }
}

test('the client registers the /damping command source and the context modal overlay', async () => {
  const h = harness()
  const overlay = h.registrations.find(entry => entry.options.name === 'conversation.input.overlay')
  assert.ok(overlay, 'context modal overlay registered')
  assert.equal(overlay.options.id, 'context-modal')
  assert.equal(overlay.options.order, 10)
  const injected = overlay.options.inject?.('session-1') as { hooks?: { contextModal?: unknown } } | undefined
  assert.ok(injected?.hooks?.contextModal !== undefined)
  assert.equal(injected.hooks.contextModal, modalStoreOf('session-1'))

  const callbacks = h.injections.get('inputTriggers') ?? []
  assert.equal(callbacks.length, 1)
  let source: {
    trigger?: string
    name?: string
    order?: number
    candidates?: (session: { sessionId: string }, req: { query: string; position: string; signal: AbortSignal }) => Promise<unknown[]>
    onPick?: (pick: unknown) => unknown
    matchEnter?: (session: { sessionId: string }, line: string) => Promise<unknown>
  } | undefined
  let effects = 0
  callbacks[0]?.({
    get: (key: string) => key === 'inputTriggers'
      ? { registerSource: (src: never) => { source = src; return () => {} } }
      : undefined,
    effect(callback: () => void | (() => void)) {
      effects++
      callback()
    },
  })
  assert.equal(effects, 1)
  assert.ok(source)
  assert.equal(source.trigger, '/')
  assert.equal(source.name, 'damping')
  const candidates = await source.candidates?.({ sessionId: 'session-2' }, { query: 'dam', position: 'leading', signal: new AbortController().signal })
  assert.equal(candidates?.length, 2)
  assert.equal((candidates?.[1] as { name?: string } | undefined)?.name, 'damping btw')
  assert.equal((candidates?.[0] as { name?: string } | undefined)?.name, 'damping')
  const candidate = candidates?.[0] as { label?: string; section?: string; icon?: unknown } | undefined
  assert.equal(candidate?.label, '星澜')
  assert.equal(candidate?.section, '星澜')
  assert.equal(typeof candidate?.icon, 'function')
  assert.deepEqual(await source.candidates?.({ sessionId: 'session-2' }, { query: 'zz', position: 'leading', signal: new AbortController().signal }), [])
  assert.deepEqual(await source.candidates?.({ sessionId: 'session-2' }, { query: '', position: 'trailing', signal: new AbortController().signal }), [])
  const handled = source.onPick?.({ candidate: { name: 'damping' }, session: { sessionId: 'session-3' }, span: { start: 0, end: 8, draftRev: 1 } })
  assert.equal(handled, 'handled')
  assert.equal(modalStoreOf('session-3').getSnapshot(), true)
  const matched = await source.matchEnter?.({ sessionId: 'session-4' }, '/damping')
  assert.equal(matched, 'handled')
  assert.equal(modalStoreOf('session-4').getSnapshot(), true)
  assert.equal(await source.matchEnter?.({ sessionId: 'session-4' }, '/context'), undefined)
  assert.equal(await source.matchEnter?.({ sessionId: 'session-4' }, '/other'), undefined)
})

test('the client registers the session panel context card and the assistant jump button', () => {
  const h = harness()
  const section = h.registrations.find(entry => entry.options.name === 'conversation.session.panel.section')
  assert.ok(section, 'session panel section registered')
  assert.equal(section.options.id, 'dsh-damping')
  assert.equal(section.options.order, 10)
  assert.equal(section.options.label?.(), '星澜')
  assert.equal(typeof section.component, 'function')

  const jump = h.registrations.find(entry => entry.options.name === 'conversation.chat.assistant-actions')
  assert.ok(jump, 'assistant action button registered')
  assert.equal(jump.options.id, 'context-jump')
  assert.equal(jump.options.order, 20)
  assert.equal(typeof jump.component, 'function')
})

test('the settings card attaches to the config forms namespace and serves the bundle config slot', () => {
  const h = harness()
  const callbacks = h.injections.get('configForms') ?? []
  assert.equal(callbacks.length, 1)
  let receivedNamespace: string | undefined
  let servedList: readonly string[] | undefined
  const scope = {
    getSnapshot: () => ({ status: 'ready', writable: true, value: { fleetTab: 'hide', defaultOverviewRange: '7d', defaultPlacement: 'all', promptPrefix: 'pre' } }),
    subscribe: () => () => {},
    set: async () => {},
  }
  callbacks[0]?.({
    ...h.runtime.ctx,
    effect(callback: () => void | (() => void)) { callback() },
    configForms: {
      get(namespace: string) {
        receivedNamespace = namespace
        return scope
      },
      whileServed(namespaces: readonly string[], register: () => unknown) {
        servedList = namespaces
        return register() as () => void
      },
    },
    slots: {
      inject: (_name: string, callback: () => unknown) => callback(),
      register: (options: Registration, component: unknown) => {
        h.registrations.push({ options, component })
        return () => {}
      },
    },
  })
  assert.equal(receivedNamespace, 'damping')
  assert.deepEqual(servedList, ['damping'])
  assert.equal(h.runtime.settings.defaultOverviewRange(), '7d')
  assert.equal(h.runtime.settings.fleetTab(), 'hide')
  assert.equal(h.runtime.settings.defaultPlacement(), 'all')
  const card = h.registrations.find(entry => entry.options.name === 'plugins.bundle.config')
  assert.ok(card, 'plugin config card registered')
  assert.equal(card.options.key, 'dsh-damping')
  assert.equal(typeof card.component, 'function')
  const face = card.options.inject?.() as { hooks?: { contextSettings?: unknown }; set?: (field: string, value: string) => void }
  assert.ok(face?.hooks?.contextSettings !== undefined)
  assert.equal(typeof face.set, 'function')
})

test('the host config schema exposes context preferences with defaults', () => {
  const read = (value: unknown): unknown => (value as { get(): unknown }).get()
  const config = Config({}) as Record<string, unknown>
  assert.equal(read(config.defaultPlacement), 'all')
  assert.equal(read(config.defaultOverviewRange), '30d')
  assert.equal(read(config.fleetTab), 'show')
  assert.equal(read(config.sessionPanelCard), 'show')
  assert.equal(read(config.autoCompactTurnEnd), 'on')
  assert.equal(read(config.autoCompactIdleThreshold), '90')
  assert.equal(read(config.autoCompactWarning), 'on')
  assert.equal(read(config.structuredCompaction), 'on')
  assert.equal(read(config.protectConstraints), 'on')
  assert.equal(read(config.promptPrefix), '')
  assert.equal(config.maxRequestSteps, 1500)
  const overridden = Config({ fleetTab: 'hide', defaultGranularity: 'turn', autoCompactTurnEnd: 'off', autoCompactIdleThreshold: '80', autoCompactWarning: 'off', structuredCompaction: 'off', protectConstraints: 'off' }) as Record<string, unknown>
  assert.equal(read(overridden.fleetTab), 'hide')
  assert.equal(read(overridden.defaultGranularity), 'turn')
  assert.equal(read(overridden.autoCompactTurnEnd), 'off')
  assert.equal(read(overridden.autoCompactIdleThreshold), '80')
  assert.equal(read(overridden.autoCompactWarning), 'off')
  assert.equal(read(overridden.structuredCompaction), 'off')
  assert.equal(read(overridden.protectConstraints), 'off')
})

test('slot-injected recap and handoff hooks stay bound after the store retention TTL', async (t) => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }, { once: true })
  })) as typeof fetch
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  try {
    const h = harness()
    const injectOf = (id: string): ((sessionId?: string) => {
      readonly hooks?: { readonly recap?: RecapStore; readonly handoff?: HandoffStore; readonly contextModal?: ModalStore }
      readonly recapActions?: { close(): void }
      readonly handoffActions?: { cancel(): void }
    }) => {
      const entry = h.registrations.find(item => item.options.name === 'conversation.input.overlay' && item.options.id === id)
      assert.ok(entry, id + ' overlay registered')
      return entry.options.inject as (sessionId?: string) => {
        readonly hooks?: { readonly recap?: RecapStore; readonly handoff?: HandoffStore; readonly contextModal?: ModalStore }
        readonly recapActions?: { close(): void }
        readonly handoffActions?: { cancel(): void }
      }
    }
    const sessionId = 'slot-retention-session'
    const recapInjected = injectOf('recap-modal')(sessionId)
    const handoffInjected = injectOf('handoff-result')(sessionId)
    const modalInjected = injectOf('context-modal')(sessionId)
    assert.equal(recapInjected.hooks?.recap, recapStoreOf(sessionId))
    assert.equal(handoffInjected.hooks?.handoff, handoffStoreOf(sessionId))
    assert.equal(modalInjected.hooks?.contextModal, modalStoreOf(sessionId))

    t.mock.timers.tick(10 * 60_000 + 1)
    assert.equal(recapStoreOf(sessionId), recapInjected.hooks?.recap)
    assert.equal(handoffStoreOf(sessionId), handoffInjected.hooks?.handoff)
    assert.equal(modalStoreOf(sessionId), modalInjected.hooks?.contextModal)
    modalStoreOf(sessionId).set(true)
    assert.equal(modalInjected.hooks?.contextModal?.getSnapshot(), true)
    modalStoreOf(sessionId).set(false)

    recapStoreOf(sessionId).open('all', 'en')
    assert.equal(recapInjected.hooks?.recap?.getSnapshot().status, 'loading')
    recapInjected.recapActions?.close()
    assert.equal(recapInjected.hooks?.recap?.getSnapshot().status, 'closed')

    handoffStoreOf(sessionId).begin(() => {})
    assert.equal(handoffInjected.hooks?.handoff?.getSnapshot().status, 'pending')
    handoffInjected.handoffActions?.cancel()
    assert.equal(handoffInjected.hooks?.handoff?.getSnapshot().status, 'closed')
  } finally {
    disposeRetention()
    t.mock.timers.reset()
    globalThis.fetch = originalFetch
  }
})
