import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { WORKSPACE_FOLDER_LIMIT } from '../src/core/workspace-folders'
import {
  WorkspaceFoldersError,
  WorkspaceFoldersStore,
  resolveWorkspaceFoldersDataFile,
  type WorkspaceLike,
  type WorkspaceRegistryLike,
} from '../src/host/workspace-folders-store'

function registryOf(workspaces: readonly WorkspaceLike[]): WorkspaceRegistryLike {
  return {
    list: () => workspaces,
    get: id => workspaces.find(workspace => workspace.id === id),
  }
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-store-')))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('workspace folder storage resolves under the DSH home data directory', () => {
  assert.equal(
    resolveWorkspaceFoldersDataFile({ DSH_HOME: '/tmp/custom-home' }, '/Users/example'),
    join(resolve('/tmp/custom-home'), 'data', 'dsh-damping', 'workspace-folders.json'),
  )
  assert.equal(
    resolveWorkspaceFoldersDataFile({}, '/Users/example'),
    join('/Users/example', '.dsh', 'data', 'dsh-damping', 'workspace-folders.json'),
  )
})

test('a missing store serves the default primary folder for each workspace', async () => {
  await withRoot(async (root) => {
    const anchor = join(root, 'project')
    await mkdir(anchor)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: [] }
    const store = new WorkspaceFoldersStore(join(root, 'data'))
    assert.equal(store.isLoaded, false)
    let notifications = 0
    const unsubscribe = store.subscribe(() => { notifications += 1 })
    await store.ensureLoaded()
    assert.equal(store.isLoaded, true)
    assert.equal(notifications, 1)
    assert.deepEqual(store.snapshot([workspace]), {
      workspaces: [{
        workspaceId: 'ws-1',
        anchorPath: anchor,
        primaryPath: anchor,
        managed: false,
        folders: [{ path: anchor, name: 'project', access: 'read-write', primary: true }],
      }],
    })
    unsubscribe()
  })
})

test('saving folders canonicalizes directories, persists permissions and primary, and reloads', async () => {
  await withRoot(async (root) => {
    const anchor = join(root, 'project')
    const real = join(root, 'real')
    const other = join(root, 'other')
    await mkdir(anchor)
    await mkdir(real)
    await mkdir(other)
    const alias = join(root, 'alias')
    await symlink(real, alias)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: [] }
    const registry = registryOf([workspace])
    const file = join(root, 'state', 'workspace-folders.json')
    const store = new WorkspaceFoldersStore(file, () => '2026-12-16T10:00:00.000Z')
    await store.ensureLoaded()
    const saved = await store.save({
      workspaceId: 'ws-1',
      folders: [
        { path: `${alias}/`, access: 'read-write' },
        { path: other, access: 'write-only' },
      ],
      primaryPath: `${alias}/`,
    }, registry)
    assert.equal(saved.anchorPath, anchor)
    assert.equal(saved.primaryPath, real)
    assert.equal(saved.managed, true)
    assert.deepEqual(saved.folders, [
      { path: real, name: 'real', access: 'read-write', primary: true },
      { path: other, name: 'other', access: 'write-only', primary: false },
    ])
    const document = JSON.parse(await readFile(file, 'utf8')) as { version: number; workspaces: Array<Record<string, unknown>> }
    assert.equal(document.version, 1)
    assert.equal(document.workspaces.length, 1)
    assert.equal(document.workspaces[0]?.['anchorPath'], anchor)
    assert.equal(document.workspaces[0]?.['primaryPath'], real)

    const reloaded = new WorkspaceFoldersStore(file)
    await reloaded.ensureLoaded()
    assert.deepEqual(reloaded.snapshot([workspace]), { workspaces: [saved] })
  })
})

test('saving zero folders persists the empty state without a primary folder', async () => {
  await withRoot(async (root) => {
    const anchor = join(root, 'project')
    await mkdir(anchor)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: [] }
    const registry = registryOf([workspace])
    const file = join(root, 'state', 'workspace-folders.json')
    const store = new WorkspaceFoldersStore(file)
    await store.ensureLoaded()
    const saved = await store.save({
      workspaceId: 'ws-1',
      folders: [],
      primaryPath: '',
    }, registry)
    assert.deepEqual(saved, {
      workspaceId: 'ws-1',
      anchorPath: anchor,
      primaryPath: '',
      managed: false,
      folders: [],
    })
    const reloaded = new WorkspaceFoldersStore(file)
    await reloaded.ensureLoaded()
    assert.deepEqual(reloaded.snapshot([workspace]), { workspaces: [saved] })
  })
})

