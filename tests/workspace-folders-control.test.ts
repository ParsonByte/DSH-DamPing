import assert from 'node:assert/strict'
import test from 'node:test'
import { makeWorkspaceFoldersView, type WorkspaceFoldersSnapshot } from '../src/core/workspace-folders'
import {
  createWorkspaceFoldersService,
  type WorkspaceFoldersCapabilities,
  type WorkspaceFoldersWorkspace,
} from '../src/core/workspace-folders-control'

function view(workspaceId: string, anchor: string, folders: Array<{ path: string; access: 'read-only' | 'write-only' | 'read-write' }>, primaryPath: string) {
  return makeWorkspaceFoldersView(workspaceId, anchor, folders, primaryPath)
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function capabilities(overrides: Partial<WorkspaceFoldersCapabilities> = {}): WorkspaceFoldersCapabilities & {
  renames: Array<[string, string]>
  deleted: string[]
} {
  const renames: Array<[string, string]> = []
  const deleted: string[] = []
  return {
    renames,
    deleted,
    listWorkspaces: (): readonly WorkspaceFoldersWorkspace[] => [
      { workspaceId: 'ws-1', title: 'Project', path: '/work/anchor' },
      { workspaceId: 'ws-2', title: 'Other', path: '/work/other' },
    ],
    renameWorkspace: async (workspaceId, title) => { renames.push([workspaceId, title]) },
    deleteWorkspace: async (workspaceId) => { deleted.push(workspaceId) },
    ...overrides,
  }
}

test('load caches snapshots, openEditor refreshes, and saveEditor renames before PUT and updates views', async () => {
  const initialView = view('ws-1', '/work/anchor', [{ path: '/work/anchor', access: 'read-write' }], '/work/anchor')
  const initialSnapshot: WorkspaceFoldersSnapshot = { workspaces: [initialView] }
  const savedView = view('ws-1', '/work/anchor', [
    { path: '/work/a', access: 'read-only' },
    { path: '/work/b', access: 'read-write' },
  ], '/work/b')
  const calls: Array<{ url: string; init?: RequestInit }> = []
  let renameCount = 0
  const caps = capabilities({
    renameWorkspace: async (workspaceId, title) => {
      renameCount += 1
      caps.renames.push([workspaceId, title])
    },
  })
  const service = createWorkspaceFoldersService({
    fetch: async (url, init) => {
      calls.push({ url, ...(init === undefined ? {} : { init }) })
      if (init?.method === 'PUT') return jsonResponse(200, { workspaces: [savedView] })
      return jsonResponse(200, initialSnapshot)
    },
  })
  assert.equal(service.configure(caps) !== undefined, true)
  await service.load()
  assert.equal(service.getSnapshot().phase, 'ready')
  assert.equal(calls.length, 1)
  assert.deepEqual(service.getSnapshot().views['ws-1'], initialView)
  await service.load()
  assert.equal(calls.length, 1)

  service.openEditor('ws-1')
  assert.deepEqual(service.getSnapshot().editor, { workspaceId: 'ws-1', title: 'Project', anchorPath: '/work/anchor' })
  await service.load()
  assert.equal(calls.length, 2)
  assert.equal(service.getSnapshot().phase, 'ready')

  const saved = await service.saveEditor({
    title: '  Renamed  ',
    folders: [
      { path: '/work/a', access: 'read-only' },
      { path: '/work/b', access: 'read-write' },
    ],
    primaryPath: '/work/b',
  })
  assert.equal(saved, true)
  assert.equal(renameCount, 1)
  assert.deepEqual(caps.renames, [['ws-1', 'Renamed']])
  const putCall = calls[2]
  assert.ok(putCall)
  assert.equal(putCall.init?.method, 'PUT')
  assert.equal(putCall.url, '/api/dsh-damping/workspace-folders')
  assert.deepEqual(JSON.parse(String(putCall.init?.body)), {
    workspaceId: 'ws-1',
    folders: [
      { path: '/work/a', access: 'read-only' },
      { path: '/work/b', access: 'read-write' },
    ],
    primaryPath: '/work/b',
  })
  assert.equal(service.getSnapshot().editor, null)
  assert.equal(service.getSnapshot().saving, false)
  assert.deepEqual(service.getSnapshot().views['ws-1'], savedView)
  service.dispose()
})

test('saveEditor validates title, duplicates, primary, and capabilities before sending a request', async () => {
  let fetchCalls = 0
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      fetchCalls += 1
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => { reject(new Error('aborted')) }, { once: true })
      })
    },
  })
  service.configure(capabilities())
  service.openEditor('ws-1')
  const validInput = {
    title: 'Project',
    folders: [{ path: '/work/a', access: 'read-write' as const }],
    primaryPath: '/work/a',
  }
  assert.equal(await service.saveEditor({ ...validInput, title: '   ' }), false)
  assert.equal(service.getSnapshot().saveError, 'invalid-title')
  assert.equal(await service.saveEditor({ ...validInput, title: 'Other' }), false)
  assert.equal(service.getSnapshot().saveError, 'duplicate-title')
  assert.equal(await service.saveEditor({ ...validInput, folders: [], primaryPath: '/work/a' }), false)
  assert.equal(service.getSnapshot().saveError, 'invalid-primary')
  assert.equal(await service.saveEditor({
    ...validInput,
    folders: [
      { path: '/work/a', access: 'read-write' },
      { path: '/work/a/', access: 'read-only' },
    ],
    primaryPath: '/work/a',
  }), false)
  assert.equal(service.getSnapshot().saveError, 'duplicate-folder')
  assert.equal(await service.saveEditor({ ...validInput, primaryPath: '/work/missing' }), false)
  assert.equal(service.getSnapshot().saveError, 'invalid-primary')
  assert.equal(await service.saveEditor({
    ...validInput,
    folders: [{ path: '/work/a', access: 'read-only' }],
    primaryPath: '/work/a',
  }), false)
  assert.equal(service.getSnapshot().saveError, 'primary-not-writable')
  assert.equal(fetchCalls, 1, 'only openEditor load reached fetch')

  const bare = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      fetchCalls += 1
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => { reject(new Error('aborted')) }, { once: true })
      })
    },
  })
  bare.openEditor('ws-1')
  assert.equal(bare.getSnapshot().editor, null)
  service.dispose()
  bare.dispose()
})

