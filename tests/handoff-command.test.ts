import assert from 'node:assert/strict'
import test from 'node:test'
import { HANDOFF_AUTO_OPEN_DELAY_MS, openHandoffResult } from '../src/client/handoff-command'
import { handoffStoreOf } from '../src/client/handoff-store'
import { registerContextCommand } from '../src/client/context-command'
import type { ClientCtx } from '../src/client/context-services'
import type { ViewKit } from '../src/client/context-viewkit'
import { zh } from '../src/i18n/messages'
import { translator } from './support/test-env'

const t = translator(zh)

interface Candidate { name: string; label?: string; section?: string }
interface Claim {
  name: string
  token: string
  hint?: string
  submit(args: string, actx: unknown, attachments: readonly unknown[]): Promise<{ kind: string; text?: string }>
}
interface CapturedSource {
  candidates(session: { sessionId: string }, req: { query: string; position: string; signal: AbortSignal }): Promise<readonly Candidate[]>
  onPick(pick: unknown): unknown
  matchEnter(session: { sessionId: string }, line: string, signal: AbortSignal, envelope: { attachments: number }): Promise<unknown>
}

function commandHarness(options: { uiWorkspace?: { openSession(id: string): void } } = {}) {
  let source: CapturedSource | undefined
  const ctx = {
    locale: { getLocale: () => ({ active: 'zh' }) },
    get: (name: string) => name === 'uiWorkspace' ? options.uiWorkspace : undefined,
    inject: (deps: string[], callback: (scope: unknown) => unknown) => {
      assert.deepEqual(deps, ['inputTriggers'])
      callback({
        get: (name: string) => name === 'inputTriggers'
          ? { registerSource: (next: CapturedSource) => { source = next; return () => {} } }
          : undefined,
        effect: (effect: () => void | (() => void)) => effect(),
      })
    },
  }
  registerContextCommand(ctx as unknown as ClientCtx, { t } as unknown as ViewKit)
  assert.ok(source)
  return source
}

function requestOf(extra: string, handoffId = 'handoff-command-1'): Request {
  return new Request('http://localhost/api/dsh-damping/handoff', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId: 'session-1', extra, handoffId, language: 'zh' }),
  })
}

test('the handoff candidate joins the 星澜 slash source and claims an argument token', async () => {
  const source = commandHarness()
  const signal = new AbortController().signal
  const candidates = await source.candidates({ sessionId: 'session-1' }, { query: 'han', position: 'leading', signal })
  const handoff = candidates.find(candidate => candidate.name === 'handoff')
  assert.ok(handoff)
  assert.equal(handoff.label, '会话交接')
  assert.equal(handoff.section, '星澜')

  const pick = source.onPick({
    candidate: handoff,
    session: { sessionId: 'session-1' },
    position: 'leading',
    via: 'menu',
    action: 'pick',
    span: { start: 0, end: 4, draftRev: 1 },
  }) as { claim: Claim }
  assert.equal(pick.claim.name, 'handoff')
  assert.equal(pick.claim.token, '/handoff ')
  assert.equal(pick.claim.hint, '可附加说明，例如：继续排查…')
})

test('handoff enter accepts additional notes and rejects attachments or oversized text', async () => {
  const source = commandHarness()
  const signal = new AbortController().signal
  const outcome = await source.matchEnter(
    { sessionId: 'session-1' },
    '/handoff Continue investigating the PTC preset',
    signal,
    { attachments: 0 },
  ) as { claim: Claim }
  assert.equal(outcome.claim.name, 'handoff')

  const oversized = await source.matchEnter(
    { sessionId: 'session-1' },
    '/handoff ' + 'x'.repeat(2001),
    signal,
    { attachments: 0 },
  ) as { claim: Claim }
  const result = await oversized.claim.submit('x'.repeat(2001), {}, [])
  assert.equal(result.kind, 'error')
  assert.equal(result.text, '附加说明过长，最多 2000 字。')

  assert.equal(await source.matchEnter({ sessionId: 'session-1' }, '/handoffx', signal, { attachments: 0 }), undefined)
  await assert.rejects(
    () => source.matchEnter({ sessionId: 'session-1' }, '/handoff next', signal, { attachments: 1 }),
    /会话交接不支持附件/,
  )
})

