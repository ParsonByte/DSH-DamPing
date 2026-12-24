import {
  useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ReactElement,
} from 'react'
import { createPortal } from 'react-dom'
import type { RecapSnapshot } from '../client/recap-store'
import { useReducedMotion } from '../hook/use-reduced-motion'
import { useElapsedSeconds } from '../hook/use-elapsed-seconds'
import type { Translate } from '../i18n/messages'
import { useEscapeClose } from './escape-close'
import { CloseIcon, SparklesIcon } from './icons'
import { IconCopy, MarkdownText, writeClipboard } from './ui-kit'

export interface RecapModalProps {
  readonly sessionId?: string
  readonly useRecap?: <T>(selector: (snapshot: RecapSnapshot) => T) => T
  readonly recapActions?: {
    readonly close: () => void
    readonly refresh?: () => void
    readonly retry: () => void
  }
  readonly focusComposer?: () => void
  readonly t?: Translate
}

const CLOSED: RecapSnapshot = {
  status: 'closed', scope: 'all', text: '', errorKey: null, truncated: false, revision: 0,
}

const FOCUSABLE = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

const fallbackTranslate: Translate = key => key

function fallbackUseRecap<T>(selector: (snapshot: RecapSnapshot) => T): T {
  return selector(CLOSED)
}

