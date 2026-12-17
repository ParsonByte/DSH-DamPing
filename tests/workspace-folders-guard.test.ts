import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  WORKSPACE_FOLDER_DENIED_CODE,
  WORKSPACE_FOLDER_DENIED_NAME,
  activeWorkspaceFoldersForSession,
  applyPatchTargets,
  createWorkspaceFolderGuard,
  toolRequirement,
  workspaceFoldersPromptText,
  type FolderGuardSessionLike,
  type WorkspaceFolderGuardExecution,
} from '../src/host/workspace-folders-guard'
import {
  WorkspaceFoldersStore,
  type WorkspaceLike,
  type WorkspaceRegistryLike,
} from '../src/host/workspace-folders-store'

async function fixture(root: string, folders: Array<{ path: string; access: 'read-only' | 'write-only' | 'read-write' }>, primaryPath: string) {
  const anchor = join(root, 'anchor')
  await mkdir(anchor)
  const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: ['s1'] }
  const registry: WorkspaceRegistryLike = {
    list: () => [workspace],
    get: id => id === workspace.id ? workspace : undefined,
  }
  const store = new WorkspaceFoldersStore(join(root, 'state', 'workspace-folders.json'))
  await store.save({ workspaceId: 'ws-1', folders, primaryPath }, registry)
  return { anchor, workspace, registry, store }
}

function session(id = 's1', extra: Partial<FolderGuardSessionLike['header']> = {}, messages: Array<{ role: string }> = []): FolderGuardSessionLike {
  return {
    id,
    header: { cwd: '/anchor', ...extra },
    deriveMessages: () => messages,
  }
}

test('apply_patch target extraction covers add, update, delete, and move lines', () => {
  assert.deepEqual(applyPatchTargets([
    '*** Begin Patch',
    '*** Add File: one/new.txt',
    '+hello',
    '*** Update File: two/old.txt',
    '*** Move to: three/moved.txt',
    '@@',
    '-old',
    '+new',
    '*** Delete File: four/deleted.txt',
    '*** End Patch',
  ].join('\n')), ['one/new.txt', 'two/old.txt', 'three/moved.txt', 'four/deleted.txt'])
  assert.deepEqual(applyPatchTargets('not a patch'), [])
})

test('tool requirements classify file reads, writes, patches, and command execution', () => {
  assert.deepEqual(toolRequirement('read', { file_path: 'a.txt' }), { kind: 'read', paths: ['a.txt'] })
  assert.deepEqual(toolRequirement('read_image', { file_path: 'a.png' }), { kind: 'read', paths: ['a.png'] })
  assert.deepEqual(toolRequirement('glob', {}), { kind: 'read', paths: ['.'] })
  assert.deepEqual(toolRequirement('grep', { path: 'src' }), { kind: 'read', paths: ['src'] })
  assert.deepEqual(toolRequirement('write', { file_path: 'a.txt' }), { kind: 'write', paths: ['a.txt'] })
  assert.deepEqual(toolRequirement('edit', { file_path: 'a.txt' }), { kind: 'write', paths: ['a.txt'] })
  assert.deepEqual(toolRequirement('str_replace_editor', { command: 'view', path: 'a.txt' }), { kind: 'read', paths: ['a.txt'] })
  assert.deepEqual(toolRequirement('str_replace_editor', { command: 'str_replace', path: 'a.txt' }), { kind: 'write', paths: ['a.txt'] })
  assert.deepEqual(toolRequirement('apply_patch', { input: '*** Add File: x.txt\n+hi\n*** End Patch' }), { kind: 'write', paths: ['x.txt'] })
  assert.deepEqual(toolRequirement('bash', { command: 'pwd' }), { kind: 'execute', paths: [] })
  assert.deepEqual(toolRequirement('pwsh', { command: 'pwd' }), { kind: 'execute', paths: [] })
  assert.deepEqual(toolRequirement('enter_worktree', {}), { kind: 'execute', paths: [] })
  assert.equal(toolRequirement('web_search', { queries: ['x'] }), undefined)
  assert.equal(toolRequirement('read', {}), undefined)
})

