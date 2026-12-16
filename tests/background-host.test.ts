import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, type BackgroundRoute, type BackgroundWebServer, type HostContext } from '../src/index'
import { BACKGROUND_META_ROUTE, BACKGROUND_ROUTE } from '../src/core/background'

test('the Host plugin registers required same-origin background routes and disposes them', () => {
  let injected: {
    dependencies: string[]
    callback: (scope: { effect(callback: () => void | (() => void)): void; webServer: BackgroundWebServer }) => void
  } | undefined
  const ctx: HostContext = {
    effect() {},
    inject(dependencies, callback) {
      injected = { dependencies, callback }
    },
  }
  apply(ctx)
  assert.deepEqual(injected?.dependencies, ['webServer'])
  assert.ok(injected !== undefined)

  const routes: BackgroundRoute[] = []
  const cleaned: string[] = []
  const disposers: (() => void)[] = []
  const webServer: BackgroundWebServer = {
    register(route) {
      routes.push(route)
      return () => { cleaned.push(route.path) }
    },
  }
  injected.callback({
    effect(callback) {
      const dispose = callback()
      if (typeof dispose === 'function') disposers.push(dispose)
    },
    webServer,
  })

  assert.deepEqual(routes.map(route => route.path).sort(), [BACKGROUND_ROUTE, BACKGROUND_META_ROUTE].sort())
  for (const route of routes) {
    assert.equal(route.kind, 'exact')
    assert.equal(route.auth, 'required')
    assert.equal(typeof route.handler, 'function')
  }
  assert.equal(disposers.length, 2)
  for (const dispose of disposers) dispose()
  assert.deepEqual(cleaned.sort(), [BACKGROUND_ROUTE, BACKGROUND_META_ROUTE].sort())
})
