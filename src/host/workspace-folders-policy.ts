import { resolve as resolvePath } from 'node:path'
import { accessAllowsWrite } from '../core/workspace-folders.js'
import {
  activeWorkspaceFoldersForSession,
  createWorkspaceFolderGuard,
  workspaceFoldersPromptText,
  type FolderGuardSessionLike,
  type WorkspaceFolderGuardExecution,
} from './workspace-folders-guard.js'
import type {
  WorkspaceFoldersStore,
  WorkspaceRegistryLike,
} from './workspace-folders-store.js'

export interface PolicyAgentLike {
  readonly session?: FolderGuardSessionLike
}

interface AgentsFace {
  list(): readonly PolicyAgentLike[]
}

interface WorkingDirectoryFace {
  get(session: FolderGuardSessionLike): string
  set(agent: PolicyAgentLike, path: string, signal?: AbortSignal): Promise<string>
}

interface SandboxPolicyFace {
  registerWritableRoot(session: FolderGuardSessionLike, directory: string): () => void
}

interface SystemPromptFace {
  getContextOrder(name: string): number
  context(entry: {
    readonly name: string
    readonly order: number
    readonly required: boolean
    readonly interpolate: boolean
    readonly text: (context: { readonly session?: FolderGuardSessionLike }) => string
  }): () => void
}

interface PolicyLogger {
  warn(message: string): void
}

export interface WorkspaceFoldersPolicyScope {
  get?(name: string): unknown
  effect?(callback: () => void | (() => void), label?: string): void
  on?(
    name: string,
    listener: (...args: readonly unknown[]) => unknown,
    options?: { readonly global?: boolean },
  ): unknown
  inject?(
    dependencies: readonly string[],
    callback: (scope: WorkspaceFoldersPolicyScope) => void,
  ): void
  logger?: PolicyLogger
  [name: string]: unknown
}

type PreToolDecision =
  | { readonly kind: 'allow' }
  | { readonly kind: 'deny'; readonly reason: string; readonly info?: unknown }

interface AgentCreatedPayload {
  readonly agent?: PolicyAgentLike
  readonly source?: 'startup' | 'resume' | 'clear' | 'compact'
  readonly signal?: AbortSignal
}

interface AgentDisposedPayload {
  readonly agent?: PolicyAgentLike
}

interface GrantState {
  readonly signature: string
  readonly disposers: readonly (() => void)[]
}

function serviceOf<T>(scope: WorkspaceFoldersPolicyScope, name: string): T | undefined {
  const get = scope.get
  if (typeof get === 'function') {
    const value = get.call(scope, name)
    if (value !== undefined) return value as T
  }
  return scope[name] as T | undefined
}

function samePath(left: string, right: string): boolean {
  const normalize = (value: string): string => {
    const resolved = resolvePath(value)
    return process.platform === 'win32' ? resolved.toLowerCase() : resolved
  }
  return normalize(left) === normalize(right)
}

function isBlankSession(session: FolderGuardSessionLike): boolean {
  if (typeof session.deriveMessages !== 'function') return false
  const messages = session.deriveMessages()
  return !messages.some(message => message.role === 'user')
}

function ownEffect(scope: WorkspaceFoldersPolicyScope, callback: () => void | (() => void), label: string): void {
  if (typeof scope.effect === 'function') scope.effect(callback, label)
  else callback()
}

