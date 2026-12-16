import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useSyncExternalStore } from 'react'
import { PromptOptimizeButton } from '../src/components/prompt-optimize-button'
import {
  createPromptOptimizeCommandService,
  type PromptOptimizeCommandService,
} from '../src/client/prompt-optimize-shortcuts'
import { PROMPT_OPTIMIZE_ROUTE } from '../src/core/prompt-optimize'
import { zh } from '../src/i18n/messages'
import { installDom, mount, stubMatchMedia, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)

function responseOf(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as Response
}

type InputTestState = { draft: string; phase: string; attachmentIds: readonly string[] }

function createInputStore(initialDraft: string, initialPhase = 'plain', initialAttachments: readonly string[] = []) {
  let state: InputTestState = { draft: initialDraft, phase: initialPhase, attachmentIds: initialAttachments }
  const listeners = new Set<() => void>()
  const writes: string[] = []
  const emit = (): void => { for (const listener of [...listeners]) listener() }
  return {
    writes,
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: (): InputTestState => state,
    setDraft: (text: string): void => {
      writes.push(text)
      state = { ...state, draft: text }
      emit()
    },
    setPhase: (phase: string): void => {
      state = { ...state, phase }
      emit()
    },
    setAttachments: (attachmentIds: readonly string[]): void => {
      state = { ...state, attachmentIds }
      emit()
    },
  }
}

function Harness({ store, locked = false, sessionId = 'session-1', serializePromptImages, command }: {
  store: ReturnType<typeof createInputStore>
  locked?: boolean
  sessionId?: string
  serializePromptImages?: (ids: readonly string[]) => Promise<readonly unknown[]>
  command?: PromptOptimizeCommandService
}) {
  const useInput = <T,>(selector: (state: InputTestState) => T): T =>
    useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()))
  return (
    <PromptOptimizeButton
      sessionId={sessionId}
      locked={locked}
      useInput={useInput}
      inputActions={{ setDraft: store.setDraft }}
      serializePromptImages={serializePromptImages}
      promptOptimizeCommand={command}
      t={t}
    />
  )
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

test('the prompt optimize button types the optimized draft, allows revert, and stays disabled when empty', async () => {
  const store = createInputStore('')
  const mounted = await mount(<Harness store={store} />)
  const originalFetch = globalThis.fetch
  const calls: Array<{ url: string; init?: RequestInit }> = []
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), init })
    return responseOf({ ok: true, optimized: 'A clearer, more specific prompt.' })
  }) as typeof fetch
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    assert.equal(button.disabled, true)
    assert.equal(button.getAttribute('aria-label'), '优化提示词')

    await act(async () => { store.setDraft('Original prompt') })
    assert.equal(button.disabled, false)
    await act(async () => { button.click() })
    assert.equal(button.getAttribute('aria-busy'), 'true')
    assert.ok(mounted.container.querySelector('.damping-prompt-progress'))
    await waitFor(() => mounted.container.querySelector('.damping-prompt-optimize-revert') !== null, 2000)
    assert.equal(mounted.container.querySelector('.damping-prompt-progress'), null)
    assert.equal(store.getSnapshot().draft, 'A clearer, more specific prompt.')
    assert.ok(store.writes.length >= 3)
    assert.equal(calls.length, 1)
    assert.equal(calls[0]?.url, PROMPT_OPTIMIZE_ROUTE)
    assert.equal(calls[0]?.init?.method, 'POST')
    assert.deepEqual(JSON.parse(String(calls[0]?.init?.body)), {
      sessionId: 'session-1',
      prompt: 'Original prompt',
    })

    const revert = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-revert')
    assert.ok(revert)
    assert.equal(revert.getAttribute('aria-label'), '回退到原始提示词')
    await act(async () => { revert.click() })
    assert.equal(store.getSnapshot().draft, 'Original prompt')
    assert.equal(mounted.container.querySelector('.damping-prompt-optimize-revert'), null)
    assert.equal(button.disabled, false)
  } finally {
    globalThis.fetch = originalFetch
    await mounted.unmount()
  }
})

