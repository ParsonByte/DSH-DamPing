
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useSyncExternalStore } from 'react'
import { RecapModal } from '../src/components/recap-modal'
import { recapStoreOf } from '../src/client/recap-store'
import type { RecapSnapshot } from '../src/client/recap-store'
import { zh } from '../src/i18n/messages'
import { installDom, mount, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)

function createRecapStore(initial: RecapSnapshot) {
  let snapshot = initial
  let closeCalls = 0
  let retryCalls = 0
  let focusCalls = 0
  const listeners = new Set<() => void>()
  const emit = (): void => { for (const listener of [...listeners]) listener() }
  return {
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: (): RecapSnapshot => snapshot,
    set(next: RecapSnapshot): void {
      snapshot = next
      emit()
    },
    close(): void {
      closeCalls += 1
      snapshot = { ...snapshot, status: 'closed' }
      emit()
    },
    retry(): void {
      retryCalls += 1
    },
    focusComposer(): void {
      focusCalls += 1
    },
    counts: () => ({ closeCalls, retryCalls, focusCalls }),
  }
}

function Harness({ store }: { store: ReturnType<typeof createRecapStore> }) {
  const useRecap = <T,>(selector: (snapshot: RecapSnapshot) => T): T =>
    useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()))
  return (
    <RecapModal
      useRecap={useRecap}
      recapActions={{ close: store.close, refresh: store.retry, retry: store.retry }}
      focusComposer={store.focusComposer}
      t={t}
    />
  )
}

test('the recap dialog renders markdown, copies its text, and returns focus on close', async () => {
  let copied = ''
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (text: string) => { copied = text } },
  })
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: window.navigator,
  })
  const store = createRecapStore({
    status: 'ready',
    scope: 'all',
    text: '## 当前目标\n\n完成回顾功能。',
    errorKey: null,
    truncated: false,
    revision: 1,
  })
  const mounted = await mount(<Harness store={store} />)
  try {
    const dialog = document.querySelector('[role="dialog"]')
    assert.ok(dialog)
    assert.match(dialog.textContent ?? '', /完成回顾功能/)
    const copy = [...document.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.includes('复制'))
    assert.ok(copy)
    await act(async () => { copy.click() })
    await waitFor(() => copied !== '')
    assert.equal(copied, '## 当前目标\n\n完成回顾功能。')
    assert.match(document.querySelector('.damping-recap-copy-state')?.textContent ?? '', /已复制/)

    const close = document.querySelector<HTMLButtonElement>('.damping-recap-icon')
    assert.ok(close)
    await act(async () => { close.click() })
    assert.equal(store.counts().closeCalls, 1)
    assert.equal(store.counts().focusCalls, 1)
    assert.equal(document.querySelector('[role="dialog"]'), null)
  } finally {
    if (originalNavigator === undefined) delete (globalThis as { navigator?: Navigator }).navigator
    else Object.defineProperty(globalThis, 'navigator', originalNavigator)
    await mounted.unmount()
  }
})

test('Escape closes the recap dialog and the empty and error states are explicit', async () => {
  const escaped = createRecapStore({
    status: 'ready',
    scope: 10,
    text: 'Recap',
    errorKey: null,
    truncated: false,
    revision: 1,
  })
  let mounted = await mount(<Harness store={escaped} />)
  try {
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    assert.equal(escaped.counts().closeCalls, 1)
    assert.equal(escaped.counts().focusCalls, 1)
  } finally {
    await mounted.unmount()
  }

  const empty = createRecapStore({
    status: 'empty',
    scope: 'all',
    text: '',
    errorKey: null,
    truncated: false,
    revision: 1,
  })
  mounted = await mount(<Harness store={empty} />)
  try {
    assert.match(document.querySelector('[role="dialog"]')?.textContent ?? '', /先开始一段对话吧/)
  } finally {
    await mounted.unmount()
  }

  const failed = createRecapStore({
    status: 'error',
    scope: 'all',
    text: '',
    errorKey: 'recap.errorTimeout',
    truncated: false,
    revision: 1,
  })
  mounted = await mount(<Harness store={failed} />)
  try {
    assert.match(document.querySelector('[role="alert"]')?.textContent ?? '', /超时/)
    const retry = [...document.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.includes('重试'))
    assert.ok(retry)
    await act(async () => { retry.click() })
    assert.equal(failed.counts().retryCalls, 1)
  } finally {
    await mounted.unmount()
  }
})

test('the recap dialog reports a clipboard failure instead of silently ignoring it', async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async () => { throw new Error('denied') } },
  })
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: window.navigator,
  })
  const store = createRecapStore({
    status: 'ready',
    scope: 'all',
    text: 'Recap',
    errorKey: null,
    truncated: false,
    revision: 1,
  })
  const mounted = await mount(<Harness store={store} />)
  try {
    const copy = [...document.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.includes('复制'))
    assert.ok(copy)
    await act(async () => { copy.click() })
    await waitFor(() => (document.querySelector('.damping-recap-copy-state')?.textContent ?? '').includes('复制失败'))
  } finally {
    if (originalNavigator === undefined) delete (globalThis as { navigator?: Navigator }).navigator
    else Object.defineProperty(globalThis, 'navigator', originalNavigator)
    await mounted.unmount()
  }
})

