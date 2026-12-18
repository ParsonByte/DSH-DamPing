import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { PanelMarkIcon } from '../src/components/icons'
import { PanelNavTrigger, PanelPage } from '../src/components/panel'
import { createPanelService } from '../src/core/panel-state'
import { zh } from '../src/i18n/messages'
import { installDom, mount, translator, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })
const t = translator(zh)

const BodyPortal = ({ children }: { children?: ReactNode }) => createPortal(children, document.body)
const useBodyPortal = () => BodyPortal

test('the sidebar icon is a linear monochrome drawing of the stacked-pane mark', async () => {
  const mounted = await mount(<PanelMarkIcon size={16} />)
  try {
    const svg = mounted.container.querySelector('svg')
    assert.ok(svg)
    assert.equal(svg.getAttribute('viewBox'), '3 3 30 30')
    assert.equal(svg.getAttribute('fill'), 'none')
    assert.equal(svg.getAttribute('aria-hidden'), 'true')
    assert.equal(svg.getAttribute('width'), '16')
    assert.equal(svg.getAttribute('height'), '16')
    assert.equal(svg.querySelector('defs, linearGradient, radialGradient'), null)
    assert.equal(svg.querySelectorAll('[fill]:not([fill="none"])').length, 0)
    const group = svg.querySelector('g')
    assert.equal(group?.getAttribute('stroke'), 'currentColor')
    assert.equal(group?.getAttribute('fill'), null)
    assert.equal(svg.querySelectorAll('path').length, 1)
    assert.equal(svg.querySelectorAll('rect').length, 1)
  } finally {
    await mounted.unmount()
  }
})

test('the panel page reads the active section from the shared panel service', async () => {
  const panel = createPanelService()
  const mounted = await mount(<PanelPage panel={panel} t={t} />)
  try {
    assert.equal(mounted.container.querySelector('h1')?.textContent, '星澜')
    assert.equal(mounted.container.querySelector('h2')?.textContent, '概览')
    const week = [...mounted.container.querySelectorAll<HTMLButtonElement>('.damping-overview-range')]
      .find(button => button.textContent === '7 天')
    assert.ok(week)
    await act(async () => { week.click() })
    assert.equal(week.getAttribute('aria-pressed'), 'true')
    await act(async () => { panel.setSection('sessions') })
    assert.equal(mounted.container.querySelector('.damping-panel-view:not([hidden]) h2')?.textContent, '会话')
    assert.equal(mounted.container.querySelectorAll('.damping-panel-view:not([hidden])').length, 1)
    assert.equal(mounted.container.querySelectorAll('.damping-panel-view').length, 2)
    assert.equal(
      mounted.container.querySelector<HTMLButtonElement>('.damping-panel-view[hidden] .damping-overview-range[aria-pressed="true"]')?.textContent,
      '7 天',
    )
    await act(async () => { panel.setSection('overview') })
    assert.equal(mounted.container.querySelector('.damping-panel-view:not([hidden]) h2')?.textContent, '概览')
    assert.equal(
      mounted.container.querySelector<HTMLButtonElement>('.damping-overview-range[aria-pressed="true"]')?.textContent,
      '7 天',
    )
    assert.equal(mounted.container.querySelectorAll('.damping-panel-view').length, 2)
    await act(async () => { panel.setSection('sessions') })
    let notifications = 0
    panel.subscribe(() => { notifications += 1 })
    panel.setSection('overview')
    panel.setSection('context')
    assert.equal(notifications, 2)
  } finally {
    await mounted.unmount()
  }
})

async function mountTrigger() {
  const panel = createPanelService()
  let hostClicks = 0
  let openCalls = 0
  const mounted = await mount(
    <nav>
      <div data-testid="plugins">
        <button type="button">插件</button>
      </div>
      <div data-testid="damping" className="panelEntry">
        <button type="button" onClick={() => { hostClicks += 1 }}>
          <span className="panelGlyph">
            <PanelNavTrigger
              size={16}
              panel={panel}
              openPanel={() => { openCalls += 1 }}
              useDocumentPortal={useBodyPortal}
              t={t}
            />
          </span>
        </button>
      </div>
      <span data-testid="more">
        <button type="button" aria-haspopup="menu">更多</button>
      </span>
    </nav>,
  )
  const button = mounted.container.querySelector<HTMLButtonElement>('[data-testid="damping"] button')
  assert.ok(button)
  return {
    panel,
    mounted,
    button,
    get hostClicks() { return hostClicks },
    get openCalls() { return openCalls },
  }
}

async function click(element: Element): Promise<void> {
  await act(async () => {
    if (element instanceof HTMLButtonElement) element.click()
    else element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }))
    await Promise.resolve()
  })
}

function menuOf(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role="menu"]')
}

