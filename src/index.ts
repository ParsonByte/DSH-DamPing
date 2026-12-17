import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context } from '@deepseek-ai/cordis'
import { applyContextHost } from './host/context-host.js'
import { BACKGROUND_META_ROUTE, BACKGROUND_ROUTE } from './core/background.js'
import { OVERVIEW_ROUTE } from './core/overview.js'
import { REQUESTS_ROUTE } from './core/requests.js'
import { SESSIONS_ROUTE } from './core/sessions.js'
import { CONTEXT_ROUTE } from './core/context.js'
import { handleBackgroundMetaRequest, handleBackgroundRequest } from './host/background-http.js'
import { BackgroundStore, resolveBackgroundDataDir } from './host/background-store.js'
import { handleOverviewRequest } from './host/overview-http.js'
import { OverviewService, type OverviewCatalog, type OverviewSource } from './host/overview.js'
import { handleRequestsRequest } from './host/requests-http.js'
import { handleSessionsRequest } from './host/sessions-http.js'
import { handleContextRequest } from './host/context-http.js'
import { handleWorkspaceFoldersRequest } from './host/workspace-folders-http.js'
import { applyWorkspaceFoldersPolicy, type WorkspaceFoldersPolicyScope } from './host/workspace-folders-policy.js'
import {
  WorkspaceFoldersStore,
  resolveWorkspaceFoldersDataFile,
  type WorkspaceRegistryLike,
} from './host/workspace-folders-store.js'
import { WORKSPACE_FOLDERS_ROUTE } from './core/workspace-folders.js'
import type { Config as HostConfig } from './host/config.js'

export { Config } from './host/config.js'

export const name = 'DamPing'

export interface BackgroundRoute {
  readonly kind: 'exact'
  readonly path: string
  readonly auth: 'required'
  readonly handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
}

export interface BackgroundWebServer {
  register(route: BackgroundRoute): () => void
}

interface HostScope {
  effect(callback: () => void | (() => void)): void
  logger?: { warn(error: Error): void }
}

export interface HostContext extends HostScope {
  inject<K extends keyof HostServices>(
    dependencies: readonly K[],
    callback: (scope: HostScope & Pick<HostServices, K>) => void,
  ): void
}

export interface HostServices {
  readonly webServer: BackgroundWebServer
  readonly sessionQuery: OverviewSource
  readonly llm: OverviewCatalog
  readonly sessionProjections?: unknown
  readonly workspaceRegistry?: WorkspaceRegistryLike
  readonly agents?: unknown
}

export function apply(ctx: HostContext, config: HostConfig = {}): void {
  ctx.inject(['sessionProjections'], (scope) => {
    applyContextHost(scope as unknown as Context, config)
  })
  const store = new BackgroundStore(resolveBackgroundDataDir())
  ctx.inject(['webServer'], (scope) => {
    const log = scope.logger === undefined
      ? undefined
      : (error: Error) => { scope.logger?.warn(error) }
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: BACKGROUND_ROUTE,
      auth: 'required',
      handler: (req, res) => handleBackgroundRequest(req, res, store, { log }),
    }))
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: BACKGROUND_META_ROUTE,
      auth: 'required',
      handler: (req, res) => handleBackgroundMetaRequest(req, res, store, { log }),
    }))
  })
  ctx.inject(['webServer', 'sessionQuery', 'llm'], (scope) => {
    const log = scope.logger === undefined
      ? undefined
      : (error: Error) => { scope.logger?.warn(error) }
    const overview = new OverviewService({
      listSessions: (signal) => scope.sessionQuery.listSessions(signal),
      observeSession: (sessionId, options) => scope.sessionQuery.observeSession(sessionId, options),
      catalog: scope.llm,
    })
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: OVERVIEW_ROUTE,
      auth: 'required',
      handler: (req, res) => handleOverviewRequest(req, res, overview, { log }),
    }))
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: REQUESTS_ROUTE,
      auth: 'required',
      handler: (req, res) => handleRequestsRequest(req, res, overview, { log }),
    }))
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: SESSIONS_ROUTE,
      auth: 'required',
      handler: (req, res) => handleSessionsRequest(req, res, overview, { log }),
    }))
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: CONTEXT_ROUTE,
      auth: 'required',
      handler: (req, res) => handleContextRequest(req, res, overview, { log }),
    }))
  })
  const workspaceFolders = new WorkspaceFoldersStore(resolveWorkspaceFoldersDataFile())
  void workspaceFolders.ensureLoaded().catch(() => {
    ctx.logger?.warn(new Error('dsh-damping: workspace folder storage could not be loaded'))
  })
  ctx.inject(['webServer', 'workspaceRegistry'], (scope) => {
    const log = scope.logger === undefined
      ? undefined
      : (error: Error) => { scope.logger?.warn(error) }
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: WORKSPACE_FOLDERS_ROUTE,
      auth: 'required',
      handler: (req, res) => handleWorkspaceFoldersRequest(req, res, {
        store: workspaceFolders,
        registry: scope.workspaceRegistry as WorkspaceRegistryLike,
        log,
      }),
    }))
  })
  ctx.inject(['workspaceRegistry', 'agents'], (scope) => {
    applyWorkspaceFoldersPolicy(scope as unknown as WorkspaceFoldersPolicyScope, workspaceFolders)
  })
}
