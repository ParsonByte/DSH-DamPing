import {
  useEffect, useId, useLayoutEffect, useRef, useState,
  type KeyboardEvent, type RefObject,
} from 'react'
import gsap from 'gsap'
import { CheckIcon, CloseIcon, TeamIcon, WarningIcon } from './icons'
import { useReducedMotion } from '../hooks/use-reduced-motion'
import type { Translate } from '../core/types'

export interface AgentTeamView {
  enabled: boolean
  failure?: string
}

export interface TeamHooks {
  sessionId: string
  useProjection: (name: string) => unknown
  useSession: <T>(selector: (snapshot: { subagent: unknown }) => T) => T
  useSessions: <T>(selector: (state: { byId: Record<string, { origin?: string } | undefined> }) => T) => T
}

export interface AgentTeamComposerStatusProps extends TeamHooks {
  t: Translate
}

export interface AgentTeamToggleProps {
  enabled: boolean
  locked: boolean
  pending: boolean
  t: Translate
  buttonRef?: RefObject<HTMLButtonElement | null>
  onEnable: () => void
  onDisable: () => void
}

export interface AgentTeamDisableDialogProps {
  t: Translate
  pending: boolean
  error: string | null
  onCancel: () => void
  onConfirm: () => void
  returnFocusRef?: RefObject<HTMLButtonElement | null>
  fallbackFocusRef?: RefObject<HTMLButtonElement | null>
}

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]'

export function readAgentTeamView(value: unknown): AgentTeamView | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const candidate = value as { enabled?: unknown; failure?: unknown }
  if (typeof candidate.enabled !== 'boolean') return undefined
  return typeof candidate.failure === 'string'
    ? { enabled: candidate.enabled, failure: candidate.failure }
    : { enabled: candidate.enabled }
}

function useIsSubagent(hooks: Pick<TeamHooks, 'sessionId' | 'useSession' | 'useSessions'>): boolean {
  const { sessionId, useSession, useSessions } = hooks
  const addressedChild = useSession(snapshot => snapshot.subagent !== null)
  const listedChild = useSessions(state => state.byId[sessionId]?.origin === 'subagent')
  return addressedChild || listedChild
}

export function AgentTeamComposerStatus({ t, ...hooks }: AgentTeamComposerStatusProps) {
  const isSubagent = useIsSubagent(hooks)
  const mode = readAgentTeamView(hooks.useProjection('agentTeam'))
  const visible = !isSubagent && mode?.enabled === true
  const statusRef = useRef<HTMLSpanElement | null>(null)
  const iconRef = useRef<SVGSVGElement | null>(null)
  const reducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    if (!visible) return
    const status = statusRef.current
    if (status === null) return
    const icon = iconRef.current
    if (reducedMotion) {
      gsap.set(status, { clearProps: 'opacity,transform' })
      if (icon !== null) gsap.set(icon, { clearProps: 'opacity,transform' })
      return
    }
    const entrance = gsap.fromTo(
      status,
      { opacity: 0, x: -5 },
      { opacity: 1, x: 0, duration: 0.22, ease: 'power2.out', overwrite: true },
    )
    const pulse = icon === null
      ? null
      : gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } })
        .fromTo(icon, { opacity: 0.68, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.3 })
    return () => {
      entrance.kill()
      pulse?.kill()
      gsap.set(status, { clearProps: 'opacity,transform' })
      if (icon !== null) gsap.set(icon, { clearProps: 'opacity,transform' })
    }
  }, [visible, reducedMotion])

  if (!visible) return null
  return (
    <span
      ref={statusRef}
      className="damping-composer-team"
      role="status"
      aria-label={t('team.statusAria')}
      title={t('team.statusAria')}
    >
      <TeamIcon ref={iconRef} className="damping-composer-team-icon" />
      <span className="damping-composer-team-label">{t('team.status')}</span>
    </span>
  )
}

export function AgentTeamToggle({
  enabled, locked, pending, t, buttonRef, onEnable, onDisable,
}: AgentTeamToggleProps) {
  const disabled = locked || pending
  return (
    <button
      ref={buttonRef}
      type="button"
      className="damping-icon-button damping-team-toggle"
      aria-label={t('team.title')}
      aria-pressed={enabled}
      aria-busy={pending || undefined}
      title={t(enabled ? 'team.disableAria' : 'team.enableAria')}
      disabled={disabled}
      onClick={enabled ? onDisable : onEnable}
    >
      {pending
        ? <span className="damping-team-toggle-spinner" aria-hidden="true" />
        : <TeamIcon className="damping-icon damping-team-toggle-icon" />}
    </button>
  )
}

