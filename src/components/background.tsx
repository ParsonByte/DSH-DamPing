import {
  useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type ChangeEvent, type ComponentType, type DragEvent, type ReactNode,
} from 'react'
import gsap from 'gsap'
import {
  BACKGROUND_ACCEPT,
  BACKGROUND_MAX_BYTES,
  backgroundMediaUrl,
  type BackgroundErrorCode,
  type BackgroundFormat,
  type BackgroundKind,
  type BackgroundMetadata,
  type BackgroundMotion,
} from '../core/background'
import {
  BACKGROUND_THEME_OVERRIDES,
  BACKGROUND_THEME_SOURCE,
  inspectBackgroundFile,
  type BackgroundService,
} from '../core/background-control'
import type { ThemeServiceLike, Translate } from '../core/types'
import { usePresence } from '../hook/use-presence'
import { useReducedMotion } from '../hook/use-reduced-motion'
import { STYLES } from '../styles/styles'
import { CloseIcon, ImageIcon, PauseIcon, UploadIcon } from './icons'

const BACKGROUND_MAX_MB = BACKGROUND_MAX_BYTES / (1024 * 1024)
const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'

const ERROR_KEYS: Record<BackgroundErrorCode, string> = {
  empty: 'background.error.empty',
  'too-large': 'background.error.tooLarge',
  unsupported: 'background.error.unsupported',
  network: 'background.error.network',
  timeout: 'background.error.timeout',
  cancelled: 'background.error.cancelled',
  unavailable: 'background.error.unavailable',
  storage: 'background.error.storage',
  invalid: 'background.error.invalid',
  media: 'background.error.media',
  unknown: 'background.error.unknown',
}

export function backgroundErrorMessage(t: Translate, code: BackgroundErrorCode): string {
  return t(ERROR_KEYS[code], { size: BACKGROUND_MAX_MB })
}

export interface BackgroundSurfaceProps {
  background: BackgroundService
  theme: ThemeServiceLike
  useDocumentPortal: () => ComponentType<{ children?: ReactNode }>
}