test('handoff submit opens the result store and maps a partial failure to localized copy', async () => {
  const source = commandHarness()
  const signal = new AbortController().signal
  const handoff = await source.matchEnter({ sessionId: 'session-1' }, '/handoff Continue the work', signal, { attachments: 0 }) as { claim: Claim }
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    assert.match(String(input), /\/api\/dsh-damping\/handoff$/)
    const body = JSON.parse(String(init?.body)) as { sessionId: string; extra: string; language: string }
    assert.equal(body.sessionId, 'session-1')
    assert.equal(body.extra, 'Continue the work')
    assert.equal(body.language, 'zh')
    assert.equal(handoffStoreOf('session-1').getSnapshot().status, 'pending')
    const request = requestOf(body.extra)
    assert.ok(request)
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        result: { sessionId: 'new-session-1', title: 'Handoff', noteSaved: true, copiedNotes: 1 },
      }),
    } as Response
  }) as typeof fetch
  try {
    const success = await handoff.claim.submit('Continue the work', {}, [])
    assert.equal(success.kind, 'success')
    const store = handoffStoreOf('session-1')
    assert.equal(store.getSnapshot().status, 'open')
    assert.equal(store.getSnapshot().result?.sessionId, 'new-session-1')
    store.close()
  } finally {
    globalThis.fetch = originalFetch
  }

  globalThis.fetch = (async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      ok: false,
      error: { code: 'dsh-damping/handoff-session-failed', message: 'failed', noteSaved: true },
    }),
  })) as unknown as typeof fetch
  try {
    const failure = await handoff.claim.submit('Continue the work', {}, [])
    assert.equal(failure.kind, 'error')
    assert.match(failure.text ?? '', /新会话创建失败/)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('handoff cancel aborts the in-flight request and reports the cancelled state', async () => {
  const source = commandHarness()
  const signal = new AbortController().signal
  const handoff = await source.matchEnter({ sessionId: 'session-1' }, '/handoff Continue the work', signal, { attachments: 0 }) as { claim: Claim }
  const originalFetch = globalThis.fetch
  let fetchSignal: AbortSignal | undefined
  globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    fetchSignal = init?.signal ?? undefined
    fetchSignal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }, { once: true })
  })) as typeof fetch
  try {
    const pending = handoff.claim.submit('Continue the work', {}, [])
    await new Promise<void>(resolve => setImmediate(resolve))
    const store = handoffStoreOf('session-1')
    assert.equal(store.getSnapshot().status, 'pending')
    assert.equal(fetchSignal?.aborted, false)
    store.cancel()
    assert.equal(fetchSignal?.aborted, true)
    const result = await pending
    assert.equal(result.kind, 'error')
    assert.equal(result.text, '交接已取消。')
    assert.equal(store.getSnapshot().status, 'closed')
  } finally {
    globalThis.fetch = originalFetch
    handoffStoreOf('session-1').close()
  }
})


test('handoff success automatically opens the new session when navigation is available', async () => {
  const opened: string[] = []
  const source = commandHarness({ uiWorkspace: { openSession: id => { opened.push(id) } } })
  const signal = new AbortController().signal
  const handoff = await source.matchEnter({ sessionId: 'session-1' }, '/handoff Continue the work', signal, { attachments: 0 }) as { claim: Claim }
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      ok: true,
      result: { sessionId: 'new-session-auto-1', title: 'Handoff', noteSaved: true, copiedNotes: 1 },
    }),
  })) as unknown as typeof fetch
  try {
    const success = await handoff.claim.submit('Continue the work', {}, [])
    const store = handoffStoreOf('session-1')
    assert.equal(success.kind, 'success')
    assert.equal(store.getSnapshot().status, 'open')
    assert.deepEqual(opened, [])
    await new Promise<void>(resolve => setTimeout(resolve, HANDOFF_AUTO_OPEN_DELAY_MS + 50))
    assert.deepEqual(opened, ['new-session-auto-1'])
    assert.equal(store.getSnapshot().status, 'closed')
  } finally {
    globalThis.fetch = originalFetch
    handoffStoreOf('session-1').close()
  }
})

test('a failed handoff retries with the same idempotency id until a result arrives', async () => {
  const source = commandHarness()
  const seen: string[] = []
  const originalFetch = globalThis.fetch
  let mode: 'fail' | 'ok' = 'fail'
  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as { handoffId: string }
    seen.push(body.handoffId)
    if (mode === 'fail') throw new TypeError('network down')
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        result: { sessionId: 'new-session-attempt', title: 'Handoff', noteSaved: true, copiedNotes: 1 },
      }),
    } as Response
  }) as typeof fetch
  const sessionId = 'session-attempt-reuse'
  try {
    let submission = await source.matchEnter(
      { sessionId }, '/handoff Keep going', new AbortController().signal, { attachments: 0 },
    ) as { claim: Claim }
    const first = await submission.claim.submit('Keep going', {}, [])
    assert.equal(first.kind, 'error')
    submission = await source.matchEnter(
      { sessionId }, '/handoff Keep going', new AbortController().signal, { attachments: 0 },
    ) as { claim: Claim }
    mode = 'ok'
    const second = await submission.claim.submit('Keep going', {}, [])
    assert.equal(second.kind, 'success')
    assert.equal(seen.length, 2)
    assert.equal(seen[0], seen[1])
    assert.match(seen[0] ?? '', /^[A-Za-z0-9_-]{8,128}$/u)
    const store = handoffStoreOf(sessionId)
    assert.equal(store.ensureAttemptId('fresh-request', () => 'fresh-after-success'), 'fresh-after-success')
    store.close()
  } finally {
    globalThis.fetch = originalFetch
    handoffStoreOf(sessionId).dispose()
  }
})

