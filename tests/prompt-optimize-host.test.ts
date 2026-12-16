import assert from 'node:assert/strict'
import test from 'node:test'
import { PROMPT_OPTIMIZE_MAX_INPUT, PROMPT_OPTIMIZE_ROUTE } from '../src/core/prompt-optimize'
import { watchPromptOptimize } from '../src/host/prompt-optimize'

function harness(options: {
  agent?: { model?: { current?: () => unknown }; options?: unknown } | undefined
  stream?: (request: Record<string, unknown>) => AsyncIterable<Record<string, unknown>>
  attachments?: { admitPromptContent(content: readonly unknown[]): Promise<readonly unknown[]> }
} = {}) {
  const calls: Array<Record<string, unknown>> = []
  const routes: Array<{ fetch: (request: Request) => Response | Promise<Response> }> = []
  const agent = options.agent === undefined
    ? { model: { current: () => ({ provider: 'provider-a', model: 'model-a', reasoningEffort: 'high' }) } }
    : options.agent
  const llm = {
    stream: (request: Record<string, unknown>) => {
      calls.push(request)
      if (options.stream !== undefined) return options.stream(request)
      return (async function* () {
        yield { type: 'text-delta', index: 0, text: '  Optimized prompt.  ' }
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
  const agents = { get: (id: string) => id === 'session-1' ? agent : undefined }
  const attachments = options.attachments
  const ctx = {
    inject: (_deps: string[], callback: (scope: unknown) => unknown) => callback({
      get: (name: string) => name === 'connection' ? connection : name === 'agents' ? agents
        : name === 'llm' ? llm : name === 'attachments' ? attachments : undefined,
      effect: (callback: () => () => void) => callback(),
    }),
  }
  watchPromptOptimize(ctx as never)
  const route = routes[0]
  assert.ok(route)
  return { calls, route }
}

function request(body: unknown, signal?: AbortSignal): Request {
  return new Request(`http://localhost${PROMPT_OPTIMIZE_ROUTE}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    ...(signal === undefined ? {} : { signal }),
  })
}

test('prompt optimize route uses the session model through the official llm stream', async () => {
  const h = harness()
  const response = await h.route.fetch(request({ sessionId: 'session-1', prompt: 'Make it better' }))
  const body = await response.json() as { ok?: boolean; optimized?: string }
  assert.equal(response.status, 200)
  assert.equal(body.ok, true)
  assert.equal(body.optimized, 'Optimized prompt.')
  assert.equal(h.calls.length, 1)
  const call = h.calls[0]
  assert.equal(call?.provider, 'provider-a')
  assert.equal(call?.model, 'model-a')
  assert.equal(call?.reasoningEffort, 'high')
  assert.equal(call?.purpose, 'damping-prompt-optimize')
  assert.equal(call?.maxTokens, 4096)
  const messages = call?.messages as Array<{ role: string; content: Array<{ text: string }> }>
  assert.equal(messages[0]?.role, 'system')
  assert.match(messages[0]?.content[0]?.text ?? '', /expert prompt editor/)
  assert.deepEqual(messages[1], { role: 'user', content: [{ type: 'text', text: 'Make it better' }] })
})

test('prompt optimize route rejects bad input before calling the model', async () => {
  const h = harness()
  for (const [body, code] of [
    [{ sessionId: 'session-1', prompt: '   ' }, 'dsh-damping/bad-request'],
    [{ sessionId: 'session-1', prompt: 'x'.repeat(PROMPT_OPTIMIZE_MAX_INPUT + 1) }, 'dsh-damping/prompt-too-long'],
    [{ prompt: 'Make it better' }, 'dsh-damping/bad-request'],
    ['not-an-object', 'dsh-damping/bad-request'],
  ] as const) {
    const response = await h.route.fetch(request(body))
    const result = await response.json() as { ok?: boolean; error?: { code?: string } }
    assert.equal(result.ok, false)
    assert.equal(result.error?.code, code)
  }
  assert.equal(h.calls.length, 0)
})

test('prompt optimize route reports missing session and model selection', async () => {
  let h = harness({ agent: undefined })
  let response = await h.route.fetch(request({ sessionId: 'missing', prompt: 'Make it better' }))
  let result = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result.error?.code, 'dsh-damping/session-unavailable')
  h = harness({ agent: {} })
  response = await h.route.fetch(request({ sessionId: 'session-1', prompt: 'Make it better' }))
  result = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result.error?.code, 'dsh-damping/model-unavailable')
})

test('prompt optimize route rejects incomplete, empty, oversized, failed, and cancelled streams', async () => {
  let h = harness({ stream: () => (async function* () { yield { type: 'finish', reason: { kind: 'length' } } })() })
  let response = await h.route.fetch(request({ sessionId: 'session-1', prompt: 'Improve' }))
  let result = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result.error?.code, 'dsh-damping/prompt-optimize-incomplete')

  h = harness({ stream: () => (async function* () { yield { type: 'text-delta', text: '   ' }; yield { type: 'finish', reason: { kind: 'stop' } } })() })
  response = await h.route.fetch(request({ sessionId: 'session-1', prompt: 'Improve' }))
  result = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result.error?.code, 'dsh-damping/prompt-optimize-empty')

  h = harness({ stream: () => (async function* () { yield { type: 'text-delta', text: 'x'.repeat(12001) }; yield { type: 'finish', reason: { kind: 'stop' } } })() })
  response = await h.route.fetch(request({ sessionId: 'session-1', prompt: 'Improve' }))
  result = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result.error?.code, 'dsh-damping/prompt-optimize-too-long')

  h = harness({ stream: () => (async function* () { throw new Error('provider failed') })() })
  response = await h.route.fetch(request({ sessionId: 'session-1', prompt: 'Improve' }))
  result = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result.error?.code, 'dsh-damping/prompt-optimize-failed')

  const controller = new AbortController()
  h = harness({
    stream: (options) => (async function* () {
      yield { type: 'text-delta', text: 'partial' }
      const signal = options.signal as AbortSignal
      if (signal.aborted) throw new Error('aborted')
      await new Promise<void>((resolve) => {
        signal.addEventListener('abort', () => resolve(), { once: true })
      })
      throw new Error('aborted')
    })(),
  })
  const pending = h.route.fetch(request({ sessionId: 'session-1', prompt: 'Improve' }, controller.signal))
  controller.abort()
  response = await pending
  result = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result.error?.code, 'dsh-damping/prompt-optimize-cancelled')
})

test('prompt optimize route admits attached images and sends them with the prompt', async () => {
  const admittedCalls: Array<readonly unknown[]> = []
  const h = harness({
    attachments: {
      admitPromptContent: async (content) => {
        admittedCalls.push(content)
        return content.map(part => {
          const record = part as { type?: string; mediaType?: string; name?: string }
          if (record.type === 'image') {
            return { type: 'image', attachment: { attachmentId: 'att-1', mediaType: record.mediaType, bytes: 4, width: 2, height: 2, name: record.name } }
          }
          return part
        })
      },
    },
  })
  const images = [{ mediaType: 'image/png', data: 'iVBORw0KGgo=', name: 'mockup.png' }]
  const response = await h.route.fetch(request({ sessionId: 'session-1', prompt: '参考我提供的图片优化视觉', images }))
  const body = await response.json() as { ok?: boolean; optimized?: string }
  assert.equal(body.ok, true)
  assert.equal(admittedCalls.length, 1)
  assert.deepEqual(admittedCalls[0], [
    { type: 'image', mediaType: 'image/png', data: 'iVBORw0KGgo=', name: 'mockup.png' },
    { type: 'text', text: '参考我提供的图片优化视觉' },
  ])
  const call = h.calls[0]
  const messages = call?.messages as Array<{ role: string; content: unknown[] }>
  const system = (messages[0]?.content[0] as { text?: string }).text ?? ''
  assert.match(system, /When images are provided/)
  assert.match(system, /Do NOT describe, identify, or summarize the attachment itself/)
  assert.match(system, /natural, conversational instructions/)
  assert.equal(messages[1]?.role, 'user')
  assert.deepEqual((messages[1]?.content[0] as { type?: string }).type, 'image')
  assert.deepEqual((messages[1]?.content[1] as { type?: string; text?: string }), {
    type: 'text',
    text: '参考我提供的图片优化视觉',
  })
})

test('prompt optimize route rejects invalid image payloads before calling the model', async () => {
  const h = harness()
  for (const [images, code] of [
    [new Array(9).fill({ mediaType: 'image/png', data: 'aGVsbG8=' }), 'dsh-damping/prompt-images-too-many'],
    [[{ mediaType: 'image/svg+xml', data: 'PHN2Zz4=' }], 'dsh-damping/prompt-images-invalid'],
    [[{ mediaType: 'image/png', data: '' }], 'dsh-damping/prompt-images-invalid'],
    [[{ mediaType: 'image/png', data: 'a'.repeat(24 * 1024 * 1024 + 1) }], 'dsh-damping/prompt-images-too-large'],
  ] as const) {
    const response = await h.route.fetch(request({ sessionId: 'session-1', prompt: 'Improve this', images }))
    const result = await response.json() as { ok?: boolean; error?: { code?: string } }
    assert.equal(result.ok, false)
    assert.equal(result.error?.code, code)
  }
  assert.equal(h.calls.length, 0)

  const noService = harness()
  const response = await noService.route.fetch(request({
    sessionId: 'session-1',
    prompt: 'Improve this',
    images: [{ mediaType: 'image/png', data: 'aGVsbG8=' }],
  }))
  const result = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result.error?.code, 'dsh-damping/prompt-images-unavailable')
  assert.equal(noService.calls.length, 0)

  const rejected = harness({ attachments: { admitPromptContent: async () => { throw new Error('bad image') } } })
  const response2 = await rejected.route.fetch(request({
    sessionId: 'session-1',
    prompt: 'Improve this',
    images: [{ mediaType: 'image/png', data: 'aGVsbG8=' }],
  }))
  const result2 = await response2.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(result2.error?.code, 'dsh-damping/prompt-images-invalid')
  assert.equal(rejected.calls.length, 0)
})
