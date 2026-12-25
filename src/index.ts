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
import { applySessionKitHost, type SessionKitHostContext } from './host/session-kit.js'
import { applyGcHost, type GcHostContext } from './host/gc.js'
import type { Config as HostConfig } from './host/config.js'

export { Config } from './host/config.js'

export const name = 'DamPing'
// SessionKit's release hooks require DSH's live Agent/Session registries.
export const inject = ['agents', 'sessions']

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
  readonly agents?: unknown
}

export function apply(ctx: HostContext, config: HostConfig = {}): void {
  applySessionKitHost(ctx as unknown as SessionKitHostContext)
  applyGcHost(ctx as unknown as GcHostContext)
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
}