test('save failures and rename failures stay in the editor with localized error codes', async () => {
  const initialView = view('ws-1', '/work/anchor', [{ path: '/work/anchor', access: 'read-write' }], '/work/anchor')
  let putCount = 0
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') {
        putCount += 1
        return jsonResponse(400, { error: 'invalid-folder' })
      }
      return jsonResponse(200, { workspaces: [initialView] })
    },
  })
  const caps = capabilities()
  service.configure(caps)
  service.openEditor('ws-1')
  await service.load()
  assert.equal(await service.saveEditor({
    title: 'Project',
    folders: [{ path: '/work/missing', access: 'read-write' }],
    primaryPath: '/work/missing',
  }), false)
  assert.equal(putCount, 1)
  assert.equal(service.getSnapshot().saveError, 'invalid-folder')
  assert.equal(service.getSnapshot().editor?.workspaceId, 'ws-1')
  assert.equal(service.getSnapshot().saving, false)

  const failingRename = createWorkspaceFoldersService({
    fetch: async () => {
      putCount += 1
      return jsonResponse(200, { workspaces: [initialView] })
    },
  })
  failingRename.configure(capabilities({ renameWorkspace: async () => { throw new Error('no') } }))
  failingRename.openEditor('ws-1')
  await failingRename.load()
  const before = putCount
  assert.equal(await failingRename.saveEditor({
    title: 'New name',
    folders: [{ path: '/work/anchor', access: 'read-write' }],
    primaryPath: '/work/anchor',
  }), false)
  assert.equal(failingRename.getSnapshot().saveError, 'rename-failed')
  assert.equal(putCount, before)
  assert.equal(failingRename.getSnapshot().editor?.workspaceId, 'ws-1')
  service.dispose()
  failingRename.dispose()
})

