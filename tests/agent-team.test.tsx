import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useRef, useState, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import {
  AgentTeamComposerStatus,
  AgentTeamDisableDialog,
  AgentTeamToggle,
} from '../src/components/agent-team'
import { zh } from '../src/i18n/messages'
import { installDom, mount, stubMatchMedia, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })
const t = translator(zh)

type TeamState = {
  agentTeam?: { enabled: boolean }
  modelSelection?: { lastUsed: unknown }
}

function createTeamStore(initial: TeamState) {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    get(name: string): unknown {
      return state[name as keyof TeamState]
    },
    set(next: Partial<TeamState>) {
      state = { ...state, ...next }
      for (const listener of [...listeners]) listener()
    },
  }
}

function createTeamHooks(
  store: ReturnType<typeof createTeamStore>,
  options: { subagent?: boolean; origin?: string } = {},
) {
  const useProjection = (name: string) => useSyncExternalStore(store.subscribe, () => store.get(name))
  const useSession = <T,>(selector: (snapshot: { subagent: unknown }) => T): T =>
    selector({ subagent: options.subagent === true ? { id: 'child' } : null })
  const useSessions = <T,>(selector: (state: { byId: Record<string, { origin?: string } | undefined> }) => T): T =>
    selector({ byId: { s1: { origin: options.origin ?? 'user' } } })
  return { sessionId: 's1', useProjection, useSession, useSessions }
}

async function click(element: Element): Promise<void> {
  await act(async () => {
    if (element instanceof HTMLInputElement) element.click()
    else element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    await Promise.resolve()
    await Promise.resolve()
  })
}

async function keydown(target: EventTarget, key: string, options: { shiftKey?: boolean } = {}): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new window.KeyboardEvent('keydown', {
      key, bubbles: true, cancelable: true, shiftKey: options.shiftKey ?? false,
    }))
  })
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

function buttonWithText(container: HTMLElement, text: string): HTMLButtonElement {
  const button = [...container.querySelectorAll<HTMLButtonElement>('button')].find(candidate => candidate.textContent === text)
  if (button === undefined) throw new Error(`button ${text} missing`)
  return button
}

function DialogHarness({
  pending = false, error = null, onCancel = () => undefined, onConfirm = () => undefined,
}: {
  pending?: boolean
  error?: string | null
  onCancel?: () => void
  onConfirm?: () => void
}) {
  const returnRef = useRef<HTMLButtonElement | null>(null)
  return (
    <>
      <button ref={returnRef} type="button">team trigger</button>
      <AgentTeamDisableDialog
        t={t}
        pending={pending}
        error={error}
        returnFocusRef={returnRef}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    </>
  )
}

function LiveDialog() {
  const [open, setOpen] = useState(true)
  const [confirmations, setConfirmations] = useState(0)
  const returnRef = useRef<HTMLButtonElement | null>(null)
  return (
    <>
      <button ref={returnRef} type="button" onClick={() => { setOpen(true) }}>team trigger</button>
      <span data-testid="confirmations">{confirmations}</span>
      {open && (
        <AgentTeamDisableDialog
          t={t}
          pending={false}
          error={null}
          returnFocusRef={returnRef}
          onCancel={() => { setOpen(false) }}
          onConfirm={() => { setConfirmations(value => value + 1) }}
        />
      )}
    </>
  )
}

function ReopenableDialog() {
  const [open, setOpen] = useState(true)
  const returnRef = useRef<HTMLButtonElement | null>(null)
  return (
    <>
      <button ref={returnRef} type="button">team trigger</button>
      <button type="button" onClick={() => { setOpen(true) }}>reopen</button>
      <AgentTeamDisableDialog
        open={open}
        t={t}
        pending={false}
        error={null}
        returnFocusRef={returnRef}
        onCancel={() => { setOpen(false) }}
        onConfirm={() => undefined}
      />
    </>
  )
}

