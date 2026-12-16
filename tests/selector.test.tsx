import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { zh } from '../src/i18n/messages'
import { ModelSelector, type ModelSelectorProps } from '../src/components/selector'
import type { DirectorySnapshot, SelectResult, ThemeSnapshotLike } from '../src/core/types'
import { FakeDirectory, readySnapshot } from './support/fake-directory'
import { installDom, mount, stubMatchMedia, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const t = translator(zh)

function PassthroughPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>
}

const usePassthroughPortal = () => PassthroughPortal
function BodyPortal({ children }: { children?: ReactNode }) {
  return createPortal(<>{children}</>, document.body)
}
const useBodyPortal = () => BodyPortal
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
    if (element instanceof HTMLInputElement) element.click()
    else element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    await Promise.resolve()
    await Promise.resolve()
  })
}

async function keydown(target: EventTarget, key: string): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  })
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

function buttonWithText(root: ParentNode, text: string): HTMLButtonElement {
  const button = [...root.querySelectorAll<HTMLButtonElement>('button')].find(candidate => candidate.textContent === text)
  if (button === undefined) throw new Error(`button ${text} missing`)
  return button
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

function createTeamProjection(initialEnabled: boolean | null) {
  let value: { enabled: boolean } | undefined = initialEnabled === null ? undefined : { enabled: initialEnabled }
  const listeners = new Set<() => void>()
  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    get(): { enabled: boolean } | undefined {
      return value
    },
    setValue(next: boolean | null) {
      value = next === null ? undefined : { enabled: next }
      for (const listener of [...listeners]) listener()
    },
    setEnabled(enabled: boolean) {
      value = { enabled }
      for (const listener of [...listeners]) listener()
    },
  }
}

function teamExtra(
  store: ReturnType<typeof createTeamProjection>,
  options: {
    selectTeamMode?: (enabled: boolean) => Promise<SelectResult | undefined>
    subagent?: 'session' | 'origin'
  } = {},
): Partial<ModelSelectorProps> {
  const useProjection = (name: string) => name === 'agentTeam'
    ? useSyncExternalStore(store.subscribe, store.get)
    : undefined
  const useSession = <T,>(selector: (snapshot: { subagent: unknown }) => T): T =>
    selector({ subagent: options.subagent === 'session' ? { id: 'child' } : null })
  const useSessions = <T,>(selector: (state: { byId: Record<string, { origin?: string } | undefined> }) => T): T =>
    selector({ byId: { s1: { origin: options.subagent === 'origin' ? 'subagent' : 'user' } } })
  return {
    sessionId: 's1',
    useProjection,
    useSession,
    useSessions,
    selectTeamMode: options.selectTeamMode ?? (async () => ({ ok: true })),
  }
}

function teamButtonIn(root: ParentNode): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>('.damping-effort-head .damping-team-toggle')
}

function modalIn(root: ParentNode): HTMLElement | null {
  return root.querySelector<HTMLElement>('.damping-modal-dialog')
}

