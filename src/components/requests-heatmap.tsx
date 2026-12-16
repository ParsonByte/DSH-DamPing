import { useState, type ReactNode } from 'react'
import type { RequestsSnapshot } from '../core/requests'
import {
  chartTooltip,
  chartTooltipRows,
  withAlpha,
  type ChartPalette,
} from '../core/chart-theme'
import type { EChartsCoreOption } from '../core/echarts'
import { formatCount, formatCny, formatTokenCount } from '../core/overview-control'
import { formatHeatmapDate } from '../core/requests-control'
import type { Translate } from '../core/types'
import { DataDialog } from './data-dialog'
import { EChart } from './echart'

type HeatmapMetric = 'tokens' | 'calls'
type HeatmapDay = RequestsSnapshot['heatmap'][number]

interface HeatmapDatum {
  readonly value: [number, number, number]
  readonly day: HeatmapDay
  readonly tokens: number
  readonly calls: number
}

function monthLabels(heatmap: readonly HeatmapDay[], t: Translate): string[] {
  const weeks = Math.ceil(heatmap.length / 7)
  const labels: string[] = []
  let previousMonth = -1
  for (let week = 0; week < weeks; week += 1) {
    const day = heatmap[week * 7]
    if (day === undefined) {
      labels.push('')
      continue
    }
    const month = new Date(day.day).getMonth()
    if (month !== previousMonth) {
      labels.push(t('requests.heatmap.month', { month: String(month + 1) }))
      previousMonth = month
    } else {
      labels.push('')
    }
  }
  return labels
}

function buildOption(
  heatmap: readonly HeatmapDay[],
  metric: HeatmapMetric,
  t: Translate,
  palette: ChartPalette,
): EChartsCoreOption {
  const data: HeatmapDatum[] = heatmap.map((day, index) => ({
    value: [Math.floor(index / 7), index % 7, metric === 'tokens' ? day.tokens : day.calls],
    day,
    tokens: day.tokens,
    calls: day.calls,
  }))
  const maxValue = Math.max(1, ...heatmap.map(day => metric === 'tokens' ? day.tokens : day.calls))
  return {
    textStyle: { fontFamily: palette.fontFamily },
    grid: { left: 28, right: 6, top: 22, bottom: 2, containLabel: false },
    xAxis: {
      type: 'category',
      data: monthLabels(heatmap, t),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        interval: 0,
        color: palette.textTertiary,
        fontSize: 12,
        margin: 8,
        fontFamily: palette.fontFamily,
      },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: [0, 1, 2, 3, 4, 5, 6].map(day => t(`sessions.hourly.weekday.${day}`)),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        interval: 0,
        color: palette.textTertiary,
        fontSize: 12,
        margin: 8,
        fontFamily: palette.fontFamily,
      },
    },
    visualMap: {
      type: 'continuous',
      show: false,
      min: 0,
      max: maxValue,
      dimension: 2,
      inRange: {
        color: [
          withAlpha(palette.accent, 0.07),
          withAlpha(palette.accent, 0.3),
          withAlpha(palette.accent, 0.62),
          palette.accent,
        ],
      },
    },
    tooltip: {
      ...chartTooltip(palette),
      trigger: 'item',
      formatter: (params: unknown): string => {
        const datum = (params as { data?: HeatmapDatum }).data
        if (datum === undefined) return ''
        const rows: [string, string][] = [
          [t('requests.heatmap.tokens'), formatCount(datum.tokens)],
          [t('requests.heatmap.calls'), formatCount(datum.calls)],
        ]
        if (typeof datum.day.estimatedCost === 'number') {
          rows.push([t('requests.heatmap.cost'), formatCny(datum.day.estimatedCost)])
        }
        return chartTooltipRows(palette, formatHeatmapDate(datum.day.day), rows)
      },
    },
    series: [{
      type: 'heatmap',
      data,
      itemStyle: { borderColor: palette.surface, borderWidth: 2, borderRadius: 2 },
      emphasis: { itemStyle: { borderColor: palette.textSecondary, borderWidth: 1 } },
    }],
  }
}

