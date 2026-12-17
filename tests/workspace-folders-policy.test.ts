import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { FolderGuardSessionLike } from '../src/host/workspace-folders-guard'
import {
  applyWorkspaceFoldersPolicy,
  type WorkspaceFoldersPolicyScope,
} from '../src/host/workspace-folders-policy'
import {
  WorkspaceFoldersStore,
  type WorkspaceLike,
  type WorkspaceRegistryLike,
} from '../src/host/workspace-folders-store'

interface TestAgent {
  readonly session: FolderGuardSessionLike
}

interface PromptContextEntry {
  readonly name: string
  readonly order: number
  readonly required: boolean
  readonly interpolate: boolean
  readonly text: (context: { readonly session?: FolderGuardSessionLike }) => string
}

function session(id: string, header: NonNullable<FolderGuardSessionLike['header']>, messages: Array<{ role: string }> = []): FolderGuardSessionLike {
  return { id, header, deriveMessages: () => messages }
}

async function setup(root: string) {
  const anchor = join(root, 'anchor')
  const anchor2 = join(root, 'default-anchor')
  const ro = join(root, 'ro')
  const wo = join(root, 'wo')
  const rw = join(root, 'rw')
  for (const dir of [anchor, anchor2, ro, wo, rw]) await mkdir(dir)
  const workspaces: WorkspaceLike[] = [
    { id: 'ws-1', path: anchor, title: 'Project', sessionIds: ['s1'] },
    { id: 'ws-2', path: anchor2, title: 'Default', sessionIds: ['s2'] },
  ]
  const registry: WorkspaceRegistryLike = {
    list: () => workspaces,
    get: id => workspaces.find(workspace => workspace.id === id),
  }
  const store = new WorkspaceFoldersStore(join(root, 'state', 'workspace-folders.json'))
  await store.save({
    workspaceId: 'ws-1',
    folders: [
      { path: ro, access: 'read-only' },
      { path: wo, access: 'write-only' },
      { path: rw, access: 'read-write' },
    ],
    primaryPath: rw,
  }, registry)
  return { anchor, anchor2, ro, wo, rw, workspaces, registry, store }
}

function makeScope(
  registry: WorkspaceRegistryLike,
  agentList: TestAgent[],
  overrides: Record<string, unknown> = {},
) {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  const cleanups: Array<() => void> = []
  const logs: string[] = []
  const setCalls: Array<{ sessionId: string; path: string }> = []
  const grantCalls: Array<{ sessionId: string; directory: string }> = []
  let ensureCalls = 0
  let disposedGrants = 0
  let guardDisposed = 0
  let toolGuard: ((execution: { name: string; arguments: unknown; agent?: TestAgent }) => unknown) | undefined
  let promptDisposed = 0
  let promptEntry: PromptContextEntry | undefined
  const cwd = new Map<string, string>()
  const services: Record<string, unknown> = {
    workspaceRegistry: registry,
    agents: { list: () => agentList },
    workingDirectory: {
      get: (current: FolderGuardSessionLike) => cwd.get(current.id) ?? current.header?.cwd ?? '',
      set: async (agent: TestAgent, path: string) => {
        setCalls.push({ sessionId: agent.session.id, path })
        cwd.set(agent.session.id, path)
        return path
      },
      ensure: async (agent: TestAgent) => {
        ensureCalls += 1
        return cwd.get(agent.session.id) ?? agent.session.header?.cwd ?? ''
      },
    },
    tools: {
      guard: (guard: (execution: { name: string; arguments: unknown; agent?: TestAgent }) => unknown) => {
        toolGuard = guard
        return () => {
          toolGuard = undefined
          guardDisposed += 1
        }
      },
    },
    sandboxPolicy: {
      registerWritableRoot: (current: FolderGuardSessionLike, directory: string) => {
        grantCalls.push({ sessionId: current.id, directory })
        return () => { disposedGrants += 1 }
      },
    },
    systemPrompt: {
      getContextOrder: (name: string) => name === 'SANDBOX_POLICY' ? 110 : 0,
      context: (entry: PromptContextEntry) => {
        promptEntry = entry
        return () => { promptDisposed += 1 }
      },
    },
    ...overrides,
  }
  const scope: WorkspaceFoldersPolicyScope = {
    get: name => services[name],
    effect: (callback) => {
      const dispose = callback()
      if (typeof dispose === 'function') cleanups.push(dispose)
    },
    on: (name, listener) => {
      handlers.set(name, listener as (...args: unknown[]) => unknown)
      return () => {}
    },
    logger: { warn: message => { logs.push(message) } },
  }
  return {
    scope,
    handlers,
    cleanups,
    logs,
    setCalls,
    grantCalls,
    ensureCalls: () => ensureCalls,
    toolGuard: () => toolGuard,
    guardDisposed: () => guardDisposed,
    disposedGrants: () => disposedGrants,
    promptDisposed: () => promptDisposed,
    promptEntry: () => promptEntry,
  }
}