function menuItems(): HTMLButtonElement[] {
  return [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
}

test('the sidebar trigger opens a floating four-item menu instead of navigating', async () => {
  const harness = await mountTrigger()
  try {
    const { mounted, button } = harness
    assert.equal(button.getAttribute('aria-haspopup'), 'menu')
    assert.equal(button.getAttribute('aria-expanded'), 'false')
    assert.ok(button.getAttribute('aria-controls'))
    assert.match(mounted.container.innerHTML, /damping-nav-anchor/)
    assert.deepEqual(
      [...(mounted.container.querySelector('nav')?.children ?? [])].map(child => child.getAttribute('data-testid')),
      ['plugins', 'more', 'damping'],
    )

    await click(button)
    assert.equal(harness.hostClicks, 0)
    assert.equal(button.getAttribute('aria-expanded'), 'true')
    const menu = menuOf()
    assert.ok(menu)
    assert.equal(menu.getAttribute('data-state'), 'open')
    assert.equal(gsap.getTweensOf(menu).length, 0)
    assert.equal(menu.getAttribute('role'), 'menu')
    assert.equal(menu.getAttribute('aria-label'), zh['panel.menuAria'])
    const items = menuItems()
    assert.deepEqual(items.map(item => item.textContent), ['概览', '请求', '会话', '上下文'])
    assert.ok(items.every(item => item.querySelector('.damping-nav-menu-icon svg') !== null))
    assert.deepEqual(
      items.map(item => item.querySelector('.damping-nav-menu-label')?.textContent),
      ['概览', '请求', '会话', '上下文'],
    )
    assert.equal(document.querySelector(".damping-nav-menu-backing[aria-hidden='true']")?.getAttribute('data-state'), 'open')
    assert.equal(document.activeElement, items[0])
    assert.equal(items[0]?.getAttribute('aria-current'), 'page')

    await click(items[1] as HTMLButtonElement)
    assert.equal(harness.hostClicks, 0)
    assert.equal(harness.openCalls, 1)
    assert.equal(harness.panel.getSnapshot().section, 'requests')
    const closing = menuOf()
    assert.ok(closing)
    assert.equal(closing.getAttribute('data-state'), 'closed')
    assert.equal(closing.getAttribute('aria-hidden'), 'true')
    assert.equal(closing.hasAttribute('inert'), true)
    await waitFor(() => menuOf() === null)
    assert.equal(button.getAttribute('aria-expanded'), 'false')
    assert.equal(document.activeElement, button)

    await click(button)
    assert.equal(menuOf()?.querySelector('[aria-current="page"]')?.textContent, '请求')
    await click(button)
    await waitFor(() => menuOf() === null)
    assert.equal(harness.hostClicks, 0)
  } finally {
    await harness.mounted.unmount()
  }
})

test('the floating menu supports arrow navigation, Escape, Tab, and outside dismissal', async () => {
  const harness = await mountTrigger()
  try {
    const { button } = harness
    await click(button)
    assert.equal(document.activeElement, menuItems()[0])

    await act(async () => {
      document.activeElement?.dispatchEvent(new window.KeyboardEvent('keydown', {
        key: 'ArrowDown', bubbles: true, cancelable: true,
      }))
    })
    assert.equal(document.activeElement, menuItems()[1])
    await act(async () => {
      document.activeElement?.dispatchEvent(new window.KeyboardEvent('keydown', {
        key: 'End', bubbles: true, cancelable: true,
      }))
    })
    assert.equal(document.activeElement, menuItems()[3])
    await act(async () => {
      document.activeElement?.dispatchEvent(new window.KeyboardEvent('keydown', {
        key: 'Home', bubbles: true, cancelable: true,
      }))
    })
    assert.equal(document.activeElement, menuItems()[0])
    await act(async () => {
      document.activeElement?.dispatchEvent(new window.KeyboardEvent('keydown', {
        key: 'ArrowUp', bubbles: true, cancelable: true,
      }))
    })
    assert.equal(document.activeElement, menuItems()[3])

    await act(async () => {
      document.dispatchEvent(new window.KeyboardEvent('keydown', {
        key: 'Escape', bubbles: true, cancelable: true,
      }))
    })
    await waitFor(() => menuOf() === null)
    assert.equal(document.activeElement, button)

    await click(button)
    await act(async () => {
      document.activeElement?.dispatchEvent(new window.KeyboardEvent('keydown', {
        key: 'Tab', bubbles: true, cancelable: true,
      }))
    })
    await waitFor(() => menuOf() === null)
    assert.equal(document.activeElement, button)

    await click(button)
    await act(async () => {
      document.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true }))
    })
    await waitFor(() => menuOf() === null)
    assert.equal(harness.hostClicks, 0)
  } finally {
    await harness.mounted.unmount()
  }
})

test('unmounting the trigger restores the host row attributes', async () => {
  const harness = await mountTrigger()
  const { button } = harness
  await harness.mounted.unmount()
  assert.equal(button.hasAttribute('aria-haspopup'), false)
  assert.equal(button.hasAttribute('aria-expanded'), false)
  assert.equal(button.hasAttribute('aria-controls'), false)
})

test('removing the host row does not resurrect the moved panel entry', async () => {
  const panel = createPanelService()
  let hideExternal: () => void = () => undefined
  function Harness() {
    const [shown, setShown] = useState(true)
    hideExternal = () => { setShown(false) }
    return (
      <nav>
        <div data-testid="plugins"><button type="button">插件</button></div>
        {shown && (
          <div data-testid="damping" className="panelEntry">
            <button type="button">
              <span className="panelGlyph">
                <PanelNavTrigger
                  size={16}
                  panel={panel}
                  openPanel={() => undefined}
                  useDocumentPortal={useBodyPortal}
                  t={t}
                />
              </span>
            </button>
          </div>
        )}
        <span data-testid="more"><button type="button" aria-haspopup="menu">更多</button></span>
      </nav>
    )
  }
  const mounted = await mount(<Harness />)
  try {
    assert.deepEqual(
      [...(mounted.container.querySelector('nav')?.children ?? [])].map(child => child.getAttribute('data-testid')),
      ['plugins', 'more', 'damping'],
    )
    await act(async () => { hideExternal(); await Promise.resolve() })
    assert.equal(mounted.container.querySelector('[data-testid="damping"]'), null)
    assert.deepEqual(
      [...(mounted.container.querySelector('nav')?.children ?? [])].map(child => child.getAttribute('data-testid')),
      ['plugins', 'more'],
    )
  } finally {
    await mounted.unmount()
  }
})
