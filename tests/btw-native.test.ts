import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  BtwNativeController,
  btwSideAddress,
  type BtwConversationFace,
  type BtwSessionReference,
  type BtwSessionsFace,
  type BtwSidebarRightFace,
  type BtwUiWorkspaceFace,
} from '../src/client/btw-native'

interface SummaryShape {
  origin?: string
  parentId?: string
}

interface LegacyTab {
  sessionId: string
  tabId: string
  kind: string
  contentId: string
}

function harness(initialTabs: readonly LegacyTab[] = []) {
  const byId: Record<string, SummaryShape | undefined> = { main: {} }
  const forked: Array<{ sessionId: string; origin?: 'side'; onCreated?: (childId: string) => void }> = []
  const closedTabs: string[] = []
  const archived: Array<{ id: string; options?: { stopActivity?: boolean } }> = []
  const prompts: Array<{ id: string; content: readonly unknown[]; mode: string }> = []
  const retained: Array<{ id: string; options: unknown }> = []
  const released: string[] = []
  const focused: string[] = []
  const tabs = initialTabs.map(tab => ({ ...tab }))
  let nextChild = 0
  let mountedSession: string | undefined = 'main'
  const mountedListeners = new Set<() => void>()
  const sessions: BtwSessionsFace = {
    list: { getSnapshot: () => ({ byId }) },
    fork: async (options) => {
      forked.push({ sessionId: options.sessionId, origin: options.origin, onCreated: options.onCreated })
      const childId = `side-${++nextChild}`
      byId[childId] = { origin: 'side', parentId: options.sessionId }
      options.onCreated?.(childId)
      return childId
    },
    retain: (id, options): BtwSessionReference => {
      retained.push({ id, options })
      return {
        binding: {
          session: {
            prompt: async (content, mode) => {
              prompts.push({ id, content, mode })
              return { ok: true }
            },
            cancel: async () => { return {} },
          },
        },
        release: () => { released.push(id) },
      }
    },
    binding: (id) => id === 'main'
      ? { session: { prompt: async () => ({ ok: true }) }, ctx: { marker: 'main-context' } }
      : undefined,
  }
  const sidebarRight: BtwSidebarRightFace = {
    openTabs: { getSnapshot: () => tabs.slice() },
    mounted: {
      getSnapshot: () => mountedSession,
      subscribe: (listener) => {
        mountedListeners.add(listener)
        return () => { mountedListeners.delete(listener) }
      },
    },
    closeIn: (_owner, tabId) => {
      closedTabs.push(tabId)
      const index = tabs.findIndex(tab => tab.tabId === tabId)
      if (index >= 0) tabs.splice(index, 1)
    },
  }
  const uiWorkspace: BtwUiWorkspaceFace = {
    archiveSession: async (id, options) => { archived.push({ id, options }) },
  }
  const conversation: BtwConversationFace = {
    input: {
      for: (actx) => ({
        focus: () => { focused.push((actx as { readonly marker?: string }).marker ?? 'unknown') },
      }),
    },
  }
  const controller = new BtwNativeController()
  controller.attach({ sessions, sidebarRight, uiWorkspace, conversation })
  const setMounted = (sessionId: string | undefined): void => {
    mountedSession = sessionId
    for (const listener of [...mountedListeners]) listener()
  }
  return {
    controller, byId, forked, closedTabs, archived, prompts, retained, released, tabs, focused, setMounted,
    sessions, sidebarRight, uiWorkspace, conversation,
  }
}

test('starting a side question forks a hidden side session, shows the overlay window, and prompts it', async () => {
  const h = harness()
  assert.equal(h.controller.available, true)
  assert.deepEqual(await h.controller.start('main', 'Why?'), { ok: true })
  assert.equal(h.forked.length, 1)
  assert.equal(h.forked[0]?.sessionId, 'main')
  assert.equal(h.forked[0]?.origin, 'side')
  assert.deepEqual(h.controller.getWindowSnapshot(), { ownerSessionId: 'main', childId: 'side-1', minimized: false })
  assert.deepEqual(h.retained[0], { id: 'side-1', options: { source: 'damping-btw', facets: { conversation: true } } })
  assert.deepEqual(h.prompts, [{ id: 'side-1', content: [{ type: 'text', text: 'Why?' }], mode: 'queue' }])
  assert.deepEqual(h.released, ['side-1'])

  assert.deepEqual(await h.controller.start('main', 'And then?'), { ok: true })
  assert.equal(h.forked.length, 1, 'the existing side conversation is reused')
  assert.equal(h.prompts.length, 2)
  assert.equal(h.prompts[1]?.id, 'side-1')
  h.setMounted('other')
  assert.equal(h.controller.getWindowSnapshot(), undefined)
  h.setMounted('main')
  assert.deepEqual(h.controller.getWindowSnapshot(), { ownerSessionId: 'main', childId: 'side-1', minimized: false })
})

test('bare /damping btw opens the floating conversation without sending a prompt', async () => {
  const h = harness()
  assert.deepEqual(await h.controller.start('main', ''), { ok: true })
  assert.equal(h.forked.length, 1)
  assert.equal(h.controller.getWindowSnapshot()?.childId, 'side-1')
  assert.equal(h.prompts.length, 0)
})