export function BackgroundSurface({ background, theme, useDocumentPortal }: BackgroundSurfaceProps) {
  const snapshot = useSyncExternalStore(background.subscribe, background.getSnapshot)
  const reducedMotion = useReducedMotion()
  const metadata = snapshot.metadata
  const playbackFailed = metadata !== null && snapshot.playbackError === metadata.revision
  const paused = metadata?.motion === 'dynamic' && reducedMotion
  const active = metadata !== null && !playbackFailed && !paused ? metadata : null
  const activeRevision = active?.revision ?? null
  const Portal = useDocumentPortal()
  const [shown, setShown] = useState<BackgroundMetadata | null>(null)
  const [candidate, setCandidate] = useState<BackgroundMetadata | null>(null)
  const [removing, setRemoving] = useState(false)
  const [readyRevision, setReadyRevision] = useState<string | null>(null)
  const currentRef = useRef<HTMLDivElement | null>(null)
  const incomingRef = useRef<HTMLDivElement | null>(null)
  const transitionRef = useRef<gsap.core.Timeline | gsap.core.Tween | null>(null)
  const hasShownSurface = shown !== null

  useLayoutEffect(() => {
    if (!hasShownSurface) return
    return theme.overrideTokens(BACKGROUND_THEME_SOURCE, BACKGROUND_THEME_OVERRIDES)
  }, [hasShownSurface, theme])

  useEffect(() => {
    if (active === null) {
      setCandidate(null)
      setReadyRevision(null)
      if (shown === null) return
      if (reducedMotion || playbackFailed) {
        setShown(null)
        setRemoving(false)
      } else if (!removing) {
        setRemoving(true)
      }
      return
    }
    if (removing) setRemoving(false)
    if (shown?.revision === active.revision) {
      if (candidate !== null) {
        setCandidate(null)
        setReadyRevision(null)
      }
      return
    }
    if (candidate?.revision !== active.revision) {
      setCandidate(active)
      setReadyRevision(null)
    }
  }, [active, activeRevision, candidate, playbackFailed, reducedMotion, removing, shown])

  useEffect(() => {
    if (!removing || shown === null) return
    if (reducedMotion) {
      setShown(null)
      setRemoving(false)
      return
    }
    const node = currentRef.current
    if (node === null) {
      setShown(null)
      setRemoving(false)
      return
    }
    transitionRef.current?.kill()
    let completed = false
    const tween = gsap.to(node, {
      opacity: 0,
      duration: 0.18,
      ease: 'power2.out',
      onComplete: () => {
        completed = true
        transitionRef.current = null
        setShown(null)
        setRemoving(false)
      },
    })
    transitionRef.current = tween
    return () => {
      tween.kill()
      if (!completed && node.isConnected) gsap.set(node, { clearProps: 'opacity' })
    }
  }, [removing, shown, reducedMotion])

  useEffect(() => {
    if (candidate === null || readyRevision !== candidate.revision) return
    if (shown?.revision === candidate.revision) {
      setCandidate(null)
      setReadyRevision(null)
      return
    }
    const incoming = incomingRef.current
    if (reducedMotion || shown === null) {
      if (incoming !== null) gsap.set(incoming, { clearProps: 'opacity' })
      setShown(candidate)
      setCandidate(null)
      setReadyRevision(null)
      setRemoving(false)
      return
    }
    if (incoming === null) return
    transitionRef.current?.kill()
    gsap.set(incoming, { opacity: 0 })
    const current = currentRef.current
    const timeline = gsap.timeline({
      onComplete: () => {
        transitionRef.current = null
        setShown(candidate)
        setCandidate(null)
        setReadyRevision(null)
        setRemoving(false)
      },
    })
    timeline.to(incoming, { opacity: 1, duration: 0.24, ease: 'power2.out' }, 0)
    if (current !== null) timeline.to(current, { opacity: 0, duration: 0.24, ease: 'power2.out' }, 0)
    transitionRef.current = timeline
    return () => {
      timeline.kill()
      if (currentRef.current !== null && currentRef.current.isConnected) {
        gsap.set(currentRef.current, { clearProps: 'opacity' })
      }
    }
  }, [candidate, readyRevision, shown, reducedMotion])

  useLayoutEffect(() => {
    if (shown !== null && currentRef.current !== null) {
      gsap.set(currentRef.current, { clearProps: 'opacity' })
    }
  }, [shown])

  const slides: BackgroundMetadata[] = shown === null
    ? (candidate === null ? [] : [candidate])
    : candidate === null || candidate.revision === shown.revision
      ? [shown]
      : [shown, candidate]

  if (slides.length === 0) return <style>{STYLES}</style>
  const layerMotion = shown?.motion ?? candidate?.motion ?? 'static'
  return (
    <>
      <style>{STYLES}</style>
      <Portal>
        <div className="damping-background-layer" data-motion={layerMotion} aria-hidden="true" style={{ pointerEvents: 'none' }}>
          {slides.map((slide) => {
            const source = backgroundMediaUrl(slide)
            const isCurrent = slide.revision === shown?.revision
            const pending = candidate?.revision === slide.revision && readyRevision !== slide.revision
            const onError = (): void => { background.reportPlaybackError(slide.revision) }
            return (
              <div
                key={slide.revision}
                ref={isCurrent ? currentRef : incomingRef}
                className="damping-background-slide"
                data-pending={pending ? '' : undefined}
              >
                {slide.kind === 'video' ? (
                  <video
                    className="damping-background-media"
                    src={source}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    tabIndex={-1}
                    onLoadedData={() => { setReadyRevision(slide.revision) }}
                    onError={onError}
                  />
                ) : (
                  <img
                    className="damping-background-media"
                    src={source}
                    alt=""
                    decoding="async"
                    draggable={false}
                    onLoad={() => { setReadyRevision(slide.revision) }}
                    onError={onError}
                  />
                )}
              </div>
            )
          })}
          <div className="damping-background-scrim" />
        </div>
      </Portal>
    </>
  )
}

interface MediaPreviewProps {
  source: string
  kind: BackgroundKind
  motion: BackgroundMotion
  paused: boolean
  alt: string
  className: string
  pausedText?: string
  onError?: () => void
  onReady?: () => void
}

