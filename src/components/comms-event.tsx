import { type ReactElement, type ReactNode } from 'react'
import { StateDot, IconPanelLeftOutlineRegular, IconRightUpOutlineRegular } from './ui-kit'
import { fromPartyOf, previewOf, settledToneOf, type CommsAgent } from '../client/context-comms-model'
import { settledVariantOf, type CommsRow, type FleetDelegationRow } from '../client/context-fleet-detail'
import { fmtDateTime, fmtTime } from '../client/context-format'
import { IconChevronDown, IconChevronUp, IconClose } from './primitives'
import type { ViewKit } from '../client/context-viewkit'
import type { FleetMessage } from '../core/context-types'
import { AgentAvatar, channelStyle, roleTextOf } from './comms-agent'
import { jsonOf, type RichKit } from './rich-text'

export interface CommsEventProps {
  row: CommsRow
  agentOf: (party: string) => CommsAgent
  open: boolean
  onToggle: () => void
  full: FleetMessage | null
  children?: ReactNode
  t: ViewKit['t']
}

function detailIdOf(key: string): string {
  return `damping-context-comms-detail-${key.replace(/[^a-zA-Z0-9_-]+/g, '-')}`
}

interface CommsEventFrameProps {
  from: CommsAgent
  to: CommsAgent
  time: number
  kindClass: string
  dataKind: string
  detailKey: string
  arrow: string
  kind: ReactNode
  preview: ReactNode
  open: boolean
  onToggle: () => void
  children?: ReactNode
  t: ViewKit['t']
}

function CommsEventFrame(props: CommsEventFrameProps): ReactElement {
  const { from, to, t } = props
  const fromRole = roleTextOf(from, t)
  const toRole = roleTextOf(to, t)
  return (
    <li
      className={`damping-context-comms-event ${props.kindClass}${props.open ? ' damping-context-comms-event-open' : ''}`}
      style={channelStyle(from.hue, to.hue)}
      data-comms-key={props.detailKey}
      data-kind={props.dataKind}
    >
      <button
        type="button"
        className="damping-context-comms-hit"
        aria-expanded={props.open}
        aria-controls={detailIdOf(props.detailKey)}
        onClick={props.onToggle}
      >
        <span className="damping-context-comms-event-head">
          <time className="damping-context-comms-time">{fmtTime(props.time)}</time>
          <span className="damping-context-comms-flow">
            <span className="damping-context-comms-party">
              <AgentAvatar agent={from} t={t} />
              <span className="damping-context-comms-party-name" title={from.name}>{from.name}</span>
              {fromRole !== '' ? <span className="damping-context-comms-role">{fromRole}</span> : null}
            </span>
            <span className="damping-context-comms-arrow" aria-hidden="true">{props.arrow}</span>
            <span className="damping-context-comms-party">
              <AgentAvatar agent={to} t={t} />
              <span className="damping-context-comms-party-name" title={to.name}>{to.name}</span>
              {toRole !== '' ? <span className="damping-context-comms-role">{toRole}</span> : null}
            </span>
          </span>
          <span className="damping-context-comms-kind">{props.kind}</span>
          <span className="damping-context-comms-chev" aria-hidden="true">
            {props.open ? <IconChevronUp size={12} /> : <IconChevronDown size={12} />}
          </span>
        </span>
        <span className="damping-context-comms-preview">{props.preview}</span>
      </button>
      {props.open ? props.children : null}
    </li>
  )
}

export function CommsEvent(props: CommsEventProps): ReactElement {
  const { row, t } = props
  const from = props.agentOf(fromPartyOf(row))
  const to = props.agentOf(row.to)
  const summary = row.kind === 'settled' ? row.summary ?? row.text : undefined
  const variant = summary !== undefined ? settledVariantOf(summary) : null
  const tone = settledToneOf(variant)
  const short = variant !== null ? t(`fleet.settledShort.${variant}`) : summary ?? ''
  const preview = row.kind === 'settled'
    ? row.report !== undefined ? previewOf(row.report) : ''
    : previewOf(props.full?.text ?? row.text)
  const kindClass = `damping-context-comms-kind-${row.kind}${variant !== null ? ` damping-context-comms-tone-${tone}` : ''}`
  return (
    <CommsEventFrame
      from={from}
      to={to}
      time={row.time}
      kindClass={kindClass}
      dataKind={row.kind}
      detailKey={row.key}
      arrow={row.kind === 'settled' ? '⇢' : '→'}
      kind={(
        <>
          {variant !== null ? <StateDot state={tone} size={8} /> : null}
          {t(`fleet.kind.${row.kind}`)}
        </>
      )}
      preview={(
        <>
          {row.kind === 'settled'
            ? <span className={`damping-context-comms-outcome damping-context-comms-tone-${tone}`}>{short}</span>
            : null}
          {preview !== '' ? <span className="damping-context-comms-preview-text">{preview}</span> : null}
        </>
      )}
      open={props.open}
      onToggle={props.onToggle}
      t={t}
    >
      {props.children}
    </CommsEventFrame>
  )
}