test('unavailable controllers and non-root sources report stable error keys', async () => {
  const unattached = new BtwNativeController()
  assert.equal(unattached.available, false)
  assert.deepEqual(await unattached.start('main', 'Why?'), { ok: false, errorKey: 'btw.errorUnavailable' })
  assert.equal(await unattached.clear('main', 'side-1'), false)
  assert.equal(unattached.restoreMinimized('main'), false)
  unattached.minimize('main')

  const h = harness()
  h.byId['child-source'] = { origin: 'side' }
  assert.deepEqual(await h.controller.start('child-source', 'Why?'), { ok: false, errorKey: 'btw.errorUnavailable' })
  assert.equal(h.forked.length, 0)
  h.byId['subagent-source'] = { origin: 'subagent' }
  assert.deepEqual(await h.controller.start('subagent-source', 'Why?'), { ok: false, errorKey: 'btw.errorUnavailable' })
})

test('fork failures map to a no-conversation or generic error, while a created child still opens', async () => {
  const h = harness()
  const originalFork = h.sessions.fork
  h.sessions.fork = async () => {
    const error = new Error('no completed turn')
    error.name = 'SessionForkError'
    Object.assign(error, { rpcError: { code: 'session/fork-unavailable' } })
    throw error
  }
  assert.deepEqual(await h.controller.start('main', 'Why?'), { ok: false, errorKey: 'btw.errorNoConversation' })
  assert.equal(h.controller.getWindowSnapshot(), undefined)
  assert.equal(h.prompts.length, 0)
  h.sessions.fork = async () => { throw new Error('transport failed') }
  assert.deepEqual(await h.controller.start('main', 'Why?'), { ok: false, errorKey: 'btw.errorStart' })
  h.sessions.fork = async (options) => {
    options.onCreated?.('side-created')
    throw new Error('workspace attach failed')
  }
  assert.deepEqual(await h.controller.start('main', 'Why?'), { ok: true })
  assert.equal(h.controller.getWindowSnapshot()?.childId, 'side-created')
  assert.equal(h.prompts[0]?.id, 'side-created')
  h.sessions.fork = originalFork
})

test('clear archives the old child and immediately closes the overlay window', async () => {
  const h = harness()
  await h.controller.start('main', 'First?')
  assert.equal(await h.controller.clear('main', 'side-1'), true)
  assert.equal(h.forked.length, 1, 'clear closes instead of forking another side child')
  assert.equal(h.controller.getWindowSnapshot(), undefined)
  assert.deepEqual(h.archived, [{ id: 'side-1', options: { stopActivity: true } }])
  assert.equal(h.prompts.length, 1)
  assert.deepEqual(await h.controller.start('main', 'Second?'), { ok: true })
  assert.equal(h.forked.length, 2)
  assert.deepEqual(h.controller.getWindowSnapshot(), { ownerSessionId: 'main', childId: 'side-2', minimized: false })
  assert.equal(h.prompts[1]?.id, 'side-2')
})

test('clear closes the window immediately and serializes its archive ahead of a following start', async () => {
  const h = harness()
  await h.controller.start('main', 'First?')
  let releaseArchive: (() => void) | undefined
  h.uiWorkspace.archiveSession = async () => {
    await new Promise<void>((resolve) => { releaseArchive = resolve })
  }
  const cleared = h.controller.clear('main', 'side-1')
  assert.equal(h.controller.getWindowSnapshot(), undefined, 'the window closes without waiting for archiving')
  const started = h.controller.start('main', 'After close?')
  await Promise.resolve()
  await Promise.resolve()
  assert.equal(h.forked.length, 1, 'the start waits for the archive to finish')
  assert.equal(h.prompts.length, 1)
  assert.ok(releaseArchive !== undefined)
  releaseArchive()
  assert.equal(await cleared, true)
  assert.deepEqual(await started, { ok: true })
  assert.equal(h.forked.length, 2)
  assert.equal(h.controller.getWindowSnapshot()?.childId, 'side-2')
  assert.equal(h.prompts[1]?.id, 'side-2')
})

test('minimize hides only the overlay window, keeps the child, and restores it without forking', async () => {
  const h = harness()
  await h.controller.start('main', 'Hide me?')
  h.controller.minimize('main')
  assert.deepEqual(h.controller.getWindowSnapshot(), { ownerSessionId: 'main', childId: 'side-1', minimized: true })
  assert.deepEqual(h.controller.getMinimizedSnapshot(), { ownerSessionId: 'main', childId: 'side-1', minimized: true })
  assert.deepEqual(h.focused, ['main-context'])
  assert.equal(h.closedTabs.length, 0, 'minimize never touches the right Sidebar')
  assert.equal(h.controller.restoreMinimized('main'), true)
  assert.deepEqual(h.controller.getWindowSnapshot(), { ownerSessionId: 'main', childId: 'side-1', minimized: false })
  assert.equal(h.controller.getMinimizedSnapshot(), undefined)
  assert.equal(h.forked.length, 1)
})

test('legacy Sidebar btw tabs migrate into the overlay window and are closed', async () => {
  const h = harness([{ sessionId: 'main', tabId: 'legacy-tab', kind: 'damping-btw', contentId: btwSideAddress('side-9') }])
  assert.deepEqual(h.closedTabs, ['legacy-tab'])
  assert.deepEqual(h.controller.getWindowSnapshot(), { ownerSessionId: 'main', childId: 'side-9', minimized: false })
  h.byId['side-9'] = { origin: 'side', parentId: 'main' }
  assert.deepEqual(await h.controller.start('main', 'Continue?'), { ok: true })
  assert.equal(h.forked.length, 0)
  assert.equal(h.prompts[0]?.id, 'side-9')
})
