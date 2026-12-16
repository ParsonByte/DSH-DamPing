import type { ReactElement, ReactNode } from 'react'
import { nameColorOf } from '../client/context-name-color'
import type { TallyStat } from '../client/context-overview'
import type { ViewKit } from '../client/context-viewkit'
import { SkeletonRows } from './skeleton'

const MAX_ROWS = 24
export interface TallyCardProps {
  icon?: ReactElement
  title: string
  scope?: string
  summary: string
  children: ReactNode
}

export function TallyCard(props: TallyCardProps): ReactElement {
  return (
    <div className="damping-context-card damping-context-ov-tile damping-context-ov-tally-card">
      <div className="damping-context-card-title">
        <span className="damping-context-card-title-text">
          {props.title}
        </span>
        {props.scope !== undefined && <span className="damping-context-card-sub">{props.scope}</span>}
        <span className="damping-context-card-sub damping-context-ov-tally-note">{props.summary}</span>
      </div>
      <div className="damping-context-ov-tile-body">{props.children}</div>
    </div>
  )
}

export interface TallyRowProps {
  name: string
  count: string
  share: number
  color: string
  selected?: boolean
  title?: string
  describedBy?: string
  onSelect?: () => void
  onAnchor?: (el: HTMLElement) => void
  onRelease?: () => void
}

export function TallyRow(props: TallyRowProps): ReactElement {
  const { onAnchor, onRelease } = props
  return (
    <button
      type="button"
      className="damping-context-ov-tally"
      aria-pressed={props.selected === true}
      {...(props.describedBy !== undefined ? { 'aria-describedby': props.describedBy } : {})}
      {...(props.title !== undefined ? { title: props.title } : {})}
      {...(onAnchor !== undefined
        ? {
          onMouseEnter: (ev: { currentTarget: HTMLElement }) => { onAnchor(ev.currentTarget) },
          onFocus: (ev: { currentTarget: HTMLElement }) => { onAnchor(ev.currentTarget) },
        }
        : {})}
      {...(onRelease !== undefined ? { onMouseLeave: onRelease, onBlur: onRelease } : {})}
      onClick={props.onSelect}
    >
      <i className="damping-context-ov-tally-dot" style={{ background: props.color }} />
      <span className="damping-context-ov-tally-name">{props.name}</span>
      <span className="damping-context-ov-tally-count">×{props.count}</span>
      <i
        className="damping-context-ov-tally-bar"
        style={{ width: `calc(${props.share}% - ${Math.round(props.share * 12) / 100}px)`, background: props.color }}
      />
    </button>
  )
}

export function shareOf(value: number, max: number): number {
  return Math.round(value / Math.max(max, 1) * 100)
}

export type TallyCardKind = 'tool' | 'command'

interface CardFace {
  title: string
  empty: string
  summary: string
  more: string
  count: string
  sessions: string
}

const FACES: Record<TallyCardKind, CardFace> = {
  tool: {
    title: 'stats.toolCalls',
    empty: 'ov.tools.empty',
    summary: 'ov.tools.summary',
    more: 'ov.tools.more',
    count: 'ov.tools.calls',
    sessions: 'ov.tools.sessions',
  },
  command: {
    title: 'stats.commands',
    empty: 'ov.cmds.empty',
    summary: 'ov.cmds.summary',
    more: 'ov.cmds.more',
    count: 'ov.cmds.runs',
    sessions: 'ov.cmds.sessions',
  },
}

export interface OverviewTallyProps {
  kind: TallyCardKind
  stats: TallyStat[]
  scope?: string
  selected?: string | null
  onSelect?: (name: string | null) => void
  pending?: boolean
  limit?: number
}

export function makeOverviewTally(kit: ViewKit): (props: OverviewTallyProps) => ReactElement {
  const { t, fmt } = kit
  return function OverviewTally(props: OverviewTallyProps): ReactElement {
    const face = FACES[props.kind]
    const stats = props.stats
    const total = stats.reduce((sum, s) => sum + s.n, 0)
    const max = stats.reduce((top, s) => Math.max(top, s.n), 0)
    const maxRows = Math.max(1, Math.min(MAX_ROWS, props.limit ?? MAX_ROWS))
    const shown = stats.slice(0, maxRows)
    const hidden = stats.length - shown.length
    const title = t(face.title)
    return (
      <TallyCard
        title={title}
        scope={props.scope}
        summary={t(face.summary, { n: fmt(stats.length), runs: fmt(total) })}
      >
        {stats.length === 0 ? (
          props.pending === true
            ? <SkeletonRows rows={6} className="damping-context-ov-tallies-skel" />
            : <div className="damping-context-empty">{t(face.empty)}</div>
        ) : (
          <div className="damping-context-ov-tallies" role="group" aria-label={title}>
            {shown.map((s) => {
              const pinned = props.selected === s.name
              return (
                <TallyRow
                  key={s.name}
                  name={s.name}
                  count={fmt(s.n)}
                  share={shareOf(s.n, max)}
                  color={nameColorOf(s.name)}
                  selected={pinned}
                  title={`${t(face.count, { n: fmt(s.n) })} · ${t(face.sessions, { n: fmt(s.sessions) })}`}
                  onSelect={() => { props.onSelect?.(pinned ? null : s.name) }}
                />
              )
            })}
            {hidden > 0 && (
              <div className="damping-context-ov-tally-more">{t(face.more, { n: fmt(hidden) })}</div>
            )}
          </div>
        )}
      </TallyCard>
    )
  }
}
