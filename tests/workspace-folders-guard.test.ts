import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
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
  assert.deepEqual(applyPatchTargets([
    '*** Begin Patch',
    ' *** Add File: indented/add.txt',
    '+hi',
    '*** End Patch',
  ].join('\n')), ['indented/add.txt'])
  assert.deepEqual(applyPatchTargets([
    '*** Begin Patch',
    '\t*** Update File: indented/update.txt',
    '*** Move to: indented/moved.txt',
    '*** End Patch',
  ].join('\n')), ['indented/update.txt', 'indented/moved.txt'])
  assert.deepEqual(applyPatchTargets([
    '*** Begin Patch',
    '\u00a0*** Delete File: indented/delete.txt',
    '*** End Patch',
  ].join('\n')), ['indented/delete.txt'])
  assert.deepEqual(applyPatchTargets([
    '*** Begin Patch',
    '*** Update File: context-only.txt',
    '@@',
    ' *** Update File: not/a/header.txt',
    '+new',
    '*** End Patch',
  ].join('\n')), ['context-only.txt'])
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
  assert.deepEqual(toolRequirement('document_render', { input: 'deck.pptx' }), { kind: 'read', paths: ['deck.pptx'] })
  assert.deepEqual(toolRequirement('document_convert', { input: 'doc.docx', format: 'pdf' }), { kind: 'read', paths: ['doc.docx'] })
  assert.deepEqual(toolRequirement('document_recalculate', { input: 'sheet.xlsx', format: 'xlsx' }), { kind: 'read', paths: ['sheet.xlsx'] })
  assert.deepEqual(toolRequirement('present', { files: [{ path: 'a.txt' }, { path: 'b.txt' }] }), { kind: 'read', paths: ['a.txt', 'b.txt'] })
  assert.equal(toolRequirement('present', { files: [] }), undefined)
  assert.equal(toolRequirement('present', { files: [{ description: 'missing path' }] }), undefined)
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
    assert.equal(guard(exec('document_render', { input: join(outside, 'report.docx') }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('document_convert', { input: join(wo, 'report.docx'), format: 'pdf' }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('document_render', { input: join(ro, 'report.pdf') })), undefined)
    assert.equal(guard(exec('present', { files: [{ path: join(outside, 'report.docx') }] }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('present', { files: [{ path: join(ro, 'report.pdf') }] })), undefined)
    assert.equal(guard({ ...exec('read', { file_path: join(ro, 'a.txt') }), host: { id: 'remote-host' } })?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard({ ...exec('bash', { command: 'pwd' }), host: { id: 'remote-host' } })?.info.code, WORKSPACE_FOLDER_DENIED_CODE)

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

test('home-prefixed paths are expanded before canonical folder checks', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-guard-')))
  try {
    const allowed = join(root, 'allowed')
    const other = join(root, 'other')
    const home = join(root, 'home')
    for (const dir of [allowed, other, home]) await mkdir(dir)
    await writeFile(join(home, 'secret.txt'), 'secret')
    const { registry, store } = await fixture(root, [
      { path: allowed, access: 'read-write' },
      { path: other, access: 'read-only' },
    ], allowed)
    const guard = createWorkspaceFolderGuard({
      store,
      registry,
      workingDirectory: { get: () => allowed },
      homeDirectory: home,
    })
    const exec = (name: string, args: unknown): WorkspaceFolderGuardExecution => ({
      name,
      arguments: args,
      agent: { session: session() },
    })
    assert.equal(guard(exec('read', { file_path: '~/secret.txt' }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('write', { file_path: '~/new.txt' }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    assert.equal(guard(exec('apply_patch', { input: '*** Begin Patch\n*** Add File: ~/new.txt\n+hi\n*** End Patch' }))?.info.code, WORKSPACE_FOLDER_DENIED_CODE)
    const insideGuard = createWorkspaceFolderGuard({
      store,
      registry,
      workingDirectory: { get: () => allowed },
      homeDirectory: allowed,
    })
    assert.equal(insideGuard(exec('read', { file_path: '~/inside.txt' })), undefined)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('case-only path variants resolve to the stored folder on case-insensitive volumes', async (t) => {
  if (process.platform !== 'darwin') {
    t.skip('macOS case-insensitive path resolution')
    return
  }
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-guard-')))
  try {
    const allowed = join(root, 'AllowedDir')
    const other = join(root, 'other')
    await mkdir(allowed)
    await mkdir(other)
    const lower = join(dirname(allowed), basename(allowed).toLowerCase())
    try {
      await stat(lower)
    } catch {
      t.skip('case-sensitive volume')
      return
    }
    const { registry, store } = await fixture(root, [
      { path: allowed, access: 'read-write' },
      { path: other, access: 'read-only' },
    ], allowed)
    const guard = createWorkspaceFolderGuard({
      store,
      registry,
      workingDirectory: { get: () => allowed },
    })
    const result = guard({
      name: 'read',
      arguments: { file_path: join(lower, 'file.txt') },
      agent: { session: session() },
    })
    assert.equal(result, undefined)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('an exact workspace path wins over another workspace primary and containing folder', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-guard-')))
  try {
    const outer = join(root, 'outer')
    const nested = join(outer, 'nested')
    const orphan = join(outer, 'orphan')
    const other = join(root, 'other')
    await mkdir(nested, { recursive: true })
    await mkdir(orphan)
    await mkdir(other)
    const workspaces: WorkspaceLike[] = [
      { id: 'ws-outer', path: outer, title: 'Outer', sessionIds: [] },
      { id: 'ws-inner', path: nested, title: 'Inner', sessionIds: [] },
      { id: 'ws-plain', path: orphan, title: 'Plain', sessionIds: [] },
    ]
    const registry: WorkspaceRegistryLike = {
      list: () => workspaces,
      get: id => workspaces.find(workspace => workspace.id === id),
    }
    const store = new WorkspaceFoldersStore(join(root, 'state', 'workspace-folders.json'))
    await store.save({
      workspaceId: 'ws-outer',
      folders: [
        { path: outer, access: 'read-write' },
        { path: nested, access: 'read-write' },
      ],
      primaryPath: nested,
    }, registry)
    await store.save({
      workspaceId: 'ws-inner',
      folders: [
        { path: nested, access: 'read-write' },
        { path: other, access: 'read-write' },
      ],
      primaryPath: other,
    }, registry)
    const inner = activeWorkspaceFoldersForSession(session('inner-new', { cwd: nested }), registry, store)
    assert.equal(inner?.workspaceId, 'ws-inner')
    assert.equal(inner?.primaryPath, other)
    assert.equal(activeWorkspaceFoldersForSession(session('plain-new', { cwd: orphan }), registry, store), undefined)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
