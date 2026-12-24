import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BtwForkError, btwForkErrorKey, requestBtwFork } from '../src/client/btw-client'
import { BTW_FORK_ROUTE } from '../src/core/btw'

function mockFetch(handler: (url: string, init: RequestInit | undefined) => Promise<Response> | Response): () => void {
  const original = globalThis.fetch
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    return await handler(url, init)
  }) as typeof fetch
  return () => { globalThis.fetch = original }
}

test('requestBtwFork posts the session id and title to the plugin route', async () => {
  let captured: { url: string; init?: RequestInit } | undefined
  const restore = mockFetch((url, init) => {
    captured = { url, init }
    return Response.json({ ok: true, sessionId: 'side-9' })
  })
  try {
    assert.equal(await requestBtwFork('main', 'Side question'), 'side-9')
    assert.equal(captured?.url, BTW_FORK_ROUTE)
    assert.equal(captured?.init?.method, 'POST')
    assert.deepEqual(JSON.parse(String(captured?.init?.body)), { sessionId: 'main', title: 'Side question' })
  } finally {
    restore()
  }
})

test('requestBtwFork maps route failures and network errors to stable error keys', async () => {
  for (const [code, key] of [
    ['dsh-damping/btw-no-conversation', 'btw.errorNoConversation'],
    ['dsh-damping/btw-unavailable', 'btw.errorUnavailable'],
    ['dsh-damping/bad-request', 'btw.errorUnavailable'],
    ['dsh-damping/btw-failed', 'btw.errorStart'],
  ] as const) {
    const restore = mockFetch(() => Response.json({ ok: false, error: { code, message: 'failed' } }))
    try {
      await assert.rejects(requestBtwFork('main', 'Side question'), (error: unknown) => {
        assert.ok(error instanceof BtwForkError)
        assert.equal(error.code, code)
        assert.equal(btwForkErrorKey(error), key)
        return true
      })
    } finally {
      restore()
    }
  }
  const restore = mockFetch(() => { throw new Error('network down') })
  try {
    await assert.rejects(requestBtwFork('main', 'Side question'), (error: unknown) => {
      assert.equal(btwForkErrorKey(error), 'btw.errorStart')
      return true
    })
  } finally {
    restore()
  }
})