export interface DelegationEventProps {
  delegation: FleetDelegationRow
  agentOf: (party: string) => CommsAgent
  preview: string
  open: boolean
  onToggle: () => void
  children?: ReactNode
  t: ViewKit['t']
}

export function DelegationEvent(props: DelegationEventProps): ReactElement {
  const { delegation, t } = props
  return (
    <CommsEventFrame
      from={props.agentOf(delegation.from)}
      to={props.agentOf(delegation.to)}
      time={delegation.time}
      kindClass="damping-context-comms-kind-delegation"
      dataKind="delegation"
      detailKey={delegation.key}
      arrow="→"
      kind={t('fleet.pulse.delegation')}
      preview={props.preview !== '' ? <span className="damping-context-comms-preview-text">{props.preview}</span> : null}
      open={props.open}
      onToggle={props.onToggle}
      t={t}
    >
      {props.children}
    </CommsEventFrame>
  )
}

export interface CommsEventDetailProps {
  row: CommsRow
  agentOf: (party: string) => CommsAgent
  full: FleetMessage | null
  fullPending: boolean
  pinnedId: string | null
  onSelect: (id: string) => void
  onOpen: (id: string) => void
  onEnter: (id: string) => void
  onClose: () => void
  rich: RichKit
  t: ViewKit['t']
}