function FallbackDialog() {
  const [open, setOpen] = useState(true)
  const returnRef = useRef<HTMLButtonElement | null>(null)
  const fallbackRef = useRef<HTMLButtonElement | null>(null)
  return (
    <>
      <button ref={returnRef} type="button" disabled>disabled teamwork button</button>
      <button ref={fallbackRef} type="button" onClick={() => { setOpen(true) }}>model trigger</button>
      {open && (
        <AgentTeamDisableDialog
          t={t}
          pending={false}
          error={null}
          returnFocusRef={returnRef}
          fallbackFocusRef={fallbackRef}
          onCancel={() => { setOpen(false) }}
          onConfirm={() => undefined}
        />
      )}
    </>
  )
}

test('the teamwork icon button reflects pressed state and dispatches the matching action', async () => {
  let enabled = 0
  let disabled = 0
  const off = await mount(
    <AgentTeamToggle
      enabled={false}
      locked={false}
      pending={false}
      t={t}
      onEnable={() => { enabled += 1 }}
      onDisable={() => { disabled += 1 }}
    />,
  )
  try {
    const button = off.container.querySelector<HTMLButtonElement>('.damping-team-toggle')
    assert.notEqual(button, null)
    assert.equal(button?.type, 'button')
    assert.equal(button?.getAttribute('aria-label'), '智能体团队协作')
    assert.equal(button?.getAttribute('aria-pressed'), 'false')
    assert.equal(button?.getAttribute('title'), '开启智能体团队协作')
    assert.equal(button?.hasAttribute('aria-busy'), false)
    assert.notEqual(button?.querySelector('.damping-team-toggle-icon'), null)
    await click(button as HTMLButtonElement)
    assert.equal(enabled, 1)
    assert.equal(disabled, 0)
  } finally {
    await off.unmount()
  }

  const on = await mount(
    <AgentTeamToggle
      enabled
      locked={false}
      pending={false}
      t={t}
      onEnable={() => { enabled += 1 }}
      onDisable={() => { disabled += 1 }}
    />,
  )
  try {
    const button = on.container.querySelector<HTMLButtonElement>('.damping-team-toggle')
    assert.equal(button?.getAttribute('aria-pressed'), 'true')
    assert.equal(button?.getAttribute('title'), '关闭智能体团队协作')
    await click(button as HTMLButtonElement)
    assert.equal(enabled, 1)
    assert.equal(disabled, 1)
  } finally {
    await on.unmount()
  }
})

test('the teamwork icon button locks and shows a spinner while a save is pending or locked', async () => {
  let calls = 0
  const view = await mount(
    <AgentTeamToggle
      enabled={false}
      locked={false}
      pending
      t={t}
      onEnable={() => { calls += 1 }}
      onDisable={() => { calls += 1 }}
    />,
  )
  try {
    const button = view.container.querySelector<HTMLButtonElement>('.damping-team-toggle')
    assert.equal(button?.disabled, true)
    assert.equal(button?.getAttribute('aria-busy'), 'true')
    assert.notEqual(button?.querySelector('.damping-team-toggle-spinner'), null)
    assert.equal(button?.querySelector('.damping-team-toggle-icon'), null)
    await click(button as HTMLButtonElement)
    assert.equal(calls, 0)
  } finally {
    await view.unmount()
  }

  const locked = await mount(
    <AgentTeamToggle
      enabled
      locked
      pending={false}
      t={t}
      onEnable={() => { calls += 1 }}
      onDisable={() => { calls += 1 }}
    />,
  )
  try {
    const button = locked.container.querySelector<HTMLButtonElement>('.damping-team-toggle')
    assert.equal(button?.disabled, true)
    assert.equal(button?.hasAttribute('aria-busy'), false)
    await click(button as HTMLButtonElement)
    assert.equal(calls, 0)
  } finally {
    await locked.unmount()
  }
})

