import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, type ReactNode } from 'react'
import gsap from 'gsap'
import { zh } from '../src/client/i18n/messages'
import { ModelSelector, type ModelSelectorProps } from '../src/client/components/selector'
import type { DirectorySnapshot, ThemeSnapshotLike } from '../src/client/core/types'
import { FakeDirectory, readySnapshot } from './support/fake-directory'
import { installDom, mount, stubMatchMedia, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)

function PassthroughPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>
}

const usePassthroughPortal = () => PassthroughPortal
const useLightTheme = <T,>(selector: (snapshot: ThemeSnapshotLike) => T): T =>
  selector({ active: { colorScheme: 'light' } })
const useDarkTheme = <T,>(selector: (snapshot: ThemeSnapshotLike) => T): T =>
  selector({ active: { colorScheme: 'dark' } })

function resolveText(text: string | Record<string, string>): string {
  if (typeof text === 'string') return text
  return text['zh'] ?? text['en'] ?? Object.values(text)[0] ?? ''
}

async function renderSelector(
  directory: FakeDirectory,
  options: { locked?: boolean; available?: boolean; dark?: boolean; extra?: Partial<ModelSelectorProps> } = {},
) {
  const props: ModelSelectorProps = {
    locked: options.locked ?? false,
    available: options.available ?? true,
    directory,
    load: directory.load,
    select: directory.select,
    resolveText,
    t,
    useDocumentPortal: usePassthroughPortal,
    useTheme: options.dark === true ? useDarkTheme : useLightTheme,
    ...options.extra,
  }
  return mount(<ModelSelector {...props} />)
}

function triggerIn(container: HTMLElement): HTMLButtonElement {
  const element = container.querySelector<HTMLButtonElement>('.damping-trigger')
  if (element === null) throw new Error('trigger missing')
  return element
}

function sliderIn(container: HTMLElement): HTMLDivElement {
  const element = container.querySelector<HTMLDivElement>('[role="slider"]')
  if (element === null) throw new Error('slider missing')
  return element
}

function dialogIn(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>('[role="dialog"][data-state="open"]')
}

async function click(element: Element): Promise<void> {
  await act(async () => {
    element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
  })
}

async function keydown(target: EventTarget, key: string): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  })
}

async function openSelector(view: { container: HTMLElement }): Promise<HTMLDivElement> {
  await click(triggerIn(view.container))
  assert.notEqual(dialogIn(view.container), null)
  return sliderIn(view.container)
}

function modelOptions(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')]
}

async function emit(directory: FakeDirectory, patch: Partial<DirectorySnapshot>): Promise<void> {
  await act(async () => { directory.emit(patch) })
}

test('trigger shows the current model, badge, colored effort, and accessible name', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    assert.match(trigger.textContent ?? '', /1214/)
    assert.match(trigger.textContent ?? '', /DeepSeek-V4\.1-Flash/)
    assert.match(trigger.textContent ?? '', /Max/)
    assert.equal(trigger.getAttribute('aria-label'), '选择模型，当前 DeepSeek-V4.1-Flash，推理等级 Max')
    assert.equal(trigger.getAttribute('aria-haspopup'), 'dialog')
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(trigger.hasAttribute('aria-busy'), false)
    assert.equal(trigger.disabled, false)
    assert.equal(dialogIn(view.container), null)
  } finally {
    await view.unmount()
  }

  const lockedDirectory = new FakeDirectory()
  const lockedView = await renderSelector(lockedDirectory, { locked: true })
  try {
    assert.equal(triggerIn(lockedView.container).disabled, true)
  } finally {
    await lockedView.unmount()
  }

  const unavailableView = await renderSelector(new FakeDirectory(), { available: false })
  try {
    assert.equal(unavailableView.container.children.length, 0)
  } finally {
    await unavailableView.unmount()
  }
})

test('opening loads the directory, shows the slider, and Escape closes back to the trigger', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    trigger.focus()
    const slider = await openSelector(view)
    assert.equal(directory.loads, 1)
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    assert.equal(slider.getAttribute('aria-valuenow'), '2')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Max')
    assert.equal(slider.getAttribute('aria-label'), '调整 DeepSeek-V4.1-Flash 的推理等级')
    assert.equal(document.activeElement, slider)

    await keydown(slider, 'Escape')
    assert.equal(dialogIn(view.container), null)
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(document.activeElement, trigger)
  } finally {
    await view.unmount()
  }
})

