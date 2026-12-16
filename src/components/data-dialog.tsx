import {
  createContext, useContext, useEffect, useId, useLayoutEffect, useRef,
  type ComponentType, type ReactNode,
} from 'react'
import gsap from 'gsap'
import type { Translate } from '../core/types'
import { useReducedMotion } from '../hook/use-reduced-motion'
import { CloseIcon } from './icons'

export type DocumentPortal = ComponentType<{ children?: ReactNode }>

export const InlinePortal: DocumentPortal = ({ children }) => <>{children}</>

export const PanelPortalContext = createContext<DocumentPortal>(InlinePortal)

export function usePanelPortal(): DocumentPortal {
  return useContext(PanelPortalContext)
}

const FOCUSABLE = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export interface DataDialogProps {
  readonly title: string
  readonly subtitle?: string
  readonly open: boolean
  readonly onClose: () => void
  readonly t: Translate
  readonly children: ReactNode
}

export function DataDialog({ title, subtitle, open, onClose, t, children }: DataDialogProps): ReactNode {
  const Portal = usePanelPortal()
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const maskRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const reducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    if (dialog === null) return
    const mask = maskRef.current
    if (reducedMotion) {
      gsap.set(dialog, { clearProps: 'opacity,transform' })
      if (mask !== null) gsap.set(mask, { clearProps: 'opacity' })
      return
    }
    const timeline = gsap.timeline()
    if (mask !== null) {
      timeline.fromTo(mask, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: 'power2.out' }, 0)
    }
    timeline.fromTo(
      dialog,
      { opacity: 0, y: 10, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: 'power2.out' },
      0,
    )
    return () => {
      timeline.kill()
      gsap.set(dialog, { clearProps: 'opacity,transform' })
      if (mask !== null) gsap.set(mask, { clearProps: 'opacity' })
    }
  }, [open, reducedMotion])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (dialog === null) return
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)]
        .filter(item => item.closest('[inert], [hidden]') === null)
      const first = items[0] ?? dialog
      const last = items.at(-1) ?? dialog
      const active = document.activeElement
      const atEdge = event.shiftKey ? active === first : active === last
      if (active === dialog || !dialog.contains(active) || atEdge) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (previous?.isConnected === true) previous.focus()
    }
  }, [open])

  if (!open) return null
  return (
    <Portal>
      <div className="damping-modal-root damping-data-dialog-root" role="presentation">
        <div
          ref={maskRef}
          className="damping-modal-mask"
          aria-hidden="true"
          onClick={() => { onCloseRef.current() }}
        />
        <div
          ref={dialogRef}
          className="damping-modal-dialog damping-data-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
        >
          <div className="damping-modal-content">
            <div className="damping-modal-header">
              <div className="damping-data-dialog-heading">
                <h2 id={titleId} className="damping-modal-title">{title}</h2>
                {subtitle !== undefined && subtitle !== '' && (
                  <p className="damping-data-dialog-subtitle">{subtitle}</p>
                )}
              </div>
              <button
                ref={closeRef}
                type="button"
                className="damping-modal-close"
                aria-label={t('dialog.close')}
                title={t('dialog.close')}
                onClick={() => { onCloseRef.current() }}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="damping-modal-body damping-data-dialog-body">{children}</div>
          </div>
        </div>
      </div>
    </Portal>
  )
}