export function RecapModal(props: RecapModalProps): ReactElement | null {
  const useRecap = props.useRecap ?? fallbackUseRecap
  const snapshot = useRecap(value => value)
  const t = props.t ?? fallbackTranslate
  const markdownLabels = useMemo(() => ({
    code: { copyLabel: t('rich.md.copy'), copiedLabel: t('rich.md.copied') },
    footnotes: t('rich.md.footnotes'),
  }), [t])
  const reducedMotion = useReducedMotion()
  const titleId = useId()
  const scopeId = useId()
  const cardRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const backdropDown = useRef(false)
  const mountedRef = useRef(false)
  const actionsRef = useRef(props.recapActions)
  actionsRef.current = props.recapActions
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [scrollHint, setScrollHint] = useState(false)
  const open = snapshot.status !== 'closed'
  const openRef = useRef(open)
  openRef.current = open
  const elapsed = useElapsedSeconds(snapshot.status === 'loading')

  const close = useCallback((): void => {
    props.recapActions?.close()
    props.focusComposer?.()
  }, [props.recapActions, props.focusComposer])

  useEscapeClose(open, close, false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (!openRef.current) return
      // Defer so a StrictMode effect replay does not abort the fresh mount.
      queueMicrotask(() => {
        if (!mountedRef.current) actionsRef.current?.close()
      })
    }
  }, [])

  useEffect(() => {
    if (!open) return
    setCopied(false)
    setCopyFailed(false)
  }, [open, snapshot.revision])

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (!copied && !copyFailed) return
    const timer = setTimeout(() => {
      setCopied(false)
      setCopyFailed(false)
    }, 1600)
    return () => { clearTimeout(timer) }
  }, [copied, copyFailed])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Tab') return
      const card = cardRef.current
      if (card === null) return
      const items = [...card.querySelectorAll<HTMLElement>(FOCUSABLE)]
        .filter(item => item.closest('[inert], [hidden]') === null)
      const first = items[0]
      const last = items[items.length - 1]
      if (first === undefined || last === undefined) {
        event.preventDefault()
        card.focus()
        return
      }
      const active = document.activeElement
      if (active === null || active === card || !card.contains(active)) {
        event.preventDefault()
        if (event.shiftKey) last.focus()
        else first.focus()
        return
      }
      if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && active === first) {
        event.preventDefault()
        last.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => { document.removeEventListener('keydown', onKeyDown, true) }
  }, [open])

  useLayoutEffect(() => {
    if (!open) {
      setScrollHint(false)
      return
    }
    const body = bodyRef.current
    if (body === null) return
    const update = (): void => {
      const remaining = body.scrollHeight - body.scrollTop - body.clientHeight
      setScrollHint(remaining > 12)
    }
    update()
    body.addEventListener('scroll', update, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update)
    observer?.observe(body)
    return () => {
      body.removeEventListener('scroll', update)
      observer?.disconnect()
    }
  }, [open, snapshot.status, snapshot.text, snapshot.revision])

  const copy = (): void => {
    if (snapshot.status !== 'ready' || snapshot.text === '') return
    setCopyFailed(false)
    void writeClipboard(snapshot.text).then((ok) => {
      if (ok) setCopied(true)
      else setCopyFailed(true)
    })
  }

  const refresh = (): void => {
    if (snapshot.status === 'loading') return
    props.recapActions?.refresh?.()
  }

  if (!open) return null
  const scopeLabel = snapshot.scope === 'all'
    ? t('recap.scopeAll')
    : snapshot.scope === 1
      ? t('recap.scopeOne')
      : t('recap.scopeTurns', { count: snapshot.scope })
  const copyState = copied ? t('recap.copied') : copyFailed ? t('recap.copyFailed') : ''
  return createPortal(
    <div
      className="damping-recap-backdrop"
      onPointerDown={(event) => { backdropDown.current = event.target === event.currentTarget }}
      onMouseDown={(event) => { backdropDown.current = event.target === event.currentTarget }}
      onClick={(event) => {
        const startedOnBackdrop = backdropDown.current
        backdropDown.current = false
        if (!startedOnBackdrop || event.target !== event.currentTarget) return
        close()
      }}
    >
      <div
        ref={cardRef}
        className="damping-recap-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={scopeId}
        data-status={snapshot.status}
        tabIndex={-1}
        onClick={(event) => { event.stopPropagation() }}
      >
        <div className="damping-recap-head">
          <span className="damping-recap-mark" aria-hidden="true"><SparklesIcon /></span>
          <span className="damping-recap-heading">
            <h2 className="damping-recap-title" id={titleId}>{t('recap.title')}</h2>
            <span className="damping-recap-scope" id={scopeId}>{scopeLabel}</span>
          </span>
          <button
            ref={closeRef}
            type="button"
            className="damping-recap-icon"
            aria-label={t('recap.close')}
            title={t('recap.close')}
            onClick={close}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="damping-recap-body-wrap">
          <div
            ref={bodyRef}
            className="damping-recap-body"
            tabIndex={0}
            aria-label={t('recap.bodyAria')}
            aria-busy={snapshot.status === 'loading'}
          >
            {snapshot.status === 'loading' ? (
              <div className="damping-recap-loading">
                <div className="damping-recap-state" role="status">
                  <span className="damping-recap-spinner" aria-hidden="true" />
                  <span>{t('recap.loading')}</span>
                  {elapsed > 0 ? <span aria-hidden="true">{t('recap.loadingElapsed', { seconds: elapsed })}</span> : null}
                </div>
                <div className="damping-recap-skeleton" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            ) : null}
            {snapshot.status === 'ready' ? (
              <div className="damping-recap-markdown">
                {snapshot.truncated
                  ? <p className="damping-recap-note" role="note">{t('recap.truncated')}</p>
                  : null}
                <MarkdownText text={snapshot.text} labels={markdownLabels} />
              </div>
            ) : null}
            {snapshot.status === 'empty' ? (
              <div className="damping-recap-empty" role="status">
                <p>{t('recap.empty')}</p>
              </div>
            ) : null}
            {snapshot.status === 'error' ? (
              <div className="damping-recap-state damping-recap-error" role="alert">
                <span>{t(snapshot.errorKey ?? 'recap.error')}</span>
                <button type="button" className="damping-recap-action" onClick={refresh}>
                  {t('recap.retry')}
                </button>
              </div>
            ) : null}
          </div>
          {scrollHint ? (
            <button
              type="button"
              className="damping-recap-scroll-hint"
              onClick={() => {
                const body = bodyRef.current
                if (body !== null) body.scrollTo({ top: body.scrollHeight, behavior: reducedMotion ? 'auto' : 'smooth' })
              }}
            >
              {t('recap.scrollHint')}
            </button>
          ) : null}
        </div>
        <div className="damping-recap-foot">
          <span className={'damping-recap-copy-state' + (copied ? ' is-copied' : copyFailed ? ' is-failed' : '')} role="status" aria-live="polite">
            {copyState}
          </span>
          <span className="damping-recap-hint">{t('recap.escHint')}</span>
          <button
            type="button"
            className="damping-recap-action"
            disabled={snapshot.status === 'loading'}
            onClick={refresh}
          >
            {t('recap.refresh')}
          </button>
          <button
            type="button"
            className="damping-recap-action is-primary"
            disabled={snapshot.status !== 'ready'}
            onClick={copy}
          >
            <IconCopy />
            <span>{t('recap.copy')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function makeRecapModal(t: Translate): (props: RecapModalProps) => ReactElement | null {
  return function BoundRecapModal(props: RecapModalProps): ReactElement | null {
    return <RecapModal {...props} t={props.t ?? t} />
  }
}
