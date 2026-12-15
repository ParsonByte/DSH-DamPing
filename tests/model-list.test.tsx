import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import { ModelList, type ModelListProps } from '../src/client/components/model-list'
import { zh } from '../src/client/i18n/messages'
import type { CatalogModel, ProviderGroup } from '../src/client/core/types'
import { installDom, mount, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const scrollCalls: Element[] = []
Object.defineProperty(window.HTMLElement.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value(this: HTMLElement) { scrollCalls.push(this) },
})

const t = translator(zh)
const resolveText = (text: string | Record<string, string>): string =>
  typeof text === 'string' ? text : (text['zh'] ?? text['en'] ?? Object.values(text)[0] ?? '')

const manyModels: CatalogModel[] = [
  { id: 'm1', name: 'Model One' },
  { id: 'm2', name: 'Model Two' },
  { id: 'm3', name: 'Model Three' },
  { id: 'm4', name: 'Model Four' },
  { id: 'm5', name: 'Model Five Pro', description: 'searchable description' },
  { id: 'm6', name: 'Model Six', badge: { text: 'beta' } },
]

const manyGroups: ProviderGroup[] = [
  { id: 'deepseek-account', name: 'raw account name', models: manyModels.slice(0, 3) },
  { id: 'third-party', name: 'Third Party', models: manyModels.slice(3) },
]

const fewGroups: ProviderGroup[] = [
  { id: 'deepseek-account', name: 'raw account name', models: manyModels.slice(0, 3) },
]

async function renderList(overrides: Partial<ModelListProps> = {}) {
  const calls: { type: string; payload?: unknown }[] = []
  const props: ModelListProps = {
    groups: manyGroups,
    failures: [],
    current: { provider: 'deepseek-account', model: 'm1' },
    pending: null,
    status: 'ready',
    disabled: false,
    showSearch: true,
    t,
    resolveText,
    onBack: () => { calls.push({ type: 'back' }) },
    onChoose: (group, model) => { calls.push({ type: 'choose', payload: [group.id, model.id] }) },
    onRetry: () => { calls.push({ type: 'retry' }) },
    ...overrides,
  }
  const view = await mount(<ModelList {...props} />)
  return { ...view, calls }
}

function options(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')]
}

function searchInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>('[role="searchbox"]')
  if (input === null) throw new Error('search input missing')
  return input
}

async function setInputValue(input: HTMLInputElement, value: string): Promise<void> {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
    setter?.call(input, value)
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
}

async function keydown(target: EventTarget, key: string): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  })
}

async function click(target: Element): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
  })
}

test('search is shown for long catalogs, focused, and filters by model text', async () => {
  const view = await renderList()
  try {
    const input = searchInput(view.container)
    assert.equal(document.activeElement, input)
    assert.notEqual(view.container.querySelector('.damping-search .damping-search-icon'), null)
    assert.equal(options(view.container).length, 6)
    assert.equal(view.container.querySelectorAll('.damping-provider-name')[0]?.textContent, 'DeepSeek 账号')
    assert.equal(view.container.querySelectorAll('.damping-provider-name')[1]?.textContent, 'Third Party')
    assert.match(options(view.container)[5]?.textContent ?? '', /beta/)

    await setInputValue(input, 'PRO')
    assert.deepEqual(options(view.container).map(option => option.textContent), ['Model Five Pro'])
    assert.equal(document.activeElement, input)

    await setInputValue(input, 'searchable')
    assert.deepEqual(options(view.container).map(option => option.textContent), ['Model Five Pro'])

    await setInputValue(input, 'missing')
    assert.equal(options(view.container).length, 0)
    assert.match(view.container.textContent ?? '', /没有匹配的模型/)
    assert.equal(view.container.querySelector('[role="menu"]')?.hasAttribute('hidden'), true)

    const clear = view.container.querySelector<HTMLButtonElement>('[aria-label="清除搜索"]')
    assert.notEqual(clear, null)
    await click(clear as HTMLButtonElement)
    assert.equal(input.value, '')
    assert.equal(options(view.container).length, 6)
    assert.equal(document.activeElement, input)
  } finally {
    await view.unmount()
  }
})

