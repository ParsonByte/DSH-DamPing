import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import {
  PromptOptimizeError,
  promptOptimizeErrorKey,
  promptOptimizeImagesOf,
  requestPromptOptimization,
} from '../client/prompt-optimize'
import type { PromptOptimizeCommandService } from '../client/prompt-optimize-shortcuts'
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
  readonly promptOptimizeCommand?: PromptOptimizeCommandService
  readonly t?: Translate
}

type OptimizeStatus = 'idle' | 'optimizing' | 'preview'

const fallbackUseInput = <T,>(selector: (state: InputView) => T): T =>
  selector({ draft: '', phase: 'plain', attachmentIds: [] })

const fallbackTranslate: Translate = key => key
const NO_ATTACHMENTS: readonly string[] = []
const attachmentKeyOf = (ids: readonly string[]): string => ids.join('\u0000')

function OptimizingRing({ paused }: { paused: boolean }): ReactElement {
  return (
    <span className="damping-prompt-progress" data-paused={paused ? 'true' : 'false'} aria-hidden="true">
      <svg className="damping-prompt-progress-ring" viewBox="0 0 24 24" fill="none">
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
      <svg className="damping-prompt-progress-glyph" viewBox="0 0 12 12" fill="none">
        {paused ? (
          <path d="M4.1 2.5 9.4 6 4.1 9.5Z" fill="currentColor" />
        ) : (
          <>
            <rect x="3.1" y="2.4" width="2" height="7.2" rx="1" fill="currentColor" />
            <rect x="6.9" y="2.4" width="2" height="7.2" rx="1" fill="currentColor" />
          </>
        )}
      </svg>
    </span>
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
  const [paused, setPaused] = useState(false)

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
  const optimizedRef = useRef<string | null>(null)
  interface TypingState {
    readonly requestId: number
    readonly chars: string[]
    duration: number
    startedAt: number
    startRevealed: number
    revealed: number
  }
  const typingRef = useRef<TypingState | null>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const shortcutRef = useRef<() => void>(() => {})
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
    typingRef.current = null
    optimizedRef.current = null
    pausedRef.current = false
  }, [stopTimer])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      cancelWork()
    }
  }, [cancelWork])

  useEffect(() => props.promptOptimizeCommand?.subscribe(() => { shortcutRef.current() }),
    [props.promptOptimizeCommand])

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
      setPaused(false)
      setStatus('idle')
      return
    }
    if (phase === 'plain' && draft !== '') return
    cancelWork()
    originalRef.current = null
    lastTypedRef.current = ''
    setPaused(false)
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
    setPaused(false)
    setStatus('idle')
    setErrorKey(null)
  }, [attachmentKey, cancelWork, status])

  const tickTyping = useCallback((requestId: number): void => {
    const typing = typingRef.current
    if (!mountedRef.current || typing === null || typing.requestId !== requestId
      || requestId !== requestRef.current || pausedRef.current) return
    const actions = actionsRef.current
    if (actions === undefined) return
    if (draftRef.current !== lastTypedRef.current) {
      stopTimer()
      typingRef.current = null
      optimizedRef.current = null
      pausedRef.current = false
      setPaused(false)
      setStatus('preview')
      return
    }
    const span = typing.chars.length - typing.startRevealed
    const ratio = span <= 0 ? 1 : Math.min(1, (Date.now() - typing.startedAt) / typing.duration)
    const count = Math.min(typing.chars.length, Math.max(typing.revealed + 1, typing.startRevealed + Math.ceil(span * ratio)))
    const next = typing.chars.slice(0, count).join('')
    typing.revealed = count
    lastTypedRef.current = next
    draftRef.current = next
    actions.setDraft(next)
    if (count >= typing.chars.length) {
      stopTimer()
      typingRef.current = null
      optimizedRef.current = null
      pausedRef.current = false
      setPaused(false)
      setStatus('preview')
    }
  }, [stopTimer])

  const startTypingTimer = useCallback((requestId: number): void => {
    stopTimer()
    timerRef.current = setInterval(() => { tickTyping(requestId) }, 24)
  }, [stopTimer, tickTyping])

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
      typingRef.current = null
      optimizedRef.current = null
      pausedRef.current = false
      setPaused(false)
      setStatus('preview')
      return
    }
    const characters = Array.from(optimized)
    typingRef.current = {
      requestId,
      chars: characters,
      duration: Math.min(1800, Math.max(650, characters.length * 14)),
      startedAt: Date.now(),
      startRevealed: 0,
      revealed: 0,
    }
    lastTypedRef.current = originalRef.current ?? ''
    tickTyping(requestId)
    if (typingRef.current !== null && typingRef.current.requestId === requestId) startTypingTimer(requestId)
  }, [reducedMotion, startTypingTimer, tickTyping])

  const togglePause = useCallback((): void => {
    if (statusRef.current !== 'optimizing') return
    const next = !pausedRef.current
    pausedRef.current = next
    setPaused(next)
    if (next) {
      stopTimer()
      const typing = typingRef.current
      if (typing !== null) {
        typing.duration = Math.max(120, typing.startedAt + typing.duration - Date.now())
      }
      return
    }
    const typing = typingRef.current
    if (typing !== null) {
      typing.startedAt = Date.now()
      typing.startRevealed = typing.revealed
      tickTyping(typing.requestId)
      if (typingRef.current !== null && typingRef.current.requestId === typing.requestId) {
        startTypingTimer(typing.requestId)
      }
    } else if (optimizedRef.current !== null) {
      beginTyping(optimizedRef.current, requestRef.current)
    }
  }, [beginTyping, startTypingTimer, stopTimer, tickTyping])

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
    setPaused(false)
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
        pausedRef.current = false
        setPaused(false)
        setStatus('idle')
        return
      }
      const optimized = await requestPromptOptimization(sessionId, original, images, controller.signal)
      if (!mountedRef.current || requestId !== requestRef.current || controller.signal.aborted) return
      abortRef.current = null
      if (draftRef.current !== original || attachmentKeyRef.current !== originalAttachmentKey) {
        originalRef.current = null
        pausedRef.current = false
        setPaused(false)
        setStatus('idle')
        return
      }
      const cleaned = optimized.trim()
      if (cleaned === '') {
        originalRef.current = null
        pausedRef.current = false
        setPaused(false)
        setStatus('idle')
        setErrorKey('prompt.error')
        return
      }
      optimizedRef.current = cleaned
      if (!pausedRef.current) beginTyping(cleaned, requestId)
    } catch (error) {
      if (controller.signal.aborted || requestId !== requestRef.current) return
      abortRef.current = null
      originalRef.current = null
      typingRef.current = null
      optimizedRef.current = null
      pausedRef.current = false
      setPaused(false)
      setStatus('idle')
      setErrorKey(promptOptimizeErrorKey(error))
    }
  }

  const handleRevert = (): void => {
    const original = originalRef.current
    cancelWork()
    setPaused(false)
    if (original !== null) {
      lastTypedRef.current = original
      draftRef.current = original
      actionsRef.current?.setDraft(original)
    }
    originalRef.current = null
    setStatus('idle')
    setErrorKey(null)
  }

  shortcutRef.current = () => {
    if (props.locked === true) return
    if (statusRef.current === 'idle') void handleOptimize()
    else if (statusRef.current === 'optimizing') togglePause()
  }

  const busy = status === 'optimizing'
  const preview = status === 'preview'
  const disabled = props.locked === true || props.sessionId === undefined || props.inputActions === undefined
    || (!busy && (phase !== 'plain' || draft.trim() === ''))
  const label = busy
    ? (paused ? t('prompt.resume') : t('prompt.pause'))
    : preview ? t('prompt.ready') : t('prompt.optimize')

  return (
    <div className="damping-prompt-optimize" data-status={status} data-paused={paused ? 'true' : 'false'}>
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
          aria-busy={busy && !paused}
          disabled={disabled}
          onMouseDown={event => { event.preventDefault() }}
          onClick={() => { if (busy) togglePause(); else void handleOptimize() }}
        >
          {busy ? <OptimizingRing paused={paused} /> : <SparklesIcon />}
        </button>
      )}
      {errorKey !== null ? <span className="damping-prompt-optimize-error" role="alert">{t(errorKey)}</span> : null}
      <span className="damping-prompt-optimize-sr-only" role="status" aria-live="polite">
        {busy ? (paused ? t('prompt.paused') : t('prompt.optimizing')) : preview ? t('prompt.ready') : ''}
      </span>
    </div>
  )
}
