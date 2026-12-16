import type { CSSProperties, ReactElement } from 'react'
import { dayKeyOf, shiftDayKey, sundayOfWeek } from '../core/days'
import { type DayTotals } from '../client/context-overview'
import type { ViewKit } from '../client/context-viewkit'

export type HeatMetric = 'sessions' | 'tokens'

export interface HeatmapProps {
  days: Record<string, DayTotals>
  weeks?: number
  metric?: HeatMetric
  selected?: string | null
  onSelect?: (day: string | null) => void
  today: string
  pending?: boolean
}

interface HeatCell {
  key: string
  entry?: DayTotals
  future: boolean
}

export function gridOf(today: string, weeks: number): HeatCell[][] | null {
  const lastSunday = sundayOfWeek(today)
  if (lastSunday === null || weeks < 1) return null
  const firstSunday = shiftDayKey(lastSunday, -7 * (weeks - 1))
  if (firstSunday === null) return null
  const columns: HeatCell[][] = []
  for (let w = 0; w < weeks; w++) {
    const sunday = shiftDayKey(firstSunday, 7 * w)
    /* v8 ignore next */
    if (sunday === null) return null
    const column: HeatCell[] = []
    for (let d = 0; d < 7; d++) {
      const key = shiftDayKey(sunday, d)
      if (key === null) return null
      column.push({ key, future: key > today, entry: undefined })
    }
    columns.push(column)
  }
  return columns
}

function levelOf(tokens: number, max: number): number {
  if (tokens <= 0 || max <= 0) return 0
  const ratio = tokens / max
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

export function makeHeatmap(kit: ViewKit): (props: HeatmapProps) => ReactElement {
  const { t, fmt } = kit
  return function Heatmap(props: HeatmapProps): ReactElement {
    const weeks = props.weeks ?? 8
    const metric = props.metric ?? 'tokens'
    const columns = gridOf(props.today, weeks)
    if (columns === null) return <div className="damping-context-empty">{t('ov.heat.empty')}</div>
    const byKey: Record<string, DayTotals | undefined> = props.days
    let maxSessions = 0
    let maxTokens = 0
    let any = false
    let activeDays = 0
    for (const column of columns) {
      for (const cell of column) {
        const entry = byKey[cell.key]
        if (entry === undefined || (entry.tokens <= 0 && entry.sessions <= 0)) continue
        cell.entry = entry
        any = true
        activeDays += 1
        if (entry.sessions > maxSessions) maxSessions = entry.sessions
        if (entry.tokens > maxTokens) maxTokens = entry.tokens
      }
    }
    if (!any && props.pending !== true) return <div className="damping-context-empty">{t('ov.heat.empty')}</div>
    const max = metric === 'sessions' ? maxSessions : maxTokens
    const metricValueOf = (entry: DayTotals): number => (metric === 'sessions' ? entry.sessions : entry.tokens)
    const weekdayLabels: Record<number, string> = { 1: t('ov.heat.wd.1'), 3: t('ov.heat.wd.3'), 5: t('ov.heat.wd.5') }
    const months: { col: number; label: string }[] = []
    let lastMonth = ''
    for (let wi = 0; wi < columns.length; wi++) {
      const month = columns[wi][6].key.slice(5, 7)
      if (month === lastMonth) continue
      lastMonth = month
      months.push({ col: wi, label: t(`ov.heat.mon.${month}`) })
    }
    return (
      <div className="damping-context-heat-wrap">
        <div
          className="damping-context-heat"
          role="group"
          aria-label={t('ov.heat.title')}
          style={{ gridTemplateColumns: `auto repeat(${weeks}, minmax(0, 1fr))` } as CSSProperties}
        >
          <div className="damping-context-heat-months" aria-hidden="true">
            {months.map(marker => (
              <span
                key={marker.col}
                className="damping-context-heat-mon"
                style={{ gridColumn: String(marker.col + 2) }}
              >{marker.label}</span>
            ))}
          </div>
          <div className="damping-context-heat-wds" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map(row => (
              <span key={row} className="damping-context-heat-wd">{weekdayLabels[row] ?? ''}</span>
            ))}
          </div>
          {columns.map((column, wi) => (
            <div key={wi} className="damping-context-heat-col" style={{ gridColumn: String(wi + 2) }}>
              {column.map((cell) => {
                if (cell.future) return <span key={cell.key} className="damping-context-heat-cell damping-context-heat-future" aria-hidden="true" />
                const level = cell.entry === undefined ? 0 : levelOf(metricValueOf(cell.entry), max)
                if (cell.entry === undefined) {
                  return <span key={cell.key} className="damping-context-heat-cell damping-context-heat-0" data-damping-context-tip={cell.key} />
                }
                const picked = props.selected === cell.key
                const label = `${cell.key}\n${t('ov.heat.sessions', { n: cell.entry.sessions })}\n${t('ov.heat.tokens', { n: fmt(cell.entry.tokens) })}`
                return (
                  <button
                    key={cell.key}
                    type="button"
                    className={`damping-context-heat-cell damping-context-heat-${String(level)}${picked ? ' damping-context-heat-on' : ''}`}
                    data-damping-context-tip={label}
                    aria-label={label}
                    aria-pressed={picked}
                    onClick={() => { if (props.onSelect !== undefined) props.onSelect(picked ? null : cell.key) }}
                  />
                )
              })}
            </div>
          ))}
        </div>
        <div className="damping-context-heat-foot">
          <span className="damping-context-heat-summary">
            <span>{t('insight.heat.range', { n: weeks })}</span>
            <span aria-hidden="true">·</span>
            <span>{t('insight.heat.active', { n: activeDays })}</span>
          </span>
          <div className="damping-context-heat-legend" aria-hidden="true">
            <span className="damping-context-heat-key">{t('ov.heat.less')}</span>
            {[0, 1, 2, 3, 4].map(level => (
              <span key={level} className={`damping-context-heat-cell damping-context-heat-${String(level)}`} />
            ))}
            <span className="damping-context-heat-key">{t('ov.heat.more')}</span>
          </div>
        </div>
      </div>
    )
  }
}

export function todayKey(): string {
  /* v8 ignore next */
  return dayKeyOf(Date.now()) ?? ''
}