test('the prompt optimize button shows a localized failure and keeps the original draft', async () => {
  const store = createInputStore('Original prompt')
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () => responseOf({
    ok: false,
    error: { code: 'dsh-damping/prompt-optimize-timeout', message: 'timeout' },
  })) as typeof fetch
  const mounted = await mount(<Harness store={store} />)
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    await act(async () => { button.click() })
    await waitFor(() => mounted.container.querySelector('[role="alert"]') !== null)
    assert.equal(mounted.container.querySelector('[role="alert"]')?.textContent, '提示词优化超时，请重试')
    assert.equal(store.getSnapshot().draft, 'Original prompt')
    assert.equal(button.disabled, false)
    assert.equal(store.writes.length, 0)
  } finally {
    globalThis.fetch = originalFetch
    await mounted.unmount()
  }
})

test('the prompt optimize button never overwrites a draft edited while optimization is pending', async () => {
  const store = createInputStore('Original prompt')
  const pending = deferred<Response>()
  const originalFetch = globalThis.fetch
  globalThis.fetch = (() => pending.promise) as typeof fetch
  const mounted = await mount(<Harness store={store} />)
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    await act(async () => { button.click() })
    await act(async () => { store.setDraft('My own edit') })
    await act(async () => { pending.resolve(responseOf({ ok: true, optimized: 'Optimized prompt' })) })
    await waitFor(() => button.getAttribute('aria-busy') === 'false')
    assert.equal(store.getSnapshot().draft, 'My own edit')
    assert.equal(mounted.container.querySelector('.damping-prompt-optimize-revert'), null)
  } finally {
    globalThis.fetch = originalFetch
    await mounted.unmount()
  }
})

test('the prompt optimize button inserts instantly under reduced motion and aborts on unmount', async () => {
  const restoreMedia = stubMatchMedia(true)
  const store = createInputStore('Original prompt')
  const originalFetch = globalThis.fetch
  let signal: AbortSignal | undefined
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    signal = init?.signal ?? undefined
    return responseOf({ ok: true, optimized: 'Optimized prompt' })
  }) as typeof fetch
  let mounted = await mount(<Harness store={store} />)
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    await act(async () => { button.click() })
    await waitFor(() => mounted.container.querySelector('.damping-prompt-optimize-revert') !== null)
    assert.deepEqual(store.writes, ['Optimized prompt'])
    const revert = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-revert')
    assert.ok(revert)
    await act(async () => { revert.click() })
    assert.deepEqual(store.writes, ['Optimized prompt', 'Original prompt'])
    await mounted.unmount()

    const pending = deferred<Response>()
    globalThis.fetch = ((_input: unknown, init?: RequestInit) => {
      signal = init?.signal ?? undefined
      return pending.promise
    }) as typeof fetch
    mounted = await mount(<Harness store={store} />)
    const secondButton = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(secondButton)
    await act(async () => { secondButton.click() })
    await waitFor(() => signal !== undefined)
    await mounted.unmount()
    assert.equal(signal?.aborted, true)
  } finally {
    globalThis.fetch = originalFetch
    restoreMedia()
    try { await mounted.unmount() } catch {}
  }
})

test('the prompt optimize button is disabled while a composer is locked or submitting', async () => {
  const store = createInputStore('Original prompt')
  const mounted = await mount(<Harness store={store} locked />)
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    assert.equal(button.disabled, true)
    await act(async () => { store.setPhase('sending') })
    assert.equal(button.disabled, true)
  } finally {
    await mounted.unmount()
  }
})

test('prompt optimization passes attached images and ignores non-image draft attachments', async () => {
  const restoreMedia = stubMatchMedia(true)
  const store = createInputStore('Current render looks ugly', 'plain', ['att-image', 'att-file'])
  const originalFetch = globalThis.fetch
  let receivedIds: readonly string[] = []
  let requestBody: Record<string, unknown> | null = null
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>
    return responseOf({ ok: true, optimized: 'Improve the capsule: refer to the attached image.' })
  }) as typeof fetch
  const mounted = await mount(
    <Harness
      store={store}
      serializePromptImages={async (ids) => {
        receivedIds = ids
        return [
          { type: 'image', mediaType: 'image/png', data: 'aGVsbG8=', name: 'capsule.png' },
          { type: 'file', receiptId: 'receipt-1' },
        ]
      }}
    />,
  )
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    await act(async () => { button.click() })
    await waitFor(() => mounted.container.querySelector('.damping-prompt-optimize-revert') !== null)
    assert.deepEqual(receivedIds, ['att-image', 'att-file'])
    assert.deepEqual(requestBody, {
      sessionId: 'session-1',
      prompt: 'Current render looks ugly',
      images: [{ mediaType: 'image/png', data: 'aGVsbG8=', name: 'capsule.png' }],
    })
  } finally {
    globalThis.fetch = originalFetch
    restoreMedia()
    await mounted.unmount()
  }
})

