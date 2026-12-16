import { useState, type ReactNode } from 'react'
import type { OverviewBucketUnit, OverviewSeriesBucket } from '../core/overview'
import {
  chartTooltip,
  chartTooltipRows,
  withAlpha,
  type ChartPalette,
} from '../core/chart-theme'
import type { EChartsCoreOption } from '../core/echarts'
import {
  formatBucketDetail,
  formatBucketLabel,
  formatCny,
  formatCount,
} from '../core/overview-control'
import type { Translate } from '../core/types'
import { EChart } from './echart'
import { DataDialog } from './data-dialog'

export type UsageBucketMetric = 'tokens' | 'calls' | 'cost'

export interface UsageBucketChartProps {
  readonly series: readonly OverviewSeriesBucket[]
  readonly unit: OverviewBucketUnit
  readonly metric: UsageBucketMetric
  readonly title: string
  readonly ariaLabel: string
  readonly formatValue: (value: number) => string
  readonly controls?: ReactNode
  readonly t: Translate
}

function axisIndexes(count: number): number[] {
  if (count <= 4) return Array.from({ length: count }, (_, index) => index)
  const last = count - 1
  return [...new Set([0, Math.round(last / 3), Math.round((last * 2) / 3), last])]
}

function metricValue(bucket: OverviewSeriesBucket, metric: UsageBucketMetric): number {
  if (metric === 'tokens') return bucket.tokens
  if (metric === 'cost') return bucket.cost ?? 0
  return bucket.calls
}

function buildOption(
  series: readonly OverviewSeriesBucket[],
  metric: UsageBucketMetric,
  unit: OverviewBucketUnit,
  t: Translate,
): (palette: ChartPalette) => EChartsCoreOption {
  return (palette) => {
    const values = series.map(bucket => metricValue(bucket, metric))
    const visibleLabels = new Set(axisIndexes(series.length))
    const tooltip = chartTooltip(palette)
    return {
      textStyle: { fontFamily: palette.fontFamily },
      grid: { left: 4, right: 4, top: 14, bottom: 4, containLabel: true },
      xAxis: {
        type: 'category',
        data: series.map(bucket => formatBucketLabel(bucket.start, unit)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          interval: (index: number) => visibleLabels.has(index),
          color: palette.textTertiary,
          fontSize: 12,
          margin: 10,
          fontFamily: palette.fontFamily,
        },
      },
      yAxis: {
        type: 'value',
        show: false,
        min: 0,
      },
      tooltip: {
        ...tooltip,
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
          shadowStyle: { color: withAlpha(palette.accent, palette.dark ? 0.1 : 0.06) },
        },
        formatter: (params: unknown): string => {
          const first = (Array.isArray(params) ? params[0] : params) as { dataIndex?: number } | undefined
          const bucket = first?.dataIndex === undefined ? undefined : series[first.dataIndex]
          if (bucket === undefined) return ''
          const rows: [string, string][] = [
            [t('overview.chart.columnTokens'), formatCount(bucket.tokens)],
            [t('overview.chart.columnCalls'), formatCount(bucket.calls)],
          ]
          if (typeof bucket.cost === 'number') {
            rows.push([t('requests.chart.cost'), formatCny(bucket.cost)])
          }
          return chartTooltipRows(palette, formatBucketDetail(bucket.start, unit), rows)
        },
      },
      series: [{
        type: 'bar',
        name: metric === 'tokens'
          ? t('overview.chart.columnTokens')
          : metric === 'cost'
            ? t('requests.chart.cost')
            : t('overview.chart.columnCalls'),
        data: values,
        barMaxWidth: 34,
        barWidth: '60%',
        showBackground: true,
        backgroundStyle: {
          color: withAlpha(palette.accent, palette.dark ? 0.1 : 0.07),
          borderRadius: [5, 5, 2, 2],
        },
        itemStyle: {
          color: palette.accent,
          opacity: 0.9,
          borderRadius: [5, 5, 2, 2],
        },
        emphasis: {
          itemStyle: { color: palette.accent, opacity: 1 },
        },
      }],
    }
  }
}

export function UsageBucketChart({
  series,
  unit,
  metric,
  title,
  ariaLabel,
  formatValue,
  controls,
  t,
}: UsageBucketChartProps): ReactNode {
  const peak = series.reduce((max, bucket) => Math.max(max, metricValue(bucket, metric)), 0)
  const peakLabel = t('overview.chart.peak', { value: formatValue(peak) })
  const hasCost = series.some(bucket => typeof bucket.cost === 'number')
  const [tableOpen, setTableOpen] = useState(false)
  return (
    <section className="damping-overview-card damping-overview-chart" aria-label={title}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{title}</h3>
        <div className="damping-overview-chart-tools">
          {controls}
          <span className="damping-overview-card-aside">{peakLabel}</span>
        </div>
      </div>
      <EChart
        className="damping-overview-chart-canvas"
        ariaLabel={`${ariaLabel} · ${peakLabel}`}
        style={{ height: 176 }}
        merge
        buildOption={buildOption(series, metric, unit, t)}
      />
      <div className="damping-overview-data">
        <button
          type="button"
          className="damping-overview-data-trigger"
          aria-haspopup="dialog"
          onClick={() => { setTableOpen(true) }}
        >
          {t('overview.chart.tableToggle')}
        </button>
      </div>
      <DataDialog
        open={tableOpen}
        onClose={() => { setTableOpen(false) }}
        title={t('overview.chart.tableToggle')}
        subtitle={title}
        t={t}
      >
        {tableOpen && (
          <div className="damping-overview-table-wrap">
            <table className="damping-overview-table">
              <thead>
                <tr>
                  <th scope="col">{t('overview.chart.columnTime')}</th>
                  <th scope="col">{t('overview.chart.columnTokens')}</th>
                  <th scope="col">{t('overview.chart.columnCalls')}</th>
                  {hasCost && <th scope="col">{t('requests.kpi.estimatedCost')}</th>}
                </tr>
              </thead>
              <tbody>
                {series.map(bucket => (
                  <tr key={bucket.start}>
                    <th scope="row">{formatBucketDetail(bucket.start, unit)}</th>
                    <td>{formatCount(bucket.tokens)}</td>
                    <td>{formatCount(bucket.calls)}</td>
                    {hasCost && (
                      <td>{typeof bucket.cost === 'number' ? formatCny(bucket.cost) : '—'}</td>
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