test('new workspace sessions adopt the primary folder, receive writable roots, guard file tools, and describe permissions', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-policy-')))
  try {
    const { ro, rw, registry, store } = await setup(root)
    const agent: TestAgent = { session: session('s1', { cwd: join(root, 'anchor') }) }
    const fake = makeScope(registry, [agent])
    applyWorkspaceFoldersPolicy(fake.scope, store)
    await store.ensureLoaded()
    await Promise.resolve()
    await fake.handlers.get('agent/created')?.({ agent, source: 'startup' })
    assert.deepEqual(fake.setCalls, [{ sessionId: 's1', path: rw }])
    assert.deepEqual(fake.grantCalls.map(call => [call.sessionId, call.directory]), [
      ['s1', join(root, 'wo')],
      ['s1', rw],
    ])
    assert.deepEqual(fake.logs, [])

    const preExecute = fake.handlers.get('tools/pre-execute') as (
      execution: { name: string; arguments: unknown; agent: TestAgent },
      next: () => Promise<{ kind: string }>,
    ) => Promise<{ kind: string; reason?: string; info?: { code?: string } }>
    let nextCalls = 0
    const next = async () => {
      nextCalls += 1
      return { kind: 'allow' }
    }
    const denied = await preExecute({ name: 'write', arguments: { file_path: join(ro, 'x.txt') }, agent }, next)
    assert.equal(denied.kind, 'deny')
    assert.equal(denied.info?.code, 'DAMPING_WORKSPACE_FOLDER_DENIED')
    assert.equal(nextCalls, 0)
    const allowed = await preExecute({ name: 'read', arguments: { file_path: join(ro, 'x.txt') }, agent }, next)
    assert.deepEqual(allowed, { kind: 'allow' })
    assert.equal(nextCalls, 1)
    const unknown = await preExecute({ name: 'web_search', arguments: {}, agent }, next)
    assert.deepEqual(unknown, { kind: 'allow' })
    assert.equal(nextCalls, 2)

    const entry = fake.promptEntry()
    assert.ok(entry)
    assert.equal(entry.name, 'dsh-damping:workspace-folders')
    assert.equal(entry.order, 111)
    assert.equal(entry.required, true)
    assert.equal(entry.interpolate, false)
    const text = entry.text({ session: session('s1', { cwd: join(root, 'anchor') }) })
    assert.match(text, /read-only/u)
    assert.match(text, /write-only/u)
    assert.match(text, /- "rw" \[read-write, primary\]/u)
    assert.match(text, /Command execution tools .* unavailable/u)
    const defaultText = entry.text({ session: session('s2', { cwd: join(root, 'default-anchor') }) })
    assert.equal(defaultText, '')
    assert.equal(entry.text({}), '')

    for (const dispose of fake.cleanups) dispose()
    assert.equal(fake.disposedGrants(), 2)
    assert.equal(fake.promptDisposed(), 1)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('only new or blank main sessions move to the primary folder, and policy changes refresh writable roots', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-policy-')))
  try {
    const { anchor, ro, wo, rw, registry, store } = await setup(root)
    const existing: TestAgent = { session: session('s-old', { cwd: anchor }, [{ role: 'user' }]) }
    const blank: TestAgent = { session: session('s-blank', { cwd: anchor }, []) }
    const subagent: TestAgent = { session: session('sub-1', { cwd: anchor, origin: 'subagent' }) }
    const agentList: TestAgent[] = [existing]
    const fake = makeScope(registry, agentList)
    applyWorkspaceFoldersPolicy(fake.scope, store)
    await store.ensureLoaded()
    await Promise.resolve()

    await fake.handlers.get('agent/created')?.({ agent: existing, source: 'resume' })
    assert.deepEqual(fake.setCalls, [])
    agentList.push(blank, subagent)
    await fake.handlers.get('agent/created')?.({ agent: blank, source: 'resume' })
    await fake.handlers.get('agent/created')?.({ agent: subagent, source: 'startup' })
    assert.deepEqual(fake.setCalls, [{ sessionId: 's-blank', path: rw }])

    const beforeGrants = fake.grantCalls.length
    assert.equal(beforeGrants, 6)
    assert.ok(fake.grantCalls.some(call => call.sessionId === 's-old' && call.directory === wo))
    assert.ok(fake.grantCalls.some(call => call.sessionId === 'sub-1' && call.directory === rw))

    await store.save({
      workspaceId: 'ws-1',
      folders: [
        { path: ro, access: 'read-only' },
        { path: wo, access: 'read-only' },
        { path: rw, access: 'read-write' },
      ],
      primaryPath: rw,
    }, registry)
    await Promise.resolve()
    assert.equal(fake.grantCalls.length, beforeGrants + 3)
    assert.ok(fake.grantCalls.slice(beforeGrants).every(call => call.directory === rw))
    assert.equal(fake.disposedGrants(), 6)

    const exec = { name: 'bash', arguments: { command: 'ls' }, agent: existing }
    const preExecute = fake.handlers.get('tools/pre-execute') as (
      execution: typeof exec,
      next: () => Promise<{ kind: string }>,
    ) => Promise<{ kind: string }>
    assert.equal((await preExecute(exec, async () => ({ kind: 'allow' }))).kind, 'deny')
    for (const dispose of fake.cleanups) dispose()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('policy initialization tolerates missing optional services', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-policy-')))
  try {
    const { registry, store } = await setup(root)
    const scope: WorkspaceFoldersPolicyScope = {
      get: name => name === 'workspaceRegistry' ? registry : undefined,
    }
    assert.doesNotThrow(() => { applyWorkspaceFoldersPolicy(scope, store) })
    await store.ensureLoaded()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('guarded tools are denied, and the failure is logged once, when workspace folder storage is unreadable', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-policy-')))
  try {
    const anchor = join(root, 'anchor')
    const allowed = join(root, 'allowed')
    await mkdir(anchor)
    await mkdir(allowed)
    await mkdir(join(root, 'state'))
    const file = join(root, 'state', 'workspace-folders.json')
    await writeFile(file, '{broken')
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: ['s1'] }
    const registry: WorkspaceRegistryLike = {
      list: () => [workspace],
      get: id => id === workspace.id ? workspace : undefined,
    }
    const store = new WorkspaceFoldersStore(file)
    const agent: TestAgent = { session: session('s1', { cwd: allowed }) }
    const fake = makeScope(registry, [agent])
    applyWorkspaceFoldersPolicy(fake.scope, store)
    await store.ensureLoaded().catch(() => {})
    const preExecute = fake.handlers.get('tools/pre-execute') as (
      execution: { name: string; arguments: unknown; agent: TestAgent },
      next: () => Promise<{ kind: string }>,
    ) => Promise<{ kind: string; info?: { code?: string } }>
    const decision = await preExecute(
      { name: 'write', arguments: { file_path: join(allowed, 'x.txt') }, agent },
      async () => ({ kind: 'allow' }),
    )
    assert.equal(decision.kind, 'deny')
    assert.equal(decision.info?.code, 'DAMPING_WORKSPACE_FOLDER_DENIED')
    let nextCalls = 0
    const unguarded = await preExecute(
      { name: 'web_search', arguments: { queries: ['x'] }, agent },
      async () => {
        nextCalls += 1
        return { kind: 'allow' }
      },
    )
    assert.equal(unguarded.kind, 'allow')
    assert.equal(nextCalls, 1)
    const logged = fake.logs.length
    await preExecute(
      { name: 'write', arguments: { file_path: join(allowed, 'x.txt') }, agent },
      async () => ({ kind: 'allow' }),
    )
    assert.equal(fake.logs.length, logged)
    const guard = fake.toolGuard()
    assert.ok(guard)
    const guarded = guard({ name: 'write', arguments: { file_path: join(allowed, 'x.txt') }, agent }) as
      | { info?: { code?: string } }
      | undefined
    assert.equal(guarded?.info?.code, 'DAMPING_WORKSPACE_FOLDER_DENIED')
    for (const dispose of fake.cleanups) dispose()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('the monotonic tool guard mirrors the folder decision and pre-execute ensures the working directory first', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-policy-')))
  try {
    const { ro, rw, registry, store } = await setup(root)
    const agent: TestAgent = { session: session('s1', { cwd: join(root, 'anchor') }) }
    const fake = makeScope(registry, [agent])
    applyWorkspaceFoldersPolicy(fake.scope, store)
    await store.ensureLoaded()
    await Promise.resolve()
    const guard = fake.toolGuard()
    assert.ok(guard)
    const guarded = guard({ name: 'write', arguments: { file_path: join(ro, 'x.txt') }, agent }) as
      | { info?: { code?: string } }
      | undefined
    assert.equal(guarded?.info?.code, 'DAMPING_WORKSPACE_FOLDER_DENIED')
    assert.equal(guard({ name: 'web_search', arguments: {}, agent }), undefined)
    const preExecute = fake.handlers.get('tools/pre-execute') as (
      execution: { name: string; arguments: unknown; agent: TestAgent },
      next: () => Promise<{ kind: string }>,
    ) => Promise<{ kind: string }>
    const before = fake.ensureCalls()
    assert.equal((await preExecute(
      { name: 'read', arguments: { file_path: join(ro, 'x.txt') }, agent },
      async () => ({ kind: 'allow' }),
    )).kind, 'allow')
    assert.equal(fake.ensureCalls(), before + 1)
    await preExecute(
      { name: 'web_search', arguments: {}, agent },
      async () => ({ kind: 'allow' }),
    )
    assert.equal(fake.ensureCalls(), before + 1)
    for (const dispose of fake.cleanups) dispose()
    assert.equal(fake.guardDisposed(), 1)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('relative paths use the working directory restored by ensure when the old directory disappeared', async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'damping-workspace-folders-policy-')))
  try {
    const anchor = join(root, 'anchor')
    const rw = join(root, 'rw')
    const other = join(root, 'other')
    await mkdir(anchor)
    await mkdir(rw)
    await mkdir(other)
    const workspace: WorkspaceLike = { id: 'ws-1', path: anchor, title: 'Project', sessionIds: ['s1'] }
    const registry: WorkspaceRegistryLike = {
      list: () => [workspace],
      get: id => id === workspace.id ? workspace : undefined,
    }
    const store = new WorkspaceFoldersStore(join(root, 'state', 'workspace-folders.json'))
    await store.save({
      workspaceId: 'ws-1',
      folders: [
        { path: rw, access: 'read-write' },
        { path: other, access: 'read-only' },
      ],
      primaryPath: rw,
    }, registry)
    await rm(rw, { recursive: true })
    const agent: TestAgent = { session: session('s1', { cwd: anchor }) }
    let current = rw
    const fake = makeScope(registry, [agent], {
      workingDirectory: {
        get: () => current,
        set: async () => current,
        ensure: async () => {
          current = anchor
          return current
        },
      },
    })
    applyWorkspaceFoldersPolicy(fake.scope, store)
    await store.ensureLoaded()
    await Promise.resolve()
    const preExecute = fake.handlers.get('tools/pre-execute') as (
      execution: { name: string; arguments: unknown; agent: TestAgent },
      next: () => Promise<{ kind: string }>,
    ) => Promise<{ kind: string; info?: { code?: string } }>
    const decision = await preExecute(
      { name: 'write', arguments: { file_path: 'x.txt' }, agent },
      async () => ({ kind: 'allow' }),
    )
    assert.equal(decision.kind, 'deny')
    assert.equal(decision.info?.code, 'DAMPING_WORKSPACE_FOLDER_DENIED')
    for (const dispose of fake.cleanups) dispose()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
