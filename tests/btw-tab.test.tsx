import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import {
  defaultBtwWindowRect,
  makeBtwConversation,
  makeBtwMinimizedIndicator,
  makeBtwWindowLayer,
  type BtwWindowLayerProps,
} from '../src/components/btw-tab'
import { zh } from '../src/i18n/messages'
import { installDom, mount, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)
const snapshot = { ownerSessionId: 'main', childId: 'side-1', minimized: false }

test('the floating window uses custom header buttons and embeds the official conversation slot', async () => {
  const Window = makeBtwWindowLayer(t)
  const minimized: string[] = []
  const cleared: Array<[string, string]> = []
  let finishClear: ((value: boolean) => void) | undefined
  const renderedSlots: string[] = []
  const props: BtwWindowLayerProps = {
    getSnapshot: () => snapshot,
    useResource: () => ({ status: 'live', value: { marker: true } }),
    SessionProvider: ({ children }) => <div data-test-session-provider="">{children}</div>,
    renderSlot: (name) => {
      renderedSlots.push(name)
      return <div data-test-slot={name} aria-hidden="true" />
    },
    minimize: (owner) => { minimized.push(owner) },
    clear: (owner, childId) => {
      cleared.push([owner, childId])
      return new Promise<boolean>((resolve) => { finishClear = resolve })
    },
  }
  const mounted = await mount(<Window {...props} />)
  try {
    const root = document.querySelector<HTMLElement>('.damping-btw-window')
    assert.ok(root)
    assert.equal(root.getAttribute('role'), 'dialog')
    assert.equal(root.getAttribute('aria-label'), t('btw.title'))
    const defaultRect = defaultBtwWindowRect(window.innerWidth, window.innerHeight)
    assert.equal(root.style.left, `${defaultRect.x}px`)
    assert.equal(root.style.top, `${defaultRect.y}px`)
    assert.equal(root.style.width, `${defaultRect.width}px`)
    assert.equal(root.style.height, `${defaultRect.height}px`)
    assert.equal(root.querySelector('.damping-btw-window-note'), null)
    assert.ok(root.querySelector('.damping-btw-window-head + .damping-btw-window-body'), 'conversation content follows the header directly')
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('.damping-btw-window-icon')]
    assert.equal(buttons.length, 2)
    assert.equal(buttons[0]?.getAttribute('aria-label'), t('btw.minimize'))
    assert.equal(buttons[1]?.getAttribute('aria-label'), t('btw.clear'))
    assert.deepEqual(renderedSlots, ['damping-btw.conversation'])
    assert.ok(root.querySelector('[data-test-session-provider] [data-test-slot="damping-btw.conversation"]'))

    await act(async () => { buttons[0]?.click() })
    assert.deepEqual(minimized, ['main'])
    buttons[1]?.focus()
    await act(async () => { buttons[1]?.click() })
    assert.deepEqual(cleared, [['main', 'side-1']])
    assert.equal(buttons[1]?.getAttribute('aria-label'), t('btw.clearing'))
    assert.equal(buttons[1]?.getAttribute('aria-disabled'), 'true')
    assert.equal(buttons[1]?.getAttribute('aria-busy'), 'true')
    assert.equal(document.activeElement, buttons[1])
    await act(async () => { finishClear?.(true); await Promise.resolve() })
    assert.equal(buttons[1]?.getAttribute('aria-label'), t('btw.clear'))
    assert.equal(buttons[1]?.getAttribute('aria-disabled'), 'false')
  } finally {
    await mounted.unmount()
  }
})

test('the floating window shows loading, failed-with-retry, and unavailable resource states', async () => {
  const Window = makeBtwWindowLayer(t)
  const base: BtwWindowLayerProps = {
    getSnapshot: () => snapshot,
    SessionProvider: ({ children }) => <>{children}</>,
  }
  const loading = await mount(<Window {...base} useResource={() => ({ status: 'loading' })} />)
  try {
    const notice = document.querySelector('.damping-btw-tab-notice')
    assert.equal(notice?.textContent, t('btw.loading'))
    assert.equal(notice?.getAttribute('role'), 'status')
  } finally {
    await loading.unmount()
  }
  let failedCalls = 0
  const failed = await mount(<Window {...base} useResource={() => {
    failedCalls += 1
    return failedCalls === 1 ? { status: 'failed' } : { status: 'loading' }
  }} />)
  try {
    const notice = document.querySelector('.damping-btw-tab-notice')
    assert.equal(notice?.textContent, t('btw.openFailed'))
    assert.equal(document.querySelector('.damping-btw-tab-recovery')?.getAttribute('role'), 'alert')
    const retry = document.querySelector<HTMLButtonElement>('.damping-btw-retry')
    assert.ok(retry)
    assert.equal(retry.textContent, t('btw.retry'))
    await act(async () => { retry.click() })
    assert.equal(document.querySelector('.damping-btw-tab-notice')?.textContent, t('btw.loading'))
    assert.ok(failedCalls >= 2, 'retry remounts the resource subscription')
  } finally {
    await failed.unmount()
  }
  const none = await mount(<Window {...base} useResource={() => ({ status: 'none' })} />)
  try {
    const notice = document.querySelector('.damping-btw-tab-notice')
    assert.equal(notice?.textContent, t('btw.unavailable'))
    assert.equal(notice?.getAttribute('role'), 'alert')
  } finally {
    await none.unmount()
  }
})

