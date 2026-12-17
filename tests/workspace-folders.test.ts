import assert from 'node:assert/strict'
import test from 'node:test'
import {
  accessAllowsRead,
  accessAllowsWrite,
  defaultWorkspaceFoldersView,
  folderNameOf,
  isWorkspaceFolderAccess,
  isWorkspaceFolderPolicyActive,
  makeWorkspaceFoldersView,
  parseWorkspaceFoldersSnapshot,
  WORKSPACE_FOLDER_LIMIT,
  WORKSPACE_FOLDER_PATH_MAX,
  WORKSPACE_FOLDERS_MAX_BODY_BYTES,
  workspaceFolderPathKey,
  type WorkspaceFoldersSnapshot,
} from '../src/core/workspace-folders'

test('the request body cap accommodates the largest accepted folder list', () => {
  assert.ok(WORKSPACE_FOLDERS_MAX_BODY_BYTES >= WORKSPACE_FOLDER_LIMIT * (WORKSPACE_FOLDER_PATH_MAX + 64) + 256)
})

test('workspace folder access helpers map read-only, write-only, and read-write explicitly', () => {
  assert.equal(isWorkspaceFolderAccess('read-only'), true)
  assert.equal(isWorkspaceFolderAccess('write-only'), true)
  assert.equal(isWorkspaceFolderAccess('read-write'), true)
  assert.equal(isWorkspaceFolderAccess('admin'), false)
  assert.equal(isWorkspaceFolderAccess(undefined), false)

  assert.equal(accessAllowsRead('read-only'), true)
  assert.equal(accessAllowsRead('write-only'), false)
  assert.equal(accessAllowsRead('read-write'), true)
  assert.equal(accessAllowsWrite('read-only'), false)
  assert.equal(accessAllowsWrite('write-only'), true)
  assert.equal(accessAllowsWrite('read-write'), true)
})

test('folder names and path keys handle POSIX, Windows, roots, and trailing separators', () => {
  assert.equal(folderNameOf('/Users/byte/project'), 'project')
  assert.equal(folderNameOf('/Users/byte/project/'), 'project')
  assert.equal(folderNameOf('C:\\work\\project\\'), 'project')
  assert.equal(folderNameOf('/'), '/')
  assert.equal(folderNameOf(''), '')
  assert.equal(workspaceFolderPathKey('/a/b///'), '/a/b')
  assert.equal(workspaceFolderPathKey('/'), '/')
  assert.equal(workspaceFolderPathKey('C:\\work\\project/'), 'C:/work/project')
  assert.equal(workspaceFolderPathKey('C:\\'), 'C:/')
})

test('a default workspace stays unmanaged until folders or permissions change', () => {
  const single = [{ path: '/work/a', access: 'read-write' as const }]
  assert.equal(isWorkspaceFolderPolicyActive(single, '/work/a', '/work/a'), false)
  assert.equal(isWorkspaceFolderPolicyActive(single, '/work/a', '/work/b'), true)
  assert.equal(isWorkspaceFolderPolicyActive([
    { path: '/work/a', access: 'read-write' },
    { path: '/work/b', access: 'read-only' },
  ], '/work/a', '/work/a'), true)
  assert.equal(isWorkspaceFolderPolicyActive([
    { path: '/work/a', access: 'read-write' },
    { path: '/work/b', access: 'write-only' },
  ], '/work/a', '/work/a'), true)
  assert.equal(isWorkspaceFolderPolicyActive([
    { path: '/work/a', access: 'read-write' },
    { path: '/work/b', access: 'read-write' },
  ], '/work/a', '/work/a'), true)
  assert.equal(isWorkspaceFolderPolicyActive([], '', '/work/a'), false)

  assert.deepEqual(defaultWorkspaceFoldersView('ws-1', '/work/a'), {
    workspaceId: 'ws-1',
    anchorPath: '/work/a',
    primaryPath: '/work/a',
    managed: false,
    folders: [{ path: '/work/a', name: 'a', access: 'read-write', primary: true }],
  })
})

test('workspace folder views mark one primary and derive managed state', () => {
  const view = makeWorkspaceFoldersView('ws-1', '/work/a', [
    { path: '/work/a', access: 'read-only' },
    { path: '/work/b', access: 'write-only' },
    { path: '/work/c', access: 'read-write' },
  ], '/work/c')
  assert.equal(view.managed, true)
  assert.equal(view.primaryPath, '/work/c')
  assert.deepEqual(view.folders.map(folder => [folder.name, folder.primary, folder.access]), [
    ['a', false, 'read-only'],
    ['b', false, 'write-only'],
    ['c', true, 'read-write'],
  ])
})

test('snapshot parsing accepts valid views and rejects mismatched primary or managed flags', () => {
  const view = makeWorkspaceFoldersView('ws-1', '/work/a', [
    { path: '/work/a', access: 'read-only' },
    { path: '/work/b', access: 'read-write' },
  ], '/work/b')
  const snapshot: WorkspaceFoldersSnapshot = { workspaces: [view] }
  assert.deepEqual(parseWorkspaceFoldersSnapshot(snapshot), snapshot)
  assert.equal(parseWorkspaceFoldersSnapshot(null), undefined)
  assert.equal(parseWorkspaceFoldersSnapshot({ workspaces: [{ ...view, managed: false }] }), undefined)
  assert.equal(parseWorkspaceFoldersSnapshot({
    workspaces: [{ ...view, primaryPath: '/work/a' }],
  }), undefined)
  assert.equal(parseWorkspaceFoldersSnapshot({
    workspaces: [{ ...view, folders: [{ ...view.folders[0], primary: true }, { ...view.folders[1], primary: true }] }],
  }), undefined)
  assert.equal(parseWorkspaceFoldersSnapshot({
    workspaces: [view, view],
  }), undefined)
  const allReadWrite = makeWorkspaceFoldersView('ws-1', '/work/a', [
    { path: '/work/a', access: 'read-write' },
    { path: '/work/b', access: 'read-write' },
  ], '/work/b')
  assert.equal(parseWorkspaceFoldersSnapshot({
    workspaces: [{
      ...allReadWrite,
      folders: allReadWrite.folders.map(folder => folder.primary ? { ...folder, access: 'read-only' } : folder),
    }],
  }), undefined)

  const empty = makeWorkspaceFoldersView('ws-1', '/work/a', [], '')
  assert.deepEqual(empty, {
    workspaceId: 'ws-1',
    anchorPath: '/work/a',
    primaryPath: '',
    managed: false,
    folders: [],
  })
  assert.deepEqual(parseWorkspaceFoldersSnapshot({ workspaces: [empty] }), { workspaces: [empty] })
  assert.equal(parseWorkspaceFoldersSnapshot({
    workspaces: [{ ...empty, primaryPath: '/work/a' }],
  }), undefined)
  assert.equal(parseWorkspaceFoldersSnapshot({
    workspaces: [{ ...empty, managed: true }],
  }), undefined)
})
