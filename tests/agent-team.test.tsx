import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { AgentTeamComposerStatus, AgentTeamPane, AgentTeamSummary } from '../src/client/components/agent-team'
import { zh } from '../src/client/i18n/messages'
import type { SelectResult } from '../src/client/core/types'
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
    element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    await Promise.resolve()
    await Promise.resolve()
  })
}

async function keydown(target: EventTarget, key: string): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  })
}

function buttonWithText(container: HTMLElement, text: string): HTMLButtonElement {
  const button = [...container.querySelectorAll<HTMLButtonElement>('button')].find(candidate => candidate.textContent === text)
  if (button === undefined) throw new Error(`button ${text} missing`)
  return button
}

test('the teamwork summary reflects availability, session kind, and saved state', async () => {
  const store = createTeamStore({ agentTeam: { enabled: false }, modelSelection: { lastUsed: null } })
  const hooks = createTeamHooks(store)
  let opened = 0
  const view = await mount(
    <AgentTeamSummary {...hooks} locked={false} t={t} onOpen={() => { opened += 1 }} />,
  )
  try {
    const row = view.container.querySelector<HTMLButtonElement>('.damping-team-row')
    assert.notEqual(row, null)
    assert.match(row?.textContent ?? '', /智能体团队协作/)
    assert.match(row?.textContent ?? '', /关闭/)
    assert.notEqual(row?.querySelector('.damping-team-row-icon'), null)
    assert.equal(row?.querySelector('.damping-team-row-state')?.getAttribute('data-state'), 'off')
    await click(row as HTMLButtonElement)
    assert.equal(opened, 1)

    await act(async () => { store.set({ agentTeam: { enabled: true } }) })
    assert.match(row?.textContent ?? '', /开启/)
    assert.equal(row?.querySelector('.damping-team-row-state')?.getAttribute('data-state'), 'on')
  } finally {
    await view.unmount()
  }

  const hiddenStore = createTeamStore({ modelSelection: { lastUsed: null } })
  const hidden = await mount(
    <AgentTeamSummary {...createTeamHooks(hiddenStore)} locked={false} t={t} onOpen={() => {}} />,
  )
  try {
    assert.equal(hidden.container.querySelector('.damping-team-row'), null)
  } finally {
    await hidden.unmount()
  }

  for (const options of [{ subagent: true }, { origin: 'subagent' }]) {
    const childStore = createTeamStore({ agentTeam: { enabled: false }, modelSelection: { lastUsed: null } })
    const child = await mount(
      <AgentTeamSummary {...createTeamHooks(childStore, options)} locked={false} t={t} onOpen={() => {}} />,
    )
    try {
      assert.equal(child.container.querySelector('.damping-team-row'), null)
    } finally {
      await child.unmount()
    }
  }
})

test('the switch saves team mode and reflects the published projection', async () => {
  const store = createTeamStore({ agentTeam: { enabled: false }, modelSelection: { lastUsed: null } })
  const calls: boolean[] = []
  const select = async (enabled: boolean): Promise<SelectResult> => {
    calls.push(enabled)
    store.set({ agentTeam: { enabled } })
    return { ok: true }
  }
  const view = await mount(
    <AgentTeamPane {...createTeamHooks(store)} locked={false} t={t} selectTeamMode={select} onBack={() => {}} />,
  )
  try {
    let toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    assert.equal(toggle.getAttribute('aria-checked'), 'false')
    assert.equal(document.activeElement, toggle)
    assert.match(view.container.textContent ?? '', /通过共享任务板协调多个智能体/)
    assert.equal(view.container.querySelector('[role="alert"]'), null)

    await click(toggle)
    assert.deepEqual(calls, [true])
    toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    assert.equal(toggle.getAttribute('aria-checked'), 'true')
    assert.equal(toggle.disabled, false)

    await click(toggle)
    assert.deepEqual(calls, [true, false])
    toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    assert.equal(toggle.getAttribute('aria-checked'), 'false')
  } finally {
    await view.unmount()
  }
})