test('keyboard steps submit complete selections and the menu stays open', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory)
  try {
    const slider = await openSelector(view)
    await keydown(slider, 'ArrowLeft')
    assert.deepEqual(directory.selections, [
      { provider: 'deepseek-account', model: 'deepseek-v4.1-flash', reasoningEffort: 'high' },
    ])
    assert.equal(slider.getAttribute('aria-valuetext'), 'High')
    assert.match(triggerIn(view.container).textContent ?? '', /High/)
    assert.notEqual(dialogIn(view.container), null)
    assert.equal(document.activeElement, slider)

    await keydown(slider, 'Home')
    assert.deepEqual(directory.selections.at(-1), {
      provider: 'deepseek-account', model: 'deepseek-v4.1-flash', reasoningEffort: 'low',
    })
    const calls = directory.selections.length
    await keydown(slider, 'ArrowLeft')
    assert.equal(directory.selections.length, calls)
    assert.equal(slider.getAttribute('aria-valuetext'), 'Low')
  } finally {
    await view.unmount()
  }
})

test('rapid slider commits are allowed while pending and the last selection wins', async () => {
  const directory = new FakeDirectory()
  let release!: () => void
  directory.hold = () => new Promise<void>(resolve => { release = resolve })
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    const slider = await openSelector(view)
    await keydown(slider, 'ArrowLeft')
    assert.equal(slider.getAttribute('aria-valuetext'), 'High')
    assert.equal(trigger.getAttribute('aria-busy'), 'true')
    await keydown(slider, 'ArrowLeft')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Low')
    assert.deepEqual(directory.selections.map(selection => selection.reasoningEffort), ['high', 'low'])

    await act(async () => {
      release()
      await Promise.resolve()
      await Promise.resolve()
    })
    assert.equal(trigger.hasAttribute('aria-busy'), false)
    assert.equal(directory.getSnapshot().current?.reasoningEffort, 'low')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Low')
  } finally {
    await view.unmount()
  }
})

test('a failed selection surfaces its error and restores the committed level', async () => {
  const directory = new FakeDirectory()
  directory.nextResult = { ok: false, error: { code: 'boom', message: 'nope' } }
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    const slider = await openSelector(view)
    await keydown(slider, 'ArrowLeft')
    const banner = view.container.querySelector('[role="alert"]')
    assert.notEqual(banner, null)
    assert.match(banner?.textContent ?? '', /模型操作失败：boom: nope/)
    assert.equal(slider.getAttribute('aria-valuetext'), 'Max')
    assert.equal(trigger.hasAttribute('aria-busy'), false)
    assert.equal(view.container.querySelector('.damping-banner-action'), null)

    directory.nextResult = { ok: true }
    await keydown(slider, 'ArrowLeft')
    assert.equal(view.container.querySelector('[role="alert"]'), null)
    assert.equal(slider.getAttribute('aria-valuetext'), 'High')
    assert.equal(directory.selections.length, 2)
  } finally {
    await view.unmount()
  }
})

test('a writer-held selection failure shows the localized session message', async () => {
  const directory = new FakeDirectory()
  directory.nextResult = { ok: false, error: { code: 'session/writer-held', message: 'held elsewhere' } }
  const view = await renderSelector(directory)
  try {
    const slider = await openSelector(view)
    await keydown(slider, 'ArrowLeft')
    assert.match(view.container.querySelector('[role="alert"]')?.textContent ?? '', /当前会话已被占用/)
  } finally {
    await view.unmount()
  }
})

test('the reset button restores the model default when the selection differs', async () => {
  const lowSnapshot: DirectorySnapshot = {
    ...readySnapshot,
    current: { provider: 'deepseek-account', model: 'deepseek-v4.1-flash', reasoningEffort: 'low' },
    retainedEffort: 'Low',
  }
  const directory = new FakeDirectory(lowSnapshot)
  const view = await renderSelector(directory)
  try {
    await openSelector(view)
    const reset = view.container.querySelector<HTMLButtonElement>('[aria-label="恢复默认推理等级"]')
    assert.notEqual(reset, null)
    assert.equal(reset?.disabled, false)
    await click(reset as HTMLButtonElement)
    assert.deepEqual(directory.selections, [
      { provider: 'deepseek-account', model: 'deepseek-v4.1-flash', reasoningEffort: 'max' },
    ])
    assert.equal(sliderIn(view.container).getAttribute('aria-valuetext'), 'Max')
    assert.equal(reset?.disabled, true)
  } finally {
    await view.unmount()
  }
})

