import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import {
  PromptOptimizeError,
  promptOptimizeErrorKey,
  promptOptimizeImagesOf,
  requestPromptOptimization,
} from '../client/prompt-optimize'
import { useReducedMotion } from '../hook/use-reduced-motion'
import type { Translate } from '../i18n/messages'
import { SparklesIcon, UndoIcon } from './icons'

interface InputView {
  readonly draft: string
  readonly phase: string
  readonly attachmentIds?: readonly string[]
}

export interface PromptOptimizeButtonProps {
  readonly sessionId?: string
  readonly locked?: boolean
  readonly useInput?: <T>(selector: (state: InputView) => T) => T
  readonly inputActions?: { setDraft(text: string): void }
  readonly serializePromptImages?: (ids: readonly string[]) => Promise<readonly unknown[]>
  readonly t?: Translate
}

type OptimizeStatus = 'idle' | 'optimizing' | 'preview'

const fallbackUseInput = <T,>(selector: (state: InputView) => T): T =>
  selector({ draft: '', phase: 'plain', attachmentIds: [] })

const fallbackTranslate: Translate = key => key
const NO_ATTACHMENTS: readonly string[] = []
const attachmentKeyOf = (ids: readonly string[]): string => ids.join('\u0000')

function OptimizingRing(): ReactElement {
  return (
    <svg className="damping-prompt-progress" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeOpacity="0.26" strokeWidth="2.2" />
      <circle
        cx="12"
        cy="12"
        r="8.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray="46 100"
        transform="rotate(-90 12 12)"
      />
    </svg>
  )
}

