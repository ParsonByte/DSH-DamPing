import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, type ComponentType, type ReactNode } from 'react'
import { SESSION_KIT_DELETE_ROUTE, SESSION_KIT_MENU_ID, SESSION_KIT_MENU_ORDER } from '../src/core/session-kit'
import type { BackgroundLayerSlotRegistration, SessionMenuItemSlotRegistration } from '../src/core/types'
import { zh } from '../src/i18n/messages'
import {
  applySessionKitClient,
  createSessionDeleteController,
  shouldNotify,
  type SessionDeleteController,
  type SessionKitClientContext,
} from '../src/client/session-kit'
import { SessionDeleteDialog } from '../src/components/session-kit'
import { installDom, flush, mount, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })
const t = translator(zh)

interface StatusRow {
  readonly running?: boolean
}

function createClientBench(options: { readonly focused?: boolean; readonly running?: Record<string, boolean> } = {}) {
  const registrations: Array<{
    options: SessionMenuItemSlotRegistration | BackgroundLayerSlotRegistration
    component: unknown
  }> = []
  const commands: Array<{
    name: string
    label(): string
    description(): string
    available(session: unknown): boolean
    ui: { kind: 'action'; run(session: unknown): void }
  }> = []
  const cleanups: Array<() => void> = []
  const statusListeners = new Set<() => void>()
  const statusSnapshot = new Map<string, StatusRow>()
  for (const [id, running] of Object.entries(options.running ?? {})) statusSnapshot.set(id, { running })
  const rows: Record<string, { displayTitle?: string; parentId?: string }> = {}
  const state = { refreshes: 0, starts: 0, opened: [] as string[], focuses: 0 }
  const status = {
    getSnapshot: () => statusSnapshot,
    subscribe(listener: () => void) {
      statusListeners.add(listener)
      return () => { statusListeners.delete(listener) }
    },
  }
  const uiWorkspace = {
    openSession: (id: string) => { state.opened.push(id) },
    startSession: () => { state.starts += 1 },
  }
  const sessions = {
    list: { getSnapshot: () => ({ byId: rows }) },
    refresh: () => { state.refreshes += 1 },
  }
  const services: Record<string, unknown> = {
    uiSession: { sessionStatus: status },
    'uiSession:sessionStatus': status,
    sessions,
    uiWorkspace,
    commandUi: { register: (command: typeof commands[number]) => { commands.push(command); return () => {} } },
    remote: {},
  }
  const ctx = {
    slots: {
      inject(_name: string, callback: () => void): void { callback() },
      register(options: SessionMenuItemSlotRegistration | BackgroundLayerSlotRegistration, component: unknown) {
        registrations.push({ options, component })
        return () => {}
      },
    },
    effect(callback: () => void | (() => void)): void {
      const cleanup = callback()
      if (typeof cleanup === 'function') cleanups.push(cleanup)
    },
    get(name: string): unknown { return services[name] },
    inject(dependencies: readonly string[], callback: (scope: SessionKitClientContext) => void): void {
      if (dependencies.every(dependency => services[dependency] !== undefined)) callback(ctx)
    },
    sessions,
  } as unknown as SessionKitClientContext
  return {
    ctx, registrations, commands, statusSnapshot, statusListeners, rows, state, uiWorkspace,
    emitStatus: () => { for (const listener of [...statusListeners]) listener() },
    dispose: () => { for (const cleanup of cleanups.splice(0).reverse()) cleanup() },
  }
}

test('shouldNotify only fires for a running session that becomes idle and is not a child', () => {
  assert.equal(shouldNotify(true, false, false), true)
  assert.equal(shouldNotify(true, false, true), false)
  assert.equal(shouldNotify(false, false, false), false)
  assert.equal(shouldNotify(undefined, false, false), false)
  assert.equal(shouldNotify(true, true, false), false)
})

test('Client session kit registers the delete menu row, confirmation overlay, and /clear action', () => {
  const b = createClientBench()
  applySessionKitClient(b.ctx, t)
  const menu = b.registrations.find(entry => entry.options.name === 'sidebar.workspaces.session.menu.item')
  assert.ok(menu)
  assert.equal(menu.options.id, SESSION_KIT_MENU_ID)
  assert.equal(menu.options.order, SESSION_KIT_MENU_ORDER)
  assert.equal(menu.options.locale, 'damping')
  assert.equal(typeof menu.component, 'function')
  const overlay = b.registrations.find(entry => entry.options.name === 'shell.overlay')
  assert.ok(overlay, 'the confirmation dialog survives the closed context menu as an overlay')
  assert.equal(typeof overlay.component, 'function')
  assert.equal(b.commands.length, 1)
  assert.equal(b.commands[0]?.name, 'clear')
  assert.equal(b.commands[0]?.label(), zh['sessionKit.clearLabel'])
  assert.equal(b.commands[0]?.description(), zh['sessionKit.clearDescription'])
  assert.equal(b.commands[0]?.available({}), true)
  assert.equal(b.commands[0]?.ui.kind, 'action')
  b.commands[0]?.ui.run({})
  assert.equal(b.state.starts, 1)
  b.dispose()
})

