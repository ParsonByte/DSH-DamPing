import {
  useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type ComponentType, type CSSProperties, type ReactNode,
} from 'react'
import gsap from 'gsap'
import { PANEL_SECTION_LABELS, PANEL_SECTION_ORDER, type PanelSectionId } from '../core/panel-sections'
import type { PanelService } from '../core/panel-state'
import type { Translate } from '../core/types'
import { usePresence } from '../hook/use-presence'
import { useReducedMotion } from '../hook/use-reduced-motion'
import { STYLES } from '../styles/styles'
import { ContextIcon, OverviewIcon, PanelMarkIcon, RequestsIcon, SessionsIcon } from './icons'
import { OverviewView } from './overview'
import { RequestsView } from './requests'
import { SessionsView } from './sessions'
import { ContextView } from './context'
import { PanelViewActiveContext } from './panel-view-context'
import type { ContextRuntime } from '../client/context-register'
import {
  InlinePortal, PanelPortalContext, type DocumentPortal,
} from './data-dialog'

type PanelPortal = ComponentType<{ children?: ReactNode }>
type AnchorStyle = CSSProperties & Record<'--damping-panel-anchor' | '--damping-panel-surface', string>

const SECTION_ICONS: Record<PanelSectionId, ComponentType<{ className?: string }>> = {
  overview: OverviewIcon,
  requests: RequestsIcon,
  sessions: SessionsIcon,
  context: ContextIcon,
}

export interface PanelPageProps {
  panel: PanelService
  t: Translate
  useDocumentPortal?: () => DocumentPortal
  contextRuntime?: ContextRuntime
}

function useInlinePortal(): DocumentPortal {
  return InlinePortal
}

export function PanelPage({ panel, t, useDocumentPortal, contextRuntime }: PanelPageProps) {
  const state = useSyncExternalStore(panel.subscribe, panel.getSnapshot)
  const Portal = (useDocumentPortal ?? useInlinePortal)()
  const [visited, setVisited] = useState<readonly PanelSectionId[]>([state.section])

  useEffect(() => {
    setVisited(previous => previous.includes(state.section) ? previous : [...previous, state.section])
  }, [state.section])

  const rendered = visited.includes(state.section) ? visited : [...visited, state.section]
  const sections = PANEL_SECTION_ORDER.filter(section => rendered.includes(section))

  return (
    <PanelPortalContext.Provider value={Portal}>
      <div className="damping-panel">
        <style>{STYLES}</style>
        {sections.map((section) => {
          const active = section === state.section
          return (
            <PanelViewActiveContext.Provider key={section} value={active}>
              <div className="damping-panel-view" hidden={!active}>
                {section === 'overview' ? (
                  <OverviewView t={t} active={active} insights={contextRuntime} />
                ) : section === 'requests' ? (
                  <RequestsView t={t} active={active} />
                ) : section === 'sessions' ? (
                  <SessionsView t={t} active={active} insights={contextRuntime} />
                ) : (
                  <ContextView t={t} active={active} insights={contextRuntime} />
                )}
              </div>
            </PanelViewActiveContext.Provider>
          )
        })}
      </div>
    </PanelPortalContext.Provider>
  )
}

export interface PanelNavTriggerProps {
  size: number
  panel: PanelService
  openPanel: () => void
  useDocumentPortal: () => PanelPortal
  t: Translate
}

type TriggerAttributes = Pick<HTMLButtonElement, 'getAttribute' | 'setAttribute' | 'removeAttribute'>

function restoreTriggerAttribute(button: TriggerAttributes, name: string, value: string | null): void {
  if (value === null) button.removeAttribute(name)
  else button.setAttribute(name, value)
}

