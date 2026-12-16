import gsap from 'gsap'
import {
  useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type ReactElement, type ReactNode,
} from 'react'
import { btwSideAddress, type BtwWindowSnapshot } from '../client/btw-native'
import { usePresence } from '../hook/use-presence'
import { useReducedMotion } from '../hook/use-reduced-motion'
import type { Translate } from '../i18n/messages'
import { BtwIcon, CloseIcon, MinimizeIcon } from './icons'

export interface BtwWindowResource {
  readonly status?: string
  readonly value?: unknown
}

export interface BtwWindowRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

const MIN_WIDTH = 360
const MIN_HEIGHT = 300
const WINDOW_ENTER_SECONDS = 0.22
const WINDOW_EXIT_SECONDS = 0.16
const WINDOW_EXIT_MS = 180

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

/** Default first-open placement: a roomy floating pane centred vertically on the right. */
export function defaultBtwWindowRect(viewportWidth: number, viewportHeight: number): BtwWindowRect {
  const width = Math.min(560, Math.max(360, Math.round(viewportWidth * 0.42)), Math.max(280, viewportWidth - 48))
  const height = Math.min(680, Math.max(420, viewportHeight - 220), Math.max(280, viewportHeight - 48))
  return {
    x: Math.max(16, viewportWidth - width - 24),
    y: Math.max(16, Math.round((viewportHeight - height) / 2)),
    width,
    height,
  }
}

export interface BtwWindowLayerProps {
  readonly subscribe?: (listener: () => void) => () => void
  readonly getSnapshot?: () => BtwWindowSnapshot | undefined
  readonly minimize?: (ownerSessionId: string) => void
  readonly clear?: (ownerSessionId: string, childId: string) => Promise<boolean>
  readonly useResource?: (address: string) => BtwWindowResource
  readonly SessionProvider?: (props: { readonly session: unknown; readonly children?: ReactNode }) => ReactElement | null
  readonly renderSlot?: (name: string, props?: Record<string, unknown>) => ReactNode
}

export interface BtwMinimizedIndicatorProps {
  readonly subscribe?: (listener: () => void) => () => void
  readonly getSnapshot?: () => BtwWindowSnapshot | undefined
  readonly restore?: (ownerSessionId: string) => void
}

function DefaultSessionProvider(props: { readonly session: unknown; readonly children?: ReactNode }): ReactElement {
  return <>{props.children}</>
}

function BtwChatView(props: { readonly renderSlot?: (name: string, props?: Record<string, unknown>) => ReactNode }): ReactNode {
  return typeof props.renderSlot === 'function' ? props.renderSlot('conversation.session', { view: 'chat' }) : null
}

const ignoreWorkspacePick = (): Promise<void> => Promise.resolve()
const noopSubscribe = (): (() => void) => () => {}
const noopSnapshot = (): undefined => undefined
const fallbackResource = (): BtwWindowResource => ({ status: 'loading' })

function BtwWindowResourceView(props: {
  readonly t: Translate
  readonly useResource: (address: string) => BtwWindowResource
  readonly address: string
  readonly SessionProvider: (props: { readonly session: unknown; readonly children?: ReactNode }) => ReactElement | null
  readonly renderSlot?: (name: string, props?: Record<string, unknown>) => ReactNode
  readonly onRetry: () => void
}): ReactNode {
  const resource = props.useResource(props.address)
  if (resource.value !== undefined) {
    const Provider = props.SessionProvider
    return (
      <Provider session={resource.value}>
        {typeof props.renderSlot === 'function' ? props.renderSlot('damping-btw.conversation', {}) : null}
      </Provider>
    )
  }
  if (resource.status === 'none') {
    return <p className="damping-btw-tab-notice" role="alert">{props.t('btw.unavailable')}</p>
  }
  if (resource.status === 'failed') {
    return (
      <div className="damping-btw-tab-recovery" role="alert">
        <p className="damping-btw-tab-notice">{props.t('btw.openFailed')}</p>
        <button type="button" className="damping-btw-retry" onClick={props.onRetry}>{props.t('btw.retry')}</button>
      </div>
    )
  }
  return <p className="damping-btw-tab-notice" role="status">{props.t('btw.loading')}</p>
}

interface WindowGesture {
  readonly mode: 'move' | 'resize'
  readonly pointerId: number
  readonly originX: number
  readonly originY: number
  readonly rect: BtwWindowRect
  readonly viewportWidth: number
  readonly viewportHeight: number
}

interface PointerPosition {
  readonly pointerId: number
  readonly clientX: number
  readonly clientY: number
}

interface PointerStartEvent extends PointerPosition {
  readonly button: number
  preventDefault(): void
  stopPropagation(): void
}