export function CommsEventDetail(props: CommsEventDetailProps): ReactElement {
  const { row, t } = props
  const from = props.agentOf(fromPartyOf(row))
  const to = props.agentOf(row.to)
  const resolvedSummary = props.full?.summary ?? row.summary
  const resolvedVariant = resolvedSummary !== undefined ? settledVariantOf(resolvedSummary) : null
  const resolvedTone = settledToneOf(resolvedVariant)
  const settledBody = props.full?.report ?? row.report ?? ''
  const body = row.kind === 'settled'
    ? settledBody !== '' ? settledBody : resolvedSummary === undefined ? props.full?.text ?? row.text : ''
    : props.full?.text ?? row.text
  const structured = props.full?.structured ?? row.structured
  const diagnostic = props.full?.diagnostic ?? row.diagnostic
  const copyText = body !== '' ? body : (resolvedSummary ?? row.text)
  const view = props.rich.useRichView(body, false)
  const stillClipped = props.full?.clipped === true
  const excerptOnly = row.clipped === true && !props.fullPending && (props.full === null || stillClipped)
  const loadingNote = props.fullPending
    ? t('fleet.comms.detail.loading')
    : excerptOnly ? t('fleet.comms.detail.excerptOnly') : null
  const people = from.id === to.id ? [from] : [from, to]
  const kindClass = `damping-context-comms-kind-${row.kind}${resolvedVariant !== null ? ` damping-context-comms-tone-${resolvedTone}` : ''}`

  return (
    <div
      className={`damping-context-comms-detail ${kindClass}`}
      id={detailIdOf(row.key)}
      style={channelStyle(from.hue, to.hue)}
    >
      <div className="damping-context-comms-detail-meta">
        <span className="damping-context-agents-badge">{t(`fleet.kind.${row.kind}`)}</span>
        <span className="damping-context-comms-detail-time">{fmtDateTime(row.time)}</span>
        <span className="damping-context-comms-detail-log" title={t('fleet.comms.detail.originTip')}>
          {t('fleet.comms.detail.log', { name: to.name })}
        </span>
        <span className="damping-context-comms-detail-seq">{t('fleet.comms.detail.seq', { n: row.seq })}</span>
        <span className="damping-context-comms-detail-actions">
          {body === '' ? <props.rich.RichCopy text={copyText} /> : null}
          <button
            type="button"
            className="damping-context-inspector-btn damping-context-comms-detail-close"
            title={t('fleet.collapse')}
            aria-label={t('fleet.collapse')}
            onClick={props.onClose}
          >
            <IconClose size={11} />
          </button>
        </span>
      </div>

      <section className="damping-context-comms-detail-section damping-context-comms-participants">
        <div className="damping-context-comms-detail-caption">{t('fleet.comms.detail.participants')}</div>
        <div className={`damping-context-comms-people${from.id === to.id ? ' damping-context-comms-people-self' : ''}`}>
          {people.map((person, index) => {
            const role = roleTextOf(person, t)
            const party = index === 0 ? 'from' : 'to'
            return (
              <div className={`damping-context-comms-person damping-context-comms-party-${party}`} data-party={party} key={person.id}>
                <AgentAvatar agent={person} size="lg" t={t} />
                <div className="damping-context-comms-person-main">
                  <div className="damping-context-comms-person-direction">{t(`fleet.comms.detail.${party === 'from' ? 'sender' : 'recipient'}`)}</div>
                  <div className="damping-context-comms-person-name">
                    <b>{person.name}</b>
                    {role !== '' ? <span className="damping-context-agents-badge">{role}</span> : null}
                    {person.self ? <span className="damping-context-agents-badge">{t('agents.self')}</span> : null}
                  </div>
                  {person.description !== undefined && person.description !== '' ? (
                    <div className="damping-context-comms-person-desc" title={person.description}>{person.description}</div>
                  ) : null}
                </div>
                <span className="damping-context-comms-person-actions">
                  {!person.self && person.role !== 'other' ? (
                    <button
                      type="button"
                      className={`damping-context-inspector-btn${props.pinnedId === person.id ? ' damping-context-comms-person-pin-on' : ''}`}
                      title={t(props.pinnedId === person.id ? 'fleet.comms.detail.unfilter' : 'fleet.comms.detail.filter')}
                      onClick={() => { props.onSelect(person.id) }}
                    >
                      {t(props.pinnedId === person.id ? 'fleet.comms.detail.unfilter' : 'fleet.comms.detail.filter')}
                    </button>
                  ) : null}
                  {!person.self && person.role !== 'other' ? (
                    <>
                      <button
                        type="button"
                        className="damping-context-inspector-btn"
                        title={t('fleet.openSidebar')}
                        aria-label={t('fleet.openSidebar')}
                        onClick={() => { props.onOpen(person.id) }}
                      >
                        <IconPanelLeftOutlineRegular size={11} />
                      </button>
                      <button
                        type="button"
                        className="damping-context-inspector-btn"
                        title={t('fleet.open')}
                        aria-label={t('fleet.open')}
                        onClick={() => { props.onEnter(person.id) }}
                      >
                        <IconRightUpOutlineRegular size={11} />
                      </button>
                    </>
                  ) : null}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      {row.kind === 'settled' ? (
        <div className="damping-context-comms-detail-note">{t('fleet.comms.detail.settledNote')}</div>
      ) : null}

      {resolvedVariant !== null ? (
        <div className={`damping-context-comms-outcome damping-context-comms-tone-${resolvedTone}`}>
          <StateDot state={resolvedTone} size={10} />
          <b>{t(`fleet.settled.${resolvedVariant}`)}</b>
        </div>
      ) : resolvedSummary !== undefined ? (
        <div className="damping-context-comms-outcome">{resolvedSummary}</div>
      ) : null}

      {loadingNote !== null ? <div className="damping-context-comms-detail-loading">{loadingNote}</div> : null}

      <div className="damping-context-comms-detail-body">
        {body !== '' ? (
          <>
            <div className="damping-context-comms-detail-tools">{view.tools}</div>
            {view.body}
          </>
        ) : <div className="damping-context-comms-detail-empty">
          {t(row.kind === 'settled' ? 'fleet.comms.detail.noReport' : 'fleet.comms.detail.noBody')}
        </div>}
      </div>

      {structured !== undefined ? (
        <section className="damping-context-comms-detail-section">
          <div className="damping-context-comms-detail-caption">{t('fleet.comms.detail.structured')}</div>
          <props.rich.RichText text={structured} mode={jsonOf(structured) !== null ? 'json' : 'md'} />
        </section>
      ) : null}

      {diagnostic !== undefined ? (
        <section className="damping-context-comms-detail-section">
          <div className="damping-context-comms-detail-caption">{t('fleet.comms.detail.diagnostic')}</div>
          <pre className="damping-context-comms-detail-diagnostic">{diagnostic}</pre>
        </section>
      ) : null}
    </div>
  )
}