test('finish notifications fire only for background, non-child running-to-idle transitions and click opens the session', () => {
  const instances: Array<{
    title: string
    options: NotificationOptions
    onclick?: (() => void) | null
    close(): void
    closed: boolean
  }> = []
  const originalNotification = globalThis.Notification
  const originalHasFocus = document.hasFocus
  let focuses = 0
  class FakeNotification {
    static permission = 'granted'
    static requestPermission() { return Promise.resolve('granted') }
    onclick: (() => void) | null = null
    closed = false
    constructor(readonly title: string, readonly options: NotificationOptions) { instances.push(this) }
    close() { this.closed = true }
  }
  globalThis.Notification = FakeNotification as unknown as typeof Notification
  document.hasFocus = () => false
  const originalFocus = window.focus
  window.focus = () => { focuses += 1 }
  const b = createClientBench({ focused: false, running: { s1: true, child: true, s3: false } })
  b.rows['s1'] = { displayTitle: 'Alpha' }
  b.rows.child = { displayTitle: 'Child', parentId: 's1' }
  b.rows.s3 = { displayTitle: 'Already idle' }
  try {
    applySessionKitClient(b.ctx, t)
    b.statusSnapshot.set('s1', { running: false })
    b.statusSnapshot.set('child', { running: false })
    b.statusSnapshot.set('s3', { running: false })
    b.emitStatus()
    assert.equal(instances.length, 1)
    assert.equal(instances[0]?.title, 'Alpha')
    assert.equal(instances[0]?.options.body, zh['sessionKit.notifyBody'])
    instances[0]?.onclick?.()
    assert.deepEqual(b.state.opened, ['s1'])
    assert.equal(focuses, 1)
    assert.equal(instances[0]?.closed, true)
  } finally {
    b.dispose()
    globalThis.Notification = originalNotification
    document.hasFocus = originalHasFocus
    window.focus = originalFocus
  }
})

test('a foreground page suppresses finish notifications', () => {
  const originalNotification = globalThis.Notification
  const originalHasFocus = document.hasFocus
  let notifications = 0
  class FakeNotification {
    static permission = 'granted'
    static requestPermission() { return Promise.resolve('granted') }
    constructor() { notifications += 1 }
    close() {}
  }
  globalThis.Notification = FakeNotification as unknown as typeof Notification
  document.hasFocus = () => true
  const b = createClientBench({ running: { s1: true } })
  b.rows['s1'] = { displayTitle: 'Alpha' }
  try {
    applySessionKitClient(b.ctx, t)
    b.statusSnapshot.set('s1', { running: false })
    b.emitStatus()
    assert.equal(notifications, 0)
  } finally {
    b.dispose()
    globalThis.Notification = originalNotification
    document.hasFocus = originalHasFocus
  }
})

test('delete controller posts JSON, refreshes sessions on success, and surfaces live/failed states', async () => {
  const requests: Array<{ url: unknown; init: RequestInit | undefined }> = []
  let response = new Response(JSON.stringify({ removed: true, detached: 0, released: true }), { status: 200 })
  let deleted = 0
  const controller = createSessionDeleteController({
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push({ url: input, init })
      return response
    }) as typeof fetch,
    onDeleted: () => { deleted += 1 },
  })
  controller.request('s1', 'Alpha')
  assert.equal(controller.getSnapshot().open, true)
  assert.equal(controller.getSnapshot().phase, 'confirm')
  controller.confirm()
  assert.equal(controller.getSnapshot().phase, 'deleting')
  await waitFor(() => controller.getSnapshot().open === false)
  assert.equal(deleted, 1)
  assert.equal(requests.length, 1)
  assert.equal(requests[0]?.url, SESSION_KIT_DELETE_ROUTE)
  assert.equal(requests[0]?.init?.method, 'POST')
  assert.equal((requests[0]?.init?.headers as Record<string, string>)['Content-Type'], 'application/json')
  assert.deepEqual(JSON.parse(String(requests[0]?.init?.body)), { sessionId: 's1' })

  response = new Response(JSON.stringify({ code: 'session/live' }), { status: 409 })
  controller.request('s1', 'Alpha')
  controller.confirm()
  await waitFor(() => controller.getSnapshot().open && controller.getSnapshot().phase === 'error')
  assert.equal(controller.getSnapshot().open && controller.getSnapshot().error, 'live')
  controller.cancel()
  assert.equal(controller.getSnapshot().open, false)

  response = new Response(JSON.stringify({ code: 'session/delete-failed' }), { status: 500 })
  controller.request('s1', 'Alpha')
  controller.confirm()
  await waitFor(() => controller.getSnapshot().open && controller.getSnapshot().phase === 'error')
  assert.equal(controller.getSnapshot().open && controller.getSnapshot().error, 'failed')
  controller.cancel()
})

test('the confirmation dialog focuses confirm, shows deletion errors inline, and cancels with Escape', async () => {
  let response = new Response(JSON.stringify({ code: 'session/live' }), { status: 409 })
  const controller = createSessionDeleteController({
    fetch: (async () => response) as typeof fetch,
  })
  const Portal = ({ children }: { children?: ReactNode }) => <>{children}</>
  const usePortal = (): ComponentType<{ children?: ReactNode }> => Portal
  controller.request('s1', 'Alpha')
  const mounted = await mount(<SessionDeleteDialog t={t} dialog={controller} useDocumentPortal={usePortal} />)
  try {
    await waitFor(() => document.querySelector('[role="dialog"]') !== null)
    assert.equal(document.querySelector('[role="dialog"] h2')?.textContent, zh['sessionKit.title'])
    const confirm = [...document.querySelectorAll('button')].find(button => button.textContent === zh['sessionKit.confirm'])
    assert.equal(document.activeElement, confirm)
    await act(async () => { confirm?.click() })
    await waitFor(() => document.querySelector('[role="alert"]') !== null)
    assert.match(document.querySelector('[role="alert"]')?.textContent ?? '', /还挂在 dsh 进程里/)
    await act(async () => {
      document.querySelector('[role="dialog"]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    await waitFor(() => document.querySelector('[role="dialog"]') === null)
  } finally {
    await mounted.unmount()
  }
})