test('disabling after model use asks for an inline confirmation before saving', async () => {
  const store = createTeamStore({
    agentTeam: { enabled: true },
    modelSelection: { lastUsed: { provider: 'p', model: 'm' } },
  })
  const calls: boolean[] = []
  const select = async (enabled: boolean): Promise<SelectResult> => {
    calls.push(enabled)
    store.set({ agentTeam: { enabled } })
    return { ok: true }
  }
  const view = await mount(
    <AgentTeamPane {...createTeamHooks(store)} locked={false} t={t} selectTeamMode={select} onBack={() => {}} />,
  )
  try {
    let toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    assert.equal(toggle.getAttribute('aria-checked'), 'true')
    await click(toggle)
    assert.deepEqual(calls, [])
    assert.match(view.container.textContent ?? '', /确认关闭智能体团队协作？/)
    const cancel = buttonWithText(view.container, '取消')
    assert.equal(document.activeElement, cancel)

    await click(cancel)
    assert.deepEqual(calls, [])
    toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    assert.equal(document.activeElement, toggle)

    await click(toggle)
    const confirm = buttonWithText(view.container, '确认关闭')
    await click(confirm)
    assert.deepEqual(calls, [false])
    toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    assert.equal(toggle.getAttribute('aria-checked'), 'false')
    assert.doesNotMatch(view.container.textContent ?? '', /确认关闭智能体团队协作？/)
  } finally {
    await view.unmount()
  }
})

test('a failed save stays on the switch with a localized error', async () => {
  const store = createTeamStore({ agentTeam: { enabled: false }, modelSelection: { lastUsed: null } })
  const view = await mount(
    <AgentTeamPane
      {...createTeamHooks(store)}
      locked={false}
      t={t}
      selectTeamMode={async () => ({ ok: false, error: { code: 'team/fail', message: 'save failed' } })}
      onBack={() => {}}
    />,
  )
  try {
    const toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    await click(toggle)
    const alert = view.container.querySelector('[role="alert"]')
    assert.match(alert?.textContent ?? '', /无法确认智能体团队协作设置已保存，请重试：save failed/)
    assert.equal(toggle.getAttribute('aria-checked'), 'false')
    assert.equal(toggle.disabled, false)
  } finally {
    await view.unmount()
  }
})

test('the switch is disabled while the selection projection is unavailable and during a pending save', async () => {
  const missingStore = createTeamStore({ agentTeam: { enabled: false } })
  const missing = await mount(
    <AgentTeamPane {...createTeamHooks(missingStore)} locked={false} t={t} selectTeamMode={async () => ({ ok: true })} onBack={() => {}} />,
  )
  try {
    assert.equal(missing.container.querySelector<HTMLButtonElement>('[role="switch"]')?.disabled, true)
  } finally {
    await missing.unmount()
  }

  const store = createTeamStore({ agentTeam: { enabled: false }, modelSelection: { lastUsed: null } })
  let release!: (result: SelectResult) => void
  const pending = await mount(
    <AgentTeamPane
      {...createTeamHooks(store)}
      locked={false}
      t={t}
      selectTeamMode={() => new Promise<SelectResult>(resolve => { release = resolve })}
      onBack={() => {}}
    />,
  )
  try {
    const toggle = pending.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    await click(toggle)
    assert.equal(toggle.disabled, true)
    assert.equal(toggle.getAttribute('aria-checked'), 'false')
    await act(async () => {
      release({ ok: true })
      await Promise.resolve()
      await Promise.resolve()
    })
    assert.equal(toggle.disabled, false)
  } finally {
    await pending.unmount()
  }
})

