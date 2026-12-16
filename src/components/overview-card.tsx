import type { ReactElement } from 'react'
import { projectOf, relativeTime } from '../client/context-overview'
import { fmt, fmtShare } from '../client/context-format'
import type { ViewKit } from '../client/context-viewkit'
import { Donut } from './donut'
import { contextTone, SESSION_PART_WEIGHT } from './context-tones'

export interface OverviewCardRow {
  id: string
  title: string
  cwd?: string
  updatedAt: number
  running: boolean
  current: boolean
  archived: boolean
  parts: readonly { key: string; value: number }[]
  total: number
  contextWindow?: number
  turns: number
  steps?: number
  tokens: number
  costUsd: number | null
  lastUser?: string
  createdDay?: string
  group?: string
}

export interface OverviewCardProps {
  row: OverviewCardRow
  group?: string
  costLabel: string
  now: number
  onOpen(id: string): void
}

const FALLBACK_COLOR = contextTone(24)

export function makeOverviewCard(kit: ViewKit): (props: OverviewCardProps) => ReactElement {
  const { t } = kit
  return function OverviewCard(props: OverviewCardProps): ReactElement {
    const { row } = props
    const occupancy = row.contextWindow !== undefined && row.contextWindow > 0
      ? fmtShare(row.total, row.contextWindow)
      : null
    const turnsLabel = row.steps === undefined ? String(row.turns) : t('ov.card.turns', { n: row.turns, s: row.steps })
    const project = projectOf(row.cwd)
    const group = props.group !== undefined && props.group !== project ? props.group : undefined
    const segments = row.parts
      .filter(part => part.value > 0)
      .map(part => ({ key: part.key, color: contextTone(SESSION_PART_WEIGHT[part.key] ?? 24), value: part.value }))
    return (
      <button
        type="button"
        className={`damping-context-ov-session${row.current ? ' damping-context-ov-session-current' : ''}`}
        aria-disabled={row.archived || undefined}
        onClick={() => { if (!row.archived) props.onOpen(row.id) }}
      >
        <span className="damping-context-ov-session-head">
          {row.running && <span className="damping-context-ov-running" title={t('ov.running')} />}
          <span className="damping-context-ov-session-title" title={row.title}>{row.title}</span>
          {row.current && <span className="damping-context-ov-current">{t('ov.current')}</span>}
          {row.archived && <span className="damping-context-ov-archived" title={t('ov.card.archivedTip')}>{t('ov.card.archived')}</span>}
          <span className="damping-context-ov-session-times">
            <span className="damping-context-ov-session-time">{relativeTime(t, row.updatedAt, props.now)}</span>
            {row.createdDay !== undefined && <span className="damping-context-ov-session-created">{row.createdDay}</span>}
          </span>
        </span>
        {(group !== undefined || project !== undefined) && (
          <span className="damping-context-ov-session-crumb" title={row.cwd}>
            {group !== undefined && <span className="damping-context-ov-crumb-group">{group}</span>}
            {group !== undefined && project !== undefined && <span className="damping-context-ov-crumb-sep">/</span>}
            {project !== undefined && <span className="damping-context-ov-crumb-project">{project}</span>}
          </span>
        )}
        {segments.length === 0 ? (
          <span className="damping-context-ov-session-empty">{t('ov.list.noData')}</span>
        ) : (
          <span className="damping-context-ov-session-body">
            <Donut
              size={64}
              segments={segments}
              centerTop={fmt(row.total)}
              centerSub={occupancy ?? undefined}
            />
            <span className="damping-context-ov-mini-stats">
              <span className="damping-context-ov-mini-stat">
                <span className="damping-context-ov-mini-label">{t('stats.turns')}</span>
                <span className="damping-context-ov-mini-value">{turnsLabel}</span>
              </span>
              <span className="damping-context-ov-mini-stat">
                <span className="damping-context-ov-mini-label">{t('ov.card.teamUsage')}</span>
                <span className="damping-context-ov-mini-value">{fmt(row.tokens)}</span>
              </span>
              <span className="damping-context-ov-mini-stat">
                <span className="damping-context-ov-mini-label">{t('ov.card.teamCost')}</span>
                <span className="damping-context-ov-mini-value">{props.costLabel}</span>
              </span>
            </span>
          </span>
        )}
        {row.lastUser !== undefined && (
          <span className="damping-context-ov-session-preview" title={row.lastUser}>
            <span className="damping-context-ov-session-preview-label">{t('ov.card.lastUser')}</span>
            <span className="damping-context-ov-session-preview-text">{row.lastUser}</span>
          </span>
        )}
      </button>
    )
  }
}