export function makeBtwWindowLayer(t: Translate): (props: BtwWindowLayerProps) => ReactElement | null {
  return function BtwWindowLayer(props: BtwWindowLayerProps): ReactElement | null {
    const subscribe = props.subscribe ?? noopSubscribe
    const getSnapshot = props.getSnapshot ?? noopSnapshot
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    const [attempt, setAttempt] = useState(0)
    const [geometry, setGeometry] = useState<BtwWindowRect | undefined>(undefined)
    const [busy, setBusy] = useState(false)
    const [clearError, setClearError] = useState(false)
    const gesture = useRef<WindowGesture | undefined>(undefined)
    const detachWindowPointer = useRef<(() => void) | undefined>(undefined)
    const reducedMotion = useReducedMotion()
    const visible = snapshot !== undefined && !snapshot.minimized
    const present = usePresence(visible, WINDOW_EXIT_MS, reducedMotion)
    const lastVisible = useRef<BtwWindowSnapshot | undefined>(undefined)
    if (visible && snapshot !== undefined) lastVisible.current = snapshot
    const shown = visible ? snapshot : lastVisible.current
    const exitKind = snapshot?.minimized === true ? 'minimize' : 'close'
    const windowNode = useRef<HTMLElement | null>(null)
    const pointerDownRef = useRef<(event: PointerEvent) => void>(() => {})

    useEffect(() => {
      setAttempt(0)
      setClearError(false)
    }, [snapshot?.ownerSessionId, snapshot?.childId])

    useEffect(() => () => {
      detachWindowPointer.current?.()
      detachWindowPointer.current = undefined
      gesture.current = undefined
    }, [])

    useEffect(() => {
      const onPointerDown = (event: PointerEvent): void => { pointerDownRef.current(event) }
      window.addEventListener('pointerdown', onPointerDown, true)
      return () => { window.removeEventListener('pointerdown', onPointerDown, true) }
    }, [])

    useLayoutEffect(() => {
      const node = windowNode.current
      if (!present || node === null || shown === undefined) return
      gsap.killTweensOf(node)
      if (reducedMotion) {
        gsap.set(node, { clearProps: 'opacity,transform,transformOrigin' })
        return () => { gsap.killTweensOf(node) }
      }
      const tween = visible
        ? gsap.fromTo(
          node,
          { opacity: 0, y: 14, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: WINDOW_ENTER_SECONDS, ease: 'power3.out', clearProps: 'opacity,transform' },
        )
        : exitKind === 'minimize'
          ? gsap.to(node, {
            opacity: 0, x: 10, y: 22, scale: 0.9, transformOrigin: '100% 100%',
            duration: WINDOW_EXIT_SECONDS, ease: 'power2.in',
          })
          : gsap.to(node, {
            opacity: 0, y: 8, scale: 0.96,
            duration: WINDOW_EXIT_SECONDS, ease: 'power2.in',
          })
      return () => {
        tween.kill()
        gsap.set(node, { clearProps: 'opacity,transform,transformOrigin' })
      }
    }, [present, visible, reducedMotion, exitKind, shown?.ownerSessionId, shown?.childId])

    pointerDownRef.current = () => {}
    if (!present || shown === undefined) return null

    const viewportWidth = typeof window === 'undefined' ? 1280 : window.innerWidth
    const viewportHeight = typeof window === 'undefined' ? 820 : window.innerHeight
    const rect = geometry ?? defaultBtwWindowRect(viewportWidth, viewportHeight)
    const Provider = props.SessionProvider ?? DefaultSessionProvider
    const useResource = props.useResource ?? fallbackResource

    const minimize = (): void => { if (visible) props.minimize?.(shown.ownerSessionId) }
    const clear = (): void => {
      if (!visible || busy || props.clear === undefined) return
      setBusy(true)
      setClearError(false)
      void props.clear(shown.ownerSessionId, shown.childId).then((ok) => {
        if (!ok) setClearError(true)
        setBusy(false)
      }, () => {
        setClearError(true)
        setBusy(false)
      })
    }
    const begin = (mode: WindowGesture['mode'], event: PointerStartEvent, captureTarget: Element | null): void => {
      if (event.button !== 0 || gesture.current !== undefined) return
      event.preventDefault()
      event.stopPropagation()
      gesture.current = {
        mode,
        pointerId: event.pointerId,
        originX: event.clientX,
        originY: event.clientY,
        rect,
        viewportWidth,
        viewportHeight,
      }
      try { captureTarget?.setPointerCapture?.(event.pointerId) } catch {
      }
      const onMove = (nativeEvent: PointerEvent): void => { move(nativeEvent) }
      const onEnd = (nativeEvent: PointerEvent): void => { end(nativeEvent) }
      window.addEventListener('pointermove', onMove, true)
      window.addEventListener('pointerup', onEnd, true)
      window.addEventListener('pointercancel', onEnd, true)
      detachWindowPointer.current = () => {
        window.removeEventListener('pointermove', onMove, true)
        window.removeEventListener('pointerup', onEnd, true)
        window.removeEventListener('pointercancel', onEnd, true)
      }
    }
    const move = (event: PointerPosition): void => {
      const active = gesture.current
      if (active === undefined || active.pointerId !== event.pointerId) return
      const dx = event.clientX - active.originX
      const dy = event.clientY - active.originY
      if (active.mode === 'move') {
        setGeometry({
          ...active.rect,
          x: clamp(active.rect.x + dx, 0, active.viewportWidth - active.rect.width),
          y: clamp(active.rect.y + dy, 0, active.viewportHeight - active.rect.height),
        })
        return
      }
      setGeometry({
        ...active.rect,
        width: clamp(active.rect.width + dx, MIN_WIDTH, active.viewportWidth - active.rect.x),
        height: clamp(active.rect.height + dy, MIN_HEIGHT, active.viewportHeight - active.rect.y),
      })
    }
    const end = (event: PointerPosition): void => {
      if (gesture.current?.pointerId !== event.pointerId) return
      gesture.current = undefined
      detachWindowPointer.current?.()
      detachWindowPointer.current = undefined
    }

    pointerDownRef.current = (event: PointerEvent): void => {
      if (event.button !== 0 || gesture.current !== undefined) return
      const root = windowNode.current
      const rawTarget = event.target as Element | null
      if (root === null || rawTarget === null || typeof rawTarget.closest !== 'function') return
      const header = rawTarget.closest('.damping-btw-window-head')
      const resizer = rawTarget.closest('.damping-btw-window-resize')
      if (resizer !== null && root.contains(resizer)) {
        begin('resize', event, resizer)
        return
      }
      if (header === null || !root.contains(header)) return
      if (rawTarget.closest('button, a, input, textarea, select, [role="button"]') !== null) return
      begin('move', event, header)
    }

    return (
      <section
        ref={windowNode}
        className="damping-btw-window"
        data-state={visible ? 'open' : exitKind}
        role="dialog"
        aria-label={t('btw.title')}
        aria-modal="false"
        style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      >
        <header
          className="damping-btw-window-head"
          onPointerDown={(event) => { begin('move', event, event.currentTarget) }}
        >
          <div className="damping-btw-window-title">
            <BtwIcon size={16} />
            <span>{t('btw.title')}</span>
          </div>
          <button
            type="button"
            className="damping-btw-window-icon"
            aria-label={t('btw.minimize')}
            title={t('btw.minimize')}
            onPointerDown={(event) => { event.stopPropagation() }}
            onClick={minimize}
          ><MinimizeIcon /></button>
          <button
            type="button"
            className="damping-btw-window-icon"
            aria-label={busy ? t('btw.clearing') : t('btw.clear')}
            title={busy ? t('btw.clearing') : t('btw.clear')}
            aria-busy={busy}
            aria-disabled={busy}
            onPointerDown={(event) => { event.stopPropagation() }}
            onClick={clear}
          ><CloseIcon /></button>
        </header>
        {clearError ? <p className="damping-btw-tab-error" role="alert">{t('btw.clearFailed')}</p> : null}
        <div className="damping-btw-window-body">
          <BtwWindowResourceView
            key={`${shown.childId}:${attempt}`}
            t={t}
            useResource={useResource}
            address={btwSideAddress(shown.childId)}
            SessionProvider={Provider}
            renderSlot={props.renderSlot}
            onRetry={() => { setAttempt(value => value + 1) }}
          />
        </div>
        <div
          className="damping-btw-window-resize"
          aria-hidden="true"
          onPointerDown={(event) => { begin('resize', event, event.currentTarget) }}
        />
      </section>
    )
  }
}