test('arrow keys while searching move the active option and Enter chooses it', async () => {
  const view = await renderList()
  try {
    const input = searchInput(view.container)
    const getOptions = () => options(view.container)
    assert.equal(getOptions()[0]?.getAttribute('data-active'), '')
    await keydown(input, 'ArrowDown')
    assert.equal(document.activeElement, input)
    assert.equal(getOptions()[0]?.getAttribute('data-active'), null)
    assert.equal(getOptions()[1]?.getAttribute('data-active'), '')
    assert.equal(scrollCalls.at(-1), getOptions()[1])
    assert.equal(input.getAttribute('aria-activedescendant'), getOptions()[1]?.id)
    await keydown(input, 'End')
    assert.equal(getOptions()[5]?.getAttribute('data-active'), '')
    assert.equal(scrollCalls.at(-1), getOptions()[5])
    await keydown(input, 'ArrowDown')
    assert.equal(getOptions()[0]?.getAttribute('data-active'), '')
    await keydown(input, 'ArrowUp')
    assert.equal(getOptions()[5]?.getAttribute('data-active'), '')
    await keydown(input, 'Enter')
    assert.deepEqual(view.calls, [{ type: 'choose', payload: ['third-party', 'm6'] }])
  } finally {
    await view.unmount()
  }
})

test('short catalogs omit search and focus the selected model option', async () => {
  const view = await renderList({
    groups: fewGroups,
    showSearch: false,
    current: { provider: 'deepseek-account', model: 'm2' },
  })
  try {
    assert.equal(view.container.querySelector('[role="searchbox"]'), null)
    assert.equal(view.container.querySelector('.damping-search-icon'), null)
    const list = options(view.container)
    assert.equal(list.length, 3)
    assert.equal(document.activeElement, list[1])
    assert.equal(list[1]?.tabIndex, 0)
    assert.equal(list[0]?.tabIndex, -1)
    assert.equal(list[1]?.getAttribute('aria-checked'), 'true')

    await keydown(list[1] as HTMLButtonElement, 'ArrowDown')
    assert.equal(document.activeElement, list[2])
    assert.equal(list[2]?.getAttribute('data-active'), '')
    await keydown(list[2] as HTMLButtonElement, 'Home')
    assert.equal(document.activeElement, list[0])
    await keydown(list[0] as HTMLButtonElement, 'End')
    assert.equal(document.activeElement, list[2])
    await keydown(list[2] as HTMLButtonElement, 'ArrowUp')
    assert.equal(document.activeElement, list[1])
    await click(list[1] as HTMLButtonElement)
    assert.deepEqual(view.calls, [{ type: 'choose', payload: ['deepseek-account', 'm2'] }])
  } finally {
    await view.unmount()
  }
})

test('disabled, loading, empty, pending, and failure states are represented', async () => {
  const loading = await renderList({ groups: [], status: 'loading', disabled: true, pending: { provider: 'deepseek-account', model: 'm1' } })
  try {
    assert.match(loading.container.textContent ?? '', /正在刷新模型列表/)
    assert.equal(loading.container.querySelector('[role="menu"]')?.hasAttribute('hidden'), true)
  } finally {
    await loading.unmount()
  }

  const empty = await renderList({ groups: [], status: 'ready' })
  try {
    assert.match(empty.container.textContent ?? '', /暂无可用模型/)
  } finally {
    await empty.unmount()
  }

  const failures = await renderList({
    failures: [{ id: 'deepseek-account', name: 'raw', message: 'offline' }],
    disabled: true,
  })
  try {
    const banner = failures.container.querySelector('.damping-banner--warning')
    assert.match(banner?.textContent ?? '', /DeepSeek 账号 加载失败：offline/)
    const retry = failures.container.querySelector<HTMLButtonElement>('.damping-banner-action')
    await click(retry as HTMLButtonElement)
    assert.deepEqual(failures.calls, [{ type: 'retry' }])
    for (const option of options(failures.container)) assert.equal(option.disabled, true)
    assert.equal(searchInput(failures.container).readOnly, true)
  } finally {
    await failures.unmount()
  }
})

test('the back button calls onBack', async () => {
  const view = await renderList()
  try {
    const back = view.container.querySelector<HTMLButtonElement>('[aria-label="返回推理等级"]')
    assert.notEqual(back, null)
    await click(back as HTMLButtonElement)
    assert.deepEqual(view.calls, [{ type: 'back' }])
  } finally {
    await view.unmount()
  }
})