test('the recap dialog shows truncation and can regenerate the same scope', async () => {
  const store = createRecapStore({
    status: 'ready',
    scope: 1,
    text: 'Recap',
    errorKey: null,
    truncated: true,
    revision: 1,
  })
  const mounted = await mount(<Harness store={store} />)
  try {
    assert.match(document.querySelector('.damping-recap-note')?.textContent ?? '', /最近的会话摘录/)
    assert.match(document.querySelector('.damping-recap-scope')?.textContent ?? '', /最近 1 个用户轮次/)
    const refresh = [...document.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.includes('重新生成'))
    assert.ok(refresh)
    await act(async () => { refresh.click() })
    assert.equal(store.counts().retryCalls, 1)
  } finally {
    await mounted.unmount()
  }
})

test('a recap regeneration does not move keyboard focus away from the result body', async () => {
  const store = createRecapStore({
    status: 'ready',
    scope: 'all',
    text: 'Recap',
    errorKey: null,
    truncated: false,
    revision: 1,
  })
  const mounted = await mount(<Harness store={store} />)
  try {
    const body = document.querySelector<HTMLDivElement>('.damping-recap-body')
    assert.ok(body)
    body.focus()
    await act(async () => {
      store.set({ status: 'loading', scope: 'all', text: '', errorKey: null, truncated: false, revision: 2 })
    })
    assert.equal(document.activeElement, body)
    await act(async () => {
      store.set({ status: 'ready', scope: 'all', text: 'Regenerated', errorKey: null, truncated: false, revision: 2 })
    })
    assert.equal(document.activeElement, body)
  } finally {
    await mounted.unmount()
  }
})

test('unmounting an open recap aborts and clears its pending overlay', async () => {
  const store = createRecapStore({
    status: 'loading',
    scope: 'all',
    text: '',
    errorKey: null,
    truncated: false,
    revision: 1,
  })
  const mounted = await mount(<Harness store={store} />)
  assert.match(document.querySelector('[role="dialog"]')?.textContent ?? '', /正在生成/)
  await mounted.unmount()
  await new Promise<void>(resolve => setImmediate(resolve))
  assert.equal(store.counts().closeCalls, 1)
  assert.equal(store.counts().focusCalls, 0)
})

test('unmounting the real recap overlay aborts its in-flight request', async () => {
  const originalFetch = globalThis.fetch
  let signal: AbortSignal | undefined
  globalThis.fetch = ((_input: string | URL | Request, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    signal = init?.signal ?? undefined
    signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }, { once: true })
  })) as typeof fetch
  const store = recapStoreOf('modal-unmount-real-store')
  const RealHarness = () => {
    const useRecap = <T,>(selector: (snapshot: RecapSnapshot) => T): T =>
      useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()))
    return (
      <RecapModal
        useRecap={useRecap}
        recapActions={{
          close: () => { store.close() },
          refresh: () => { store.refresh() },
          retry: () => { store.retry() },
        }}
        t={t}
      />
    )
  }
  store.open('all', 'en')
  const mounted = await mount(<RealHarness />)
  try {
    assert.match(document.querySelector('[role="dialog"]')?.textContent ?? '', /正在生成/)
    await mounted.unmount()
    await new Promise<void>(resolve => setImmediate(resolve))
    assert.equal(signal?.aborted, true)
    assert.equal(store.getSnapshot().status, 'closed')
  } finally {
    globalThis.fetch = originalFetch
    store.dispose()
  }
})

test('Shift+Tab and Tab from the recap card stay inside the dialog', async () => {
  const store = createRecapStore({
    status: 'ready',
    scope: 'all',
    text: 'Recap',
    errorKey: null,
    truncated: false,
    revision: 1,
  })
  const mounted = await mount(<Harness store={store} />)
  try {
    const card = document.querySelector<HTMLDivElement>('.damping-recap-card')
    assert.ok(card)
    const buttons = [...card.querySelectorAll<HTMLButtonElement>('button:not([disabled])')]
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    assert.ok(first)
    assert.ok(last)

    card.focus()
    assert.equal(document.activeElement, card)
    await act(async () => {
      card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    })
    assert.equal(document.activeElement, last)

    card.focus()
    await act(async () => {
      card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    })
    assert.equal(document.activeElement, first)
  } finally {
    await mounted.unmount()
  }
})

test('releasing a drag outside the recap card does not close the dialog', async () => {
  const store = createRecapStore({
    status: 'ready',
    scope: 'all',
    text: 'Recap',
    errorKey: null,
    truncated: false,
    revision: 1,
  })
  const mounted = await mount(<Harness store={store} />)
  try {
    const backdrop = document.querySelector<HTMLDivElement>('.damping-recap-backdrop')
    const body = document.querySelector<HTMLDivElement>('.damping-recap-body')
    assert.ok(backdrop)
    assert.ok(body)
    await act(async () => {
      body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }))
      backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })
    assert.equal(store.counts().closeCalls, 0)
    assert.ok(document.querySelector('[role="dialog"]'))

    await act(async () => {
      backdrop.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }))
      backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })
    assert.equal(store.counts().closeCalls, 1)
    assert.equal(document.querySelector('[role="dialog"]'), null)
  } finally {
    await mounted.unmount()
  }
})