export function makeBtwMinimizedIndicator(t: Translate): (props: BtwMinimizedIndicatorProps) => ReactElement | null {
  return function BtwMinimizedIndicator(props: BtwMinimizedIndicatorProps): ReactElement | null {
    const subscribe = props.subscribe ?? noopSubscribe
    const getSnapshot = props.getSnapshot ?? noopSnapshot
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    if (snapshot === undefined || !snapshot.minimized) return null
    return (
      <button
        type="button"
        className="damping-btw-minimized"
        aria-label={t('btw.restore')}
        title={t('btw.restore')}
        onClick={() => { props.restore?.(snapshot.ownerSessionId) }}
      >
        <BtwIcon size={16} />
        <span>{t('btw.title')}</span>
      </button>
    )
  }
}

export function makeBtwConversation(): (props: {
  readonly renderFactorySlot?: (name: string, props: Record<string, unknown>, local?: Record<string, unknown>) => ReactNode
}) => ReactElement | null {
  return function BtwConversation(props): ReactElement | null {
    const render = props.renderFactorySlot
    if (typeof render !== 'function') return null
    return <>{render('conversation.content', {
      variant: 'embedded',
      phase: 'active',
      hero: false,
      onWorkspaceSelected: ignoreWorkspacePick,
    }, { slots: { views: BtwChatView } })}</>
  }
}