export function AgentTeamDisableDialog({
  t, pending, error, onCancel, onConfirm, returnFocusRef, fallbackFocusRef,
}: AgentTeamDisableDialogProps) {
  const [acknowledged, setAcknowledged] = useState(false)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const maskRef = useRef<HTMLDivElement | null>(null)
  const checkboxRef = useRef<HTMLInputElement | null>(null)
  const titleId = useId()
  const descriptionId = useId()
  const errorId = useId()
  const reducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    if (pending) {
      dialogRef.current?.focus({ preventScroll: true })
      return
    }
    checkboxRef.current?.focus({ preventScroll: true })
  }, [pending])

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    const mask = maskRef.current
    if (reducedMotion) {
      gsap.set(dialog, { clearProps: 'opacity' })
      if (mask !== null) gsap.set(mask, { clearProps: 'opacity' })
      return
    }
    const timeline = gsap.timeline()
    if (mask !== null) {
      timeline.fromTo(mask, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: 'power2.out' }, 0)
    }
    timeline.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' }, 0)
    return () => {
      timeline.kill()
      gsap.set(dialog, { clearProps: 'opacity' })
      if (mask !== null) gsap.set(mask, { clearProps: 'opacity' })
    }
  }, [reducedMotion])

  useEffect(() => {
    return () => {
      queueMicrotask(() => {
        const usable = (element: HTMLElement | null | undefined): element is HTMLElement =>
          element !== null && element !== undefined && element.isConnected
          && element.closest('[inert], [hidden], [disabled]') === null
        const preferred = returnFocusRef?.current ?? null
        if (usable(preferred)) {
          preferred.focus({ preventScroll: true })
          return
        }
        const fallback = fallbackFocusRef?.current ?? null
        if (usable(fallback)) fallback.focus({ preventScroll: true })
      })
    }
  }, [returnFocusRef, fallbackFocusRef])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!pending) onCancel()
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

  const cancel = () => {
    if (!pending) onCancel()
  }

  return (
    <div className="damping-modal-root" role="presentation" onKeyDown={handleKeyDown}>
      <div ref={maskRef} className="damping-modal-mask" aria-hidden="true" onClick={cancel} />
      <div
        ref={dialogRef}
        className="damping-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={error === null ? descriptionId : `${descriptionId} ${errorId}`}
        aria-busy={pending || undefined}
        tabIndex={-1}
      >
        <div className="damping-modal-content">
          <div className="damping-modal-header">
            <h2 id={titleId} className="damping-modal-title">
              <WarningIcon className="damping-modal-warning-icon" />
              <span>{t('team.disableTitle')}</span>
            </h2>
            <button
              type="button"
              className="damping-modal-close"
              aria-label={t('team.close')}
              title={t('team.close')}
              disabled={pending}
              onClick={cancel}
            >
              <CloseIcon />
            </button>
          </div>
          <div className="damping-modal-body">
            <div id={descriptionId} className="damping-modal-copy">
              <p>{t('team.disableDescription')}</p>
              <p>{t('team.disableWarning')}</p>
            </div>
            <label className="damping-modal-check">
              <span className="damping-check-control">
                <input
                  ref={checkboxRef}
                  className="damping-check-input"
                  type="checkbox"
                  checked={acknowledged}
                  disabled={pending}
                  onChange={(event) => { setAcknowledged(event.target.checked) }}
                />
                <span className="damping-check-mark" aria-hidden="true">
                  <CheckIcon />
                </span>
              </span>
              <span>{t('team.acknowledge')}</span>
            </label>
            {error !== null && (
              <p id={errorId} className="damping-modal-error" role="alert">{error}</p>
            )}
          </div>
        </div>
        <div className="damping-modal-footer">
          <button
            type="button"
            className="damping-modal-button damping-modal-button--outline damping-modal-action"
            disabled={pending}
            onClick={cancel}
          >
            {t('team.cancel')}
          </button>
          <button
            type="button"
            className="damping-modal-button damping-modal-button--primary damping-modal-confirm"
            disabled={pending || !acknowledged}
            onClick={onConfirm}
          >
            {t('team.confirmDisable')}
          </button>
        </div>
      </div>
    </div>
  )
}
