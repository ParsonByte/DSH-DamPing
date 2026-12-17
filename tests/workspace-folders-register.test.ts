import assert from 'node:assert/strict'
import test from 'node:test'
import { registerWorkspaceFoldersClient } from '../src/client/workspace-folders-register'
import { makeWorkspaceFoldersView } from '../src/core/workspace-folders'
import { zh } from '../src/i18n/messages'
import { translator } from './support/test-env'

interface Registration {
  readonly options: Record<string, unknown>
  readonly component: unknown
}

test('workspace folders register a workspace context-menu action, its icon, and the portaled editor', async () => {
  const t = translator(zh as unknown as Record<string, string>)
  const registrations: Registration[] = []
  const contributions: Array<{ id: string; target: string; order: number; resolve: (target: { workspaceId: string; path: string; displayTitle: string }) => Array<{ id: string; label: string; icon?: { key: string }; run?: () => void }> }> = []
  const renames: Array<[string, string]> = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () => new Response(JSON.stringify({
    workspaces: [makeWorkspaceFoldersView('ws-1', '/work/a', [{ path: '/work/a', access: 'read-write' }], '/work/a')],
  }), { status: 200, headers: { 'content-type': 'application/json' } })) as typeof fetch
  try {
    const scope = {
      get: (name: string) => {
        if (name === 'workspaces') {
          return {
            list: { getSnapshot: () => ({ items: [{ workspaceId: 'ws-1', path: '/work/a', title: 'Project' }] }) },
            rename: async (workspaceId: string, title: string) => { renames.push([workspaceId, title]); return {} },
          }
        }
        if (name === 'contextMenus') return { register: (contribution: (typeof contributions)[number]) => { contributions.push(contribution); return () => {} } }
        return undefined
      },
      effect: (callback: () => void | (() => void)) => { callback() },
    }
    const ctx = {
      effect: (callback: () => void | (() => void)) => { callback() },
      inject: (deps: readonly string[], callback: (value: typeof scope) => void) => {
        assert.deepEqual([...deps], ['contextMenus', 'workspaces'])
        callback(scope)
      },
      slots: {
        inject: (_name: string, callback: () => unknown) => { callback() },
        register: (options: Record<string, unknown>, component: unknown) => {
          registrations.push({ options, component })
          return () => {}
        },
      },
    }
    const service = registerWorkspaceFoldersClient(ctx as never, t, 'damping')
    assert.equal(registrations.length, 2)
    const icon = registrations.find(entry => entry.options['name'] === 'contextMenu.icon')
    assert.ok(icon)
    assert.equal(icon.options['key'], 'damping.workspaceFolders')
    const overlay = registrations.find(entry => entry.options['name'] === 'shell.overlay')
    assert.ok(overlay)
    assert.equal(overlay.options['id'], 'damping-workspace-folders')
    assert.equal(overlay.options['locale'], 'damping')
    assert.equal(typeof overlay.options['inject'], 'function')

    assert.equal(contributions.length, 1)
    const contribution = contributions[0]!
    assert.equal(contribution.id, 'damping.workspaceFolders')
    assert.equal(contribution.target, 'workspace')
    assert.equal(contribution.order, 90)
    const actions = contribution.resolve({ workspaceId: 'ws-1', path: '/work/a', displayTitle: 'Project' })
    assert.equal(actions.length, 1)
    assert.equal(actions[0]?.id, 'edit')
    assert.equal(actions[0]?.label, t('workspaceFolders.menu'))
    assert.deepEqual(actions[0]?.icon, { key: 'damping.workspaceFolders' })
    actions[0]?.run?.()
    assert.deepEqual(service.getSnapshot().editor, { workspaceId: 'ws-1', title: 'Project', anchorPath: '/work/a' })
    await service.load()
    assert.equal(service.getSnapshot().phase, 'ready')
    assert.equal(renames.length, 0)
    service.dispose()
  } finally {
    globalThis.fetch = originalFetch
  }
})
