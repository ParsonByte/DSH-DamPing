
import assert from 'node:assert/strict'
import test from 'node:test'
import { recapStoreOf } from '../src/client/recap-store'

async function settle(): Promise<void> {
  for (let index = 0; index < 8; index += 1) await Promise.resolve()
}

async function withFetch<T>(
  response: unknown,
  run: (body: () => unknown) => Promise<T>,
): Promise<T> {
  const originalFetch = globalThis.fetch
  let seen: unknown
  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    seen = JSON.parse(String(init?.body))
    return { ok: true, status: 200, json: async () => response } as Response
  }) as typeof fetch
  try {
    return await run(() => seen)
  } finally {
    globalThis.fetch = originalFetch
  }
}

test('recap store requests the selected scope and exposes ready output', async () => {
  const store = recapStoreOf('store-session-ready')
  await withFetch({ ok: true, text: '  Recap text  ', truncated: true }, async (body) => {
    store.open(10, 'zh')
    assert.equal(store.getSnapshot().status, 'loading')
    await settle()
    assert.equal(store.getSnapshot().status, 'ready')
    assert.equal(store.getSnapshot().text, 'Recap text')
    assert.equal(store.getSnapshot().truncated, true)
    assert.deepEqual(body(), { sessionId: 'store-session-ready', scope: 10, language: 'zh' })
    store.close()
    assert.equal(store.getSnapshot().status, 'closed')
  })
})

test('recap store maps empty history and route failures to distinct states', async () => {
  const empty = recapStoreOf('store-session-empty')
  await withFetch({ ok: false, error: { code: 'dsh-damping/recap-empty', message: 'empty' } }, async () => {
    empty.open('all', 'en')
    await settle()
    assert.equal(empty.getSnapshot().status, 'empty')
    empty.close()
  })

  const failed = recapStoreOf('store-session-failed')
  await withFetch({ ok: false, error: { code: 'dsh-damping/model-unavailable', message: 'no model' } }, async () => {
    failed.open('all', 'en')
    await settle()
    assert.equal(failed.getSnapshot().status, 'error')
    assert.equal(failed.getSnapshot().errorKey, 'recap.errorUnavailable')
    failed.close()
  })
})

test('disposing a loading recap store aborts the request and notifies mounted subscribers', async () => {
  const originalFetch = globalThis.fetch
  let signal: AbortSignal | undefined
  globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    signal = init?.signal ?? undefined
    signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }, { once: true })
  })) as typeof fetch
  const store = recapStoreOf('store-session-dispose')
  let notifications = 0
  const unsubscribe = store.subscribe(() => { notifications += 1 })
  try {
    store.open('all', 'en')
    await settle()
    assert.equal(store.getSnapshot().status, 'loading')
    assert.equal(notifications, 1)
    store.dispose()
    assert.equal(signal?.aborted, true)
    assert.equal(store.getSnapshot().status, 'closed')
    assert.equal(notifications, 2)
    await settle()
  } finally {
    unsubscribe()
    globalThis.fetch = originalFetch
  }
})

test('an active recap store is not evicted by its retention TTL', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const originalFetch = globalThis.fetch
  let signal: AbortSignal | undefined
  globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    signal = init?.signal ?? undefined
    signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }, { once: true })
  })) as typeof fetch
  try {
    const store = recapStoreOf('store-session-active-ttl')
    store.open('all', 'en')
    assert.equal(store.getSnapshot().status, 'loading')
    t.mock.timers.tick(10 * 60_000 + 1)
    assert.equal(store.getSnapshot().status, 'loading')
    store.close()
    assert.equal(signal?.aborted, true)
    assert.equal(store.getSnapshot().status, 'closed')
    await settle()
  } finally {
    globalThis.fetch = originalFetch
    t.mock.timers.reset()
  }
})

test('a closed recap store is evicted lazily after its TTL', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const originalFetch = globalThis.fetch
  globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }, { once: true })
  })) as typeof fetch
  try {
    const sessionId = 'store-session-evicted-ttl'
    const store = recapStoreOf(sessionId)
    store.open('all', 'en')
    store.close()
    t.mock.timers.tick(10 * 60_000 + 1)
    assert.notEqual(recapStoreOf(sessionId), store)
    await settle()
  } finally {
    globalThis.fetch = originalFetch
    t.mock.timers.reset()
  }
})
