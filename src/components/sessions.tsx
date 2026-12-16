import { useEffect, useState, type ReactNode } from 'react'
import {
  OVERVIEW_DEFAULT_RANGE,
  type OverviewRangeId,
  type OverviewUsageTotals,
} from '../core/overview'
import type { SessionsSnapshot, SessionUsageEntry } from '../core/sessions'
import {
  OVERVIEW_AUTO_REFRESH_MS,
  formatClock,
  formatCount,
  formatCny,
  formatDateTime,
  formatPercentage,
  formatShare,
  formatTokenCount,
  type OverviewErrorCode,
} from '../core/overview-control'
import { formatLongDuration, requestSessionsSnapshot } from '../core/sessions-control'
import type { EChartsCoreOption } from '../core/echarts'
import {
  chartTooltip,
  chartTooltipRows,
  withAlpha,
  type ChartPalette,
} from '../core/chart-theme'
import type { Translate } from '../core/types'
import { EChart } from './echart'
import { DataDialog } from './data-dialog'
import { SessionsHourly } from './sessions-hourly'
import { SessionsShape } from './sessions-shape'
import { UsagePageHeader } from './usage-header'

type DisplayError = Exclude<OverviewErrorCode, 'cancelled'>

const ERROR_KEYS: Record<DisplayError, string> = {
  network: 'overview.error.network',
  timeout: 'overview.error.timeout',
  unavailable: 'sessions.error.unavailable',
  invalid: 'sessions.error.invalid',
}

const TOOL_TONE_PERCENT = [100, 78, 62, 50, 40, 32, 25, 18] as const

interface RequestState {
  readonly range: OverviewRangeId
  readonly refresh: boolean
  readonly sequence: number
}

interface ViewState {
  readonly status: 'loading' | 'ready' | 'error'
  readonly snapshot: SessionsSnapshot | null
  readonly error: DisplayError | null
}

function modelLabel(model: string, name: string | null, t: Translate): string {
  return name ?? (model === 'unknown' ? t('overview.models.unknown') : model)
}

function toolTone(index: number): string {
  const base = 'var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7))'
  const percent = TOOL_TONE_PERCENT[index % TOOL_TONE_PERCENT.length] ?? 18
  return index === 0 ? base : `color-mix(in srgb, ${base} ${percent}%, transparent)`
}

function toolBarColor(palette: ChartPalette, index: number): string {
  const percent = TOOL_TONE_PERCENT[index % TOOL_TONE_PERCENT.length] ?? 18
  return index === 0 ? palette.accent : withAlpha(palette.accent, percent / 100)
}

function primaryModel(session: SessionUsageEntry, t: Translate): string {
  const model = session.models[0]
  if (model === undefined) return t('overview.models.unknown')
  const more = session.models.length > 1 ? ` +${session.models.length - 1}` : ''
  return `${modelLabel(model.model, model.modelName, t)}${more}`
}