test('switching models sends the model only and returns to the new effort panel', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory)
  try {
    const slider = await openSelector(view)
    assert.equal(slider.getAttribute('aria-valuetext'), 'Max')
    await click(view.container.querySelector('.damping-effort-model') as HTMLButtonElement)
    const dialog = dialogIn(view.container)
    assert.notEqual(dialog, null)
    assert.notEqual(dialog?.querySelector('[role="menu"]'), null)
    const options = modelOptions(view.container)
    assert.deepEqual(options.map(option => option.textContent), [
      'DeepSeek-V4.1-Flash1214',
      'DeepSeek-V4-Pro',
      'DeepSeek-V4-Lite',
    ])
    assert.equal(options[0]?.getAttribute('aria-checked'), 'true')
    assert.equal(options[1]?.getAttribute('aria-checked'), 'false')
    assert.equal(document.activeElement, options[0])

    await click(options[1] as HTMLButtonElement)
    assert.deepEqual(directory.selections, [{ provider: 'deepseek-account', model: 'deepseek-v4-pro' }])
    const nextSlider = sliderIn(view.container)
    assert.equal(nextSlider.getAttribute('aria-valuetext'), 'Medium')
    assert.equal(nextSlider.getAttribute('aria-valuemax'), '2')
    assert.equal(document.activeElement, nextSlider)
    assert.match(view.container.querySelector('.damping-effort-title')?.textContent ?? '', /Medium/)
    assert.match(view.container.querySelector('.damping-effort-sub')?.textContent ?? '', /DeepSeek-V4-Pro/)
    assert.match(triggerIn(view.container).textContent ?? '', /DeepSeek-V4-Pro/)
  } finally {
    await view.unmount()
  }
})

test('a model without reasoning metadata has no slider and explains why', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory)
  try {
    await openSelector(view)
    await click(view.container.querySelector('.damping-effort-model') as HTMLButtonElement)
    const options = modelOptions(view.container)
    await click(options[2] as HTMLButtonElement)
    assert.equal(view.container.querySelector('[role="slider"]'), null)
    assert.match(dialogIn(view.container)?.textContent ?? '', /当前模型未提供推理等级/)
    assert.match(dialogIn(view.container)?.textContent ?? '', /DeepSeek-V4-Lite/)
    const trigger = triggerIn(view.container)
    assert.equal(trigger.getAttribute('aria-label'), '选择模型，当前 DeepSeek-V4-Lite')
    assert.equal(trigger.querySelector('.damping-trigger-effort'), null)
  } finally {
    await view.unmount()
  }
})

test('Escape backs out of the model pane before closing, and outside clicks close it', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory)
  try {
    await openSelector(view)
    await click(view.container.querySelector('.damping-effort-model') as HTMLButtonElement)
    assert.equal(modelOptions(view.container).length, 3)
    const focusedOption = document.activeElement as HTMLElement
    await keydown(focusedOption, 'Escape')
    assert.equal(modelOptions(view.container).length, 0)
    const modelButton = view.container.querySelector<HTMLButtonElement>('.damping-effort-model')
    assert.equal(document.activeElement, modelButton)

    await keydown(modelButton as HTMLButtonElement, 'Escape')
    assert.equal(dialogIn(view.container), null)
    assert.equal(document.activeElement, triggerIn(view.container))

    await openSelector(view)
    await act(async () => {
      document.body.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, cancelable: true }))
    })
    assert.equal(dialogIn(view.container), null)
  } finally {
    await view.unmount()
  }
})

