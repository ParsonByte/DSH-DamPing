
import assert from 'node:assert/strict'
import test from 'node:test'
import { RECAP_MAX_OUTPUT_TOKENS, RECAP_ROUTE, RECAP_TIMEOUT_MS } from '../src/core/recap'
import { watchRecap } from '../src/host/recap'

interface HarnessOptions {
  readonly events?: readonly unknown[]
  readonly cursor?: number
  readonly agent?: { model?: { current?: () => unknown }; options?: unknown } | undefined
  readonly stream?: (request: Record<string, unknown>) => AsyncIterable<Record<string, unknown>>
  readonly observeError?: boolean
  readonly observe?: (sessionId: string, options: unknown) => Promise<unknown>
}

function harness(options: HarnessOptions = {}) {
  const calls: Array<Record<string, unknown>> = []
  const observeOptions: unknown[] = []
  const routes: Array<{ fetch: (request: Request) => Response | Promise<Response> }> = []
  const events = options.events ?? []
  const observation = {
    cursor: options.cursor ?? (events.length === 0 ? -1 : events.length - 1),
    data: { readEvents: async () => events },
    [Symbol.dispose]() {},
  }
  const agent = options.agent === undefined
    ? { model: { current: () => ({ provider: 'provider-a', model: 'model-a', reasoningEffort: 'high' }) } }
    : options.agent
  const llm = {
    stream: (request: Record<string, unknown>) => {
      calls.push(request)
      if (options.stream !== undefined) return options.stream(request)
      return (async function* () {
        yield { type: 'text-delta', text: '  ## Current objective\n\nShip the recap.  ' }
        yield { type: 'finish', reason: { kind: 'stop' } }
      })()
    },
  }
  const connection = {
    fetch: {
      register: (route: { fetch: (request: Request) => Response | Promise<Response> }) => {
        routes.push(route)
        return () => {}
      },
    },
  }
  const sessionQuery = {
    observeSession: async (sessionId: string, observeArgs: unknown) => {
      observeOptions.push(observeArgs)
      if (options.observe !== undefined) return options.observe(sessionId, observeArgs)
      if (options.observeError === true) throw new Error('missing')
      return observation
    },
  }
  const agents = { get: (id: string) => id === 'session-1' ? agent : undefined }
  const ctx = {
    inject: (_deps: string[], callback: (scope: unknown) => unknown) => callback({
      get: (name: string) => name === 'connection' ? connection
        : name === 'agents' ? agents
          : name === 'llm' ? llm
            : name === 'sessionQuery' ? sessionQuery
              : undefined,
      effect: (callback: () => () => void) => callback(),
    }),
  }
  watchRecap(ctx as never)
  const route = routes[0]
  assert.ok(route)
  return { calls, route, observeOptions, observation }
}

function request(body: unknown, signal?: AbortSignal): Request {
  return new Request('http://localhost' + RECAP_ROUTE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
}

function user(turn: number, text: string): Record<string, unknown>[] {
  return [
    { type: 'turn/start', data: { turn }, time: turn, seq: turn },
    { type: 'user/message', data: { content: [{ type: 'text', text }], source: { kind: 'user' } }, time: turn, seq: turn },
  ]
}

test('recap route reads session history and uses the active model', async () => {
  const h = harness({
    events: [
      ...user(1, 'Build the feature'),
      { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Implemented the feature.' }] } }, time: 2, seq: 2 },
    ],
  })
  const response = await h.route.fetch(request({ sessionId: 'session-1', scope: 'all', language: 'zh' }))
  const body = await response.json() as { ok?: boolean; text?: string }
  assert.equal(response.status, 200)
  assert.equal(body.ok, true)
  assert.equal(body.text, '## Current objective\n\nShip the recap.')
  assert.equal(h.calls.length, 1)
  const call = h.calls[0]
  assert.equal(call?.provider, 'provider-a')
  assert.equal(call?.model, 'model-a')
  assert.equal(call?.reasoningEffort, 'high')
  assert.equal(call?.purpose, 'damping-recap')
  assert.equal(call?.maxTokens, RECAP_MAX_OUTPUT_TOKENS)
  assert.ok(RECAP_MAX_OUTPUT_TOKENS >= 12_000)
  assert.ok(RECAP_TIMEOUT_MS >= 180_000)
  const messages = call?.messages as Array<{ role: string; content: Array<{ text: string }> }>
  assert.match(messages[0]?.content[0]?.text ?? '', /简体中文/)
  assert.match(messages[1]?.content[0]?.text ?? '', /Build the feature/)
  assert.match(messages[1]?.content[0]?.text ?? '', /Implemented the feature/)
})

test('recap route limits numbered recaps to the last user turns', async () => {
  const events = [
    ...user(1, 'First turn'),
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'First answer' }] } }, time: 2, seq: 2 },
    ...user(2, 'Second turn'),
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Second answer' }] } }, time: 4, seq: 4 },
  ]
  const h = harness({ events })
  const response = await h.route.fetch(request({ sessionId: 'session-1', scope: 1, language: 'en' }))
  const body = await response.json() as { ok?: boolean; text?: string }
  assert.equal(body.ok, true)
  const messages = h.calls[0]?.messages as Array<{ role: string; content: Array<{ text: string }> }>
  const userText = messages[1]?.content[0]?.text ?? ''
  assert.doesNotMatch(userText, /First turn/)
  assert.match(userText, /Second turn/)
  assert.match(userText, /Second answer/)
  assert.match(userText, /The extract contains 1 user turn\(s\)/)
  assert.match(messages[0]?.content[0]?.text ?? '', /Write entirely in English/)
})