test('the embedded conversation renders the native conversation content factory with the Chat view', async () => {
  const Conversation = makeBtwConversation()
  const calls: Array<{ name: string; props: Record<string, unknown>; local: Record<string, unknown> | undefined }> = []
  const mounted = await mount(<Conversation renderFactorySlot={(name, props, local) => {
    calls.push({ name, props, local })
    return <div data-test-factory={name} />
  }} />)
  try {
    assert.equal(calls.length, 1)
    assert.equal(calls[0]?.name, 'conversation.content')
    assert.equal(calls[0]?.props['variant'], 'embedded')
    assert.equal(calls[0]?.props['phase'], 'active')
    assert.equal(calls[0]?.props['hero'], false)
    assert.equal(typeof calls[0]?.props['onWorkspaceSelected'], 'function')
    const slots = calls[0]?.local?.['slots'] as { views?: unknown } | undefined
    assert.equal(typeof slots?.views, 'function')
    assert.ok(document.querySelector('[data-test-factory="conversation.content"]'))
  } finally {
    await mounted.unmount()
  }
})

test('the minimized btw indicator stays near the bottom-right sidebar entry and restores the click target', async () => {
  const Indicator = makeBtwMinimizedIndicator(t)
  let stored: { ownerSessionId: string; childId: string; minimized: boolean } | undefined = {
    ownerSessionId: 'main',
    childId: 'side-1',
    minimized: true,
  }
  let listener: (() => void) | undefined
  const restored: string[] = []
  const mounted = await mount(
    <Indicator
      subscribe={(next) => { listener = next; return () => { listener = undefined } }}
      getSnapshot={() => stored}
      restore={(owner) => { restored.push(owner) }}
    />,
  )
  try {
    const button = document.querySelector<HTMLButtonElement>('.damping-btw-minimized')
    assert.ok(button)
    assert.equal(button.getAttribute('aria-label'), t('btw.restore'))
    assert.match(button.textContent ?? '', new RegExp(t('btw.title'), 'u'))
    await act(async () => { button.click() })
    assert.deepEqual(restored, ['main'])
    stored = undefined
    await act(async () => { listener?.() })
    assert.equal(document.querySelector('.damping-btw-minimized'), null)
  } finally {
    await mounted.unmount()
  }
})

test('the floating window defaults to the right side and can move by its header and resize from its corner', async () => {
  const rect = defaultBtwWindowRect(1280, 820)
  assert.deepEqual(rect, { x: 718, y: 110, width: 538, height: 600 })
  assert.equal(rect.x + rect.width + 24, 1280)
  assert.ok(Math.abs(rect.y - (820 - rect.height) / 2) <= 1)

  const Window = makeBtwWindowLayer(t)
  const mounted = await mount(<Window
    getSnapshot={() => snapshot}
    useResource={() => ({ status: 'live', value: { marker: true } })}
    SessionProvider={({ children }) => <>{children}</>}
  />)
  try {
    const root = document.querySelector<HTMLElement>('.damping-btw-window')
    const header = root?.querySelector<HTMLElement>('.damping-btw-window-head')
    const resizer = root?.querySelector<HTMLElement>('.damping-btw-window-resize')
    assert.ok(root && header && resizer)
    const initial = defaultBtwWindowRect(window.innerWidth, window.innerHeight)
    await act(async () => {
      header.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 100, clientY: 100 }))
      window.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, button: 0, clientX: 70, clientY: 120 }))
      window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 70, clientY: 120 }))
    })
    assert.equal(root.style.left, `${initial.x - 30}px`)
    assert.equal(root.style.top, `${initial.y + 20}px`)
    await act(async () => {
      resizer.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 200, clientY: 200 }))
      window.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, button: 0, clientX: 208, clientY: 208 }))
      window.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0, clientX: 208, clientY: 208 }))
    })
    assert.equal(root.style.width, `${initial.width + 8}px`)
    assert.equal(root.style.height, `${initial.height + 8}px`)
  } finally {
    await mounted.unmount()
  }
})

test('the btw window keeps its presence through GSAP minimize/close exits and re-enters on restore', async () => {
  const Window = makeBtwWindowLayer(t)
  let current: { ownerSessionId: string; childId: string; minimized: boolean } | undefined = {
    ownerSessionId: 'main', childId: 'side-1', minimized: false,
  }
  const listeners = new Set<() => void>()
  const change = (next: typeof current): void => {
    current = next
    for (const listener of [...listeners]) listener()
  }
  const mounted = await mount(<Window
    subscribe={(listener) => { listeners.add(listener); return () => { listeners.delete(listener) } }}
    getSnapshot={() => current}
    useResource={() => ({ status: 'live', value: { marker: true } })}
    SessionProvider={({ children }) => <>{children}</>}
  />)
  try {
    let root = document.querySelector<HTMLElement>('.damping-btw-window')
    assert.equal(root?.getAttribute('data-state'), 'open')
    await act(async () => { change({ ...current!, minimized: true }) })
    root = document.querySelector<HTMLElement>('.damping-btw-window')
    assert.ok(root, 'the window stays mounted during the minimize animation')
    assert.equal(root.getAttribute('data-state'), 'minimize')
    await act(async () => { await new Promise<void>((resolve) => { setTimeout(resolve, 260) }) })
    assert.equal(document.querySelector('.damping-btw-window'), null)
    await act(async () => { change({ ...current!, minimized: false }) })
    root = document.querySelector<HTMLElement>('.damping-btw-window')
    assert.equal(root?.getAttribute('data-state'), 'open', 'restoring plays the open animation again')
    await act(async () => { change(undefined) })
    root = document.querySelector<HTMLElement>('.damping-btw-window')
    assert.ok(root, 'the window stays mounted during the close animation')
    assert.equal(root.getAttribute('data-state'), 'close')
    await act(async () => { await new Promise<void>((resolve) => { setTimeout(resolve, 260) }) })
    assert.equal(document.querySelector('.damping-btw-window'), null)
  } finally {
    await mounted.unmount()
  }
})