function SessionsKpis({
  totals,
  snapshot,
  t,
}: {
  readonly totals: OverviewUsageTotals
  readonly snapshot: SessionsSnapshot
  readonly t: Translate
}): ReactNode {
  const topProject = snapshot.projects[0]?.workspace ?? t('overview.sessions.workspaceFallback')
  return (
    <div className="damping-requests-kpis damping-sessions-kpis">
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('sessions.kpi.sessions')}</span>
        <strong className="damping-requests-kpi-value">{formatCount(totals.sessions)}</strong>
        <span className="damping-requests-kpi-detail">
          {t('sessions.kpi.sessionsDetail', {
            median: formatTokenCount(snapshot.tokenDistribution.median),
            p90: formatTokenCount(snapshot.tokenDistribution.p90),
          })}
        </span>
      </div>
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('requests.kpi.tokens')}</span>
        <strong className="damping-requests-kpi-value">{formatTokenCount(totals.tokens)}</strong>
        <span className="damping-requests-kpi-detail">
          {t('overview.kpi.inputOutput', {
            input: formatTokenCount(totals.inputTokens),
            output: formatTokenCount(totals.outputTokens),
          })}
        </span>
      </div>
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('overview.kpi.cacheRead')}</span>
        <strong className="damping-requests-kpi-value">{formatTokenCount(totals.cacheReadTokens)}</strong>
        <span className="damping-requests-kpi-detail">
          {t('overview.kpi.cacheDetail', {
            rate: formatPercentage(totals.cacheHitRate),
            write: formatTokenCount(totals.cacheWriteTokens),
          })}
        </span>
      </div>
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('sessions.kpi.active')}</span>
        <strong className="damping-requests-kpi-value">
          {formatLongDuration(snapshot.duration.activeMs)}
        </strong>
        <span className="damping-requests-kpi-detail">
          {t('sessions.kpi.activeDetail', { days: formatCount(snapshot.duration.activeDays) })}
        </span>
      </div>
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('sessions.kpi.projects')}</span>
        <strong className="damping-requests-kpi-value">{formatCount(snapshot.projects.length)}</strong>
        <span className="damping-requests-kpi-detail">
          {t('sessions.kpi.topProject', { name: topProject })}
        </span>
      </div>
      {typeof totals.estimatedCost === 'number' && (
        <div className="damping-requests-kpi">
          <span className="damping-requests-kpi-label">{t('sessions.kpi.estimatedCost')}</span>
          <strong className="damping-requests-kpi-value">{formatCny(totals.estimatedCost)}</strong>
          <span className="damping-requests-kpi-detail">
            {t('sessions.kpi.costDetail', { calls: formatCount(totals.calls) })}
          </span>
        </div>
      )}
    </div>
  )
}

function DistributionBars({
  rows,
  total,
  t,
}: {
  readonly rows: readonly { readonly key: string; readonly label: string; readonly tokens: number; readonly estimatedCost?: number }[]
  readonly total: number
  readonly t: Translate
}): ReactNode {
  if (rows.length === 0) return <p className="damping-overview-card-empty">{t('sessions.projects.empty')}</p>
  const ariaLabel = rows.map(row =>
    `${row.label} ${formatTokenCount(row.tokens)}${typeof row.estimatedCost === 'number' ? ` ${formatCny(row.estimatedCost)}` : ''}`).join(' · ')
  const buildOption = (palette: ChartPalette): EChartsCoreOption => ({
    textStyle: { fontFamily: palette.fontFamily },
    grid: { left: 148, right: 58, top: 2, bottom: 2, containLabel: false },
    xAxis: { type: 'value', show: false, min: 0, max: Math.max(1, total) },
    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map(row => row.label),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        interval: 0,
        color: palette.text,
        fontSize: 12,
        width: 140,
        overflow: 'truncate',
        fontFamily: palette.fontFamily,
      },
    },
    tooltip: {
      ...chartTooltip(palette),
      trigger: 'item',
      formatter: (params: unknown): string => {
        const index = (params as { dataIndex?: number }).dataIndex
        const row = index === undefined ? undefined : rows[index]
        if (row === undefined) return ''
        const tooltipRows: [string, string][] = [
          [t('requests.kpi.tokens'), formatTokenCount(row.tokens)],
          [t('context.column.share'), formatShare(row.tokens, total)],
        ]
        if (typeof row.estimatedCost === 'number') {
          tooltipRows.push([t('context.column.cost'), formatCny(row.estimatedCost)])
        }
        return chartTooltipRows(palette, row.label, tooltipRows)
      },
    },
    series: [
      {
        type: 'bar',
        data: rows.map(row => row.tokens),
        barWidth: 7,
        showBackground: true,
        backgroundStyle: { color: palette.track, borderRadius: 4 },
        itemStyle: { color: palette.accent, borderRadius: 4 },
        emphasis: { itemStyle: { color: palette.accent, opacity: 0.86 } },
        animationDuration: 380,
        animationEasing: 'cubicOut',
      },
      {
        type: 'scatter',
        silent: true,
        symbolSize: 0,
        data: rows.map((_, index) => [Math.max(1, total), index]),
        label: {
          show: true,
          position: 'right',
          distance: 4,
          color: palette.textSecondary,
          fontSize: 11,
          fontFamily: palette.fontFamily,
          formatter: (params: unknown): string => {
            const index = (params as { dataIndex?: number }).dataIndex
            return formatTokenCount(index === undefined ? 0 : rows[index]?.tokens ?? 0)
          },
        },
        tooltip: { show: false },
        animation: false,
      },
    ],
  })
  return (
    <EChart
      className="damping-sessions-dist-chart"
      ariaLabel={ariaLabel}
      style={{ height: Math.max(48, rows.length * 30 + 8) }}
      merge
      buildOption={buildOption}
    />
  )
}