test('the teamwork icon enables directly and disabling opens the official-style acknowledgement dialog', async () => {
  const directory = new FakeDirectory()
  const store = createTeamProjection(false)
  const calls: boolean[] = []
  const view = await renderSelector(directory, {
    extra: teamExtra(store, {
      selectTeamMode: async (enabled) => {
        calls.push(enabled)
        store.setEnabled(enabled)
        return { ok: true }
      },
    }),
  })
  try {
    await openSelector(view)
    const icon = teamButtonIn(view.container)
    assert.notEqual(icon, null)
    assert.equal(view.container.querySelector('.damping-team-row'), null)
    assert.equal(icon?.getAttribute('aria-label'), '智能体团队协作')
    assert.equal(icon?.getAttribute('aria-pressed'), 'false')
    assert.equal(icon?.getAttribute('title'), '开启智能体团队协作')
    assert.equal(icon?.closest('.damping-effort-head'), view.container.querySelector('.damping-effort-head'))
    await click(icon as HTMLButtonElement)
    await flush()
    assert.deepEqual(calls, [true])
    assert.equal(modalIn(view.container), null)
    assert.notEqual(dialogIn(view.container), null)
    const enabled = teamButtonIn(view.container)
    assert.equal(enabled?.getAttribute('aria-pressed'), 'true')
    assert.equal(enabled?.getAttribute('title'), '关闭智能体团队协作')

    enabled?.focus()
    await click(enabled as HTMLButtonElement)
    assert.deepEqual(calls, [true])
    const modal = modalIn(view.container)
    assert.notEqual(modal, null)
    assert.match(modal?.textContent ?? '', /确认关闭智能体团队协作？/)
    assert.match(modal?.textContent ?? '', /我已了解这些风险，并愿意继续/)
    const checkbox = modal?.querySelector<HTMLInputElement>('.damping-check-input')
    assert.notEqual(checkbox, null)
    assert.equal(document.activeElement, checkbox)
    assert.equal(buttonWithText(modal as HTMLElement, '确认关闭').disabled, true)

    await keydown(checkbox as HTMLInputElement, 'Escape')
    await flush()
    await waitFor(() => modalIn(view.container) === null)
    assert.notEqual(dialogIn(view.container), null)
    assert.deepEqual(calls, [true])
    assert.equal(document.activeElement, enabled)

    await click(enabled as HTMLButtonElement)
    const checkboxAgain = modalIn(view.container)?.querySelector<HTMLInputElement>('.damping-check-input')
    assert.notEqual(checkboxAgain, null)
    await click(checkboxAgain as HTMLInputElement)
    assert.equal(buttonWithText(modalIn(view.container) as HTMLElement, '确认关闭').disabled, false)
    await click(buttonWithText(modalIn(view.container) as HTMLElement, '确认关闭'))
    await flush()
    assert.deepEqual(calls, [true, false])
    await waitFor(() => modalIn(view.container) === null)
    assert.equal(teamButtonIn(view.container)?.getAttribute('aria-pressed'), 'false')
    assert.equal(document.activeElement, teamButtonIn(view.container))
    assert.notEqual(dialogIn(view.container), null)
  } finally {
    await view.unmount()
  }
})

test('the teamwork icon is hidden for unavailable projections and subagent sessions', async () => {
  const cases = [
    teamExtra(createTeamProjection(null)),
    teamExtra(createTeamProjection(false), { subagent: 'session' as const }),
    teamExtra(createTeamProjection(false), { subagent: 'origin' as const }),
  ]
  for (const extra of cases) {
    const view = await renderSelector(new FakeDirectory(), { extra })
    try {
      await openSelector(view)
      assert.equal(teamButtonIn(view.container), null)
      assert.notEqual(view.container.querySelector('.damping-effort-head .damping-head-space'), null)
      assert.notEqual(view.container.querySelector('[role="slider"]'), null)
    } finally {
      await view.unmount()
    }
  }
  const plain = await renderSelector(new FakeDirectory())
  try {
    await openSelector(plain)
    assert.equal(teamButtonIn(plain.container), null)
    assert.notEqual(plain.container.querySelector('.damping-effort-head .damping-head-space'), null)
  } finally {
    await plain.unmount()
  }
})