test('the model pane reports loading, failures, and retry actions', async () => {
  const failedSnapshot: DirectorySnapshot = {
    ...readySnapshot,
    groups: [],
    current: null,
    status: 'ready',
    failures: [{ id: 'deepseek-account', name: 'raw', message: 'offline' }],
  }
  const directory = new FakeDirectory(failedSnapshot)
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    assert.match(trigger.textContent ?? '', /请选择模型/)
    await click(trigger)
    assert.match(dialogIn(view.container)?.textContent ?? '', /DeepSeek 账号 加载失败：offline/)
    const retry = view.container.querySelector<HTMLButtonElement>('.damping-banner-action')
    assert.notEqual(retry, null)
    await click(retry as HTMLButtonElement)
    assert.equal(directory.loads, 2)

    await emit(directory, { groups: readySnapshot.groups, current: readySnapshot.current, retainedEffort: 'Max', failures: [] })
    assert.equal(modelOptions(view.container).length, 3)
  } finally {
    await view.unmount()
  }
})

test('a failed directory load shows the load error with a retry action', async () => {
  const directory = new FakeDirectory({
    ...readySnapshot,
    groups: [],
    current: null,
    status: 'loading',
  })
  const view = await renderSelector(directory)
  try {
    await click(triggerIn(view.container))
    assert.match(dialogIn(view.container)?.textContent ?? '', /正在刷新模型列表/)
    await emit(directory, { status: 'error', error: 'network: offline' })
    const banner = view.container.querySelector('[role="alert"]')
    assert.match(banner?.textContent ?? '', /目录加载失败：network: offline/)
    const retry = view.container.querySelector<HTMLButtonElement>('.damping-banner-action')
    assert.notEqual(retry, null)
    await click(retry as HTMLButtonElement)
    assert.equal(directory.loads, 2)
  } finally {
    await view.unmount()
  }
})

test('dark theme selects the dark palette for the trigger, title, and slider', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory, { dark: true })
  try {
    const trigger = triggerIn(view.container)
    const effort = trigger.querySelector<HTMLElement>('.damping-trigger-effort')
    assert.equal(effort?.style.color, 'rgb(217, 179, 255)')
    const slider = await openSelector(view)
    assert.equal(slider.style.getPropertyValue('--damping-fill'), '#c08fff')
    assert.equal(slider.style.getPropertyValue('--damping-fill-from'), '#448dff')
    assert.equal(slider.style.getPropertyValue('--damping-track'), '#303036')
    const title = view.container.querySelector<HTMLElement>('.damping-effort-title')
    assert.equal(title?.style.color, 'rgb(217, 179, 255)')
  } finally {
    await view.unmount()
  }
})

test('the agent teamwork summary opens its pane and Escape returns focus to the summary', async () => {
  const directory = new FakeDirectory()
  const calls: boolean[] = []
  const extra: Partial<ModelSelectorProps> = {
    sessionId: 's1',
    useProjection: (name: string) => (name === 'agentTeam' ? { enabled: false } : { lastUsed: null }),
    useSession: <T,>(selector: (snapshot: { subagent: unknown }) => T): T => selector({ subagent: null }),
    useSessions: <T,>(selector: (state: { byId: Record<string, { origin?: string } | undefined> }) => T): T =>
      selector({ byId: { s1: { origin: 'user' } } }),
    selectTeamMode: async (enabled: boolean) => { calls.push(enabled); return { ok: true } },
  }
  const view = await renderSelector(directory, { extra })
  try {
    await openSelector(view)
    const row = view.container.querySelector<HTMLButtonElement>('.damping-team-row')
    assert.notEqual(row, null)
    assert.match(row?.textContent ?? '', /智能体团队协作/)
    assert.match(row?.textContent ?? '', /关闭/)
    await click(row as HTMLButtonElement)
    assert.equal(view.container.querySelector('[role="slider"]'), null)
    const toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]')
    assert.notEqual(toggle, null)
    assert.equal(toggle?.getAttribute('aria-checked'), 'false')
    assert.equal(document.activeElement, toggle)
    assert.match(dialogIn(view.container)?.textContent ?? '', /开启智能体团队协作/)

    await click(toggle as HTMLButtonElement)
    assert.deepEqual(calls, [true])
    await keydown(toggle as HTMLButtonElement, 'Escape')
    assert.notEqual(view.container.querySelector('[role="slider"]'), null)
    const returnedRow = view.container.querySelector<HTMLButtonElement>('.damping-team-row')
    assert.notEqual(returnedRow, null)
    assert.equal(document.activeElement, returnedRow)
    assert.equal(view.container.querySelector('[role="switch"]'), null)

    await keydown(returnedRow as HTMLButtonElement, 'Escape')
    assert.equal(dialogIn(view.container), null)
    assert.equal(document.activeElement, triggerIn(view.container))
  } finally {
    await view.unmount()
  }
})

