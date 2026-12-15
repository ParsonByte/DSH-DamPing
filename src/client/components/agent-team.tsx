import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import gsap from 'gsap'
import { ChevronLeftIcon, ChevronRightIcon, TeamIcon, WarningIcon } from './icons'
import { useReducedMotion } from '../hooks/use-reduced-motion'
import type { SelectResult, Translate } from '../core/types'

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

export interface AgentTeamSummaryProps extends TeamHooks {
  locked: boolean
  t: Translate
  buttonRef?: RefObject<HTMLButtonElement | null>
  onOpen: () => void
}

export interface AgentTeamComposerStatusProps extends TeamHooks {
  t: Translate
}

export interface AgentTeamPaneProps extends TeamHooks {
  locked: boolean
  t: Translate
  selectTeamMode?: (enabled: boolean) => Promise<SelectResult | undefined>
  onBack: () => void
}

export function readAgentTeamView(value: unknown): AgentTeamView | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const candidate = value as { enabled?: unknown; failure?: unknown }
  if (typeof candidate.enabled !== 'boolean') return undefined
  return typeof candidate.failure === 'string'
    ? { enabled: candidate.enabled, failure: candidate.failure }
    : { enabled: candidate.enabled }
}

export function modelSelectionUsed(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false
  return (value as { lastUsed?: unknown }).lastUsed !== null
}

function useIsSubagent(hooks: Pick<TeamHooks, 'sessionId' | 'useSession' | 'useSessions'>): boolean {
  const { sessionId, useSession, useSessions } = hooks
  const addressedChild = useSession(snapshot => snapshot.subagent !== null)
  const listedChild = useSessions(state => state.byId[sessionId]?.origin === 'subagent')
  return addressedChild || listedChild
}