test('the disable dialog mirrors the official risk acknowledgement and gates the primary action', async () => {
  let cancels = 0
  let confirms = 0
  const view = await mount(
    <DialogHarness onCancel={() => { cancels += 1 }} onConfirm={() => { confirms += 1 }} />,
  )
  try {
    const dialog = view.container.querySelector<HTMLElement>('.damping-modal-dialog')
    assert.notEqual(dialog, null)
    assert.equal(dialog?.getAttribute('role'), 'dialog')
    assert.equal(dialog?.getAttribute('aria-modal'), 'true')
    const title = view.container.querySelector<HTMLElement>('.damping-modal-title')
    assert.match(title?.textContent ?? '', /确认关闭智能体团队协作？/)
    assert.notEqual(title?.querySelector('.damping-modal-warning-icon'), null)
    assert.equal(dialog?.getAttribute('aria-labelledby'), title?.id)
    const describedBy = dialog?.getAttribute('aria-describedby') ?? ''
    const copy = view.container.querySelector<HTMLElement>('.damping-modal-copy')
    assert.equal(describedBy, copy?.id)
    assert.match(copy?.textContent ?? '', /将停止共享任务工具和团队协调指令/)
    assert.match(copy?.textContent ?? '', /关闭后可能影响缓存复用/)
    const checkbox = view.container.querySelector<HTMLInputElement>('.damping-check-input')
    assert.notEqual(checkbox, null)
    assert.equal(checkbox?.type, 'checkbox')
    assert.equal(checkbox?.checked, false)
    assert.equal(document.activeElement, checkbox)
    const label = view.container.querySelector<HTMLElement>('.damping-modal-check')
    assert.match(label?.textContent ?? '', /我已了解这些风险，并愿意继续/)
    const confirm = buttonWithText(view.container, '确认关闭')
    assert.equal(confirm.disabled, true)
    assert.equal(confirm.getAttribute('disabled') !== null, true)
    const cancel = buttonWithText(view.container, '取消')
    assert.equal(cancel.disabled, false)

    await click(confirm)
    assert.equal(confirms, 0)
    await click(checkbox as HTMLInputElement)
    assert.equal(checkbox?.checked, true)
    assert.equal(confirm.disabled, false)
    await click(confirm)
    assert.equal(confirms, 1)
    assert.equal(cancels, 0)

    const close = view.container.querySelector<HTMLButtonElement>('.damping-modal-close')
    assert.equal(close?.getAttribute('aria-label'), '关闭')
    await click(close as HTMLButtonElement)
    await click(cancel)
    await click(view.container.querySelector('.damping-modal-mask') as HTMLElement)
    await keydown(checkbox as HTMLInputElement, 'Escape')
    assert.equal(cancels, 4)
  } finally {
    await view.unmount()
  }
})

test('the disable dialog traps Tab focus and restores it after cancel or Escape', async () => {
  const view = await mount(<LiveDialog />)
  try {
    const trigger = buttonWithText(view.container, 'team trigger')
    let dialog = view.container.querySelector<HTMLElement>('.damping-modal-dialog')
    let checkbox = view.container.querySelector<HTMLInputElement>('.damping-check-input') as HTMLInputElement
    assert.equal(document.activeElement, checkbox)
    const close = view.container.querySelector<HTMLButtonElement>('.damping-modal-close') as HTMLButtonElement
    await click(checkbox)
    const confirm = buttonWithText(view.container, '确认关闭')
    confirm.focus()
    await keydown(confirm, 'Tab')
    assert.equal(document.activeElement, close)
    await keydown(close, 'Tab', { shiftKey: true })
    assert.equal(document.activeElement, confirm)

    await click(buttonWithText(view.container, '取消'))
    await flush()
    assert.equal(view.container.querySelector('.damping-modal-dialog'), null)
    assert.equal(document.activeElement, trigger)

    await click(trigger)
    dialog = view.container.querySelector<HTMLElement>('.damping-modal-dialog')
    assert.notEqual(dialog, null)
    checkbox = view.container.querySelector<HTMLInputElement>('.damping-check-input') as HTMLInputElement
    assert.equal(document.activeElement, checkbox)
    await keydown(checkbox, 'Escape')
    await flush()
    assert.equal(view.container.querySelector('.damping-modal-dialog'), null)
    assert.equal(document.activeElement, trigger)
  } finally {
    await view.unmount()
  }
})