test('read-only, write-only, and read-write permissions are enforced for file tools', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-guard-')))
  try {
    const ro = join(root, 'ro')
    const wo = join(root, 'wo')
    const rw = join(root, 'rw')
    const outside = join(root, 'outside')
    for (const dir of [ro, wo, rw, outside]) await mkdir(dir)
    await writeFile(join(ro, 'a.txt'), 'a')
    await writeFile(join(wo, 'b.txt'), 'b')
    await writeFile(join(rw, 'c.txt'), 'c')
    await writeFile(join(outside, 'e.txt'), 'e')
    await symlink(join(ro, 'a.txt'), join(rw, 'to-ro'))
    await symlink(join(outside, 'e.txt'), join(rw, 'to-outside'))
    const { registry, store, workspace } = await fixture(root, [
      { path: ro, access: 'read-only' },
      { path: wo, access: 'write-only' },
      { path: rw, access: 'read-write' },
    ], rw)
    const guard = createWorkspaceFolderGuard({
      store,
      registry,
      workingDirectory: { get: () => rw },
    })
    const exec = (name: string, args: unknown, who = session()): WorkspaceFolderGuardExecution => ({ name, arguments: args, agent: { session: who } })

    assert.equal(guard(exec('read', { file_path: join(ro, 'a.txt') })), undefined)
    assert.equal(guard(exec('read', { file_path: join(rw, 'c.txt') })), undefined)
    assert.equal(guard(exec('write', { file_path: join(rw, 'c.txt') })), undefined)
    assert.equal(guard(exec('edit', { file_path: join(rw, 'c.txt') })), undefined)
    assert.equal(guard(exec('write', { file_path: join(wo, 'b.txt') })), undefined)
    assert.equal(guard(exec('edit', { file_path: join(wo, 'b.txt') })), undefined)
    assert.equal(guard(exec('read', { file_path: join(wo, 'b.txt') }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('read_image', { file_path: join(wo, 'b.png') }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('glob', { path: wo }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('grep', { path: wo }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('glob', { path: ro })), undefined)
    assert.equal(guard(exec('grep', { path: rw })), undefined)

    const readonlyWrite = guard(exec('write', { file_path: join(ro, 'a.txt') }))
    assert.equal(readonlyWrite?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(readonlyWrite?.info.name, WORKSPACE_FOLDER_DENIED_NAME)
    assert.match(readonlyWrite?.reason ?? '', /read-only/iu)
    assert.match(readonlyWrite?.reason ?? '', /not permitted/iu)
    assert.equal(guard(exec('edit', { file_path: join(ro, 'a.txt') }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('apply_patch', { input: `*** Update File: ${join(ro, 'a.txt')}\n@@\n-a\n+b\n*** End Patch` }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)

    assert.equal(guard(exec('read', { file_path: join(outside, 'e.txt') }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('write', { file_path: join(outside, 'new.txt') }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('read', { file_path: join(rw, 'to-outside') }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('read', { file_path: join(rw, 'to-ro') })), undefined)
    assert.equal(guard(exec('write', { file_path: join(rw, 'to-ro') }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('read', { file_path: 'c.txt' })), undefined)
    assert.equal(guard(exec('read', { file_path: '../ro/a.txt' })), undefined)
    assert.equal(guard(exec('write', { file_path: join(rw, 'created.txt') })), undefined)

    assert.equal(guard(exec('bash', { command: 'ls' }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('pwsh', { command: 'dir' }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('terminal_open', {}))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('terminal_send', {}))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('run_code', {}))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('enter_worktree', {}))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('exit_worktree', {}))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('web_search', { queries: ['x'] })), undefined)

    const subagent = session('sub-1', { parentSession: 's1', cwd: join(rw, 'nested') })
    assert.equal(guard(exec('read', { file_path: join(ro, 'a.txt') }, subagent)), undefined)
    assert.equal(guard(exec('write', { file_path: join(ro, 'a.txt') }, subagent))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    const side = session('side-1', { origin: 'side' })
    assert.equal(guard(exec('read', { file_path: join(ro, 'a.txt') }, side)), undefined)

    const prompt = workspaceFoldersPromptText(activeWorkspaceFoldersForSession(session(), registry, store, { workingDirectory: { get: () => rw } })!)
    assert.match(prompt, /read-only/u)
    assert.match(prompt, /write-only/u)
    assert.match(prompt, /read-write/u)
    assert.match(prompt, /- "rw" \[read-write, primary\]/u)
    assert.match(prompt, /Command execution tools .* unavailable/u)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('workspaces without a saved policy keep normal tool access, while all-read-write multi-folder workspaces allow commands', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-guard-')))
  try {
    const anchor = join(root, 'anchor')
    const one = join(root, 'one')
    const two = join(root, 'two')
    const outside = join(root, 'outside')
    for (const dir of [anchor, one, two, outside]) await mkdir(dir)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: ['s1'] }
    const registry: WorkspaceRegistryLike = { list: () => [workspace], get: id => id === workspace.id ? workspace : undefined }
    const defaultStore = new WorkspaceFoldersStore(join(root, 'default-state', 'workspace-folders.json'))
    await defaultStore.ensureLoaded()
    const defaultGuard = createWorkspaceFolderGuard({ store: defaultStore, registry, workingDirectory: { get: () => anchor } })
    assert.equal(defaultGuard({ name: 'bash', arguments: { command: 'ls' }, agent: { session: session('s1', { cwd: anchor }) } }), undefined)
    assert.equal(defaultGuard({ name: 'write', arguments: { file_path: join(outside, 'x.txt') }, agent: { session: session('s1', { cwd: anchor }) } }), undefined)

    const store = new WorkspaceFoldersStore(join(root, 'state', 'workspace-folders.json'))
    await store.save({
      workspaceId: 'ws-1',
      folders: [{ path: one, access: 'read-write' }, { path: two, access: 'read-write' }],
      primaryPath: one,
    }, registry)
    const guard = createWorkspaceFolderGuard({ store, registry, workingDirectory: { get: () => one } })
    const who = session('s1', { cwd: one })
    assert.equal(guard({ name: 'bash', arguments: { command: 'ls' }, agent: { session: who } }), undefined)
    assert.equal(guard({ name: 'write', arguments: { file_path: join(two, 'ok.txt') }, agent: { session: who } }), undefined)
    assert.equal(guard({ name: 'write', arguments: { file_path: join(outside, 'no.txt') }, agent: { session: who } })?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    const contextText = workspaceFoldersPromptText({
      workspaceId: 'ws-1',
      anchorPath: anchor,
      primaryPath: one,
      folders: [{ path: one, access: 'read-write' }, { path: two, access: 'read-write' }],
    })
    assert.match(contextText, /All configured folders are read-write/u)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
