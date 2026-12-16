import { useEffect, useRef, useState, type ReactElement } from 'react'
import { StateDot } from './ui-kit'
import { fmtDurationCompact, modelLabelOf, type AgentNode } from '../client/context-agent-tree'
import { type CommsRow } from '../client/context-fleet-detail'
import { CommsParties, commsTextOf } from './comms-row'
import { SkeletonRows } from './skeleton'
import { tasksOfOwnerId, teamMemberOf, type FleetTeam } from '../client/context-fleet-team'
import { fmtTime } from '../client/context-format'
import type { FleetDetail, FleetMemberInfo } from '../core/context-types'
import type { ViewKit } from '../client/context-viewkit'

export interface AgentInspectorProps {
  node: AgentNode
  pinned: boolean
  team: FleetTeam | null
  detail: { detail: FleetDetail | null } | undefined
  roster: readonly FleetMemberInfo[]
  comms: CommsRow[]
  labelOf: (id: string) => string
  onOpen: (id: string) => void
  onPin: (id: string | null) => void
  onFocusTask: (id: string | null) => void
  t: ViewKit['t']
  fmt: ViewKit['fmt']
  catLabel: ViewKit['catLabel']
}

export function AgentInspector(props: AgentInspectorProps): ReactElement {
  const { node, team, t, fmt, catLabel } = props
  const [promptOpen, setPromptOpen] = useState(false)
  const promptRef = useRef<HTMLDivElement | null>(null)
  const [promptClamped, setPromptClamped] = useState(false)
  const prompt = props.detail?.detail?.initialPrompt
  useEffect(() => {
    setPromptOpen(false)
    const el = promptRef.current
    setPromptClamped(el !== null && el.scrollHeight > el.clientHeight + 1)
  }, [prompt])
  const member = teamMemberOf(team, node.id)
  const owned = tasksOfOwnerId(team, node.id)
  const detail = props.detail?.detail ?? null
  const memberInfo = member !== null ? props.roster.find(r => r.name === member.name) : undefined

  const bits: string[] = []
  if (node.head !== null) {
    const head = node.head
    const window = head.window !== undefined ? ` / ${fmt(head.window)}` : ''
    const pct = head.pct !== null ? ` · ${head.pct}%` : ''
    bits.push(`${fmt(head.tokens)}${window}${pct}`)
  }
  if (node.requests > 0) bits.push(t('agents.steps', { n: node.requests }))
  if (node.billed !== null && node.billed > 0) bits.push(t('agents.billed', { n: fmt(node.billed) }))
  if (node.durationMs !== null) bits.push(fmtDurationCompact(node.durationMs))
  const parts = node.head !== null ? node.head.parts.filter(p => (p.raw ?? p.value) > 0) : []
  let rawTotal = 0
  for (const p of parts) rawTotal += p.raw ?? p.value

  const descriptor = detail?.descriptor
  const descriptorBits: string[] = []
  const modelLabel = modelLabelOf(node.model, node.reasoningEffort)
  if (modelLabel !== undefined) descriptorBits.push(modelLabel)
  if (descriptor !== undefined) {
    if (descriptor.provider !== undefined) descriptorBits.push(descriptor.provider)
    const declared = descriptor.agentModel !== undefined && descriptor.agentModel !== node.model
      ? modelLabelOf(descriptor.agentModel, descriptor.agentReasoningEffort)
      : undefined
    if (declared !== undefined) descriptorBits.push(declared)
    if (descriptor.persona !== undefined) descriptorBits.push(descriptor.persona)
  }

  return (
    <div className="damping-context-agents-inspector damping-context-inspector" data-pinned={props.pinned || undefined}>
      <div className="damping-context-inspector-head">
        {node.running || node.completed
          ? <StateDot state={node.running ? 'ongoing' : 'done'} size={11} className="damping-context-agent-state" />
          : null}
        <b className="damping-context-agents-inspector-name">{node.label}</b>
        {node.isCurrent ? <span className="damping-context-agents-badge">{t('agents.self')}</span> : null}
        {node.running ? <span className="damping-context-agents-badge damping-context-agents-badge-on">{t('agents.running')}</span> : null}
        {node.identity !== null
          ? <span className="damping-context-agents-badge">{t(node.identity.mode === 'one-shot' ? 'agents.oneshot' : 'agents.continuable')}</span>
          : null}
        <span className="damping-context-inspector-actions">
          {props.pinned
            ? (
              <button type="button" className="damping-context-inspector-btn" onClick={() => { props.onPin(null) }}>
                {t('fleet.unpin')}
              </button>
            )
            : null}
          {!node.isCurrent
            ? (
              <button type="button" className="damping-context-inspector-btn damping-context-inspector-open" onClick={() => { props.onOpen(node.id) }}>
                {t('fleet.open')}
              </button>
            )
            : null}
        </span>
      </div>

      <div className="damping-context-agents-inspector-stats">{bits.length > 0 ? bits.join(' · ') : '—'}</div>

      {parts.length > 0 ? (
        <div className="damping-context-agents-inspector-parts">
          {parts.map((p) => {
            const count = p.raw ?? p.value
            return (
              <span key={p.key} className="damping-context-agents-part">
                <i style={{ background: p.color }} />
                {catLabel(p.key)}
                <em>{`≈${fmt(count)} (${Math.round(count / rawTotal * 100)}%)`}</em>
              </span>
            )
          })}
        </div>
      ) : null}

      {member !== null || owned.length > 0 ? (
        <div className="damping-context-inspector-section">
          <div className="damping-context-inspector-caption">{t(member !== null ? 'fleet.membership' : 'fleet.pulse.tasks')}</div>
          {member !== null ? (
            <div className="damping-context-inspector-member">
              <span className="damping-context-agents-badge damping-context-inspector-member-name">{member.name}</span>
              <span className="damping-context-agents-badge">{t(member.role === 'lead' ? 'fleet.role.lead' : 'fleet.role.teammate')}</span>
              {member.phase !== 'active'
                ? (
                  <span className={`damping-context-agents-badge${member.phase === 'failed' ? ' damping-context-agents-badge-err' : ''}`}>
                    {t(member.phase === 'failed' ? 'fleet.phase.failed' : 'fleet.phase.provisioning')}
                  </span>
                )
                : null}
              {member.error !== undefined ? <span className="damping-context-inspector-error">{member.error}</span> : null}
            </div>
          ) : null}
          {memberInfo !== undefined && memberInfo.description !== '' ? (
            <div className="damping-context-inspector-member-desc">{memberInfo.description}</div>
          ) : null}
          {owned.length > 0 ? (
            <ul className="damping-context-inspector-tasks">
              {owned.map(task => (
                <li key={task.id} className="damping-context-inspector-task">
                  <StateDot
                    state={task.status === 'completed' ? 'done' : task.status === 'in_progress' ? 'ongoing' : task.ready ? 'idle' : 'warning'}
                    size={8}
                  />
                  <button
                    type="button"
                    className="damping-context-inspector-task-subject damping-context-inspector-task-link"
                    title={t('fleet.tasks.focusTip')}
                    onClick={() => { props.onFocusTask(task.id) }}
                  >
                    {task.subject}
                  </button>
                  <span className="damping-context-agents-badge">{t(`fleet.task.${task.status}`)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {detail?.lastReply !== undefined ? (
        <div className="damping-context-inspector-section">
          <div className="damping-context-inspector-caption">
            {t('fleet.members.reply')}
            <span className="damping-context-inspector-reply-time">{fmtTime(detail.lastReply.time)}</span>
          </div>
          <div className="damping-context-inspector-reply">{detail.lastReply.text}</div>
        </div>
      ) : null}

      {descriptorBits.length > 0 ? (
        <div className="damping-context-inspector-section">
          <div className="damping-context-inspector-caption">{t('fleet.config')}</div>
          <div className="damping-context-inspector-config">{descriptorBits.join(' · ')}</div>
        </div>
      ) : null}

      {prompt !== undefined ? (
        <div className="damping-context-inspector-section">
          <div className="damping-context-inspector-caption">{t('fleet.prompt')}</div>
          <div ref={promptRef} className={`damping-context-inspector-prompt${promptOpen ? ' damping-context-inspector-prompt-open' : ''}`}>
            {prompt}
          </div>
          {promptClamped || promptOpen ? (
            <button type="button" className="damping-context-inspector-btn" onClick={() => { setPromptOpen(!promptOpen) }}>
              {t(promptOpen ? 'fleet.collapse' : 'fleet.expand')}
            </button>
          ) : null}
        </div>
      ) : null}

      {props.detail === undefined ? <div className="damping-context-inspector-loading" role="status" aria-busy="true"><SkeletonRows rows={3} /></div> : null}

      {props.comms.length > 0 ? (
        <div className="damping-context-inspector-section">
          <div className="damping-context-inspector-caption">{t('fleet.messages')}</div>
          <ul className="damping-context-inspector-comms">
            {props.comms.slice(0, 6).map((row) => {
              const text = commsTextOf(row, t)
              return (
                <li key={row.key} className="damping-context-inspector-comm">
                  <span className="damping-context-agents-badge">{t(`fleet.kind.${row.kind}`)}</span>
                  <CommsParties
                    row={row}
                    selfId={node.id}
                    labelOf={props.labelOf}
                    onPin={props.onPin}
                    peerClass="damping-context-inspector-comm-peer"
                  />
                  <span className="damping-context-inspector-comm-text" title={row.text}>{text}</span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