test('teamwork keeps focus and Escape returns when the model selection projection is unavailable', async () => {
  const directory = new FakeDirectory()
  const extra: Partial<ModelSelectorProps> = {
    sessionId: 's1',
    useProjection: (name: string) => (name === 'agentTeam' ? { enabled: false } : undefined),
    useSession: <T,>(selector: (snapshot: { subagent: unknown }) => T): T => selector({ subagent: null }),
    useSessions: <T,>(selector: (state: { byId: Record<string, { origin?: string } | undefined> }) => T): T =>
      selector({ byId: { s1: { origin: 'user' } } }),
    selectTeamMode: async () => ({ ok: true }),
  }
  const view = await renderSelector(directory, { extra })
  try {
    await openSelector(view)
    const row = view.container.querySelector<HTMLButtonElement>('.damping-team-row')
    assert.notEqual(row, null)
    await click(row as HTMLButtonElement)
    const toggle = view.container.querySelector<HTMLButtonElement>('[role="switch"]')
    assert.equal(toggle?.disabled, true)
    const back = view.container.querySelector<HTMLButtonElement>('button[aria-label="返回模型设置"]')
    assert.notEqual(back, null)
    assert.equal(document.activeElement, back)
    await keydown(back as HTMLButtonElement, 'Escape')
    assert.notEqual(view.container.querySelector('[role="slider"]'), null)
    const returnedRow = view.container.querySelector<HTMLButtonElement>('.damping-team-row')
    assert.notEqual(returnedRow, null)
    assert.equal(document.activeElement, returnedRow)
  } finally {
    await view.unmount()
  }
})

test('the agent teamwork summary is hidden when its projection is unavailable', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory, {
    extra: {
      sessionId: 's1',
      useProjection: () => undefined,
      useSession: <T,>(selector: (snapshot: { subagent: unknown }) => T): T => selector({ subagent: null }),
      useSessions: <T,>(selector: (state: { byId: Record<string, { origin?: string } | undefined> }) => T): T =>
        selector({ byId: {} }),
      selectTeamMode: async () => ({ ok: true }),
    },
  })
  try {
    await openSelector(view)
    assert.equal(view.container.querySelector('.damping-team-row'), null)
    assert.notEqual(view.container.querySelector('[role="slider"]'), null)
  } finally {
    await view.unmount()
  }
})

test('the trigger chevron stays mounted while an effort selection is pending', async () => {
  const directory = new FakeDirectory()
  let release!: () => void
  directory.hold = () => new Promise<void>(resolve => { release = resolve })
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    const chevron = trigger.querySelector('.damping-chevron')
    assert.notEqual(chevron, null)
    const slider = await openSelector(view)
    await keydown(slider, 'ArrowLeft')
    assert.equal(trigger.getAttribute('aria-busy'), 'true')
    assert.equal(trigger.querySelector('.damping-chevron'), chevron)
    assert.notEqual(trigger.querySelector('.damping-trigger-tail .damping-trigger-spinner'), null)

    await act(async () => {
      release()
      await Promise.resolve()
      await Promise.resolve()
    })
    assert.equal(trigger.hasAttribute('aria-busy'), false)
    assert.equal(trigger.querySelector('.damping-chevron'), chevron)
    assert.equal(trigger.querySelector('.damping-trigger-tail .damping-trigger-spinner'), null)
  } finally {
    await view.unmount()
  }
})

test('the popover keeps its menu mounted while closing and unmounts after the presence timer', async () => {
  const directory = new FakeDirectory()
  const timers = new Map<number, { handler: () => void; delay: number }>()
  let nextTimer = 1
  const originalSetTimeout = window.setTimeout
  const originalClearTimeout = window.clearTimeout
  window.setTimeout = ((handler: TimerHandler, timeout?: number) => {
    const id = nextTimer++
    if (typeof handler === 'function') timers.set(id, { handler: () => handler(), delay: timeout ?? 0 })
    return id
  }) as typeof window.setTimeout
  window.clearTimeout = ((id: number) => { timers.delete(id) }) as typeof window.clearTimeout
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    const slider = await openSelector(view)
    const menu = view.container.querySelector<HTMLElement>('.damping-menu')
    assert.notEqual(menu, null)
    await keydown(slider, 'Escape')
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(dialogIn(view.container), null)
    const closing = view.container.querySelector<HTMLElement>('.damping-menu')
    assert.equal(closing, menu)
    assert.equal(closing?.getAttribute('data-state'), 'closed')
    assert.equal(closing?.getAttribute('aria-hidden'), 'true')
    assert.equal(closing?.hasAttribute('inert'), true)
    const presence = [...timers.entries()].find(([, timer]) => timer.delay === 180)
    assert.notEqual(presence, undefined)
    if (presence === undefined) throw new Error('presence timer missing')
    timers.delete(presence[0])
    await act(async () => { presence[1].handler() })
    assert.equal(view.container.querySelector('.damping-menu'), null)
  } finally {
    window.setTimeout = originalSetTimeout
    window.clearTimeout = originalClearTimeout
    await view.unmount()
  }
})

