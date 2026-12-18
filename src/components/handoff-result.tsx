import type { ReactElement } from 'react'
import { createPortal } from 'react-dom'
import { useElapsedSeconds } from '../hook/use-elapsed-seconds'
import type { HandoffSnapshot } from '../client/handoff-store'
import type { Translate } from '../i18n/messages'
import { DataDialog } from './data-dialog'

export interface HandoffResultProps {
  readonly sessionId?: string
  readonly useHandoff?: <T>(selector: (snapshot: HandoffSnapshot) => T) => T
  readonly handoffActions?: {
    readonly close: () => void
    readonly cancel?: () => void
    readonly openSession: (sessionId: string) => void
  }
  readonly focusComposer?: () => void
  readonly t?: Translate
}

const CLOSED: HandoffSnapshot = { status: 'closed', result: null }

const fallbackTranslate: Translate = key => key

function fallbackUseHandoff<T>(selector: (snapshot: HandoffSnapshot) => T): T {
  return selector(CLOSED)
}

export function makeHandoffResult(t: Translate): (props: HandoffResultProps) => ReactElement | null {
  return function HandoffResult(props: HandoffResultProps): ReactElement | null {
    const useHandoff = props.useHandoff ?? fallbackUseHandoff
    const snapshot = useHandoff(value => value)
    const translate = props.t ?? t ?? fallbackTranslate
    const elapsed = useElapsedSeconds(snapshot.status === 'pending')
    if (snapshot.status === 'closed') return null
    const dismiss = (): void => {
      if (snapshot.status === 'pending') {
        if (props.handoffActions?.cancel !== undefined) props.handoffActions.cancel()
        else props.handoffActions?.close()
      } else {
        props.handoffActions?.close()
      }
      props.focusComposer?.()
    }
    if (snapshot.status === 'pending') {
      return createPortal(
        <DataDialog
          open
          onClose={dismiss}
          t={translate}
          dialogClassName="damping-handoff-dialog"
          title={translate('handoff.generatingTitle')}
          subtitle={translate('handoff.generatingSubtitle')}
        >
          <div
            className="damping-handoff-result damping-handoff-pending"
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <div className="damping-handoff-pending-row">
              <span className="damping-handoff-spinner" aria-hidden="true" />
              <div className="damping-handoff-pending-copy">
                <span className="damping-handoff-pending-text">{translate('handoff.generatingBody')}</span>
                {elapsed > 0 ? <span className="damping-handoff-pending-text" aria-hidden="true">{translate('handoff.generatingElapsed', { seconds: elapsed })}</span> : null}
              </div>
            </div>
            <div className="damping-handoff-result-actions">
              <button type="button" className="damping-handoff-action" onClick={dismiss}>
                {translate('handoff.cancel')}
              </button>
            </div>
          </div>
        </DataDialog>,
        document.body,
      )
    }
    const result = snapshot.result
    if (result === null) return null
    return createPortal(
      <DataDialog
        open
        onClose={dismiss}
        t={translate}
        dialogClassName="damping-handoff-dialog"
        title={translate('handoff.resultTitle')}
        subtitle={translate('handoff.resultSubtitle')}
      >
        <div className="damping-handoff-result">
          <div className="damping-handoff-result-row">
            <span className="damping-handoff-result-label">{translate('handoff.notesSaved')}</span>
            <span className="damping-handoff-result-value">
              {translate('handoff.noteCount', { count: result.copiedNotes })}
            </span>
          </div>
          <div className="damping-handoff-result-row">
            <span className="damping-handoff-result-label">{translate('handoff.newSession')}</span>
            <span className="damping-handoff-result-value" title={result.sessionId}>
              {result.title}
            </span>
          </div>
          {result.alreadyExisted === true ? (
            <p className="damping-handoff-result-note">{translate('handoff.alreadyExisted')}</p>
          ) : null}
          {result.reusedNote === true ? (
            <p className="damping-handoff-result-note damping-handoff-result-reuse">{translate('handoff.reusedNote')}</p>
          ) : null}
          {result.coveredThroughSeq !== undefined ? (
            <p className="damping-handoff-result-note">
              {translate('handoff.coverage', { seq: result.coveredThroughSeq })}
            </p>
          ) : null}
          {result.transcriptTruncated === true ? (
            <p className="damping-handoff-result-note">{translate('handoff.transcriptTruncated')}</p>
          ) : null}
          <div className="damping-handoff-result-actions">
            <button type="button" className="damping-handoff-action" onClick={dismiss}>
              {translate('handoff.close')}
            </button>
            <button
              type="button"
              className="damping-handoff-action is-primary"
              onClick={() => { props.handoffActions?.openSession(result.sessionId) }}
            >
              {translate('handoff.open')}
            </button>
          </div>
        </div>
      </DataDialog>,
      document.body,
    )
  }
}
