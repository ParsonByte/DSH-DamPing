import {
  useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore,
  type ComponentType, type KeyboardEvent, type ReactNode,
} from 'react'
import type { Translate } from '../core/types'
import type { SessionDeleteController } from '../client/session-kit'
import { IconTrashOutlineRegular, MenuItemButton } from './ui-kit'

const FOCUSABLE = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export interface SessionDeleteMenuItemProps {
  readonly sessionId: string
  readonly displayTitle?: string
  readonly t: Translate
  readonly useMenuOpenState: () => readonly [boolean, (open: boolean) => void]
  readonly onDelete: (sessionId: string, title: string) => void
}

// The destructive row in a Session's context menu; pressing D activates it while the menu is open.
export function SessionDeleteMenuItem({
  sessionId, displayTitle, t, useMenuOpenState, onDelete,
}: SessionDeleteMenuItemProps): ReactNode {
  const setMenuOpen = useMenuOpenState()[1]
  const fired = useRef(false)
  const title = displayTitle === undefined || displayTitle === '' ? sessionId : displayTitle
  const select = (): void => {
    setMenuOpen(false)
    onDelete(sessionId, title)
  }
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (fired.current || event.defaultPrevented) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key.toLowerCase() !== 'd') return
      const target = event.target
      const tag = target !== null && typeof target === 'object' && 'tagName' in target
        ? String((target as { tagName?: unknown }).tagName).toLowerCase()
        : ''
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if (target !== null && typeof target === 'object' && (target as { isContentEditable?: unknown }).isContentEditable === true) return
      fired.current = true
      event.preventDefault()
      event.stopPropagation()
      select()
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => { document.removeEventListener('keydown', onKeyDown, true) }
  }, [select])

  return (
    <MenuItemButton
      danger
      icon={<IconTrashOutlineRegular />}
      shortcut={{ keys: ['D'], aria: 'D' }}
      onSelect={select}
    >
      {t('sessionKit.menu')}
    </MenuItemButton>
  )
}

export interface SessionDeleteDialogProps {
  readonly t: Translate
  readonly dialog: SessionDeleteController
  readonly useDocumentPortal: () => ComponentType<{ children?: ReactNode }>
}

// Portaled confirmation for permanent deletion; survives the context menu unmounting.
export function SessionDeleteDialog({ t, dialog, useDocumentPortal }: SessionDeleteDialogProps): ReactNode {
  const state = useSyncExternalStore(dialog.subscribe, dialog.getSnapshot)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const confirmRef = useRef<HTMLButtonElement | null>(null)
  const titleId = useId()
  const bodyId = useId()
  const errorId = useId()
  const Portal = useDocumentPortal()

  useLayoutEffect(() => {
    if (!state.open) return
    if (state.phase === 'deleting') dialogRef.current?.focus({ preventScroll: true })
    else confirmRef.current?.focus({ preventScroll: true })
  }, [state.open, state.phase])

  if (!state.open) return null
  const pending = state.phase === 'deleting'
  const errorMessage = state.error === 'live'
    ? t('sessionKit.live', { title: state.title })
    : state.error === 'failed' ? t('sessionKit.failed', { message: t('sessionKit.unknown') }) : null

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!pending) dialog.cancel()
      return
    }
    if (event.key !== 'Tab') return
    const element = dialogRef.current
    if (element === null) return
    const items = [...element.querySelectorAll<HTMLElement>(FOCUSABLE)]
      .filter(item => item.closest('[inert], [hidden]') === null)
    const first = items[0] ?? element
    const last = items.at(-1) ?? element
    const active = document.activeElement
    const atEdge = event.shiftKey ? active === first : active === last
    if (active === element || !element.contains(active) || atEdge) {
      event.preventDefault()
      ;(event.shiftKey ? last : first).focus()
    }
  }

  return (
    <Portal>
      <div
        className="damping-modal-root"
        role="presentation"
        data-state="open"
        onKeyDown={handleKeyDown}
      >
        <div
          className="damping-modal-mask"
          aria-hidden="true"
          onClick={() => { if (!pending) dialog.cancel() }}
        />
        <div
          ref={dialogRef}
          className="damping-modal-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={errorMessage === null ? bodyId : `${bodyId} ${errorId}`}
          aria-busy={pending || undefined}
          tabIndex={-1}
        >
          <div className="damping-modal-content">
            <div className="damping-modal-header">
              <h2 id={titleId} className="damping-modal-title">
                <IconTrashOutlineRegular className="damping-modal-warning-icon" size={16} />
                <span>{t('sessionKit.title')}</span>
              </h2>
            </div>
            <div className="damping-modal-body">
              <div id={bodyId} className="damping-modal-copy">
                <p>{t('sessionKit.body', { title: state.title })}</p>
              </div>
              {errorMessage !== null && (
                <p id={errorId} className="damping-modal-error" role="alert">{errorMessage}</p>
              )}
            </div>
          </div>
          <div className="damping-modal-footer">
            <button
              type="button"
              className="damping-modal-button damping-modal-button--outline"
              disabled={pending}
              onClick={() => { dialog.cancel() }}
            >
              {t('sessionKit.cancel')}
            </button>
            <button
              ref={confirmRef}
              type="button"
              className="damping-modal-button damping-modal-button--primary"
              disabled={pending}
              onClick={() => { dialog.confirm() }}
            >
              {t('sessionKit.confirm')}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  )
}