test('the disable dialog falls back to the model trigger when the teamwork button cannot take focus', async () => {
  const view = await mount(<FallbackDialog />)
  try {
    const fallback = buttonWithText(view.container, 'model trigger')
    assert.equal(document.activeElement, view.container.querySelector('.damping-check-input'))
    await click(buttonWithText(view.container, '取消'))
    await flush()
    assert.equal(view.container.querySelector('.damping-modal-dialog'), null)
    assert.equal(document.activeElement, fallback)
  } finally {
    await view.unmount()
  }
})

test('the disable dialog ignores dismissal while saving and exposes inline save errors', async () => {
  let cancels = 0
  let confirms = 0
  const view = await mount(
    <DialogHarness
      pending
      onCancel={() => { cancels += 1 }}
      onConfirm={() => { confirms += 1 }}
    />,
  )
  try {
    const dialog = view.container.querySelector<HTMLElement>('.damping-modal-dialog') as HTMLElement
    assert.equal(dialog.getAttribute('aria-busy'), 'true')
    assert.equal(document.activeElement, dialog)
    assert.equal(view.container.querySelector<HTMLInputElement>('.damping-check-input')?.disabled, true)
    assert.equal(view.container.querySelector<HTMLButtonElement>('.damping-modal-close')?.disabled, true)
    assert.equal(buttonWithText(view.container, '取消').disabled, true)
    assert.equal(buttonWithText(view.container, '确认关闭').disabled, true)
    await keydown(dialog, 'Escape')
    await click(view.container.querySelector('.damping-modal-mask') as HTMLElement)
    await click(view.container.querySelector('.damping-modal-close') as HTMLButtonElement)
    assert.equal(cancels, 0)
    assert.equal(confirms, 0)

    await act(async () => {
      view.root.render(
        <DialogHarness
          pending={false}
          error="无法确认智能体团队协作设置已保存，请重试：save failed"
          onCancel={() => { cancels += 1 }}
          onConfirm={() => { confirms += 1 }}
        />,
      )
    })
    const alert = view.container.querySelector('[role="alert"]')
    assert.match(alert?.textContent ?? '', /无法确认智能体团队协作设置已保存，请重试：save failed/)
    assert.match(dialog.getAttribute('aria-describedby') ?? '', new RegExp(alert?.id ?? ''))
    assert.equal(document.activeElement, view.container.querySelector('.damping-check-input'))
  } finally {
    await view.unmount()
  }
})

test('reopening the disable dialog resets its risk acknowledgement', async () => {
  const view = await mount(<ReopenableDialog />)
  try {
    const checkbox = view.container.querySelector<HTMLInputElement>('.damping-check-input')
    assert.ok(checkbox)
    assert.equal(checkbox.checked, false)
    await click(checkbox as HTMLInputElement)
    assert.equal(checkbox.checked, true)
    assert.equal(buttonWithText(view.container, '确认关闭').disabled, false)
    await click(buttonWithText(view.container, '取消'))
    await act(async () => { buttonWithText(view.container, 'reopen').click() })
    const reopened = view.container.querySelector<HTMLInputElement>('.damping-check-input')
    assert.ok(reopened)
    assert.equal(reopened.checked, false)
    assert.equal(buttonWithText(view.container, '确认关闭').disabled, true)
  } finally {
    await view.unmount()
  }
})

