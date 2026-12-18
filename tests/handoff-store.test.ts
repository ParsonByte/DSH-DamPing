import assert from 'node:assert/strict'
import test from 'node:test'
import { disposeRetention } from '../src/client/context-retention'
import { handoffStoreOf } from '../src/client/handoff-store'

test('handoff store rejects a concurrent submit and tracks the owning attempt', () => {
  const store = handoffStoreOf('store-concurrent-attempt')
  let cancels = 0
  const first = store.begin(() => { cancels += 1 })
  assert.ok(first !== null)
  const second = store.begin(() => { cancels += 10 })
  assert.equal(second, null)
  assert.equal(store.isCurrent(first), true)
  assert.equal(store.getSnapshot().status, 'pending')
  store.cancel()
  assert.equal(cancels, 1)
  assert.equal(store.isCurrent(first), false)
  assert.equal(store.getSnapshot().status, 'closed')
  const next = store.begin(() => {})
  assert.ok(next !== null)
  assert.equal(store.isCurrent(first), false)
  assert.equal(store.isCurrent(next), true)
  store.dispose()
})

test('an active handoff dialog is not evicted by the retention TTL', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  try {
    const store = handoffStoreOf('store-active-ttl')
    store.begin(() => {})
    t.mock.timers.tick(10 * 60_000 + 1)
    assert.equal(store.getSnapshot().status, 'pending')
    assert.equal(handoffStoreOf('store-active-ttl'), store)
    store.cancel()
    store.dispose()
  } finally {
    t.mock.timers.reset()
  }
})

test('handoff attempt ids follow the request fingerprint and survive store recreation', () => {
  const values = new Map<string, string>()
  const storage = {
    get length() { return values.size },
    clear: () => { values.clear() },
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => { values.delete(key) },
    setItem: (key: string, value: string) => { values.set(key, value) },
  } satisfies Storage
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: storage })
  const sessionId = 'store-persistent-attempt'
  const firstKey = JSON.stringify(['first request', 'en'])
  const secondKey = JSON.stringify(['second request', 'en'])
  try {
    disposeRetention()
    let store = handoffStoreOf(sessionId)
    assert.equal(store.ensureAttemptId(firstKey, () => 'attempt-one'), 'attempt-one')
    assert.equal(store.ensureAttemptId(firstKey, () => 'unused-again'), 'attempt-one')
    assert.equal(store.ensureAttemptId(secondKey, () => 'attempt-two'), 'attempt-two')
    store.dispose()
    disposeRetention()

    store = handoffStoreOf(sessionId)
    assert.equal(store.ensureAttemptId(secondKey, () => 'must-not-recreate'), 'attempt-two')
    store.open({ sessionId: 'new-session', title: 'Handoff', noteSaved: true, copiedNotes: 1 })
    assert.equal(values.size, 0)
    assert.equal(store.ensureAttemptId(secondKey, () => 'fresh-after-result'), 'fresh-after-result')
    store.dispose()
  } finally {
    if (original === undefined) {
      delete (globalThis as { sessionStorage?: Storage }).sessionStorage
    } else {
      Object.defineProperty(globalThis, 'sessionStorage', original)
    }
  }
})