test('loading a legacy record upgrades the primary folder to read-write in memory', async () => {
  await withRoot(async (root) => {
    const anchor = join(root, 'project')
    const one = join(root, 'one')
    await mkdir(anchor)
    await mkdir(one)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: [] }
    const file = join(root, 'state', 'workspace-folders.json')
    await mkdir(join(root, 'state'))
    await writeFile(file, JSON.stringify({
      version: 1,
      workspaces: [{
        workspaceId: 'ws-1',
        anchorPath: anchor,
        primaryPath: one,
        updatedAt: '2026-12-16T10:00:00.000Z',
        folders: [{ path: one, access: 'read-only' }],
      }],
    }))
    const store = new WorkspaceFoldersStore(file)
    await store.ensureLoaded()
    assert.deepEqual(store.snapshot([workspace]), {
      workspaces: [{
        workspaceId: 'ws-1',
        anchorPath: anchor,
        primaryPath: one,
        managed: true,
        folders: [{ path: one, name: 'one', access: 'read-write', primary: true }],
      }],
    })
  })
})

test('saving rejects invalid boundaries without replacing the last good record', async () => {
  await withRoot(async (root) => {
    const anchor = join(root, 'project')
    const one = join(root, 'one')
    const two = join(root, 'two')
    await mkdir(anchor)
    await mkdir(one)
    await mkdir(two)
    const alias = join(root, 'alias')
    await symlink(one, alias)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: [] }
    const registry = registryOf([workspace])
    const store = new WorkspaceFoldersStore(join(root, 'data', 'workspace-folders.json'))
    await store.ensureLoaded()
    const good = await store.save({
      workspaceId: 'ws-1',
      folders: [{ path: one, access: 'read-write' }, { path: two, access: 'read-only' }],
      primaryPath: one,
    }, registry)

    const rejects = async (body: unknown, code: string): Promise<void> => {
      await assert.rejects(
        store.save(body, registry),
        (error: unknown) => error instanceof WorkspaceFoldersError && error.code === code,
      )
    }
    await rejects(null, 'invalid-request')
    await rejects({
      workspaceId: 'ws-1',
      folders: [{ path: alias, access: 'read-write' }, { path: one, access: 'read-only' }],
      primaryPath: alias,
    }, 'duplicate-folder')
    await rejects({
      workspaceId: 'ws-1',
      folders: [{ path: one, access: 'read-write' }],
      primaryPath: two,
    }, 'invalid-primary')
    await rejects({
      workspaceId: 'ws-1',
      folders: [{ path: one, access: 'write-only' }],
      primaryPath: one,
    }, 'primary-not-writable')
    await rejects({
      workspaceId: 'missing',
      folders: [{ path: one, access: 'read-write' }],
      primaryPath: one,
    }, 'workspace-not-found')
    await rejects({
      workspaceId: 'ws-1',
      folders: [{ path: join(root, 'missing'), access: 'read-write' }],
      primaryPath: join(root, 'missing'),
    }, 'invalid-folder')
    await rejects({
      workspaceId: 'ws-1',
      folders: [{ path: 'relative/path', access: 'read-write' }],
      primaryPath: 'relative/path',
    }, 'invalid-folder')
    await rejects({
      workspaceId: 'ws-1',
      folders: [],
      primaryPath: one,
    }, 'invalid-primary')
    await rejects({
      workspaceId: 'ws-1',
      folders: Array.from({ length: WORKSPACE_FOLDER_LIMIT + 1 }, () => ({ path: one, access: 'read-only' })),
      primaryPath: one,
    }, 'too-many-folders')
    await rejects({
      workspaceId: 'ws-1',
      folders: [{ path: one, access: 'admin' }],
      primaryPath: one,
    }, 'invalid-folder')
    assert.deepEqual(store.snapshot([workspace]), { workspaces: [good] })
  })
})

test('corrupt storage fails with a stable code and can be retried after repair', async () => {
  await withRoot(async (root) => {
    const file = join(root, 'state', 'workspace-folders.json')
    await mkdir(join(root, 'state'))
    await writeFile(file, '{broken')
    const store = new WorkspaceFoldersStore(file)
    await assert.rejects(
      store.ensureLoaded(),
      (error: unknown) => error instanceof WorkspaceFoldersError && error.code === 'storage' && error.status === 500,
    )
    assert.equal(store.isLoaded, false)
    await writeFile(file, JSON.stringify({ version: 1, workspaces: [] }))
    await store.ensureLoaded()
    assert.equal(store.isLoaded, true)
    assert.deepEqual(store.snapshot([]), { workspaces: [] })
  })
})