test('the disable dialog entrance uses GSAP and respects reduced motion', async () => {
  const view = await mount(<DialogHarness />)
  const dialog = view.container.querySelector<HTMLElement>('.damping-modal-dialog') as HTMLElement
  const mask = view.container.querySelector<HTMLElement>('.damping-modal-mask') as HTMLElement
  assert.ok(gsap.getTweensOf(dialog).length > 0)
  assert.ok(gsap.getTweensOf(mask).length > 0)
  await view.unmount()
  assert.equal(gsap.getTweensOf(dialog).length, 0)
  assert.equal(gsap.getTweensOf(mask).length, 0)

  const restore = stubMatchMedia(true)
  const reduced = await mount(<DialogHarness />)
  try {
    const reducedDialog = reduced.container.querySelector<HTMLElement>('.damping-modal-dialog') as HTMLElement
    const reducedMask = reduced.container.querySelector<HTMLElement>('.damping-modal-mask') as HTMLElement
    assert.equal(gsap.getTweensOf(reducedDialog).length, 0)
    assert.equal(gsap.getTweensOf(reducedMask).length, 0)
    assert.equal(reducedDialog.style.opacity, '')
    assert.equal(reducedMask.style.opacity, '')
  } finally {
    await reduced.unmount()
    restore()
  }
})

test('the composer-left status appears only for an enabled root session and stays static', async () => {
  const store = createTeamStore({ agentTeam: { enabled: true }, modelSelection: { lastUsed: null } })
  const view = await mount(<AgentTeamComposerStatus {...createTeamHooks(store)} t={t} />)
  try {
    const badge = view.container.querySelector<HTMLElement>('.damping-composer-team')
    assert.notEqual(badge, null)
    assert.match(badge?.textContent ?? '', /团队协作/)
    assert.equal(badge?.getAttribute('role'), 'status')
    assert.equal(badge?.getAttribute('aria-label'), '智能体团队协作已开启')
    assert.equal(gsap.getTweensOf(badge as HTMLElement).length, 0)
    assert.equal(badge?.style.opacity, '')
    assert.equal(badge?.style.transform, '')
    const icon = view.container.querySelector<SVGElement>('.damping-composer-team-icon')
    assert.notEqual(icon, null)
    assert.equal(gsap.getTweensOf(icon as SVGElement).length, 0)
    await act(async () => { store.set({ agentTeam: { enabled: false } }) })
    assert.equal(view.container.querySelector('.damping-composer-team'), null)
    await act(async () => { store.set({ agentTeam: { enabled: true } }) })
    assert.notEqual(view.container.querySelector('.damping-composer-team'), null)
  } finally {
    await view.unmount()
  }

  const childStore = createTeamStore({ agentTeam: { enabled: true }, modelSelection: { lastUsed: null } })
  const child = await mount(<AgentTeamComposerStatus {...createTeamHooks(childStore, { subagent: true })} t={t} />)
  try {
    assert.equal(child.container.querySelector('.damping-composer-team'), null)
  } finally {
    await child.unmount()
  }

  const missingStore = createTeamStore({ modelSelection: { lastUsed: null } })
  const missing = await mount(<AgentTeamComposerStatus {...createTeamHooks(missingStore)} t={t} />)
  try {
    assert.equal(missing.container.querySelector('.damping-composer-team'), null)
  } finally {
    await missing.unmount()
  }
})

test('the composer-left status stays static under reduced motion too', async () => {
  const restore = stubMatchMedia(true)
  const store = createTeamStore({ agentTeam: { enabled: true }, modelSelection: { lastUsed: null } })
  const view = await mount(<AgentTeamComposerStatus {...createTeamHooks(store)} t={t} />)
  try {
    const badge = view.container.querySelector<HTMLElement>('.damping-composer-team')
    assert.notEqual(badge, null)
    assert.equal(gsap.getTweensOf(badge as HTMLElement).length, 0)
    assert.equal(badge?.style.opacity, '')
    const icon = view.container.querySelector<SVGElement>('.damping-composer-team-icon')
    assert.notEqual(icon, null)
    assert.equal(gsap.getTweensOf(icon as SVGElement).length, 0)
  } finally {
    await view.unmount()
    restore()
  }
})