test('a folder save failure rolls back an earlier rename and reports a failed rollback explicitly', async () => {
  const initialView = view('ws-1', '/work/anchor', [{ path: '/work/anchor', access: 'read-write' }], '/work/anchor')
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') return jsonResponse(400, { error: 'invalid-folder' })
      return jsonResponse(200, { workspaces: [initialView] })
    },
  })
  const caps = capabilities()
  service.configure(caps)
  service.openEditor('ws-1')
  await service.load()
  assert.equal(await service.saveEditor({
    title: 'New name',
    folders: [{ path: '/work/missing', access: 'read-write' }],
    primaryPath: '/work/missing',
  }), false)
  assert.deepEqual(caps.renames, [['ws-1', 'New name'], ['ws-1', 'Project']])
  assert.equal(service.getSnapshot().saveError, 'invalid-folder')
  assert.equal(service.getSnapshot().editor?.workspaceId, 'ws-1')

  let renameAttempts = 0
  const partial = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') return jsonResponse(400, { error: 'invalid-folder' })
      return jsonResponse(200, { workspaces: [initialView] })
    },
  })
  partial.configure(capabilities({
    renameWorkspace: async () => {
      renameAttempts += 1
      if (renameAttempts > 1) throw new Error('rollback failed')
    },
  }))
  partial.openEditor('ws-1')
  await partial.load()
  assert.equal(await partial.saveEditor({
    title: 'New name',
    folders: [{ path: '/work/missing', access: 'read-write' }],
    primaryPath: '/work/missing',
  }), false)
  assert.equal(renameAttempts, 2)
  assert.equal(partial.getSnapshot().saveError, 'partial-save')
  assert.equal(partial.getSnapshot().saving, false)
  assert.equal(partial.getSnapshot().editor?.workspaceId, 'ws-1')
  service.dispose()
  partial.dispose()
})

test('saveEditor accepts a workspace with zero folders and no primary folder', async () => {
  const initialView = view('ws-1', '/work/anchor', [{ path: '/work/a', access: 'read-write' }], '/work/a')
  const emptyView = view('ws-1', '/work/anchor', [], '')
  const putBodies: unknown[] = []
  const service = createWorkspaceFoldersService({
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') {
        putBodies.push(JSON.parse(String(init.body)))
        return jsonResponse(200, { workspaces: [emptyView] })
      }
      return jsonResponse(200, { workspaces: [initialView] })
    },
  })
  service.configure(capabilities())
  service.openEditor('ws-1')
  await service.load()
  assert.equal(await service.saveEditor({
    title: 'Project',
    folders: [],
    primaryPath: '',
  }), true)
  assert.deepEqual(putBodies, [{ workspaceId: 'ws-1', folders: [], primaryPath: '' }])
  assert.equal(service.getSnapshot().editor, null)
  assert.deepEqual(service.getSnapshot().views['ws-1'], emptyView)
  service.dispose()
})

test('deleteEditor removes the workspace through the DSH capability and keeps failures inside the editor', async () => {
  const initialView = view('ws-1', '/work/anchor', [{ path: '/work/a', access: 'read-write' }], '/work/a')
  const service = createWorkspaceFoldersService({
    fetch: async () => jsonResponse(200, { workspaces: [initialView] }),
  })
  const caps = capabilities()
  service.configure(caps)
  service.openEditor('ws-1')
  await service.load()
  assert.equal(await service.deleteEditor(), true)
  assert.deepEqual(caps.deleted, ['ws-1'])
  assert.equal(service.getSnapshot().editor, null)
  assert.equal(service.getSnapshot().views['ws-1'], undefined)
  assert.equal(service.getSnapshot().deleting, false)

  const failing = createWorkspaceFoldersService({
    fetch: async () => jsonResponse(200, { workspaces: [initialView] }),
  })
  failing.configure(capabilities({ deleteWorkspace: async () => { throw new Error('no') } }))
  failing.openEditor('ws-1')
  await failing.load()
  assert.equal(await failing.deleteEditor(), false)
  assert.equal(failing.getSnapshot().deleteError, 'delete-failed')
  assert.equal(failing.getSnapshot().deleting, false)
  assert.equal(failing.getSnapshot().editor?.workspaceId, 'ws-1')
  service.dispose()
  failing.dispose()
})

test('load maps server, invalid body, network, and timeout failures into distinct error codes', async () => {
  const server = createWorkspaceFoldersService({ fetch: async () => jsonResponse(500, { error: 'storage' }) })
  await server.load()
  assert.equal(server.getSnapshot().phase, 'error')
  assert.equal(server.getSnapshot().error, 'storage')
  server.dispose()

  const invalid = createWorkspaceFoldersService({ fetch: async () => new Response('{broken', { status: 200 }) })
  await invalid.load()
  assert.equal(invalid.getSnapshot().error, 'invalid')
  invalid.dispose()

  const network = createWorkspaceFoldersService({ fetch: async () => { throw new TypeError('offline') } })
  await network.load()
  assert.equal(network.getSnapshot().error, 'network')
  network.dispose()

  const timeout = createWorkspaceFoldersService({
    timeoutMs: 5,
    fetch: async (_url, init) => await new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => { reject(new Error('aborted')) }, { once: true })
    }),
  })
  await timeout.load()
  assert.equal(timeout.getSnapshot().error, 'timeout')
  timeout.dispose()
})
