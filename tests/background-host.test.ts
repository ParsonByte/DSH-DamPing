import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, type BackgroundRoute, type BackgroundWebServer, type HostContext } from '../src/index'
import { BACKGROUND_META_ROUTE, BACKGROUND_ROUTE } from '../src/core/background'
import { OVERVIEW_ROUTE } from '../src/core/overview'
import { REQUESTS_ROUTE } from '../src/core/requests'
import { SESSIONS_ROUTE } from '../src/core/sessions'
import { CONTEXT_ROUTE } from '../src/core/context'
import type { OverviewCatalog, OverviewSource } from '../src/host/overview'

interface InjectedScope {
  effect(callback: () => void | (() => void)): void
  webServer: BackgroundWebServer
  sessionQuery?: OverviewSource
  llm?: OverviewCatalog
}

test('the Host plugin registers required background, overview, requests, sessions, and context routes and disposes them', () => {
  const injections: { dependencies: readonly string[]; callback: (scope: InjectedScope) => void }[] = []
  const ctx = {
    effect() {},
    inject(dependencies: readonly string[], callback: (scope: InjectedScope) => void) {
      injections.push({ dependencies, callback })
    },
  } as unknown as HostContext
  apply(ctx)

  const background = injections.find(injection => injection.dependencies.includes('webServer')
    && !injection.dependencies.includes('sessionQuery'))
  const overview = injections.find(injection => injection.dependencies.includes('sessionQuery'))
  assert.deepEqual(background?.dependencies, ['webServer'])
  assert.deepEqual(overview?.dependencies, ['webServer', 'sessionQuery', 'llm'])
  assert.ok(background !== undefined && overview !== undefined)

  const routes: BackgroundRoute[] = []
  const cleaned: string[] = []
  const disposers: (() => void)[] = []
  const webServer: BackgroundWebServer = {
    register(route) {
      routes.push(route)
      return () => { cleaned.push(route.path) }
    },
  }
  const effect: InjectedScope['effect'] = (callback) => {
    const dispose = callback()
    if (typeof dispose === 'function') disposers.push(dispose)
  }
  background.callback({ effect, webServer })
  overview.callback({
    effect,
    webServer,
    sessionQuery: {
      listSessions: async () => [],
      observeSession: async () => { throw new Error('not used') },
    },
    llm: {
      listProviders: () => [],
      listModels: async () => [],
    },
  })

  assert.deepEqual(
    routes.map(route => route.path).sort(),
    [BACKGROUND_ROUTE, BACKGROUND_META_ROUTE, OVERVIEW_ROUTE, REQUESTS_ROUTE, SESSIONS_ROUTE, CONTEXT_ROUTE].sort(),
  )
  for (const route of routes) {
    assert.equal(route.kind, 'exact')
    assert.equal(route.auth, 'required')
    assert.equal(typeof route.handler, 'function')
  }
  assert.equal(disposers.length, 6)
  for (const dispose of disposers) dispose()
  assert.deepEqual(
    cleaned.sort(),
    [BACKGROUND_ROUTE, BACKGROUND_META_ROUTE, OVERVIEW_ROUTE, REQUESTS_ROUTE, SESSIONS_ROUTE, CONTEXT_ROUTE].sort(),
  )
})