function SessionsDistributions({ snapshot, t }: { readonly snapshot: SessionsSnapshot; readonly t: Translate }): ReactNode {
  const projectRows = snapshot.projects.slice(0, 4).map(project => ({
    key: project.workspace ?? '\0',
    label: project.workspace ?? t('overview.sessions.workspaceFallback'),
    tokens: project.tokens,
    estimatedCost: project.estimatedCost,
  }))
  const modelRows = snapshot.models.slice(0, 4).map(model => ({
    key: `${model.provider}\0${model.model}`,
    label: modelLabel(model.model, model.modelName, t),
    tokens: model.tokens,
    estimatedCost: model.estimatedCost,
  }))
  const total = snapshot.totals.tokens
  return (
    <div className="damping-sessions-distributions">
      <section className="damping-overview-card damping-sessions-dist-card" aria-label={t('sessions.projects.title')}>
        <div className="damping-overview-card-head">
          <h3 className="damping-overview-card-title">{t('sessions.projects.title')}</h3>
          <span className="damping-overview-card-aside">
            {t('sessions.projects.count', { count: formatCount(snapshot.projects.length) })}
          </span>
        </div>
        {snapshot.projects.length === 0 ? (
          <p className="damping-overview-card-empty">{t('sessions.projects.empty')}</p>
        ) : (
          <>
            <DistributionBars rows={projectRows} total={total} t={t} />
            {snapshot.projects.length > projectRows.length && (
              <p className="damping-sessions-more">
                {t('sessions.projects.more', { count: formatCount(snapshot.projects.length - projectRows.length) })}
              </p>
            )}
          </>
        )}
      </section>
      <section className="damping-overview-card damping-sessions-dist-card" aria-label={t('sessions.models.title')}>
        <div className="damping-overview-card-head">
          <h3 className="damping-overview-card-title">{t('sessions.models.title')}</h3>
          <span className="damping-overview-card-aside">
            {t('sessions.models.count', { count: formatCount(snapshot.models.length) })}
          </span>
        </div>
        {snapshot.models.length === 0 ? (
          <p className="damping-overview-card-empty">{t('sessions.models.empty')}</p>
        ) : (
          <>
            <DistributionBars rows={modelRows} total={total} t={t} />
            {snapshot.models.length > modelRows.length && (
              <p className="damping-sessions-more">
                {t('sessions.models.more', { count: formatCount(snapshot.models.length - modelRows.length) })}
              </p>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function SessionsTools({ snapshot, t }: { readonly snapshot: SessionsSnapshot; readonly t: Translate }): ReactNode {
  const [tableOpen, setTableOpen] = useState(false)
  const segments = [
    ...snapshot.tools.map((tool, index) => ({ name: tool.name, calls: tool.calls, tone: index })),
    ...(snapshot.otherToolCalls > 0
      ? [{ name: t('sessions.tools.other'), calls: snapshot.otherToolCalls, tone: snapshot.tools.length }]
      : []),
  ]
  const ariaLabel = segments.map(segment =>
    `${segment.name} ${formatCount(segment.calls)} ${formatShare(segment.calls, snapshot.toolCalls)}`).join(' · ')
  const mainOption = (palette: ChartPalette): EChartsCoreOption => ({
    textStyle: { fontFamily: palette.fontFamily },
    grid: { left: 96, right: 100, top: 2, bottom: 2, containLabel: false },
    xAxis: { type: 'value', show: false, min: 0, max: Math.max(1, ...segments.map(segment => segment.calls)) },
    yAxis: {
      type: 'category',
      inverse: true,
      data: segments.map(segment => segment.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        interval: 0,
        color: palette.text,
        fontSize: 12,
        width: 86,
        overflow: 'truncate',
        fontFamily: palette.fontFamily,
      },
    },
    tooltip: {
      ...chartTooltip(palette),
      trigger: 'item',
      formatter: (params: unknown): string => {
        const index = (params as { dataIndex?: number }).dataIndex
        const segment = index === undefined ? undefined : segments[index]
        if (segment === undefined) return ''
        return chartTooltipRows(palette, segment.name, [
          [t('overview.chart.columnCalls'), formatCount(segment.calls)],
          [t('context.column.share'), formatShare(segment.calls, snapshot.toolCalls)],
        ])
      },
    },
    series: [
      {
        type: 'bar',
        data: segments.map(segment => ({
          value: segment.calls,
          itemStyle: { color: toolBarColor(palette, segment.tone), borderRadius: 4 },
        })),
        barWidth: 5,
        showBackground: true,
        backgroundStyle: { color: palette.track, borderRadius: 4 },
        emphasis: { itemStyle: { opacity: 0.86 } },
        animationDuration: 420,
        animationEasing: 'cubicOut',
      },
      {
        type: 'scatter',
        silent: true,
        symbolSize: 0,
        data: segments.map((_, index) => [
          Math.max(1, ...segments.map(segment => segment.calls)),
          index,
        ]),
        label: {
          show: true,
          position: 'right',
          distance: 4,
          color: palette.textSecondary,
          fontSize: 11,
          fontFamily: palette.fontFamily,
          formatter: (params: unknown): string => {
            const index = (params as { dataIndex?: number }).dataIndex
            const value = index === undefined ? 0 : segments[index]?.calls ?? 0
            return `${formatCount(value)}  ${formatShare(value, snapshot.toolCalls)}`
          },
        },
        tooltip: { show: false },
        animation: false,
      },
    ],
  })
  const stackOption = (palette: ChartPalette): EChartsCoreOption => ({
    textStyle: { fontFamily: palette.fontFamily },
    grid: { left: 0, right: 0, top: 11, bottom: 11, containLabel: false },
    xAxis: { type: 'value', show: false, max: Math.max(1, snapshot.toolCalls) },
    yAxis: { type: 'category', show: false, data: [''] },
    tooltip: {
      ...chartTooltip(palette),
      trigger: 'item',
      formatter: (params: unknown): string => {
        const data = params as { seriesName?: string; value?: unknown }
        const value = Number(data.value ?? 0)
        return chartTooltipRows(palette, data.seriesName ?? '', [
          [t('overview.chart.columnCalls'), formatCount(value)],
          [t('context.column.share'), formatShare(value, snapshot.toolCalls)],
        ])
      },
    },
    series: segments.map(segment => ({
      type: 'bar',
      name: segment.name,
      stack: 'tools',
      data: [segment.calls],
      barWidth: 6,
      itemStyle: { color: toolBarColor(palette, segment.tone) },
      emphasis: { focus: 'series' },
      animationDuration: 420,
    })),
  })
  return (
    <section className="damping-overview-card damping-sessions-tools" aria-label={t('sessions.tools.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('sessions.tools.title')}</h3>
        <span className="damping-overview-card-aside">
          {t('sessions.tools.summary', {
            calls: formatCount(snapshot.toolCalls),
            sessions: formatCount(snapshot.toolSessions),
          })}
        </span>
      </div>
      {snapshot.toolCalls === 0 ? (
        <p className="damping-overview-card-empty">{t('sessions.tools.empty')}</p>
      ) : (
        <>
          <EChart
            className="damping-sessions-tools-chart"
            ariaLabel={ariaLabel}
            style={{ height: Math.max(64, segments.length * 26 + 6) }}
            merge
            buildOption={mainOption}
          />
          <EChart
            className="damping-sessions-tool-stack-chart"
            ariaLabel={ariaLabel}
            style={{ height: 22 }}
            buildOption={stackOption}
          />
          <div className="damping-sessions-tool-legend" aria-hidden="true">
            {segments.slice(0, 4).map(segment => (
              <span key={segment.name} className="damping-sessions-tool-legend-item">
                <span className="damping-sessions-tool-dot" style={{ background: toolTone(segment.tone) }} />
                {segment.name}
              </span>
            ))}
          </div>
          <div className="damping-overview-data">
            <button
              type="button"
              className="damping-overview-data-trigger"
              aria-haspopup="dialog"
              onClick={() => { setTableOpen(true) }}
            >
              {t('sessions.tools.tableToggle')}
            </button>
          </div>
          <DataDialog
            open={tableOpen}
            onClose={() => { setTableOpen(false) }}
            title={t('sessions.tools.tableToggle')}
            subtitle={t('sessions.tools.title')}
            t={t}
          >
            <div className="damping-overview-table-wrap">
              <table className="damping-overview-table">
                <thead>
                  <tr>
                    <th scope="col">{t('sessions.tools.columnTool')}</th>
                    <th scope="col">{t('overview.chart.columnCalls')}</th>
                    <th scope="col">{t('context.column.share')}</th>
                  </tr>
                </thead>
                <tbody>
                  {segments.map(segment => (
                    <tr key={segment.name}>
                      <th scope="row">{segment.name}</th>
                      <td>{formatCount(segment.calls)}</td>
                      <td>{formatShare(segment.calls, snapshot.toolCalls)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DataDialog>
        </>
      )}
    </section>
  )
}

function SessionProfile({
  session,
  t,
}: {
  readonly session: SessionUsageEntry
  readonly t: Translate
}): ReactNode {
  return (
    <div className="damping-sessions-profile">
      <div className="damping-sessions-profile-head">
        <strong>{t('sessions.detail.period')}</strong>
        <span>
          {t('sessions.detail.span', {
            start: formatDateTime(session.firstUsedAt),
            end: formatDateTime(session.lastUsedAt),
          })}
        </span>
      </div>
      <div className="damping-sessions-profile-stats">
        <div>
          <span>{t('sessions.detail.tokens')}</span>
          <strong>{formatTokenCount(session.tokens)}</strong>
        </div>
        <div>
          <span>{t('sessions.detail.calls')}</span>
          <strong>{formatCount(session.calls)}</strong>
        </div>
        <div>
          <span>{t('sessions.detail.toolCalls')}</span>
          <strong>{formatCount(session.toolCalls)}</strong>
        </div>
        <div>
          <span>{t('sessions.detail.cache')}</span>
          <strong>{formatPercentage(session.cacheHitRate)}</strong>
        </div>
        {typeof session.estimatedCost === 'number' && (
          <div>
            <span>{t('sessions.detail.cost')}</span>
            <strong>{formatCny(session.estimatedCost)}</strong>
          </div>
        )}
        <div>
          <span>{t('sessions.detail.duration')}</span>
          <strong>{formatLongDuration(session.activeMs)}</strong>
        </div>
      </div>
      <div className="damping-sessions-profile-breakdown">
        <span>{t('overview.models.breakdown', {
          input: formatTokenCount(session.inputTokens),
          output: formatTokenCount(session.outputTokens),
          cache: formatTokenCount(session.cacheReadTokens + session.cacheWriteTokens),
        })}</span>
      </div>
      <div className="damping-sessions-profile-models">
        <span className="damping-sessions-profile-label">{t('sessions.detail.models')}</span>
        <ul>
          {session.models.map(model => (
            <li key={`${model.provider}\0${model.model}`} className="damping-sessions-profile-model">
              <span className="damping-sessions-profile-model-name">
                {modelLabel(model.model, model.modelName, t)}
              </span>
              <span className="damping-sessions-profile-model-value">
                {formatTokenCount(model.tokens)} Token
                {' · '}
                {formatShare(model.tokens, session.tokens)}
                {typeof model.estimatedCost === 'number' && ` · ${formatCny(model.estimatedCost)}`}
              </span>
              <span className="damping-sessions-profile-meter" aria-hidden="true">
                <span style={{ width: session.tokens > 0 ? `${Math.max(1, (model.tokens / session.tokens) * 100)}%` : '0%' }} />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="damping-sessions-profile-note">{t('sessions.costDetailNote')}</p>
    </div>
  )
}

function SessionsTop({
  snapshot,
  t,
  expandedId,
  onToggle,
}: {
  readonly snapshot: SessionsSnapshot
  readonly t: Translate
  readonly expandedId: string | null
  readonly onToggle: (id: string) => void
}): ReactNode {
  const top = snapshot.topSessions.slice(0, 3)
  return (
    <section className="damping-overview-card damping-sessions-top" aria-label={t('sessions.top.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('sessions.top.title')}</h3>
        <span className="damping-overview-card-aside">{t('requests.kpi.tokens')}</span>
      </div>
      {top.length === 0 ? (
        <p className="damping-overview-card-empty">{t('sessions.top.empty')}</p>
      ) : (
        <ul className="damping-sessions-top-list">
          {top.map(session => (
            <li key={session.id} className="damping-sessions-top-row">
              <button
                type="button"
                className="damping-sessions-row-trigger damping-sessions-top-trigger"
                aria-expanded={expandedId === session.id}
                aria-label={`${t('sessions.detail.open')}: ${session.title ?? t('overview.sessions.untitled')}`}
                onClick={() => { onToggle(session.id) }}
              >
                <span className="damping-sessions-top-title" title={session.title ?? t('overview.sessions.untitled')}>
                  {session.title ?? t('overview.sessions.untitled')}
                </span>
                <span className="damping-sessions-top-value">{formatTokenCount(session.tokens)} Token</span>
                <span className="damping-sessions-top-sub">
                  {session.workspace ?? t('overview.sessions.workspaceFallback')} · {primaryModel(session, t)}
                </span>
                <span className="damping-sessions-top-meta">
                  {t('overview.sessions.calls', { count: formatCount(session.calls) })}
                  {' · '}
                  {t('sessions.recent.toolCalls', { count: formatCount(session.toolCalls) })}
                  {typeof session.estimatedCost === 'number' && ` · ${formatCny(session.estimatedCost)}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function SessionsRecent({
  snapshot,
  t,
  expandedId,
  onToggle,
}: {
  readonly snapshot: SessionsSnapshot
  readonly t: Translate
  readonly expandedId: string | null
  readonly onToggle: (id: string) => void
}): ReactNode {
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(10)
  useEffect(() => { setQuery('') }, [snapshot.range.id])
  useEffect(() => { setVisibleCount(10) }, [query, snapshot.range.id])
  const normalized = query.trim().toLowerCase()
  const filtered = normalized === ''
    ? snapshot.sessions
    : snapshot.sessions.filter((session) => {
        const models = session.models.flatMap(model => [
          model.provider, model.providerName ?? '', model.model, model.modelName ?? '',
        ])
        return [
          session.title ?? '',
          session.workspace ?? '',
          ...models,
        ].join(' ').toLowerCase().includes(normalized)
      })
  const visible = filtered.slice(0, visibleCount)
  return (
    <section className="damping-overview-card damping-sessions-recent" aria-label={t('sessions.recent.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('sessions.recent.title')}</h3>
        <span className="damping-overview-card-aside">
          {t('requests.list.count', { shown: formatCount(visible.length), total: formatCount(filtered.length) })}
        </span>
      </div>
      <div className="damping-sessions-recent-filter">
        <input
          type="search"
          className="damping-requests-search-input"
          value={query}
          onChange={(event) => { setQuery(event.currentTarget.value) }}
          placeholder={t('sessions.recent.search')}
          aria-label={t('sessions.recent.search')}
        />
      </div>
      {filtered.length === 0 ? (
        <p className="damping-overview-card-empty">{t('sessions.recent.noMatches')}</p>
      ) : (
        <>
          <ul className="damping-sessions-recent-list">
            {visible.map(session => (
              <li key={session.id} className="damping-sessions-recent-row">
                <button
                  type="button"
                  className="damping-sessions-row-trigger damping-sessions-recent-trigger"
                  aria-expanded={expandedId === session.id}
                  aria-label={`${t('sessions.detail.open')}: ${session.title ?? t('overview.sessions.untitled')}`}
                  onClick={() => { onToggle(session.id) }}
                >
                  <span className="damping-sessions-recent-main">
                    <span
                      className="damping-sessions-recent-title"
                      title={session.title ?? t('overview.sessions.untitled')}
                    >
                      {session.title ?? t('overview.sessions.untitled')}
                    </span>
                    <span className="damping-sessions-recent-sub">
                      {session.workspace ?? t('overview.sessions.workspaceFallback')}
                      {' · '}
                      {primaryModel(session, t)}
                      {' · '}
                      {formatDateTime(session.lastUsedAt)}
                    </span>
                  </span>
                  <span className="damping-sessions-recent-values">
                    <span className="damping-sessions-recent-tokens">{formatTokenCount(session.tokens)} Token</span>
                    <span className="damping-sessions-recent-sub">
                      {t('overview.sessions.calls', { count: formatCount(session.calls) })}
                      {' · '}
                      {t('sessions.recent.toolCalls', { count: formatCount(session.toolCalls) })}
                      {typeof session.estimatedCost === 'number' && ` · ${formatCny(session.estimatedCost)}`}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {visible.length < filtered.length && (
            <div className="damping-requests-load-more">
              <button
                type="button"
                className="damping-requests-more"
                onClick={() => { setVisibleCount(previous => previous + 10) }}
              >
                {t('requests.list.showMore')} ({formatCount(filtered.length - visible.length)})
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export function SessionsView({ t }: { readonly t: Translate }): ReactNode {
  const [request, setRequest] = useState<RequestState>({
    range: OVERVIEW_DEFAULT_RANGE,
    refresh: false,
    sequence: 0,
  })
  const [state, setState] = useState<ViewState>({ status: 'loading', snapshot: null, error: null })
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const toggleSession = (id: string): void => {
    setExpandedId(previous => previous === id ? null : id)
  }

  useEffect(() => {
    const controller = new AbortController()
    let backgroundBusy = false
    const loadInBackground = (): void => {
      if (controller.signal.aborted || backgroundBusy || document.visibilityState === 'hidden') return
      backgroundBusy = true
      void requestSessionsSnapshot(request.range, { signal: controller.signal }).then((result) => {
        backgroundBusy = false
        if (controller.signal.aborted || !result.ok) return
        setState(previous => previous.snapshot?.range.id === request.range
          ? { status: 'ready', snapshot: result.snapshot, error: null }
          : previous)
      })
    }
    setState(previous => ({
      status: 'loading',
      snapshot: previous.snapshot?.range.id === request.range ? previous.snapshot : null,
      error: null,
    }))
    void requestSessionsSnapshot(request.range, {
      refresh: request.refresh,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted) return
      if (result.ok) {
        setState({ status: 'ready', snapshot: result.snapshot, error: null })
        return
      }
      const error = result.error
      if (error === 'cancelled') return
      const displayError: DisplayError = error
      setState(previous => ({
        status: 'error',
        snapshot: previous.snapshot?.range.id === request.range ? previous.snapshot : null,
        error: displayError,
      }))
    })
    const timer = window.setInterval(loadInBackground, OVERVIEW_AUTO_REFRESH_MS)
    const onVisibility = (): void => {
      if (document.visibilityState === 'visible') loadInBackground()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [request])

  const chooseRange = (range: OverviewRangeId): void => {
    setRequest(previous => previous.range === range
      ? previous
      : { range, refresh: false, sequence: previous.sequence + 1 })
  }

  const refresh = (): void => {
    setRequest(previous => ({
      range: previous.range,
      refresh: true,
      sequence: previous.sequence + 1,
    }))
  }

  const loading = state.status === 'loading'
  const snapshot = state.snapshot
  const selectedSession = snapshot === null || expandedId === null
    ? null
    : snapshot.sessions.find(session => session.id === expandedId)
      ?? snapshot.topSessions.find(session => session.id === expandedId)
      ?? null
  return (
    <>
      <UsagePageHeader
        title={t('panel.section.sessions')}
        subtitle={t('sessions.subtitle')}
        range={request.range}
        loading={loading}
        onRange={chooseRange}
        onRefresh={refresh}
        t={t}
      />
      <section className="damping-panel-content" aria-label={t('panel.section.sessions')}>
        <div className="damping-overview damping-sessions">
          {state.status === 'error' && state.error !== null && (
            <div className="damping-overview-state damping-overview-error" role="alert">
              <span>{t(ERROR_KEYS[state.error])}</span>
              <button type="button" className="damping-overview-retry" onClick={refresh}>
                {t('overview.retry')}
              </button>
            </div>
          )}

          {state.status === 'loading' && snapshot === null && (
            <div className="damping-overview-state" role="status">
              <span className="damping-spinner" aria-hidden="true" />
              <span>{t('overview.loading')}</span>
            </div>
          )}

          {snapshot !== null && (
            <>
              <div className="damping-overview-meta">
                {loading
                  ? <span role="status">{t('overview.refreshing')}</span>
                  : <span>{t('overview.updated', { time: formatClock(snapshot.generatedAt) })}</span>}
                {snapshot.skippedSessions > 0 && (
                  <span className="damping-overview-note">
                    {t('overview.skipped', { count: formatCount(snapshot.skippedSessions) })}
                  </span>
                )}
              </div>
              {snapshot.totals.sessions === 0 ? (
                <div className="damping-overview-empty" role="status">
                  <strong>{t('sessions.empty.title')}</strong>
                  <p>{t('sessions.empty.hint')}</p>
                </div>
              ) : (
                <>
                  <SessionsKpis totals={snapshot.totals} snapshot={snapshot} t={t} />
                  <SessionsDistributions snapshot={snapshot} t={t} />
                  <div className="damping-sessions-activity-grid">
                    <SessionsTools snapshot={snapshot} t={t} />
                    <SessionsHourly snapshot={snapshot} t={t} />
                  </div>
                  <div className="damping-sessions-lower-grid">
                    <SessionsShape snapshot={snapshot} t={t} />
                    <SessionsTop snapshot={snapshot} t={t} expandedId={expandedId} onToggle={toggleSession} />
                  </div>
                  <SessionsRecent snapshot={snapshot} t={t} expandedId={expandedId} onToggle={toggleSession} />
                  <DataDialog
                    open={expandedId !== null && selectedSession !== null}
                    onClose={() => { setExpandedId(null) }}
                    title={t('sessions.detail.title')}
                    subtitle={selectedSession?.title ?? t('overview.sessions.untitled')}
                    t={t}
                  >
                    {selectedSession !== null && <SessionProfile session={selectedSession} t={t} />}
                  </DataDialog>
                </>
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