export function PromptOptimizeButton(props: PromptOptimizeButtonProps): ReactElement {
  const useInput = props.useInput ?? fallbackUseInput
  const draft = useInput(state => state.draft)
  const phase = useInput(state => state.phase)
  const attachmentIds = useInput(state => state.attachmentIds ?? NO_ATTACHMENTS)
  const attachmentKey = attachmentKeyOf(attachmentIds)
  const t = props.t ?? fallbackTranslate
  const reducedMotion = useReducedMotion()
  const [status, setStatus] = useState<OptimizeStatus>('idle')
  const [errorKey, setErrorKey] = useState<string | null>(null)

  const statusRef = useRef(status)
  statusRef.current = status
  const draftRef = useRef(draft)
  draftRef.current = draft
  const actionsRef = useRef(props.inputActions)
  actionsRef.current = props.inputActions
  const attachmentKeyRef = useRef(attachmentKey)
  attachmentKeyRef.current = attachmentKey
  const originalRef = useRef<string | null>(null)
  const originalAttachmentKeyRef = useRef('')
  const lastTypedRef = useRef('')
  const requestRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const mountedRef = useRef(true)

  const stopTimer = useCallback((): void => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const cancelWork = useCallback((): void => {
    requestRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
    stopTimer()
  }, [stopTimer])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      cancelWork()
    }
  }, [cancelWork])

  useEffect(() => {
    setErrorKey(null)
  }, [draft, phase])

  useEffect(() => {
    if (status === 'idle') return
    if (status === 'optimizing' && originalRef.current !== null
      && draft !== originalRef.current && draft !== lastTypedRef.current) {
      cancelWork()
      originalRef.current = null
      lastTypedRef.current = ''
      setStatus('idle')
      return
    }
    if (phase === 'plain' && draft !== '') return
    cancelWork()
    originalRef.current = null
    lastTypedRef.current = ''
    setStatus('idle')
    setErrorKey(null)
  }, [cancelWork, draft, phase, status])

  useEffect(() => {
    if (status === 'idle' || attachmentKey === originalAttachmentKeyRef.current) return
    const original = originalRef.current
    if (original !== null && (draftRef.current === original || draftRef.current === lastTypedRef.current)) {
      actionsRef.current?.setDraft(original)
    }
    cancelWork()
    originalRef.current = null
    lastTypedRef.current = ''
    setStatus('idle')
    setErrorKey(null)
  }, [attachmentKey, cancelWork, status])

  const beginTyping = useCallback((optimized: string, requestId: number): void => {
    const actions = actionsRef.current
    if (actions === undefined) {
      setStatus('idle')
      return
    }
    if (reducedMotion) {
      lastTypedRef.current = optimized
      draftRef.current = optimized
      actions.setDraft(optimized)
      setStatus('preview')
      return
    }
    const characters = Array.from(optimized)
    const duration = Math.min(1800, Math.max(650, characters.length * 14))
    const startedAt = Date.now()
    lastTypedRef.current = originalRef.current ?? ''
    let finished = false
    const tick = (): void => {
      if (!mountedRef.current || requestId !== requestRef.current || draftRef.current !== lastTypedRef.current) {
        if (requestId === requestRef.current) {
          finished = true
          stopTimer()
          setStatus('preview')
        }
        return
      }
      const ratio = Math.min(1, (Date.now() - startedAt) / duration)
      const count = Math.min(characters.length, Math.max(1, Math.ceil(characters.length * ratio)))
      const next = characters.slice(0, count).join('')
      lastTypedRef.current = next
      draftRef.current = next
      actions.setDraft(next)
      if (count >= characters.length) {
        finished = true
        stopTimer()
        setStatus('preview')
      }
    }
    tick()
    if (!finished && timerRef.current === null) timerRef.current = setInterval(tick, 24)
  }, [reducedMotion, stopTimer])

  const handleOptimize = async (): Promise<void> => {
    const actions = actionsRef.current
    if (statusRef.current !== 'idle' || props.locked === true || props.sessionId === undefined
      || phase !== 'plain' || draft.trim() === '' || actions === undefined) return
    const original = draft
    const sessionId = props.sessionId
    const originalIds = [...attachmentIds]
    const originalAttachmentKey = attachmentKeyOf(originalIds)
    const serializeImages = props.serializePromptImages
    cancelWork()
    const requestId = requestRef.current
    const controller = new AbortController()
    abortRef.current = controller
    originalRef.current = original
    originalAttachmentKeyRef.current = originalAttachmentKey
    lastTypedRef.current = original
    setErrorKey(null)
    setStatus('optimizing')
    try {
      let images: ReturnType<typeof promptOptimizeImagesOf> = []
      if (originalIds.length > 0) {
        if (serializeImages === undefined) {
          throw new PromptOptimizeError('dsh-damping/prompt-images-unavailable', 'image serialization is unavailable')
        }
        const serialized = await serializeImages(originalIds)
        if (!mountedRef.current || requestId !== requestRef.current || controller.signal.aborted) return
        images = promptOptimizeImagesOf(serialized)
      }
      if (draftRef.current !== original || attachmentKeyRef.current !== originalAttachmentKey) {
        originalRef.current = null
        setStatus('idle')
        return
      }
      const optimized = await requestPromptOptimization(sessionId, original, images, controller.signal)
      if (!mountedRef.current || requestId !== requestRef.current || controller.signal.aborted) return
      abortRef.current = null
      if (draftRef.current !== original || attachmentKeyRef.current !== originalAttachmentKey) {
        originalRef.current = null
        setStatus('idle')
        return
      }
      const cleaned = optimized.trim()
      if (cleaned === '') {
        originalRef.current = null
        setStatus('idle')
        setErrorKey('prompt.error')
        return
      }
      beginTyping(cleaned, requestId)
    } catch (error) {
      if (controller.signal.aborted || requestId !== requestRef.current) return
      abortRef.current = null
      originalRef.current = null
      setStatus('idle')
      setErrorKey(promptOptimizeErrorKey(error))
    }
  }

  const handleRevert = (): void => {
    const original = originalRef.current
    cancelWork()
    if (original !== null) {
      lastTypedRef.current = original
      draftRef.current = original
      actionsRef.current?.setDraft(original)
    }
    originalRef.current = null
    setStatus('idle')
    setErrorKey(null)
  }

  const busy = status === 'optimizing'
  const preview = status === 'preview'
  const disabled = props.locked === true || props.sessionId === undefined || props.inputActions === undefined
    || status !== 'idle' || phase !== 'plain' || draft.trim() === ''
  const label = busy ? t('prompt.optimizing') : preview ? t('prompt.ready') : t('prompt.optimize')

  return (
    <div className="damping-prompt-optimize" data-status={status}>
      {preview ? (
        <button
          type="button"
          className="damping-prompt-optimize-button damping-prompt-optimize-revert"
          aria-label={t('prompt.revert')}
          title={t('prompt.revert')}
          onMouseDown={event => { event.preventDefault() }}
          onClick={handleRevert}
        >
          <UndoIcon />
        </button>
      ) : (
        <button
          type="button"
          className="damping-prompt-optimize-button"
          aria-label={label}
          title={label}
          aria-busy={busy}
          disabled={disabled}
          onMouseDown={event => { event.preventDefault() }}
          onClick={() => { void handleOptimize() }}
        >
          {busy ? <OptimizingRing /> : <SparklesIcon />}
        </button>
      )}
      {errorKey !== null ? <span className="damping-prompt-optimize-error" role="alert">{t(errorKey)}</span> : null}
      <span className="damping-prompt-optimize-sr-only" role="status" aria-live="polite">
        {busy ? t('prompt.optimizing') : preview ? t('prompt.ready') : ''}
      </span>
    </div>
  )
}
