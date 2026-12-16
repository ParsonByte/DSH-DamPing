import type { IncomingMessage, ServerResponse } from 'node:http'
import { BACKGROUND_META_ROUTE, BACKGROUND_ROUTE } from './core/background.js'
import { handleBackgroundMetaRequest, handleBackgroundRequest } from './host/background-http.js'
import { BackgroundStore, resolveBackgroundDataDir } from './host/background-store.js'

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
  inject(
    dependencies: string[],
    callback: (scope: HostScope & { webServer: BackgroundWebServer }) => void,
  ): void
}

export function apply(ctx: HostContext): void {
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
}
