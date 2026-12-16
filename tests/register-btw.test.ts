import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registerBtwNative } from '../src/client/register-btw'
import {
  BtwNativeController,
  btwSideAddress,
  type BtwSessionReference,
  type BtwSessionsFace,
  type BtwSidebarRightFace,
} from '../src/client/btw-native'
import type { ClientCtx } from '../src/client/context-services'
import { zh } from '../src/i18n/messages'
import { translator } from './support/test-env'

const t = translator(zh)

test('registerBtwNative registers overlay window, conversation slot, minimized indicator, and resource provider', async () => {
  const registrations: Array<{ options: Record<string, unknown>; component: unknown }> = []
  const effects: Array<() => void> = []
  const scopeEffects: Array<() => void> = []
  const injections: Array<{ deps: string[]; callback: (scope: unknown) => void }> = []
  let resourceProvider: {
    protocol: string
    open(address: string, context: { signal: AbortSignal }): AsyncIterable<Record<string, unknown>>
  } | undefined
  const slots = {
    inject: (_name: string, callback: () => unknown) => callback(),
    register: (options: Record<string, unknown>, component: unknown) => {
      registrations.push({ options, component })
      return () => {}
    },
  }
  const ctx = {
    slots,
    effect: (callback: () => unknown) => {
      const dispose = callback()
      if (typeof dispose === 'function') effects.push(dispose as () => void)
    },
    inject: (deps: string[], callback: (scope: unknown) => void) => { injections.push({ deps, callback }) },
  }
  const controller = new BtwNativeController()
  registerBtwNative(ctx as unknown as ClientCtx, t, controller)

  const windowLayer = registrations.find(entry =>
    entry.options.name === 'shell.overlay' && entry.options.id === 'damping-btw-window')
  assert.ok(windowLayer, 'floating window overlay registered')
  assert.equal(typeof windowLayer.component, 'function')
  assert.deepEqual(windowLayer.options.children, {
    'damping-btw.conversation': { kind: 'single', scope: 'session' },
  })
  const windowInject = (windowLayer.options.inject as (() => Record<string, unknown>) | undefined)?.()
  assert.equal(typeof windowInject?.['subscribe'], 'function')
  assert.equal(typeof windowInject?.['getSnapshot'], 'function')
  assert.equal(typeof windowInject?.['minimize'], 'function')
  assert.equal(typeof windowInject?.['clear'], 'function')
  const conversation = registrations.find(entry => entry.options.name === 'damping-btw.conversation')
  assert.ok(conversation, 'embedded conversation slot registered')
  assert.equal(typeof conversation.component, 'function')
  const minimized = registrations.find(entry =>
    entry.options.name === 'shell.overlay' && entry.options.id === 'damping-btw-minimized')
  assert.ok(minimized, 'minimized btw restore overlay registered')
  assert.equal(typeof minimized.component, 'function')
  const minimizedInject = (minimized.options.inject as (() => Record<string, unknown>) | undefined)?.()
  assert.equal(typeof minimizedInject?.['subscribe'], 'function')
  assert.equal(typeof minimizedInject?.['getSnapshot'], 'function')
  assert.equal(typeof minimizedInject?.['restore'], 'function')
  assert.equal(registrations.some(entry => entry.options.name === 'sidebar.right.pane.tab'), false)
  assert.equal(injections.length, 1)
  assert.deepEqual(injections[0]?.deps, [
    'sessions', 'resources', 'sidebarRight', 'uiConversation', 'uiWorkspace', 'conversation',
  ])

  const folds: boolean[] = []
  const releases: string[] = []
  const retained: Array<{ id: string; options: unknown }> = []
  let reference: BtwSessionReference | undefined
  const sessionBinding = { session: { prompt: async () => ({ ok: true }) } }
  const sessions: BtwSessionsFace = {
    list: { getSnapshot: () => ({ byId: {} }) },
    fork: async () => 'unused',
    retain: (id, options) => {
      retained.push({ id, options })
      reference = { binding: sessionBinding, release: () => { releases.push(id) } }
      return reference
    },
  }
  const sidebarRight: BtwSidebarRightFace = {}
  const services: Record<string, unknown> = {
    sessions,
    resources: {
      register: (provider: typeof resourceProvider) => {
        resourceProvider = provider
        return () => {}
      },
    },
    sidebarRight,
    uiConversation: {
      binding: (binding: unknown) => {
        assert.equal(binding, sessionBinding)
        return { setInheritedHistoryFolded: (folded: boolean) => { folds.push(folded) } }
      },
    },
    uiWorkspace: { archiveSession: async () => {} },
    conversation: { input: { for: () => ({ focus: () => {} }) } },
  }
  injections[0]?.callback({
    get: (name: string) => services[name],
    effect: (callback: () => unknown) => {
      const dispose = callback()
      if (typeof dispose === 'function') scopeEffects.push(dispose as () => void)
    },
  })
  assert.equal(controller.available, true)
  assert.ok(resourceProvider)
  assert.equal(resourceProvider.protocol, 'damping-btw')

  assert.ok(resourceProvider)
  const abort = new AbortController()
  const iterator = resourceProvider.open(btwSideAddress('child-1'), { signal: abort.signal })[Symbol.asyncIterator]()
  const first = await iterator.next()
  assert.equal(first.done, false)
  assert.deepEqual(first.value, { ok: true, value: reference })
  assert.equal(retained[0]?.id, 'child-1')
  assert.equal((retained[0]?.options as { source?: string }).source, 'damping-btw')
  assert.deepEqual((retained[0]?.options as { facets?: unknown }).facets, { conversation: true })
  assert.deepEqual(folds, [true])
  abort.abort()
  const second = await iterator.next()
  assert.equal(second.done, true)
  assert.deepEqual(releases, ['child-1'])
  assert.equal(folds.at(-1), false)

  const invalidAbort = new AbortController()
  const invalidIterator = resourceProvider.open('dsh-resource://elsewhere/session/x', { signal: invalidAbort.signal })[Symbol.asyncIterator]()
  const invalid = await invalidIterator.next()
  assert.equal((invalid.value as { ok?: boolean }).ok, false)
  assert.equal(retained.length, 1)
})