export function RequestsHeatmap({
  snapshot,
  t,
}: {
  readonly snapshot: RequestsSnapshot
  readonly t: Translate
}): ReactNode {
  const [metric, setMetric] = useState<HeatmapMetric>('tokens')
  const [tableOpen, setTableOpen] = useState(false)
  const heatmap = snapshot.heatmap
  const totalTokens = heatmap.reduce((sum, day) => sum + day.tokens, 0)
  const totalCalls = heatmap.reduce((sum, day) => sum + day.calls, 0)
  const hasCost = heatmap.some(day => typeof day.estimatedCost === 'number')
  const ariaLabel = `${t(metric === 'tokens' ? 'requests.heatmap.aria' : 'requests.heatmap.ariaCalls')} · ${t('requests.heatmap.summary', {
    tokens: formatTokenCount(totalTokens),
    calls: formatCount(totalCalls),
  })}`
  return (
    <section className="damping-overview-card damping-requests-heatmap-card" aria-label={t('requests.heatmap.title')}>
      <div className="damping-overview-card-head">
        <div className="damping-requests-card-heading">
          <h3 className="damping-overview-card-title">{t('requests.heatmap.title')}</h3>
          <span className="damping-requests-card-sub">{t('requests.heatmap.subtitle')}</span>
        </div>
        <div className="damping-requests-chart-tabs" role="group" aria-label={t('requests.chart.metricAria')}>
          {(['tokens', 'calls'] as const).map(option => (
            <button
              key={option}
              type="button"
              className="damping-requests-chart-tab"
              aria-pressed={metric === option}
              onClick={() => { setMetric(option) }}
            >
              {t(option === 'tokens' ? 'requests.heatmap.tokens' : 'requests.heatmap.calls')}
            </button>
          ))}
        </div>
      </div>
      <div className="damping-requests-heatmap-scroll">
        <EChart
          className="damping-requests-heatmap-chart"
          ariaLabel={ariaLabel}
          style={{ height: 184, minWidth: 700 }}
          merge
          buildOption={(palette) => buildOption(heatmap, metric, t, palette)}
        />
      </div>
      <div className="damping-requests-heatmap-legend" aria-hidden="true">
        <span>{t('requests.heatmap.less')}</span>
        {[0, 1, 2, 3, 4].map(level => (
          <span
            key={level}
            className="damping-requests-heatmap-cell damping-requests-heatmap-legend-cell"
            data-level={level}
          />
        ))}
        <span>{t('requests.heatmap.more')}</span>
      </div>
      <div className="damping-overview-data">
        <button
          type="button"
          className="damping-overview-data-trigger"
          aria-haspopup="dialog"
          onClick={() => { setTableOpen(true) }}
        >
          {t('requests.heatmap.tableToggle')}
        </button>
      </div>
      <DataDialog
        open={tableOpen}
        onClose={() => { setTableOpen(false) }}
        title={t('requests.heatmap.tableToggle')}
        subtitle={t('requests.heatmap.title')}
        t={t}
      >
        {tableOpen && (
          <div className="damping-overview-table-wrap">
            <table className="damping-overview-table">
              <thead>
                <tr>
                  <th scope="col">{t('requests.heatmap.columnDay')}</th>
                  <th scope="col">{t('requests.heatmap.tokens')}</th>
                  <th scope="col">{t('requests.heatmap.calls')}</th>
                  {hasCost && <th scope="col">{t('requests.heatmap.cost')}</th>}
                </tr>
              </thead>
              <tbody>
                {heatmap.map(day => (
                  <tr key={day.day}>
                    <th scope="row">{formatHeatmapDate(day.day)}</th>
                    <td>{formatCount(day.tokens)}</td>
                    <td>{formatCount(day.calls)}</td>
                    {hasCost && (
                      <td>{typeof day.estimatedCost === 'number' ? formatCny(day.estimatedCost) : '—'}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataDialog>
    </section>
  )
}
