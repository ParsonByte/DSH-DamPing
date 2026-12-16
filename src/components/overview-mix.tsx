import type { ReactNode } from 'react'
import type { OverviewSnapshot } from '../core/overview'
import {
  chartTooltip,
  chartTooltipRows,
  withAlpha,
  type ChartPalette,
} from '../core/chart-theme'
import type { EChartsCoreOption } from '../core/echarts'
import {
  formatCny,
  formatCount,
  formatShare,
  formatTokenCount,
} from '../core/overview-control'
import type { Translate } from '../core/types'
import { EChart } from './echart'

interface MixSlice {
  readonly key: 'input' | 'cacheRead' | 'cacheWrite' | 'output'
  readonly tokens: number
  readonly color: (palette: ChartPalette) => string
  readonly labelKey: string
}

function buildSlices(snapshot: OverviewSnapshot): MixSlice[] {
  const totals = snapshot.totals
  return [
    { key: 'input', tokens: totals.inputTokens, color: palette => palette.accent, labelKey: 'overview.mix.input' },
    { key: 'cacheRead', tokens: totals.cacheReadTokens, color: palette => palette.success, labelKey: 'overview.mix.cacheRead' },
    { key: 'cacheWrite', tokens: totals.cacheWriteTokens, color: palette => palette.warn, labelKey: 'overview.mix.cacheWrite' },
    { key: 'output', tokens: totals.outputTokens, color: palette => withAlpha(palette.accent, 0.42), labelKey: 'overview.mix.output' },
  ]
}

export function OverviewMixCard({
  snapshot,
  t,
}: {
  readonly snapshot: OverviewSnapshot
  readonly t: Translate
}): ReactNode {
  const slices = buildSlices(snapshot)
  const total = snapshot.totals.tokens
  const ariaLabel = t('overview.mix.aria', {
    input: formatTokenCount(snapshot.totals.inputTokens),
    cacheRead: formatTokenCount(snapshot.totals.cacheReadTokens),
    cacheWrite: formatTokenCount(snapshot.totals.cacheWriteTokens),
    output: formatTokenCount(snapshot.totals.outputTokens),
  })
  const buildOption = (palette: ChartPalette): EChartsCoreOption => ({
    textStyle: { fontFamily: palette.fontFamily },
    tooltip: {
      ...chartTooltip(palette),
      trigger: 'item',
      formatter: (params: unknown): string => {
        const datum = params as { name?: string; value?: unknown; dataIndex?: number }
        const slice = datum.dataIndex === undefined ? undefined : slices[datum.dataIndex]
        if (slice === undefined) return ''
        return chartTooltipRows(palette, t(slice.labelKey), [
          [t('requests.kpi.tokens'), formatTokenCount(Number(datum.value ?? 0))],
          [t('context.column.share'), formatShare(Number(datum.value ?? 0), total)],
        ])
      },
    },
    series: [{
      type: 'pie',
      radius: ['62%', '84%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderColor: palette.surface, borderWidth: 2, borderRadius: 4 },
      emphasis: { scale: true, scaleSize: 4 },
      animationDuration: 480,
      animationEasing: 'cubicOut',
      data: slices.filter(slice => slice.tokens > 0).map(slice => ({
        name: t(slice.labelKey),
        value: slice.tokens,
        itemStyle: { color: slice.color(palette) },
      })),
    }],
  })
  return (
    <section className="damping-overview-card damping-overview-mix" aria-label={t('overview.mix.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('overview.mix.title')}</h3>
        <span className="damping-overview-card-aside">
          {t('requests.kpi.coverage', {
            sessions: formatCount(snapshot.totals.sessions),
            models: formatCount(snapshot.totals.models),
          })}
        </span>
      </div>
      <div className="damping-overview-mix-chart">
        <EChart
          className="damping-overview-mix-echart"
          ariaLabel={ariaLabel}
          style={{ height: 176 }}
          merge
          buildOption={buildOption}
        />
        <div className="damping-overview-mix-center" aria-hidden="true">
          <strong>{formatTokenCount(total)}</strong>
          <span>{t('overview.mix.center')}</span>
        </div>
      </div>
      <ul className="damping-overview-mix-legend">
        {slices.map(slice => (
          <li key={slice.key} className="damping-overview-mix-legend-item">
            <span
              className={`damping-overview-mix-dot damping-overview-mix-dot--${slice.key}`}
              aria-hidden="true"
            />
            <span className="damping-overview-mix-name">{t(slice.labelKey)}</span>
            <strong className="damping-overview-mix-value">{formatTokenCount(slice.tokens)}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function OverviewInsightsCard({
  snapshot,
  t,
}: {
  readonly snapshot: OverviewSnapshot
  readonly t: Translate
}): ReactNode {
  const totals = snapshot.totals
  const topModel = snapshot.models[0]
  const topSession = [...snapshot.sessions].sort((left, right) =>
    right.tokens - left.tokens || right.calls - left.calls)[0]
  const rows: { readonly key: string; readonly label: string; readonly value: string; readonly detail: string }[] = []
  if (topModel !== undefined) {
    rows.push({
      key: 'model',
      label: t('overview.insights.topModel'),
      value: topModel.modelName ?? topModel.model,
      detail: t('overview.insights.topModelDetail', {
        tokens: formatTokenCount(topModel.tokens),
        share: formatShare(topModel.tokens, totals.tokens),
      }),
    })
  }
  if (topSession !== undefined) {
    rows.push({
      key: 'session',
      label: t('overview.insights.topSession'),
      value: topSession.title ?? t('overview.sessions.untitled'),
      detail: t('overview.insights.topSessionDetail', {
        tokens: formatTokenCount(topSession.tokens),
        calls: formatCount(topSession.calls),
      }),
    })
  }
  if (typeof totals.cacheSavings === 'number') {
    rows.push({
      key: 'saving',
      label: t('overview.insights.cacheSaving'),
      value: formatCny(totals.cacheSavings),
      detail: t('overview.insights.cacheSavingDetail'),
    })
  }
  if (typeof totals.estimatedCost === 'number' && totals.calls > 0) {
    rows.push({
      key: 'average',
      label: t('overview.insights.averageCost'),
      value: formatCny(totals.estimatedCost / totals.calls),
      detail: t('overview.insights.averageCostDetail', { calls: formatCount(totals.calls) }),
    })
  }
  return (
    <section className="damping-overview-card damping-overview-insights" aria-label={t('overview.insights.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('overview.insights.title')}</h3>
      </div>
      {rows.length === 0 ? (
        <p className="damping-overview-card-empty">{t('overview.insights.empty')}</p>
      ) : (
        <ul className="damping-overview-insight-list">
          {rows.map(row => (
            <li key={row.key} className="damping-overview-insight-row">
              <div className="damping-overview-insight-copy">
                <span className="damping-overview-insight-label">{row.label}</span>
                <span className="damping-overview-insight-detail">{row.detail}</span>
              </div>
              <strong className="damping-overview-insight-value" title={row.value}>{row.value}</strong>
            </li>
          ))}
        </ul>
      )}
      <p className="damping-overview-pricing-note">{t('overview.pricing.note')}</p>
    </section>
  )
}