export function AgentTeamSummary({
  locked, t, buttonRef, onOpen, ...hooks
}: AgentTeamSummaryProps) {
  const isSubagent = useIsSubagent(hooks)
  const mode = readAgentTeamView(hooks.useProjection('agentTeam'))
  if (isSubagent || mode === undefined) return null
  return (
    <div className="damping-team-section">
      <button
        ref={buttonRef}
        type="button"
        className="damping-team-row"
        disabled={locked}
        onClick={onOpen}
      >
        <span className="damping-team-row-icon" aria-hidden="true">
          <TeamIcon className="damping-icon" />
        </span>
        <span className="damping-team-row-label">{t('team.title')}</span>
        <span className="damping-team-row-state" data-state={mode.enabled ? 'on' : 'off'}>
          {t(mode.enabled ? 'team.state.on' : 'team.state.off')}
        </span>
        <ChevronRightIcon className="damping-team-row-chevron" />
      </button>
    </div>
  )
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

export function AgentTeamPane({
  locked, t, selectTeamMode, onBack, ...hooks
}: AgentTeamPaneProps) {
  const isSubagent = useIsSubagent(hooks)
  const teamValue = hooks.useProjection('agentTeam')
  const modelSelectionValue = hooks.useProjection('modelSelection')
  const mode = readAgentTeamView(teamValue)
  const [pending, setPending] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const paneRef = useRef<HTMLDivElement | null>(null)
  const backRef = useRef<HTMLButtonElement | null>(null)
  const switchRef = useRef<HTMLButtonElement | null>(null)
  const cancelRef = useRef<HTMLButtonElement | null>(null)
  const confirmRef = useRef<HTMLDivElement | null>(null)
  const mountedRef = useRef(true)
  const descriptionId = useId()
  const reducedMotion = useReducedMotion()
  const modelSelectionReady = modelSelectionValue !== undefined
  const disabled = locked || pending || !modelSelectionReady
  const hasTeamMode = mode !== undefined

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    if (confirming) {
      const cancel = cancelRef.current
      if (cancel !== null && !cancel.disabled) cancel.focus({ preventScroll: true })
      else backRef.current?.focus({ preventScroll: true })
      return
    }
    const pane = paneRef.current
    const active = document.activeElement
    if (pane !== null && active instanceof Node && pane.contains(active)) return
    const toggle = switchRef.current
    if (toggle !== null && !toggle.disabled) toggle.focus({ preventScroll: true })
    else backRef.current?.focus({ preventScroll: true })
  }, [confirming, disabled, hasTeamMode])

  useLayoutEffect(() => {
    const node = confirmRef.current
    if (!confirming || node === null) return
    if (reducedMotion) {
      gsap.set(node, { clearProps: 'opacity,transform' })
      return
    }
    const tween = gsap.fromTo(
      node,
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: 0.18, ease: 'power3.out', overwrite: true },
    )
    return () => {
      tween.kill()
      gsap.set(node, { clearProps: 'opacity,transform' })
    }
  }, [confirming, reducedMotion])

  const apply = (enabled: boolean) => {
    if (pending) return
    setError(null)
    if (selectTeamMode === undefined) {
      setError(t('team.failed', { message: t('team.unavailable') }))
      return
    }
    setPending(true)
    void Promise.resolve(selectTeamMode(enabled)).then((result) => {
      if (!mountedRef.current) return
      if (result === undefined) {
        setError(t('team.failed', { message: t('team.unavailable') }))
        return
      }
      if (!result.ok) {
        setError(t('team.failed', { message: result.error.message }))
        return
      }
      setConfirming(false)
    }).catch((cause: unknown) => {
      if (!mountedRef.current) return
      setError(t('team.failed', { message: cause instanceof Error ? cause.message : String(cause) }))
    }).finally(() => {
      if (mountedRef.current) setPending(false)
    })
  }

  const errorNode = error === null ? null : <p className="damping-team-error" role="alert">{error}</p>

  return (
    <div ref={paneRef} className="damping-pane damping-pane--team">
      <div className="damping-pane-head">
        <button
          ref={backRef}
          type="button"
          className="damping-icon-button"
          aria-label={t('team.back')}
          title={t('team.back')}
          onClick={onBack}
        >
          <ChevronLeftIcon className="damping-icon damping-icon--small" />
        </button>
        <span className="damping-pane-title">{t('team.title')}</span>
        <span className="damping-head-space" aria-hidden="true" />
      </div>

      {isSubagent || mode === undefined ? (
        <div className="damping-team-empty" role="status">
          <TeamIcon className="damping-team-empty-icon" />
          <span>{t('team.unavailable')}</span>
        </div>
      ) : confirming ? (
        <div ref={confirmRef} className="damping-team-confirm">
          <div className="damping-team-confirm-head">
            <span className="damping-team-confirm-icon" aria-hidden="true">
              <WarningIcon className="damping-icon" />
            </span>
            <h3 className="damping-team-confirm-title">{t('team.disableTitle')}</h3>
          </div>
          <p className="damping-team-description">{t('team.disableDescription')}</p>
          <p className="damping-team-description">{t('team.disableWarning')}</p>
          {errorNode}
          <div className="damping-team-actions">
            <button
              ref={cancelRef}
              type="button"
              className="damping-button"
              disabled={pending}
              onClick={() => { setConfirming(false); setError(null) }}
            >
              {t('team.cancel')}
            </button>
            <button
              type="button"
              className="damping-button damping-button--danger"
              disabled={pending}
              onClick={() => { apply(false) }}
            >
              {t('team.confirmDisable')}
            </button>
          </div>
        </div>
      ) : (
        <div className="damping-team-setting">
          <div className="damping-team-switch-row">
            <span className="damping-team-label">{t('team.label')}</span>
            <button
              ref={switchRef}
              type="button"
              role="switch"
              aria-checked={mode.enabled}
              aria-label={t('team.label')}
              aria-describedby={descriptionId}
              className="damping-switch"
              disabled={disabled}
              onClick={() => {
                if (disabled) return
                setError(null)
                if (mode.enabled && modelSelectionUsed(modelSelectionValue)) {
                  setConfirming(true)
                  return
                }
                apply(!mode.enabled)
              }}
            >
              <span className="damping-switch-thumb" aria-hidden="true" />
            </button>
          </div>
          <p id={descriptionId} className="damping-team-description">{t('team.description')}</p>
          {errorNode}
        </div>
      )}
    </div>
  )
}