export function PanelNavTrigger({ size, panel, openPanel, useDocumentPortal, t }: PanelNavTriggerProps) {
  const state = useSyncExternalStore(panel.subscribe, panel.getSnapshot)
  const [open, setOpen] = useState(false)
  const reducedMotion = useReducedMotion()
  const present = usePresence(open, 140, reducedMotion)
  const Portal = useDocumentPortal()
  const id = useId()
  const anchorName = `--damping-panel-${id.replace(/[^\w-]/g, '')}`
  const surfaceName = `--damping-panel-surface-${id.replace(/[^\w-]/g, '')}`
  const anchorStyle: AnchorStyle = {
    '--damping-panel-anchor': anchorName,
    '--damping-panel-surface': surfaceName,
  }
  const menuId = `${id}-menu`
  const rootRef = useRef<HTMLSpanElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const menuShownRef = useRef(false)

  useLayoutEffect(() => {
    const button = rootRef.current?.closest('button') ?? null
    if (button === null) return
    let entry: HTMLElement | null = rootRef.current
    while (entry !== null && entry.parentElement?.tagName !== 'NAV') entry = entry.parentElement
    const nav = entry?.parentElement ?? null
    let originalNext: ChildNode | null = null
    if (nav !== null && entry !== null && entry !== rootRef.current) {
      originalNext = entry.nextSibling
      let moreAnchor: Element | null = entry.nextElementSibling
      while (moreAnchor !== null && moreAnchor.querySelector('button[aria-haspopup="menu"]') === null) {
        moreAnchor = moreAnchor.nextElementSibling
      }
      if (moreAnchor !== null) nav.insertBefore(entry, moreAnchor.nextSibling)
    }
    triggerRef.current = button
    const initial = {
      haspopup: button.getAttribute('aria-haspopup'),
      expanded: button.getAttribute('aria-expanded'),
      controls: button.getAttribute('aria-controls'),
    }
    const toggle = (event: MouseEvent): void => {
      event.preventDefault()
      event.stopPropagation()
      setOpen(value => !value)
    }
    button.setAttribute('aria-haspopup', 'menu')
    button.setAttribute('aria-controls', menuId)
    button.addEventListener('click', toggle, true)
    return () => {
      button.removeEventListener('click', toggle, true)
      triggerRef.current = null
      if (nav !== null && entry !== null && entry.parentNode === nav && originalNext !== null && originalNext.parentNode === nav) {
        nav.insertBefore(entry, originalNext)
      }
      restoreTriggerAttribute(button, 'aria-haspopup', initial.haspopup)
      restoreTriggerAttribute(button, 'aria-expanded', initial.expanded)
      restoreTriggerAttribute(button, 'aria-controls', initial.controls)
    }
  }, [menuId])

  useEffect(() => {
    triggerRef.current?.setAttribute('aria-expanded', open ? 'true' : 'false')
  }, [open])

  useLayoutEffect(() => {
    const menu = menuRef.current
    if (menu === null) {
      menuShownRef.current = false
      return
    }
    gsap.killTweensOf(menu)
    if (reducedMotion) {
      gsap.set(menu, { opacity: open ? 1 : 0, y: open ? 0 : 4, scale: open ? 1 : 0.98 })
      menuShownRef.current = open
      return () => { gsap.killTweensOf(menu) }
    }
    if (open) {
      if (menuShownRef.current) {
        gsap.to(menu, { opacity: 1, y: 0, scale: 1, duration: 0.18, ease: 'power3.out', overwrite: true })
      } else {
        gsap.fromTo(
          menu,
          { opacity: 0, y: 4, scale: 0.98 },
          { opacity: 1, y: 0, scale: 1, duration: 0.18, ease: 'power3.out', overwrite: true },
        )
      }
      menuShownRef.current = true
    } else if (menuShownRef.current) {
      gsap.to(menu, { opacity: 0, y: 4, scale: 0.98, duration: 0.14, ease: 'power2.in', overwrite: true })
    }
    return () => { gsap.killTweensOf(menu) }
  }, [open, present, reducedMotion])

  const closeMenu = useCallback((restoreFocus: boolean): void => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true })
  }, [])

  const choose = useCallback((section: PanelSectionId): void => {
    panel.setSection(section)
    openPanel()
    setOpen(false)
    triggerRef.current?.focus({ preventScroll: true })
  }, [openPanel, panel])

  useEffect(() => {
    if (!open) return
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (menuRef.current?.contains(target) === true) return
      if (triggerRef.current?.contains(target) === true) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu(true)
        return
      }
      const menu = menuRef.current
      const active = document.activeElement
      if (menu === null || active === null || !menu.contains(active)) return
      const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'))
      if (items.length === 0) return
      const index = items.indexOf(active as HTMLButtonElement)
      const focusAt = (next: number): void => {
        event.preventDefault()
        items[(next + items.length) % items.length]?.focus({ preventScroll: true })
      }
      if (event.key === 'ArrowDown') { focusAt(index < 0 ? 0 : index + 1); return }
      if (event.key === 'ArrowUp') { focusAt(index < 0 ? items.length - 1 : index - 1); return }
      if (event.key === 'Home') { focusAt(0); return }
      if (event.key === 'End') { focusAt(items.length - 1); return }
      if (event.key === 'Tab') {
        event.preventDefault()
        closeMenu(true)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [closeMenu, open])

  return (
    <span ref={rootRef} className="damping-nav-root">
      <span className="damping-nav-anchor" aria-hidden="true" style={anchorStyle} />
      <PanelMarkIcon size={size} />
      {present && (
        <Portal>
          <div
            ref={menuRef}
            id={menuId}
            className="damping-nav-menu"
            role="menu"
            aria-label={t('panel.menuAria')}
            aria-hidden={open ? undefined : true}
            data-state={open ? 'open' : 'closed'}
            inert={open ? undefined : true}
            style={anchorStyle}
          >
            <div aria-hidden="true" className="damping-nav-menu-material" />
            {PANEL_SECTION_ORDER.map((section) => {
              const SectionIcon = SECTION_ICONS[section]
              return (
                <button
                  key={section}
                  type="button"
                  role="menuitem"
                  className="damping-nav-menu-item"
                  aria-current={state.section === section ? 'page' : undefined}
                  onClick={(event) => {
                    event.stopPropagation()
                    choose(section)
                  }}
                >
                  <span className="damping-nav-menu-icon" aria-hidden="true">
                    <SectionIcon />
                  </span>
                  <span className="damping-nav-menu-label">{t(PANEL_SECTION_LABELS[section])}</span>
                </button>
              )
            })}
          </div>
          <div aria-hidden="true" className="damping-nav-menu-backing" style={anchorStyle} />
        </Portal>
      )}
    </span>
  )
}