test('the fallback open action stays visible when navigation is unavailable', () => {
  const sessionId = 'session-open-fallback'
  const store = handoffStoreOf(sessionId)
  store.open({ sessionId: 'new-session-fallback', title: 'Handoff', noteSaved: true, copiedNotes: 1 })
  try {
    const unavailable = { get: () => undefined } as unknown as ClientCtx
    assert.equal(openHandoffResult(unavailable, store, 'new-session-fallback'), false)
    assert.equal(store.getSnapshot().status, 'open')

    const opened: string[] = []
    const available = {
      get: (name: string) => name === 'uiWorkspace'
        ? { openSession: (id: string) => { opened.push(id) } }
        : undefined,
    } as unknown as ClientCtx
    assert.equal(openHandoffResult(available, store, 'new-session-fallback'), true)
    assert.deepEqual(opened, ['new-session-fallback'])
    assert.equal(store.getSnapshot().status, 'closed')
  } finally {
    store.dispose()
  }
})

test('disposing a pending handoff store aborts it and notifies mounted subscribers', () => {
  const store = handoffStoreOf('session-dispose-pending')
  let cancels = 0
  let notifications = 0
  const unsubscribe = store.subscribe(() => { notifications += 1 })
  store.ensureAttemptId('dispose-request', () => 'dispose-attempt-id')
  store.begin(() => { cancels += 1 })
  store.dispose()
  assert.equal(cancels, 1)
  assert.equal(notifications, 2)
  assert.equal(store.getSnapshot().status, 'closed')
  assert.equal(store.ensureAttemptId('after-dispose-request', () => 'new-id-after-dispose'), 'new-id-after-dispose')
  unsubscribe()
  store.dispose()
})

test('a changed handoff request gets a fresh idempotency id', async () => {
  const source = commandHarness()
  const seen: string[] = []
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as { handoffId: string }
    seen.push(body.handoffId)
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: false, error: { code: 'dsh-damping/handoff-failed', message: 'failed' } }),
    } as Response
  }) as typeof fetch
  const sessionId = 'session-attempt-fingerprint'
  try {
    let submission = await source.matchEnter(
      { sessionId }, '/handoff First request', new AbortController().signal, { attachments: 0 },
    ) as { claim: Claim }
    assert.equal((await submission.claim.submit('First request', {}, [])).kind, 'error')
    submission = await source.matchEnter(
      { sessionId }, '/handoff Second request', new AbortController().signal, { attachments: 0 },
    ) as { claim: Claim }
    assert.equal((await submission.claim.submit('Second request', {}, [])).kind, 'error')
    assert.equal(seen.length, 2)
    assert.notEqual(seen[0], seen[1])
  } finally {
    globalThis.fetch = originalFetch
    handoffStoreOf(sessionId).dispose()
  }
})

test('a second submit while a handoff is pending is rejected without losing the active cancel', async () => {
  const source = commandHarness()
  const originalFetch = globalThis.fetch
  let signal: AbortSignal | undefined
  globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    signal = init?.signal ?? undefined
    signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }, { once: true })
  })) as typeof fetch
  const sessionId = 'session-concurrent-submit'
  try {
    const submission = await source.matchEnter(
      { sessionId }, '/handoff Continue the work', new AbortController().signal, { attachments: 0 },
    ) as { claim: Claim }
    const first = submission.claim.submit('Continue the work', {}, [])
    await new Promise<void>(resolve => setImmediate(resolve))
    const second = await submission.claim.submit('Continue the work', {}, [])
    assert.equal(second.kind, 'error')
    assert.match(second.text ?? '', /已有交接正在进行/)
    const store = handoffStoreOf(sessionId)
    assert.equal(store.getSnapshot().status, 'pending')
    store.cancel()
    assert.equal(signal?.aborted, true)
    const result = await first
    assert.equal(result.kind, 'error')
    assert.equal(result.text, '交接已取消。')
  } finally {
    globalThis.fetch = originalFetch
    handoffStoreOf(sessionId).dispose()
  }
})