test('teamwork enable failures stay visible in the panel and leave the icon off', async () => {
  const directory = new FakeDirectory()
  const store = createTeamProjection(false)
  const calls: boolean[] = []
  const view = await renderSelector(directory, {
    extra: teamExtra(store, {
      selectTeamMode: async (enabled) => {
        calls.push(enabled)
        return { ok: false, error: { code: 'team/fail', message: 'save failed' } }
      },
    }),
  })
  try {
    await openSelector(view)
    await click(teamButtonIn(view.container) as HTMLButtonElement)
    await flush()
    assert.deepEqual(calls, [true])
    const alert = view.container.querySelector('[role="alert"]')
    assert.match(alert?.textContent ?? '', /无法确认智能体团队协作设置已保存，请重试：save failed/)
    assert.equal(teamButtonIn(view.container)?.getAttribute('aria-pressed'), 'false')
    assert.equal(teamButtonIn(view.container)?.disabled, false)
    assert.equal(modalIn(view.container), null)
    assert.notEqual(dialogIn(view.container), null)
  } finally {
    await view.unmount()
  }

  const missingStore = createTeamProjection(false)
  const missing = await renderSelector(new FakeDirectory(), {
    extra: { ...teamExtra(missingStore), selectTeamMode: undefined },
  })
  try {
    await openSelector(missing)
    await click(teamButtonIn(missing.container) as HTMLButtonElement)
    await flush()
    const alert = missing.container.querySelector('[role="alert"]')
    assert.match(alert?.textContent ?? '', /无法确认智能体团队协作设置已保存，请重试：当前无法使用智能体团队协作/)
    assert.equal(teamButtonIn(missing.container)?.getAttribute('aria-pressed'), 'false')
  } finally {
    await missing.unmount()
  }

  const thrownStore = createTeamProjection(false)
  const thrown = await renderSelector(new FakeDirectory(), {
    extra: teamExtra(thrownStore, {
      selectTeamMode: async () => { throw new Error('boom') },
    }),
  })
  try {
    await openSelector(thrown)
    await click(teamButtonIn(thrown.container) as HTMLButtonElement)
    await flush()
    const alert = thrown.container.querySelector('[role="alert"]')
    assert.match(alert?.textContent ?? '', /无法确认智能体团队协作设置已保存，请重试：boom/)
    assert.equal(teamButtonIn(thrown.container)?.getAttribute('aria-pressed'), 'false')
  } finally {
    await thrown.unmount()
  }
})

test('closing the popover during a pending enable discards its late failure', async () => {
  const directory = new FakeDirectory()
  const store = createTeamProjection(false)
  const calls: boolean[] = []
  let release!: (result: SelectResult) => void
  const view = await renderSelector(directory, {
    extra: teamExtra(store, {
      selectTeamMode: (enabled) => {
        calls.push(enabled)
        return new Promise<SelectResult>(resolve => { release = resolve })
      },
    }),
  })
  try {
    await openSelector(view)
    const trigger = triggerIn(view.container)
    await click(teamButtonIn(view.container) as HTMLButtonElement)
    assert.deepEqual(calls, [true])
    assert.equal(teamButtonIn(view.container)?.disabled, true)
    await click(trigger)
    await flush()
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(dialogIn(view.container), null)

    await act(async () => {
      release({ ok: false, error: { code: 'team/fail', message: 'late failure' } })
      await Promise.resolve()
      await Promise.resolve()
    })
    await flush()
    await click(trigger)
    await flush()
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    assert.equal(view.container.querySelector('[role="alert"]'), null)
    const button = teamButtonIn(view.container)
    assert.notEqual(button, null)
    assert.equal(button?.disabled, false)
    assert.equal(button?.getAttribute('aria-pressed'), 'false')
  } finally {
    await view.unmount()
  }
})

test('a missing team projection dismisses the disable dialog without reopening it later', async () => {
  const directory = new FakeDirectory()
  const store = createTeamProjection(true)
  const calls: boolean[] = []
  const view = await renderSelector(directory, {
    extra: teamExtra(store, {
      selectTeamMode: async (enabled) => {
        calls.push(enabled)
        store.setEnabled(enabled)
        return { ok: true }
      },
    }),
  })
  try {
    await openSelector(view)
    await click(teamButtonIn(view.container) as HTMLButtonElement)
    assert.notEqual(modalIn(view.container), null)
    await act(async () => { store.setValue(null) })
    await flush()
    assert.equal(modalIn(view.container), null)
    assert.equal(teamButtonIn(view.container), null)
    assert.notEqual(dialogIn(view.container), null)

    await act(async () => { store.setValue(true) })
    await flush()
    assert.equal(modalIn(view.container), null)
    assert.notEqual(teamButtonIn(view.container), null)
    assert.equal(teamButtonIn(view.container)?.getAttribute('aria-pressed'), 'true')
    assert.deepEqual(calls, [])
  } finally {
    await view.unmount()
  }
})