test('recap route returns a clear empty result without calling the model', async () => {
  const h = harness({ events: [{ type: 'turn/start', data: { turn: 1 }, time: 1, seq: 1 }] })
  const response = await h.route.fetch(request({ sessionId: 'session-1' }))
  const body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.ok, false)
  assert.equal(body.error?.code, 'dsh-damping/recap-empty')
  assert.equal(h.calls.length, 0)
})

test('recap route rejects invalid scope and unavailable sessions before calling the model', async () => {
  const h = harness({ events: [...user(1, 'Hello')] })
  let response = await h.route.fetch(request({ sessionId: 'session-1', scope: 0 }))
  let body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/bad-request')
  response = await h.route.fetch(request({ sessionId: 'session-1', language: 'fr' }))
  body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/bad-request')
  response = await h.route.fetch(request({ sessionId: 'missing' }))
  body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/session-unavailable')
  assert.equal(h.calls.length, 0)

  const unavailable = harness({ observeError: true })
  response = await unavailable.route.fetch(request({ sessionId: 'session-1' }))
  body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/session-unavailable')
})

test('recap route rejects incomplete, empty, and oversized model output', async () => {
  let h = harness({
    events: [...user(1, 'Hello')],
    stream: () => (async function* () {
      yield { type: 'finish', reason: { kind: 'length' } }
    })(),
  })
  let response = await h.route.fetch(request({ sessionId: 'session-1' }))
  let body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/recap-incomplete')

  h = harness({
    events: [...user(1, 'Hello')],
    stream: () => (async function* () {
      yield { type: 'finish', reason: { kind: 'stop' } }
    })(),
  })
  response = await h.route.fetch(request({ sessionId: 'session-1' }))
  body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/recap-empty-output')

  h = harness({
    events: [...user(1, 'Hello')],
    stream: () => (async function* () {
      yield { type: 'text-delta', text: 'x'.repeat(20001) }
      yield { type: 'finish', reason: { kind: 'stop' } }
    })(),
  })
  response = await h.route.fetch(request({ sessionId: 'session-1' }))
  body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/recap-too-long')
})

test('recap cancellation reaches history reading and skips the model', async () => {
  let resolveObservation!: (value: unknown) => void
  const h = harness({
    events: [...user(1, 'Hello')],
    observe: () => new Promise((resolve) => { resolveObservation = resolve }),
  })
  const controller = new AbortController()
  const pending = h.route.fetch(request({ sessionId: 'session-1' }, controller.signal))
  while (h.observeOptions.length === 0) await new Promise<void>(resolve => setImmediate(resolve))
  const observeArgs = h.observeOptions[0] as { projectionMode?: string; signal?: AbortSignal }
  assert.equal(observeArgs.projectionMode, 'none')
  assert.ok(observeArgs.signal instanceof AbortSignal)
  assert.equal(observeArgs.signal.aborted, false)
  controller.abort()
  assert.equal(observeArgs.signal.aborted, true)
  let readCalls = 0
  resolveObservation({
    cursor: 0,
    data: {
      readEvents: async () => {
        readCalls += 1
        return []
      },
    },
    [Symbol.dispose]() {},
  })
  const response = await pending
  const body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.ok, false)
  assert.equal(body.error?.code, 'dsh-damping/recap-cancelled')
  assert.equal(readCalls, 0)
  assert.equal(h.calls.length, 0)
})
