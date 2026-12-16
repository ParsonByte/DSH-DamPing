import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useState } from 'react'
import type { SnapshotResult } from '../src/core/overview-control'
import { useSnapshotView } from '../src/hook/use-snapshot-view'
import { flush, installDom, mount } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

interface Payload {
  readonly value: string
}

interface Deferred {
  readonly resolve: (result: SnapshotResult<Payload>) => void
}

function createLoader() {
  const pending: Deferred[] = []
  let calls = 0
  return {
    pending,
    get calls() { return calls },
    load(signal: AbortSignal): Promise<SnapshotResult<Payload>> {
      calls += 1
      return new Promise((resolve) => {
        pending.push({ resolve })
        signal.addEventListener('abort', () => { resolve({ ok: false, error: 'cancelled' }) }, { once: true })
      })
    },
  }
}

function Harness({
  sequence,
  refresh,
  active,
  load,
}: {
  readonly sequence: number
  readonly refresh: boolean
  readonly active: boolean
  readonly load: (signal: AbortSignal, refresh: boolean) => Promise<SnapshotResult<Payload>>
}) {
  const state = useSnapshotView<Payload>({
    sequence,
    refresh,
    active,
    autoRefreshMs: 15_000,
    load,
  })
  return (
    <>
      <button type="button" data-testid="reload" onClick={() => {}}>reload</button>
      <section data-testid="content" aria-busy={state.loading || undefined} {...state.contentProps}>
        <button type="button" data-testid="inside">inside</button>
        <span data-testid="snapshot">{state.snapshot?.value ?? 'none'}</span>
        <span data-testid="loading">{String(state.loading)}</span>
        <span data-testid="error">{state.error ?? ''}</span>
        <span data-testid="held">{String(state.held)}</span>
      </section>
    </>
  )
}

function Controlled({ load }: { readonly load: (signal: AbortSignal, refresh: boolean) => Promise<SnapshotResult<Payload>> }) {
  const [sequence, setSequence] = useState(0)
  const [refresh, setRefresh] = useState(false)
  const [active, setActive] = useState(true)
  return (
    <>
      <button
        type="button"
        data-testid="reload"
        onClick={() => {
          setRefresh(true)
          setSequence(previous => previous + 1)
        }}
      >
        reload
      </button>
      <button type="button" data-testid="toggle" onClick={() => { setActive(previous => !previous) }}>
        toggle
      </button>
      <Harness sequence={sequence} refresh={refresh} active={active} load={load} />
    </>
  )
}

function text(container: HTMLElement, id: string): string {
  return container.querySelector(`[data-testid="${id}"]`)?.textContent ?? ''
}

test('a new sequence keeps the previous snapshot visible until it resolves and after it fails', async () => {
  const loader = createLoader()
  const view = await mount(<Controlled load={loader.load} />)
  try {
    assert.equal(text(view.container, 'loading'), 'true')
    assert.equal(text(view.container, 'snapshot'), 'none')
    await act(async () => { loader.pending[0]?.resolve({ ok: true, snapshot: { value: 'one' } }) })
    await flush()
    assert.equal(text(view.container, 'snapshot'), 'one')
    assert.equal(text(view.container, 'loading'), 'false')

    await act(async () => {
      view.container.querySelector<HTMLButtonElement>('[data-testid="reload"]')?.click()
    })
    assert.equal(text(view.container, 'snapshot'), 'one')
    assert.equal(text(view.container, 'loading'), 'true')
    assert.equal(view.container.querySelector('[data-testid="content"]')?.getAttribute('aria-busy'), 'true')

    await act(async () => { loader.pending.at(-1)?.resolve({ ok: false, error: 'network' }) })
    await flush()
    assert.equal(text(view.container, 'snapshot'), 'one')
    assert.equal(text(view.container, 'error'), 'network')
    assert.equal(text(view.container, 'loading'), 'false')

    await act(async () => {
      view.container.querySelector<HTMLButtonElement>('[data-testid="reload"]')?.click()
    })
    await act(async () => { loader.pending.at(-1)?.resolve({ ok: true, snapshot: { value: 'two' } }) })
    await flush()
    assert.equal(text(view.container, 'snapshot'), 'two')
    assert.equal(text(view.container, 'error'), '')
  } finally {
    await view.unmount()
  }
})

test('background refresh reports failures, defers while focus is inside, and pauses while inactive', async () => {
  const loader = createLoader()
  const originalSetInterval = window.setInterval
  const originalClearInterval = window.clearInterval
  const intervals = new Map<number, () => void>()
  let nextId = 1
  window.setInterval = ((handler: TimerHandler) => {
    if (typeof handler === 'function') intervals.set(nextId, handler as () => void)
    return nextId++
  }) as typeof window.setInterval
  window.clearInterval = ((id?: number) => {
    if (id !== undefined) intervals.delete(id)
  }) as typeof window.clearInterval
  const view = await mount(<Controlled load={loader.load} />)
  try {
    await act(async () => { loader.pending[0]?.resolve({ ok: true, snapshot: { value: 'one' } }) })
    await flush()
    assert.equal(intervals.size, 1)

    const tick = [...intervals.values()][0]
    assert.ok(tick)
    await act(async () => {
      tick()
      loader.pending.at(-1)?.resolve({ ok: false, error: 'timeout' })
    })
    await flush()
    assert.equal(text(view.container, 'error'), 'timeout')
    assert.equal(text(view.container, 'snapshot'), 'one')

    const callsBeforeHold = loader.calls
    const inside = view.container.querySelector<HTMLButtonElement>('[data-testid="inside"]')
    assert.ok(inside)
    await act(async () => { inside.focus() })
    assert.equal(text(view.container, 'held'), 'true')
    await act(async () => { tick() })
    await flush()
    assert.equal(loader.calls, callsBeforeHold)
    await act(async () => { inside.blur() })
    await flush()
    assert.equal(text(view.container, 'held'), 'false')
    assert.equal(loader.calls, callsBeforeHold + 1)
    await act(async () => { loader.pending.at(-1)?.resolve({ ok: true, snapshot: { value: 'two' } }) })
    await flush()
    assert.equal(text(view.container, 'snapshot'), 'two')
    assert.equal(text(view.container, 'error'), '')

    await act(async () => {
      view.container.querySelector<HTMLButtonElement>('[data-testid="toggle"]')?.click()
    })
    assert.equal(intervals.size, 0)
    assert.equal(text(view.container, 'snapshot'), 'two')
    const callsBeforeResume = loader.calls
    await act(async () => {
      view.container.querySelector<HTMLButtonElement>('[data-testid="toggle"]')?.click()
    })
    await flush()
    assert.equal(intervals.size, 1)
    assert.equal(loader.calls, callsBeforeResume + 1)
  } finally {
    await view.unmount()
    window.setInterval = originalSetInterval
    window.clearInterval = originalClearInterval
  }
})
