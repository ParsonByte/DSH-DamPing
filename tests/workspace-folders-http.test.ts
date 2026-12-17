import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WORKSPACE_FOLDERS_ROUTE } from '../src/core/workspace-folders'
import { handleWorkspaceFoldersRequest } from '../src/host/workspace-folders-http'
import {
  WorkspaceFoldersStore,
  type WorkspaceLike,
  type WorkspaceRegistryLike,
} from '../src/host/workspace-folders-store'

function registryOf(workspace: WorkspaceLike): WorkspaceRegistryLike {
  return {
    list: () => [workspace],
    get: id => id === workspace.id ? workspace : undefined,
  }
}

async function withServer(
  store: WorkspaceFoldersStore,
  registry: WorkspaceRegistryLike,
  run: (base: string) => Promise<void>,
  options: { maxBytes?: number; log?: (error: Error) => void } = {},
): Promise<void> {
  const server: Server = createServer((req, res) => {
    void handleWorkspaceFoldersRequest(req, res, {
      store,
      registry,
      ...(options.maxBytes === undefined ? {} : { maxBytes: options.maxBytes }),
      ...(options.log === undefined ? {} : { log: options.log }),
    })
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => { resolve() })
  })
  const { port } = server.address() as AddressInfo
  try {
    await run(`http://127.0.0.1:${port}`)
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve) => { server.close(() => { resolve() }) })
  }
}

test('workspace folder route lists defaults, saves canonical folders, and serves no-store JSON', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-http-')))
  try {
    const anchor = join(root, 'anchor')
    const one = join(root, 'one')
    const two = join(root, 'two')
    await mkdir(anchor)
    await mkdir(one)
    await mkdir(two)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: [] }
    const registry = registryOf(workspace)
    const store = new WorkspaceFoldersStore(join(root, 'state', 'workspace-folders.json'))
    await withServer(store, registry, async (base) => {
      let response = await fetch(base + WORKSPACE_FOLDERS_ROUTE)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
      let body = await response.json() as { workspaces: Array<{ managed: boolean; folders: Array<{ access: string }> }> }
      assert.equal(body.workspaces.length, 1)
      assert.equal(body.workspaces[0]?.managed, false)
      assert.equal(body.workspaces[0]?.folders[0]?.access, 'read-write')

      response = await fetch(base + WORKSPACE_FOLDERS_ROUTE, { method: 'HEAD' })
      assert.equal(response.status, 200)
      assert.equal(await response.text(), '')

      response = await fetch(base + WORKSPACE_FOLDERS_ROUTE, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws-1',
          folders: [
            { path: one, access: 'read-write' },
            { path: two, access: 'read-only' },
          ],
          primaryPath: one,
        }),
      })
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('cache-control'), 'no-store')
      body = await response.json() as typeof body
      assert.equal(body.workspaces[0]?.managed, true)
      assert.deepEqual(body.workspaces[0]?.folders, [
        { path: one, name: 'one', access: 'read-write', primary: true },
        { path: two, name: 'two', access: 'read-only', primary: false },
      ])

      response = await fetch(base + WORKSPACE_FOLDERS_ROUTE)
      body = await response.json() as typeof body
      assert.equal(body.workspaces[0]?.folders.length, 2)

      response = await fetch(base + WORKSPACE_FOLDERS_ROUTE, {
        method: 'POST',
      })
      assert.equal(response.status, 405)
      assert.equal(response.headers.get('allow'), 'GET, HEAD, PUT')
      assert.deepEqual(await response.json(), { error: 'method-not-allowed' })
    })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('workspace folder PUT failures return stable public codes without raw paths or exceptions', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-http-')))
  try {
    const anchor = join(root, 'anchor')
    const one = join(root, 'one')
    await mkdir(anchor)
    await mkdir(one)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: [] }
    const registry = registryOf(workspace)
    const store = new WorkspaceFoldersStore(join(root, 'state', 'workspace-folders.json'))
    const logs: Error[] = []
    await withServer(store, registry, async (base) => {
      const put = (body: string) => fetch(base + WORKSPACE_FOLDERS_ROUTE, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body,
      })
      let response = await put('{broken')
      assert.equal(response.status, 400)
      assert.deepEqual(await response.json(), { error: 'invalid-request' })

      response = await put(JSON.stringify({
        workspaceId: 'ws-missing',
        folders: [{ path: one, access: 'read-write' }],
        primaryPath: one,
      }))
      assert.equal(response.status, 404)
      assert.deepEqual(await response.json(), { error: 'workspace-not-found' })

      response = await put(JSON.stringify({
        workspaceId: 'ws-1',
        folders: [{ path: one, access: 'read-write' }],
        primaryPath: anchor,
      }))
      assert.equal(response.status, 400)
      assert.deepEqual(await response.json(), { error: 'invalid-primary' })

      response = await put(JSON.stringify({
        workspaceId: 'ws-1',
        folders: [{ path: one, access: 'write-only' }],
        primaryPath: one,
      }))
      assert.equal(response.status, 400)
      assert.deepEqual(await response.json(), { error: 'primary-not-writable' })

      response = await put(JSON.stringify({
        workspaceId: 'ws-1',
        folders: [{ path: join(root, 'missing-private-name'), access: 'read-write' }],
        primaryPath: join(root, 'missing-private-name'),
      }))
      assert.equal(response.status, 400)
      const raw = await response.text()
      assert.equal(raw, JSON.stringify({ error: 'invalid-folder' }))
      assert.doesNotMatch(raw, /missing-private-name/u)
      assert.equal(logs.length, 0)
    }, { log: error => { logs.push(error) } })

    await withServer(store, registry, async (base) => {
      const response = await fetch(base + WORKSPACE_FOLDERS_ROUTE, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws-1',
          folders: [{ path: one, access: 'read-write' }],
          primaryPath: one,
        }),
      })
      assert.equal(response.status, 413)
      assert.deepEqual(await response.json(), { error: 'too-large' })
    }, { maxBytes: 32 })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('corrupt workspace folder storage logs a generic error and returns storage', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-http-')))
  try {
    const anchor = join(root, 'anchor')
    await mkdir(anchor)
    const file = join(root, 'state', 'workspace-folders.json')
    await mkdir(join(root, 'state'))
    await writeFile(file, '{broken')
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: [] }
    const store = new WorkspaceFoldersStore(file)
    const logs: Error[] = []
    await withServer(store, registryOf(workspace), async (base) => {
      const response = await fetch(base + WORKSPACE_FOLDERS_ROUTE)
      assert.equal(response.status, 500)
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.deepEqual(await response.json(), { error: 'storage' })
      assert.equal(logs.length, 0)
    }, { log: error => { logs.push(error) } })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