function MediaPreview({ source, kind, motion, paused, alt, className, pausedText, onError, onReady }: MediaPreviewProps) {
  if (paused) {
    return (
      <div className={`${className} damping-bg-paused`} role="img" aria-label={alt}>
        <PauseIcon className="damping-bg-paused-icon" />
        {pausedText !== undefined && <span>{pausedText}</span>}
      </div>
    )
  }
  if (kind === 'video') {
    return (
      <video
        className={className}
        src={source}
        autoPlay
        loop
        muted
        playsInline
        preload={motion === 'dynamic' ? 'auto' : 'metadata'}
        aria-label={alt}
        onError={onError}
        onLoadedData={onReady}
      />
    )
  }
  return (
    <img
      className={className}
      src={source}
      alt={alt}
      decoding="async"
      draggable={false}
      onError={onError}
      onLoad={onReady}
    />
  )
}

interface BackgroundDraft {
  readonly file: File
  readonly format: BackgroundFormat
  readonly url: string
}

export interface BackgroundSettingsRowProps {
  t: Translate
  background: BackgroundService
  useDocumentPortal: () => ComponentType<{ children?: ReactNode }>
}

export function BackgroundSettingsRow({ t, background, useDocumentPortal }: BackgroundSettingsRowProps) {
  const snapshot = useSyncExternalStore(background.subscribe, background.getSnapshot)
  const reducedMotion = useReducedMotion()
  const Portal = useDocumentPortal()
  const titleId = useId()
  const descriptionId = useId()
  const modalErrorId = useId()
  const chooseRef = useRef<HTMLButtonElement | null>(null)
  const removeRef = useRef<HTMLButtonElement | null>(null)
  const confirmCancelRef = useRef<HTMLButtonElement | null>(null)
  const wasConfirmingRef = useRef(false)
  const wasModalPresentRef = useRef(false)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const maskRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const readRequestRef = useRef(0)
  const modalSessionRef = useRef(0)
  const wasOpenRef = useRef(false)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<BackgroundDraft | null>(null)
  const [draftReady, setDraftReady] = useState(false)
  const [draftError, setDraftError] = useState<BackgroundErrorCode | null>(null)
  const [reading, setReading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [modalError, setModalError] = useState<BackgroundErrorCode | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const modalPresent = usePresence(open, 140, reducedMotion)

  const metadata = snapshot.metadata
  const playbackFailed = metadata !== null && snapshot.playbackError === metadata.revision
  const paused = metadata?.motion === 'dynamic' && reducedMotion
  const currentSource = metadata === null ? null : backgroundMediaUrl(metadata)
  const currentPlayable = metadata !== null && currentSource !== null && !playbackFailed
  const saving = snapshot.saving
  const chooseDisabled = snapshot.loading || saving || snapshot.loadError !== null
  const rowError = snapshot.loadError ?? (playbackFailed ? 'media' : snapshot.operationError)
  const draftNeedsDecode = draft !== null && !(draft.format.motion === 'dynamic' && reducedMotion)

  useEffect(() => {
    setConfirmRemove(false)
  }, [metadata?.revision])

  useLayoutEffect(() => {
    if (confirmRemove === wasConfirmingRef.current) return
    wasConfirmingRef.current = confirmRemove
    if (confirmRemove) {
      confirmCancelRef.current?.focus({ preventScroll: true })
      return
    }
    const target = removeRef.current ?? chooseRef.current
    target?.focus({ preventScroll: true })
  }, [confirmRemove])

  useEffect(() => {
    if (modalPresent) {
      wasModalPresentRef.current = true
      return
    }
    if (!wasModalPresentRef.current) return
    wasModalPresentRef.current = false
    readRequestRef.current += 1
    modalSessionRef.current += 1
    setDraft(null)
    setDraftReady(false)
    setDraftError(null)
    setModalError(null)
    setReading(false)
    setDragging(false)
  }, [modalPresent])

  useEffect(() => () => {
    if (draft !== null) URL.revokeObjectURL(draft.url)
  }, [draft])

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true
      dialogRef.current?.focus({ preventScroll: true })
      return
    }
    if (!wasOpenRef.current) return
    wasOpenRef.current = false
    chooseRef.current?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (open && (reading || saving)) dialogRef.current?.focus({ preventScroll: true })
  }, [open, reading, saving])

  useLayoutEffect(() => {
    if (!modalPresent) return
    const dialog = dialogRef.current
    const mask = maskRef.current
    if (dialog === null) return
    const targets = mask === null ? [dialog] : [dialog, mask]
    gsap.killTweensOf(targets)
    if (reducedMotion) {
      gsap.set(dialog, { clearProps: 'opacity' })
      if (mask !== null) gsap.set(mask, { clearProps: 'opacity' })
      return () => { gsap.killTweensOf(targets) }
    }
    const timeline = gsap.timeline()
    if (open) {
      if (mask !== null) {
        timeline.fromTo(mask, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: 'power2.out' }, 0)
      }
      timeline.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' }, 0)
    } else {
      if (mask !== null) {
        timeline.to(mask, { opacity: 0, duration: 0.12, ease: 'power1.in' }, 0)
      }
      timeline.to(dialog, { opacity: 0, duration: 0.14, ease: 'power2.in' }, 0)
    }
    return () => {
      timeline.kill()
      gsap.set(dialog, { clearProps: 'opacity' })
      if (mask !== null) gsap.set(mask, { clearProps: 'opacity' })
    }
  }, [open, modalPresent, reducedMotion])

  const openModal = () => {
    if (chooseDisabled) return
    readRequestRef.current += 1
    modalSessionRef.current += 1
    setDraft(null)
    setDraftReady(false)
    setDraftError(null)
    setModalError(null)
    setReading(false)
    setDragging(false)
    setConfirmRemove(false)
    if (fileInputRef.current !== null) fileInputRef.current.value = ''
    setOpen(true)
  }

  const finishModal = () => {
    readRequestRef.current += 1
    modalSessionRef.current += 1
    setOpen(false)
  }

  const closeModal = () => {
    if (saving) background.cancelPending()
    finishModal()
  }

  const selectFile = async (file: File | undefined) => {
    if (file === undefined) return
    const request = ++readRequestRef.current
    setDraft(null)
    setDraftReady(false)
    setDraftError(null)
    setModalError(null)
    setReading(true)
    const inspection = await inspectBackgroundFile(file)
    if (request !== readRequestRef.current) return
    setReading(false)
    if (!inspection.ok) {
      setModalError(inspection.error)
      return
    }
    setDraft({ file, format: inspection.format, url: URL.createObjectURL(file) })
  }

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    void selectFile(file)
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (saving || reading) return
    void selectFile(event.dataTransfer.files[0])
  }

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!saving && !reading) setDragging(true)
  }

  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    const next = event.relatedTarget
    if (next instanceof Node && event.currentTarget.contains(next)) return
    setDragging(false)
  }

  const handleApply = async () => {
    if (draft === null || saving || reading || draftError !== null || (draftNeedsDecode && !draftReady)) return
    const session = modalSessionRef.current
    setModalError(null)
    const result = await background.apply(draft.file)
    if (session !== modalSessionRef.current) return
    if (!result.ok) {
      setModalError(result.error)
      return
    }
    finishModal()
  }

  const handleRemove = async () => {
    if (saving) return
    const result = await background.clear()
    if (result.ok) {
      setConfirmRemove(false)
      chooseRef.current?.focus({ preventScroll: true })
    }
  }

  useEffect(() => {
    if (!open) return
    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        closeModal()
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
      if (items.length === 0 || active === dialog || !dialog.contains(active)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
        return
      }
      if (event.shiftKey && active === first) {
        event.preventDefault()
        last.focus()
        return
      }
      if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleDocumentKeyDown, true)
    return () => { document.removeEventListener('keydown', handleDocumentKeyDown, true) }
  }, [open, saving])

  const chosenFormat = draft?.format ?? null
  const statusMotion = chosenFormat?.motion ?? metadata?.motion ?? 'static'
  const showReducedMotionNote = reducedMotion && statusMotion === 'dynamic'
  const shownModalError = draftError ?? modalError
  const modalErrorText = shownModalError === null ? null : backgroundErrorMessage(t, shownModalError)
  const describedBy = modalErrorText === null ? descriptionId : `${descriptionId} ${modalErrorId}`
  const modalKind = chosenFormat?.kind ?? metadata?.kind ?? 'image'
  const modalMotion = chosenFormat?.motion ?? metadata?.motion ?? 'static'
  const modalSource = draft?.url ?? (currentPlayable ? currentSource : null)
  const modalPaused = modalMotion === 'dynamic' && reducedMotion
  const modalShown = draft !== null || currentPlayable
  const modalName = draft?.file.name ?? metadata?.name ?? ''
  const modalBadge = modalPaused
    ? t('background.paused')
    : modalMotion === 'dynamic' ? t('background.dynamic') : t('background.static')
  const applyDisabled = draft === null || saving || reading || draftError !== null
    || (draftNeedsDecode && !draftReady)

  return (
    <>
      <style>{STYLES}</style>
      <div className="damping-bg-row" aria-busy={snapshot.loading || saving || undefined}>
        <div className="damping-bg-layout">
          <div className="damping-bg-copy">
            <div className="damping-bg-title">{t('background.title')}</div>
            <div className="damping-bg-desc">{t('background.description')}</div>
            {snapshot.loading && metadata === null && (
              <div className="damping-bg-status" role="status">{t('background.loading')}</div>
            )}
            {rowError !== null && (
              <div className="damping-bg-error">
                <span role="alert">{backgroundErrorMessage(t, rowError)}</span>
                {snapshot.loadError !== null && (
                  <button
                    type="button"
                    className="damping-bg-link"
                    onClick={() => { void background.load() }}
                  >
                    {t('background.retry')}
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="damping-bg-control">
            <div className="damping-bg-thumb" data-empty={!currentPlayable || undefined}>
              {metadata !== null && currentPlayable && currentSource !== null && !paused ? (
                <MediaPreview
                  source={currentSource}
                  kind={metadata.kind}
                  motion={metadata.motion}
                  paused={false}
                  alt=""
                  className="damping-bg-thumb-media"
                  onError={() => { background.reportPlaybackError(metadata.revision) }}
                />
              ) : metadata !== null && paused ? (
                <PauseIcon className="damping-bg-thumb-icon" />
              ) : snapshot.loading && metadata === null ? (
                <span className="damping-spinner damping-bg-thumb-spinner" aria-hidden="true" />
              ) : (
                <ImageIcon className="damping-bg-thumb-icon" />
              )}
            </div>
            <div className="damping-bg-action-col">
              {metadata !== null && (
                <span className="damping-bg-tag">
                  {paused ? t('background.paused') : metadata.motion === 'dynamic' ? t('background.dynamic') : t('background.static')}
                </span>
              )}
              <div className="damping-bg-buttons">
                <button
                  ref={chooseRef}
                  type="button"
                  className="damping-bg-button damping-bg-button--primary"
                  disabled={chooseDisabled}
                  aria-haspopup="dialog"
                  onClick={openModal}
                >
                  {metadata === null ? t('background.choose') : t('background.change')}
                </button>
                {metadata !== null && !confirmRemove && (
                  <button
                    ref={removeRef}
                    type="button"
                    className="damping-bg-button damping-bg-button--quiet"
                    disabled={saving || snapshot.loading}
                    onClick={() => { setConfirmRemove(true) }}
                  >
                    {t('background.remove')}
                  </button>
                )}
                {metadata !== null && confirmRemove && (
                  <>
                    <button
                      ref={confirmCancelRef}
                      type="button"
                      className="damping-bg-button damping-bg-button--quiet"
                      disabled={saving}
                      onClick={() => { setConfirmRemove(false) }}
                    >
                      {t('background.cancel')}
                    </button>
                    <button
                      type="button"
                      className="damping-bg-button damping-bg-button--danger"
                      disabled={saving || snapshot.loading}
                      onClick={() => { void handleRemove() }}
                    >
                      {saving ? t('background.removing') : t('background.confirmRemove')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {modalPresent && (
        <Portal>
          <div
            className="damping-modal-root damping-bg-modal-root"
            role="presentation"
            data-state={open ? 'open' : 'closed'}
            aria-hidden={open ? undefined : true}
            inert={open ? undefined : true}
          >
            <div ref={maskRef} className="damping-modal-mask" aria-hidden="true" onClick={closeModal} />
            <div
              ref={dialogRef}
              className="damping-modal-dialog damping-bg-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={describedBy}
              aria-busy={saving || reading || undefined}
              tabIndex={-1}
            >
              <div className="damping-modal-content">
                <div className="damping-modal-header">
                  <h2 id={titleId} className="damping-modal-title">
                    <ImageIcon className="damping-bg-title-icon" />
                    <span>{t('background.modalTitle')}</span>
                  </h2>
                  <button
                    type="button"
                    className="damping-modal-close"
                    aria-label={t('background.close')}
                    title={t('background.close')}
                    onClick={closeModal}
                  >
                    <CloseIcon />
                  </button>
                </div>
                <div className="damping-modal-body damping-bg-body">
                  <p id={descriptionId} className="damping-bg-modal-copy">{t('background.modalDescription')}</p>
                  <div
                    className="damping-bg-drop"
                    data-dragging={dragging || undefined}
                    data-empty={!modalShown || undefined}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                  >
                    {modalSource !== null ? (
                      <>
                        {draft !== null && draftError !== null ? (
                          <div
                            className="damping-bg-preview-media damping-bg-paused"
                            role="img"
                            aria-label={t('background.previewUnavailable')}
                          >
                            <ImageIcon className="damping-bg-paused-icon" />
                            <span>{t('background.previewUnavailable')}</span>
                          </div>
                        ) : (
                          <MediaPreview
                            source={modalSource}
                            kind={modalKind}
                            motion={modalMotion}
                            paused={modalPaused}
                            alt={t('background.previewAlt')}
                            pausedText={t('background.paused')}
                            className="damping-bg-preview-media"
                            onReady={draft !== null && draftNeedsDecode
                              ? () => { setDraftReady(true); setDraftError(null) }
                              : undefined}
                            onError={draft !== null && draftNeedsDecode
                              ? () => { setDraftReady(false); setDraftError('media') }
                              : undefined}
                          />
                        )}
                        <div className="damping-bg-preview-meta">
                          <span className="damping-bg-preview-name" title={modalName}>{modalName}</span>
                          <span className="damping-bg-tag">{modalBadge}</span>
                        </div>
                      </>
                    ) : (
                      <div className="damping-bg-drop-empty">
                        <UploadIcon className="damping-bg-drop-icon" />
                        <div className="damping-bg-drop-title">{t('background.dropTitle')}</div>
                        <div className="damping-bg-drop-hint">{t('background.dropHint')}</div>
                      </div>
                    )}
                  </div>
                  <div className="damping-bg-picker-actions">
                    <button
                      type="button"
                      className="damping-bg-button damping-bg-button--primary"
                      disabled={saving || reading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadIcon className="damping-bg-button-icon" />
                      {modalShown ? t('background.replaceFile') : t('background.browse')}
                    </button>
                    <span className="damping-bg-limit">{t('background.limit', { size: BACKGROUND_MAX_MB })}</span>
                    {reading && <span className="damping-bg-reading" role="status">{t('background.preparing')}</span>}
                  </div>
                  <p className="damping-bg-formats">
                    {t('background.formatsStatic')}
                    <br />
                    {t('background.formatsDynamic')}
                  </p>
                  <input
                    ref={fileInputRef}
                    className="damping-bg-file-input"
                    type="file"
                    accept={BACKGROUND_ACCEPT}
                    hidden
                    onChange={onFileChange}
                  />
                  {showReducedMotionNote && (
                    <p className="damping-bg-note" role="status">{t('background.reducedMotion')}</p>
                  )}
                  {modalErrorText !== null && (
                    <p id={modalErrorId} className="damping-bg-modal-error" role="alert">{modalErrorText}</p>
                  )}
                </div>
              </div>
              <div className="damping-modal-footer">
                <button
                  type="button"
                  className="damping-modal-button damping-modal-button--outline damping-modal-action"
                  onClick={closeModal}
                >
                  {t('background.cancel')}
                </button>
                <button
                  type="button"
                  className="damping-modal-button damping-modal-button--primary damping-bg-apply"
                  disabled={applyDisabled}
                  onClick={() => { void handleApply() }}
                >
                  {saving ? (
                    <>
                      <span className="damping-spinner damping-spinner--small" aria-hidden="true" />
                      {t('background.applying')}
                    </>
                  ) : t('background.apply')}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  )
}
