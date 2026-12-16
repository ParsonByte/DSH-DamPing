import { useCallback, useState, type ReactElement } from 'react'
import { registerRetentionCleanup, trimRetentionMap } from '../client/context-retention'
import type { ViewKit } from '../client/context-viewkit'
import { useEscapeClose } from './escape-close'

const dismissed = new Map<string, true>()

const DISMISSED_SCOPE = 'upgradeDismissed'

registerRetentionCleanup(() => { dismissed.clear() })

export interface UpgradeGateProps {
  sessionId?: string
  current: string
  minimum: string
}

export function makeUpgradeGate(kit: ViewKit): (props: UpgradeGateProps) => ReactElement | null {
  const { t } = kit
  return function UpgradeGate(props: UpgradeGateProps): ReactElement | null {
    const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''
    const [closedFor, setClosedFor] = useState<string | null>(null)
    const closed = closedFor === sessionId || dismissed.has(sessionId)
    const close = useCallback(() => {
      dismissed.set(sessionId, true)
      trimRetentionMap(dismissed, DISMISSED_SCOPE)
      setClosedFor(sessionId)
    }, [sessionId])

    useEscapeClose(!closed, close)

    if (closed) return null

    return (
      <div className="damping-context-modal-backdrop" onClick={close}>
        <div className="damping-context-modal-card damping-context-gate-card" onClick={(ev) => { ev.stopPropagation() }}>
          <div className="damping-context-modal-head">
            <span className="damping-context-modal-title">{t('gate.title')}</span>
            <button className="damping-context-modal-close damping-context-u-hover-text-primary damping-context-u-hover-bg-hover" aria-label={t('cmd.close')} onClick={close}>×</button>
          </div>
          <div className="damping-context-gate-body">{t('gate.body', { minimum: props.minimum })}</div>
          <div className="damping-context-gate-versions">
            <span className="damping-context-gate-version">
              <span className="damping-context-gate-version-label">{t('gate.current')}</span>
              <span className="damping-context-gate-version-value">v{props.current}</span>
            </span>
            <span className="damping-context-gate-version">
              <span className="damping-context-gate-version-label">{t('gate.minimum')}</span>
              <span className="damping-context-gate-version-value">
                v{props.minimum}
                <span className="damping-context-gate-or-newer">{t('gate.orNewer')}</span>
              </span>
            </span>
          </div>
          <div className="damping-context-gate-actions">
            <button type="button" className="damping-context-gate-ok damping-context-u-hover-brightness-110" onClick={close}>{t('gate.ok')}</button>
          </div>
        </div>
      </div>
    )
  }
}