export function applyWorkspaceFoldersPolicy(
  scope: WorkspaceFoldersPolicyScope,
  store: WorkspaceFoldersStore,
): void {
  const registry = serviceOf<WorkspaceRegistryLike>(scope, 'workspaceRegistry')
  const agents = serviceOf<AgentsFace>(scope, 'agents')
  if (registry === undefined || agents === undefined) return
  const workingDirectoryOf = (): WorkingDirectoryFace | undefined =>
    serviceOf<WorkingDirectoryFace>(scope, 'workingDirectory')
  const sandboxPolicyOf = (): SandboxPolicyFace | undefined =>
    serviceOf<SandboxPolicyFace>(scope, 'sandboxPolicy')
  const logger = scope.logger
  const register = (
    name: string,
    listener: (...args: readonly unknown[]) => unknown,
    options?: { readonly global?: boolean },
  ): void => {
    if (typeof scope.on === 'function') scope.on(name, listener, options)
  }

  const guard = createWorkspaceFolderGuard({
    store,
    registry,
    workingDirectory: {
      get: (session) => {
        const workingDirectory = workingDirectoryOf()
        return workingDirectory === undefined ? undefined : workingDirectory.get(session)
      },
    },
  })

  register('tools/pre-execute', async (execution, next) => {
    try {
      await store.ensureLoaded()
    } catch {
      logger?.warn('dsh-damping: workspace folder policy storage could not be loaded; file tool checks are inactive')
      return (next as () => Promise<PreToolDecision>)()
    }
    const denial = guard(execution as unknown as WorkspaceFolderGuardExecution)
    if (denial !== undefined) {
      return { kind: 'deny', reason: denial.reason, info: denial.info } satisfies PreToolDecision
    }
    return (next as () => Promise<PreToolDecision>)()
  }, { global: true })

  const grants = new Map<PolicyAgentLike, GrantState>()
  const disposeGrants = (agent: PolicyAgentLike): void => {
    const state = grants.get(agent)
    if (state === undefined) return
    grants.delete(agent)
    for (const dispose of state.disposers) {
      try {
        dispose()
      } catch {
        logger?.warn('dsh-damping: a workspace folder writable-root grant could not be disposed')
      }
    }
  }
  const syncGrants = (agent: PolicyAgentLike): void => {
    const session = agent.session
    if (session === undefined) return
    const workingDirectory = workingDirectoryOf()
    const sandboxPolicy = sandboxPolicyOf()
    const active = store.isLoaded
      ? activeWorkspaceFoldersForSession(session, registry, store, {
        ...(workingDirectory === undefined ? {} : { workingDirectory: { get: current => workingDirectory.get(current) } }),
      })
      : undefined
    const desired = active === undefined || sandboxPolicy === undefined
      ? []
      : active.folders.filter(folder => accessAllowsWrite(folder.access)).map(folder => folder.path)
    const signature = `${active?.workspaceId ?? ''}:${desired.join('\0')}`
    if (grants.get(agent)?.signature === signature) return
    disposeGrants(agent)
    if (desired.length === 0) return
    const disposers: (() => void)[] = []
    for (const directory of desired) {
      try {
        const dispose = sandboxPolicy?.registerWritableRoot(session, directory)
        if (typeof dispose === 'function') disposers.push(dispose)
      } catch {
        logger?.warn('dsh-damping: a workspace folder writable-root grant could not be registered')
      }
    }
    if (disposers.length > 0) grants.set(agent, { signature, disposers })
  }
  const safeSyncGrants = (agent: PolicyAgentLike): void => {
    try {
      syncGrants(agent)
    } catch {
      logger?.warn('dsh-damping: workspace folder writable-root grants could not be refreshed')
    }
  }

  const prepareWorkingDirectory = async (
    agent: PolicyAgentLike,
    source: AgentCreatedPayload['source'],
    signal?: AbortSignal,
  ): Promise<void> => {
    const session = agent.session
    const workingDirectory = workingDirectoryOf()
    if (session === undefined || workingDirectory === undefined) return
    if (session.header?.origin === 'subagent' || session.header?.origin === 'side') return
    const active = activeWorkspaceFoldersForSession(session, registry, store, {
      workingDirectory: { get: current => workingDirectory.get(current) },
    })
    if (active === undefined) return
    const current = workingDirectory.get(session) || session.header?.cwd
    if (current !== undefined && current !== '' && samePath(current, active.primaryPath)) return
    if (source !== 'startup' && !(source === 'resume' && isBlankSession(session))) return
    try {
      await workingDirectory.set(agent, active.primaryPath, signal)
    } catch {
      logger?.warn('dsh-damping: the workspace primary folder could not be applied to a new session')
    }
  }

  register('agent/created', async (payload) => {
    const { agent, source, signal } = payload as unknown as AgentCreatedPayload
    if (agent === undefined) return undefined
    try {
      await store.ensureLoaded()
    } catch {
      logger?.warn('dsh-damping: workspace folder policy storage could not be loaded for a new session')
      return undefined
    }
    try {
      await prepareWorkingDirectory(agent, source, signal)
    } catch {
      logger?.warn('dsh-damping: the workspace primary folder could not be applied to a new session')
    }
    safeSyncGrants(agent)
    return undefined
  }, { global: true })

  register('agent/disposed', (payload) => {
    const { agent } = payload as unknown as AgentDisposedPayload
    if (agent !== undefined) disposeGrants(agent)
  }, { global: true })

  const unsubscribe = store.subscribe(() => {
    for (const agent of agents.list()) safeSyncGrants(agent)
  })

  const seedLoadedAgents = (): void => {
    if (!store.isLoaded) return
    for (const agent of agents.list()) safeSyncGrants(agent)
  }
  void store.ensureLoaded().then(seedLoadedAgents).catch(() => {
    logger?.warn('dsh-damping: workspace folder policy storage could not be loaded')
  })

  ownEffect(scope, () => () => {
    unsubscribe()
    for (const agent of [...grants.keys()]) disposeGrants(agent)
  }, 'dsh-damping: workspace folder policy')

  const registerPromptContext = (promptScope: WorkspaceFoldersPolicyScope): void => {
    const systemPrompt = serviceOf<SystemPromptFace>(promptScope, 'systemPrompt')
    if (systemPrompt === undefined || typeof systemPrompt.context !== 'function') return
    ownEffect(promptScope, () => systemPrompt.context({
      name: 'dsh-damping:workspace-folders',
      order: systemPrompt.getContextOrder('SANDBOX_POLICY') + 1,
      required: true,
      interpolate: false,
      text: ({ session }) => {
        if (session === undefined || !store.isLoaded) return ''
        const workingDirectory = serviceOf<WorkingDirectoryFace>(scope, 'workingDirectory')
        const active = activeWorkspaceFoldersForSession(session, registry, store, {
          workingDirectory: {
            get: current => workingDirectory === undefined ? undefined : workingDirectory.get(current),
          },
        })
        return active === undefined ? '' : workspaceFoldersPromptText(active)
      },
    }), 'dsh-damping: workspace folder prompt context')
  }
  if (typeof scope.inject === 'function') {
    scope.inject(['systemPrompt'], registerPromptContext)
  } else {
    registerPromptContext(scope)
  }
}
