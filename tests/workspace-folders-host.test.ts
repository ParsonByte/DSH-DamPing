import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, type BackgroundRoute, type BackgroundWebServer, type HostContext } from '../src/index'
import { WORKSPACE_FOLDERS_ROUTE } from '../src/core/workspace-folders'
import type { WorkspaceRegistryLike } from '../src/host/workspace-folders-store'

interface InjectedScope {
  effect(callback: () => void | (() => void)): void
  webServer: BackgroundWebServer
  workspaceRegistry?: WorkspaceRegistryLike
}

test('the Host plugin registers the authenticated workspace-folder route and its agent policy injection', () => {
  const injections: { dependencies: readonly string[]; callback: (scope: InjectedScope) => void }[] = []
  const ctx = {
    effect() {},
    inject(dependencies: readonly string[], callback: (scope: InjectedScope) => void) {
      injections.push({ dependencies, callback })
    },
  } as unknown as HostContext
  apply(ctx)

  const workspaceRoute = injections.find(injection => injection.dependencies.includes('webServer')
    && injection.dependencies.includes('workspaceRegistry'))
  const workspacePolicy = injections.find(injection => injection.dependencies.includes('workspaceRegistry')
    && injection.dependencies.includes('agents'))
  assert.deepEqual(workspaceRoute?.dependencies, ['webServer', 'workspaceRegistry'])
  assert.deepEqual(workspacePolicy?.dependencies, ['workspaceRegistry', 'agents'])
  assert.ok(workspaceRoute !== undefined && workspacePolicy !== undefined)

  const routes: BackgroundRoute[] = []
  const cleaned: string[] = []
  const disposers: (() => void)[] = []
  const effect: InjectedScope['effect'] = (callback) => {
    const dispose = callback()
    if (typeof dispose === 'function') disposers.push(dispose)
  }
  workspaceRoute.callback({
    effect,
    webServer: {
      register(route) {
        routes.push(route)
        return () => { cleaned.push(route.path) }
      },
    },
    workspaceRegistry: { list: () => [], get: () => undefined },
  })
  assert.equal(routes.length, 1)
  assert.equal(routes[0]?.kind, 'exact')
  assert.equal(routes[0]?.path, WORKSPACE_FOLDERS_ROUTE)
  assert.equal(routes[0]?.auth, 'required')
  assert.equal(typeof routes[0]?.handler, 'function')
  assert.equal(disposers.length, 1)
  for (const dispose of disposers) dispose()
  assert.deepEqual(cleaned, [WORKSPACE_FOLDERS_ROUTE])
})