test('the team pane focuses its back button when the switch cannot take focus', async () => {
  const missingStore = createTeamStore({ agentTeam: { enabled: false } })
  const missing = await mount(
    <AgentTeamPane {...createTeamHooks(missingStore)} locked={false} t={t} selectTeamMode={async () => ({ ok: true })} onBack={() => {}} />,
  )
  try {
    const toggle = missing.container.querySelector<HTMLButtonElement>('[role="switch"]')
    assert.equal(toggle?.disabled, true)
    const back = missing.container.querySelector<HTMLButtonElement>('button[aria-label="返回模型设置"]')
    assert.notEqual(back, null)
    assert.equal(document.activeElement, back)
  } finally {
    await missing.unmount()
  }

  const unavailableStore = createTeamStore({})
  const unavailable = await mount(
    <AgentTeamPane {...createTeamHooks(unavailableStore)} locked={false} t={t} selectTeamMode={async () => ({ ok: true })} onBack={() => {}} />,
  )
  try {
    assert.equal(unavailable.container.querySelector('[role="switch"]'), null)
    const back = unavailable.container.querySelector<HTMLButtonElement>('button[aria-label="返回模型设置"]')
    assert.notEqual(back, null)
    assert.equal(document.activeElement, back)
  } finally {
    await unavailable.unmount()
  }
})

test('Escape is handled by the popover owner, not the team pane', async () => {
  const store = createTeamStore({ agentTeam: { enabled: false }, modelSelection: { lastUsed: null } })
  const view = await mount(
    <AgentTeamPane {...createTeamHooks(store)} locked={false} t={t} selectTeamMode={async () => ({ ok: true })} onBack={() => {}} />,
  )
  try {
    const toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    await keydown(toggle, 'Escape')
    assert.notEqual(view.container.querySelector('[role="switch"]'), null)
  } finally {
    await view.unmount()
  }
})

test('the inline confirmation entrance uses GSAP and respects reduced motion', async () => {
  const store = createTeamStore({
    agentTeam: { enabled: true },
    modelSelection: { lastUsed: { provider: 'p', model: 'm' } },
  })
  const view = await mount(
    <AgentTeamPane
      {...createTeamHooks(store)}
      locked={false}
      t={t}
      selectTeamMode={async () => ({ ok: true })}
      onBack={() => {}}
    />,
  )
  try {
    const toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    await click(toggle)
    const confirm = view.container.querySelector<HTMLElement>('.damping-team-confirm')
    assert.notEqual(confirm, null)
    assert.ok(gsap.getTweensOf(confirm as HTMLElement).length > 0)
    await click(buttonWithText(view.container, '取消'))
    assert.equal(gsap.getTweensOf(confirm as HTMLElement).length, 0)
  } finally {
    await view.unmount()
  }

  const restore = stubMatchMedia(true)
  const reducedStore = createTeamStore({
    agentTeam: { enabled: true },
    modelSelection: { lastUsed: { provider: 'p', model: 'm' } },
  })
  const reduced = await mount(
    <AgentTeamPane
      {...createTeamHooks(reducedStore)}
      locked={false}
      t={t}
      selectTeamMode={async () => ({ ok: true })}
      onBack={() => {}}
    />,
  )
  try {
    const toggle = reduced.container.querySelector<HTMLButtonElement>('[role="switch"]') as HTMLButtonElement
    await click(toggle)
    const confirm = reduced.container.querySelector<HTMLElement>('.damping-team-confirm')
    assert.notEqual(confirm, null)
    assert.equal(gsap.getTweensOf(confirm as HTMLElement).length, 0)
    assert.equal(confirm?.style.opacity, '')
  } finally {
    await reduced.unmount()
    restore()
  }
})

test('the composer-left status appears only for an enabled root session and animates in', async () => {
  const store = createTeamStore({ agentTeam: { enabled: true }, modelSelection: { lastUsed: null } })
  const view = await mount(<AgentTeamComposerStatus {...createTeamHooks(store)} t={t} />)
  try {
    const badge = view.container.querySelector<HTMLElement>('.damping-composer-team')
    assert.notEqual(badge, null)
    assert.match(badge?.textContent ?? '', /团队协作/)
    assert.equal(badge?.getAttribute('role'), 'status')
    assert.equal(badge?.getAttribute('aria-label'), '智能体团队协作已开启')
    assert.ok(gsap.getTweensOf(badge as HTMLElement).length > 0)
    const icon = view.container.querySelector<SVGElement>('.damping-composer-team-icon')
    assert.notEqual(icon, null)
    assert.ok(gsap.getTweensOf(icon as SVGElement).length > 0)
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

test('the composer-left status skips its animation under reduced motion', async () => {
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