test('prompt optimization reports an image-specific error when a draft image cannot be used', async () => {
  const restoreMedia = stubMatchMedia(true)
  const store = createInputStore('Current render looks ugly', 'plain', ['att-image'])
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () => responseOf({
    ok: false,
    error: { code: 'dsh-damping/prompt-images-invalid', message: 'bad image' },
  })) as typeof fetch
  const mounted = await mount(
    <Harness
      store={store}
      serializePromptImages={async () => [{ type: 'image', mediaType: 'image/png', data: 'aGVsbG8=' }]}
    />,
  )
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    await act(async () => { button.click() })
    await waitFor(() => mounted.container.querySelector('[role="alert"]') !== null)
    assert.equal(mounted.container.querySelector('[role="alert"]')?.textContent, '无法识别当前图片，请检查图片后重试')
    assert.equal(store.getSnapshot().draft, 'Current render looks ugly')
  } finally {
    globalThis.fetch = originalFetch
    restoreMedia()
    await mounted.unmount()
  }
})

test('prompt optimization can pause and resume from the optimizer shortcut while waiting for a result', async () => {
  const store = createInputStore('Original prompt')
  const pending = deferred<Response>()
  const originalFetch = globalThis.fetch
  globalThis.fetch = (() => pending.promise) as typeof fetch
  const command = createPromptOptimizeCommandService()
  const mounted = await mount(<Harness store={store} command={command} />)
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    await act(async () => { command.trigger() })
    assert.equal(button.getAttribute('aria-label'), '暂停优化提示词')
    assert.equal(button.disabled, false)

    await act(async () => { command.trigger() })
    assert.equal(button.getAttribute('aria-label'), '继续优化提示词')
    assert.equal(button.getAttribute('aria-busy'), 'false')
    assert.equal(mounted.container.querySelector('.damping-prompt-progress')?.getAttribute('data-paused'), 'true')

    await act(async () => { pending.resolve(responseOf({ ok: true, optimized: 'A clearer, more specific prompt.' })) })
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)) })
    assert.equal(store.writes.length, 0)
    assert.equal(mounted.container.querySelector('.damping-prompt-optimize-revert'), null)
    assert.ok(mounted.container.querySelector('[aria-label="继续优化提示词"]'))

    await act(async () => { button.click() })
    await waitFor(() => mounted.container.querySelector('.damping-prompt-optimize-revert') !== null, 2000)
    assert.equal(store.getSnapshot().draft, 'A clearer, more specific prompt.')

    const revert = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-revert')
    assert.ok(revert)
    await act(async () => { revert.click() })
    globalThis.fetch = (async () => responseOf({ ok: true, optimized: 'Shortcut optimized prompt.' })) as typeof fetch
    await act(async () => { command.trigger() })
    await waitFor(() => mounted.container.querySelector('.damping-prompt-optimize-revert') !== null, 2000)
    assert.equal(store.getSnapshot().draft, 'Shortcut optimized prompt.')
  } finally {
    globalThis.fetch = originalFetch
    await mounted.unmount()
  }
})

test('pausing the typewriter keeps the current draft frozen until resumed', async () => {
  const store = createInputStore('Original prompt')
  const optimized = 'A clearer prompt.'
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () => responseOf({ ok: true, optimized })) as typeof fetch
  const mounted = await mount(<Harness store={store} />)
  try {
    const button = mounted.container.querySelector<HTMLButtonElement>('.damping-prompt-optimize-button')
    assert.ok(button)
    await act(async () => { button.click() })
    await waitFor(() => store.writes.length >= 2)
    const frozenDraft = store.getSnapshot().draft
    const frozenWrites = store.writes.length
    await act(async () => { button.click() })
    assert.equal(button.getAttribute('aria-label'), '继续优化提示词')
    assert.equal(mounted.container.querySelector('.damping-prompt-progress')?.getAttribute('data-paused'), 'true')
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 120)) })
    assert.equal(store.writes.length, frozenWrites)
    assert.equal(store.getSnapshot().draft, frozenDraft)

    await act(async () => { button.click() })
    await waitFor(() => mounted.container.querySelector('.damping-prompt-optimize-revert') !== null, 2000)
    assert.equal(store.getSnapshot().draft, optimized)
  } finally {
    globalThis.fetch = originalFetch
    await mounted.unmount()
  }
})
