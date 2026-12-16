import { useId, useRef, type MutableRefObject, type PointerEvent, type ReactElement } from 'react'
import { relativeTime } from '../client/context-format'
import { nameColorOf } from '../client/context-name-color'
import { IconSkill } from './primitives'
import type { SubagentListRow } from '../client/context-agent-tree'
import { tallyEntriesOf } from '../client/context-tally-sort'
import type { ViewKit } from '../client/context-viewkit'
import { shareOf } from './overview-tally'
import { PanelTip } from './tip'

export interface PanelTallyRow {
  name: string
  n: number
}

export interface PanelTally {
  rows: PanelTallyRow[]
  rest: number
  total: number
}

export function panelTallyOf(tally: Record<string, number> | undefined): PanelTally {
  const sorted = tallyEntriesOf(tally)
  return {
    rows: sorted.slice(0, 5).map(([name, n]) => ({ name, n })),
    rest: Math.max(0, sorted.length - 5),
    total: sorted.reduce((sum, [, n]) => sum + n, 0),
  }
}

interface TipBase {
  title: string
  total: string
  empty: string
}

export type PanelStatTip = TipBase & (
  | { kind: 'tally'; items: string; rows: PanelTallyRow[]; rest: number }
  | { kind: 'skills'; names: string[] }
  | { kind: 'agents'; agents: SubagentListRow[] }
)

export interface ContextPanelStatProps {
  label: string
  value: string
  separator: boolean
  topRef: MutableRefObject<HTMLElement | null>
  onOpen: () => void
  tip: PanelStatTip
  shown: boolean
  onPreview: () => void
  onHide: () => void
  onFocus: () => void
  onBlur: () => void
}

const LIST_ROWS = 5

function containPointer(event: PointerEvent<HTMLDivElement>): void {
  event.stopPropagation()
}

export function makeContextPanelStat(kit: ViewKit): (props: ContextPanelStatProps) => ReactElement {
  const { t, fmt } = kit
  function TipBody(props: { tip: PanelStatTip }): ReactElement {
    const { tip } = props
    const names = tip.kind === 'skills' ? tip.names.slice(-LIST_ROWS).reverse() : []
    const agents = tip.kind === 'agents' ? tip.agents.slice(0, LIST_ROWS) : []
    const rows = tip.kind === 'tally' ? tip.rows : []
    const max = rows.reduce((top, row) => Math.max(top, row.n), 0)
    const hidden = tip.kind === 'skills' ? Math.max(0, tip.names.length - names.length)
      : tip.kind === 'agents' ? Math.max(0, tip.agents.length - agents.length)
        : tip.rest
    const empty = rows.length + names.length + agents.length === 0
    return (
      <>
        <div className="damping-context-psec-stat-tip-head">
          <span>{tip.title}</span>
          {tip.kind === 'tally'
            ? (
              <span className="damping-context-psec-stat-tip-summary">
                <b>{tip.items}</b>{' '}
                <span>{t('panel.tip.items')}</span>{' '}
                <i>·</i>{' '}
                <b>{tip.total}</b>{' '}
                <span>{t('panel.tip.runs')}</span>
              </span>
            )
            : tip.kind === 'skills'
              ? <span className="damping-context-psec-stat-tip-summary"><b>{tip.total}</b>{' '}<span>{t('panel.tip.items')}</span></span>
              : <span className="damping-context-psec-stat-tip-summary"><b>{tip.total}</b></span>}
        </div>
        {empty ? <div className="damping-context-psec-stat-tip-empty">{tip.empty}</div> : null}
        {rows.length > 0 ? (
          <div className="damping-context-psec-rank-rows">
            {rows.map((row) => {
              const color = nameColorOf(row.name)
              return (
                <div className="damping-context-psec-rank" key={row.name}>
                  <div className="damping-context-psec-rank-meta">
                    <span className="damping-context-psec-rank-name"><i style={{ background: color }} />{row.name}</span>
                    <b>×{fmt(row.n)}</b>
                  </div>
                  <span className="damping-context-psec-rank-track" aria-hidden="true"><i style={{ width: `${shareOf(row.n, max)}%`, background: color }} /></span>
                </div>
              )
            })}
          </div>
        ) : null}
        {names.length > 0 ? (
          <div className="damping-context-psec-skill-rows">
            {names.map(name => <div className="damping-context-psec-skill-row" key={name}><IconSkill size={12} /><span>{name}</span></div>)}
          </div>
        ) : null}
        {agents.length > 0 ? (
          <div className="damping-context-psec-agent-rows">
            {agents.map(agent => (
              <div className="damping-context-psec-agent-row" key={agent.id}>
                <i className={agent.running ? 'damping-context-psec-agent-dot damping-context-psec-agent-dot-on' : 'damping-context-psec-agent-dot'} aria-hidden="true" />
                <span className="damping-context-psec-agent-name">{agent.label}</span>
                <span className={agent.running ? 'damping-context-psec-agent-state damping-context-psec-agent-state-on' : 'damping-context-psec-agent-state'}>
                  {agent.running ? t('agents.running') : `${t('fleet.pulse.idle')} · ${relativeTime(t, agent.updatedAt, Date.now())}`}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        <div className="damping-context-psec-stat-tip-foot">
          <span>{hidden > 0 ? t('stats.toolsMore', { n: fmt(hidden) }) : ''}</span>
          <span>{t('panel.tip.open')}</span>
        </div>
      </>
    )
  }
  return function ContextPanelStat(props: ContextPanelStatProps): ReactElement {
    const anchorRef = useRef<HTMLButtonElement | null>(null)
    const tipRef = useRef<HTMLDivElement | null>(null)
    const id = useId()
    return (
      <span className="damping-context-psec-unit">
        <button
          ref={anchorRef}
          type="button"
          className="damping-context-psec-stat damping-context-psec-link"
          aria-describedby={props.shown ? id : undefined}
          onMouseEnter={props.onPreview}
          onMouseLeave={props.onHide}
          onFocus={props.onFocus}
          onBlur={props.onBlur}
          onClick={props.onOpen}
        >
          <b>{props.value}</b> {props.label}
        </button>
        <PanelTip
          content={{}}
          wrapRef={anchorRef}
          topRef={props.topRef}
          tipRef={tipRef}
          className="damping-context-tip damping-context-bar-tip damping-context-psec-stat-tip"
          shown={props.shown}
          leftPct={0}
          align="start"
          id={id}
          onMouseEnter={props.onPreview}
          onMouseLeave={props.onHide}
          onPointerDown={containPointer}
        ><TipBody tip={props.tip} /></PanelTip>
        {props.separator ? <span className="damping-context-psec-sep" aria-hidden="true">·</span> : null}
      </span>
    )
  }
}
