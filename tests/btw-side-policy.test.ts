import assert from 'node:assert/strict'
import { test } from 'node:test'
import { watchBtwSidePolicy } from '../src/host/btw-side-policy'

function makeAgent(origin?: string) {
  const restrictCalls: Array<{ allow?: readonly string[]; deny?: readonly string[] }> = []
  let disposed = 0
  const agent = {
    session: { header: origin === undefined ? {} : { origin } },
    ctx: {
      tools: {
        restrict: (filter: { allow?: readonly string[]; deny?: readonly string[] }) => {
          restrictCalls.push(filter)
          return () => { disposed += 1 }
        },
      },
    },
  }
  return { agent, restrictCalls, disposed: () => disposed }
}

test('side conversations are restricted to no inherited tools and blocked by the tool guard', () => {
  const side = makeAgent('side')
  const main = makeAgent()
  const listeners = new Map<string, (payload: unknown) => unknown>()
  const effects: Array<() => void> = []
  let guard: ((execution: { agent?: unknown }) => unknown) | undefined
  let unguarded = 0
  const scope = {
    get: (name: string) => name === 'agents'
      ? { list: () => [side.agent, main.agent] }
      : name === 'tools'
        ? { guard: (next: (execution: { agent?: unknown }) => unknown) => { guard = next; return () => { unguarded += 1 } } }
        : undefined,
    effect: (callback: () => unknown) => {
      const dispose = callback()
      if (typeof dispose === 'function') effects.push(dispose as () => void)
    },
    on: (name: string, listener: (payload: unknown) => unknown) => {
      listeners.set(name, listener)
      return () => {}
    },
  }
  const injections: Array<{ deps: readonly string[]; callback: (scope: unknown) => void }> = []
  watchBtwSidePolicy({
    inject: (deps: string[], callback: (scope: unknown) => void) => { injections.push({ deps, callback }) },
  } as never)
  const injected = injections.find(entry => entry.deps.includes('tools'))?.callback
  assert.ok(injected)
  injected(scope)

  assert.deepEqual(side.restrictCalls, [{ allow: [] }])
  assert.equal(main.restrictCalls.length, 0)
  assert.ok(guard !== undefined)
  const sideDenial = guard?.({ agent: side.agent }) as { reason?: string; info?: { code?: string } } | undefined
  assert.match(sideDenial?.reason ?? '', /read-only/i)
  assert.equal(sideDenial?.info?.code, 'DAMPING_BTW_READ_ONLY')
  assert.equal(guard?.({ agent: main.agent }), undefined)

  const child = makeAgent('side')
  listeners.get('agent/created')?.({ agent: child.agent })
  assert.deepEqual(child.restrictCalls, [{ allow: [] }])
  listeners.get('agent/created')?.({ agent: child.agent })
  assert.equal(child.restrictCalls.length, 1, 'repeated creation events do not stack masks')
  listeners.get('agent/disposed')?.({ agent: child.agent })
  assert.equal(child.disposed(), 1)
  assert.equal(guard?.({ agent: child.agent }) !== undefined, true, 'the guard still blocks stale calls after disposal')

  for (const dispose of effects) dispose()
  assert.equal(side.disposed(), 1)
  assert.equal(unguarded, 1)
})

test('the side-conversation read-only prompt section is scoped to origin side sessions', () => {
  let section: { name: string; order: number; interpolate: boolean; text: (context: { session?: { header?: { origin?: string } } }) => string } | undefined
  const injections: Array<{ deps: readonly string[]; callback: (scope: unknown) => void }> = []
  watchBtwSidePolicy({
    inject: (deps: string[], callback: (scope: unknown) => void) => { injections.push({ deps, callback }) },
  } as never)
  const injected = injections.find(entry => entry.deps.includes('systemPrompt'))?.callback
  assert.ok(injected)
  injected({
    get: (name: string) => name === 'systemPrompt'
      ? {
          getSectionOrder: (orderName: string) => orderName === 'DEPLOYMENT_PERSONA_SUFFIX' ? 100 : 0,
          section: (entry: typeof section) => { section = entry; return () => {} },
        }
      : undefined,
  })
  assert.ok(section)
  assert.equal(section.name, 'dsh-damping:btw-side-policy')
  assert.equal(section.order, 40)
  assert.equal(section.interpolate, false)
  assert.match(section.text({ session: { header: { origin: 'side' } } }), /read-only side conversation/i)
  assert.equal(section.text({ session: { header: {} } }), '')
  assert.equal(section.text({}), '')
})