test('reopening during the close presence cancels the pending unmount', async () => {
  const directory = new FakeDirectory()
  const timers = new Map<number, { handler: () => void; delay: number }>()
  let nextTimer = 1
  const originalSetTimeout = window.setTimeout
  const originalClearTimeout = window.clearTimeout
  window.setTimeout = ((handler: TimerHandler, timeout?: number) => {
    const id = nextTimer++
    if (typeof handler === 'function') timers.set(id, { handler: () => handler(), delay: timeout ?? 0 })
    return id
  }) as typeof window.setTimeout
  window.clearTimeout = ((id: number) => { timers.delete(id) }) as typeof window.clearTimeout
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    const slider = await openSelector(view)
    const menu = view.container.querySelector<HTMLElement>('.damping-menu')
    await keydown(slider, 'Escape')
    const presence = [...timers.entries()].find(([, timer]) => timer.delay === 180)
    assert.notEqual(presence, undefined)
    if (presence === undefined) throw new Error('presence timer missing')
    await click(trigger)
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    assert.equal(dialogIn(view.container), menu)
    assert.equal(timers.has(presence[0]), false)
    assert.equal(view.container.querySelector('.damping-menu'), menu)
  } finally {
    window.setTimeout = originalSetTimeout
    window.clearTimeout = originalClearTimeout
    await view.unmount()
  }
})

test('reduced motion jumps menu, pane, and chevron motion to their final states', async () => {
  const restore = stubMatchMedia(true)
  const directory = new FakeDirectory()
  const view = await renderSelector(directory)
  try {
    const trigger = triggerIn(view.container)
    const chevron = trigger.querySelector('.damping-chevron')
    assert.notEqual(chevron, null)
    const slider = await openSelector(view)
    const menu = view.container.querySelector<HTMLElement>('.damping-menu')
    const pane = view.container.querySelector<HTMLElement>('.damping-pane')
    assert.equal(menu?.style.opacity, '1')
    assert.equal(pane?.style.opacity, '')
    assert.equal(Number(gsap.getProperty(chevron as Element, 'rotation')), 180)
    await keydown(slider, 'Escape')
    assert.equal(menu?.getAttribute('data-state'), 'closed')
    assert.equal(menu?.style.opacity, '0')
    assert.equal(Number(gsap.getProperty(chevron as Element, 'rotation')), 0)
  } finally {
    await view.unmount()
    restore()
  }
})

test('unmounting the selector kills menu, pane, and chevron tweens', async () => {
  const directory = new FakeDirectory()
  const view = await renderSelector(directory)
  const trigger = triggerIn(view.container)
  const chevron = trigger.querySelector('.damping-chevron')
  assert.notEqual(chevron, null)
  await openSelector(view)
  const menu = view.container.querySelector<HTMLElement>('.damping-menu')
  const pane = view.container.querySelector<HTMLElement>('.damping-pane')
  assert.notEqual(menu, null)
  assert.notEqual(pane, null)
  assert.ok(gsap.getTweensOf(menu as HTMLElement).length > 0)
  assert.ok(gsap.getTweensOf(pane as HTMLElement).length > 0)
  assert.ok(gsap.getTweensOf(chevron as Element).length > 0)
  await view.unmount()
  assert.equal(gsap.getTweensOf(menu as HTMLElement).length, 0)
  assert.equal(gsap.getTweensOf(pane as HTMLElement).length, 0)
  assert.equal(gsap.getTweensOf(chevron as Element).length, 0)
})
