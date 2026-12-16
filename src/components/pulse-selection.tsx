import type { ReactElement } from 'react'
import type { CommsAgent } from '../client/context-comms-model'
import type { ViewKit } from '../client/context-viewkit'
import { AgentAvatar } from './comms-agent'

export function PulseSelectionPill(props: { agent: CommsAgent; onClear: () => void; t: ViewKit['t'] }): ReactElement {
  const { agent, t } = props
  return (
    <button
      type="button"
      className="damping-context-pulse-selection"
      aria-label={t('fleet.pulse.clearSelection', { name: agent.name })}
      title={t('fleet.pulse.clearSelection', { name: agent.name })}
      onClick={props.onClear}
    >
      <AgentAvatar agent={agent} size="sm" t={t} />
      <span className="damping-context-pulse-selection-label" title={agent.name}>
        <span className="damping-context-pulse-selection-prefix">{t('fleet.pulse.selectedPrefix')}</span>
        <span className="damping-context-pulse-selection-name">{agent.name}</span>
      </span>
      <b aria-hidden="true">×</b>
    </button>
  )
}