test('a teamwork disable failure stays in the dialog, locks while pending, and supports retry', async () => {
  const directory = new FakeDirectory()
  const store = createTeamProjection(true)
  const calls: boolean[] = []
  let attempts = 0
  let release!: (result: SelectResult) => void
  const view = await renderSelector(directory, {
    extra: teamExtra(store, {
      selectTeamMode: (enabled) => {
        attempts += 1
        calls.push(enabled)
        if (attempts === 1) {
          return new Promise<SelectResult>(resolve => { release = resolve })
        }
        store.setEnabled(enabled)
        return Promise.resolve({ ok: true })
      },
    }),
  })
  try {
    await openSelector(view)
    const toggle = teamButtonIn(view.container) as HTMLButtonElement
    toggle.focus()
    await click(toggle)
    const checkbox = modalIn(view.container)?.querySelector<HTMLInputElement>('.damping-check-input')
    assert.notEqual(checkbox, null)
    await click(checkbox as HTMLInputElement)
    await click(buttonWithText(modalIn(view.container) as HTMLElement, '确认关闭'))
    assert.equal(attempts, 1)
    const pendingDialog = modalIn(view.container)
    assert.equal(pendingDialog?.getAttribute('aria-busy'), 'true')
    assert.equal(document.activeElement, pendingDialog)
    assert.equal(buttonWithText(modalIn(view.container) as HTMLElement, '确认关闭').disabled, true)
    await click(buttonWithText(modalIn(view.container) as HTMLElement, '确认关闭'))
    assert.equal(attempts, 1)
    assert.deepEqual(calls, [false])

    await act(async () => {
      release({ ok: false, error: { code: 'team/fail', message: 'disable failed' } })
      await Promise.resolve()
      await Promise.resolve()
    })
    await flush()
    const dialog = modalIn(view.container)
    assert.notEqual(dialog, null)
    const alert = dialog?.querySelector('[role="alert"]')
    assert.match(alert?.textContent ?? '', /无法确认智能体团队协作设置已保存，请重试：disable failed/)
    assert.equal(teamButtonIn(view.container)?.getAttribute('aria-pressed'), 'true')
    assert.equal(document.activeElement, dialog?.querySelector('.damping-check-input'))
    const retry = buttonWithText(dialog as HTMLElement, '确认关闭')
    assert.equal(retry.disabled, false)
    await click(retry)
    await flush()
    assert.equal(attempts, 2)
    assert.deepEqual(calls, [false, false])
    await waitFor(() => modalIn(view.container) === null)
    assert.equal(teamButtonIn(view.container)?.getAttribute('aria-pressed'), 'false')
    assert.equal(document.activeElement, teamButtonIn(view.container))
  } finally {
    await view.unmount()
  }
})

test('the portaled teamwork confirmation keeps the popover open when its mask is pressed', async () => {
  const directory = new FakeDirectory()
  const store = createTeamProjection(true)
  const calls: boolean[] = []
  const view = await renderSelector(directory, {
    extra: {
      ...teamExtra(store, {
        selectTeamMode: async (enabled) => {
          calls.push(enabled)
          store.setEnabled(enabled)
          return { ok: true }
        },
      }),
      useDocumentPortal: useBodyPortal,
    },
  })
  try {
    const trigger = triggerIn(view.container)
    await click(trigger)
    const menu = document.querySelector<HTMLElement>('.damping-menu[data-state="open"]')
    assert.notEqual(menu, null)
    assert.equal(menu?.parentElement, document.body)
    const toggle = menu?.querySelector<HTMLButtonElement>('.damping-team-toggle') ?? null
    assert.notEqual(toggle, null)
    toggle?.focus()
    await click(toggle as HTMLButtonElement)
    const root = document.querySelector<HTMLElement>('.damping-modal-root')
    assert.notEqual(root, null)
    assert.equal(root?.parentElement, document.body)
    const modal = modalIn(root as HTMLElement)
    assert.notEqual(modal, null)
    const mask = root?.querySelector<HTMLElement>('.damping-modal-mask')
    assert.notEqual(mask, null)
    await act(async () => {
      mask?.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 }))
      mask?.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }))
    })
    assert.equal(menu?.getAttribute('data-state'), 'open')
    assert.notEqual(modalIn(document), null)
    await click(mask as HTMLElement)
    await flush()
    await waitFor(() => modalIn(document) === null)
    assert.equal(menu?.getAttribute('data-state'), 'open')
    assert.deepEqual(calls, [])
    assert.equal(document.activeElement, toggle)
    await keydown(trigger, 'Escape')
    assert.equal(menu?.getAttribute('data-state'), 'closed')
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
