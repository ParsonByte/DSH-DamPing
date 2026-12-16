import { useState, type ReactNode } from 'react'
import type { SessionsSnapshot } from '../core/sessions'
import {
  chartTooltip,
  chartTooltipRows,
  type ChartPalette,
} from '../core/chart-theme'
import type { EChartsCoreOption } from '../core/echarts'
import { formatCount } from '../core/overview-control'
import type { Translate } from '../core/types'
import { EChart } from './echart'

type ShapeMetric = 'messages' | 'toolCalls'

const SHAPE_LABELS = ['1–5', '6–15', '16–30', '31–60', '61–120', '121+'] as const

function buildOption(
  counts: readonly number[],
  metric: ShapeMetric,
  t: Translate,
): (palette: ChartPalette) => EChartsCoreOption {
  return (palette) => ({
    textStyle: { fontFamily: palette.fontFamily },
    grid: { left: 8, right: 8, top: 26, bottom: 6, containLabel: false },
    xAxis: {
      type: 'category',
      data: SHAPE_LABELS,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        interval: 0,
        color: palette.textTertiary,
        fontSize: 11,
        margin: 8,
        fontFamily: palette.fontFamily,
      },
    },
    yAxis: { type: 'value', show: false, min: 0 },
    tooltip: {
      ...chartTooltip(palette),
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: palette.track } },
      formatter: (params: unknown): string => {
        const first = (Array.isArray(params) ? params[0] : params) as { dataIndex?: number } | undefined
        const index = first?.dataIndex
        if (index === undefined || counts[index] === undefined) return ''
        return chartTooltipRows(palette, SHAPE_LABELS[index] ?? '', [
          [t('overview.kpi.sessions'), formatCount(counts[index] ?? 0)],
        ])
      },
    },
    series: [{
      type: 'bar',
      name: t(metric === 'messages' ? 'sessions.shape.messages' : 'sessions.shape.toolCalls'),
      data: counts,
      barMaxWidth: 44,
      barWidth: '48%',
      itemStyle: { color: palette.accent, borderRadius: [6, 6, 2, 2] },
      emphasis: { itemStyle: { color: palette.accent, opacity: 0.84 } },
      label: {
        show: true,
        position: 'top',
        color: palette.textSecondary,
        fontSize: 11,
        fontFamily: palette.fontFamily,
      },
      animationDuration: 420,
      animationEasing: 'cubicOut',
    }],
  })
}

export function SessionsShape({
  snapshot,
  t,
}: {
  readonly snapshot: SessionsSnapshot
  readonly t: Translate
}): ReactNode {
  const [metric, setMetric] = useState<ShapeMetric>('messages')
  const counts = snapshot.shape[metric]
  const summary = SHAPE_LABELS.map((label, index) =>
    `${label} ${t('sessions.shape.value', { count: formatCount(counts[index] ?? 0) })}`).join('；')
  return (
    <section className="damping-overview-card damping-sessions-shape" aria-label={t('sessions.shape.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('sessions.shape.title')}</h3>
        <div className="damping-overview-chart-tools">
          <div className="damping-requests-chart-tabs" role="group" aria-label={t('sessions.shape.metricAria')}>
            {(['messages', 'toolCalls'] as const).map(option => (
              <button
                key={option}
                type="button"
                className="damping-requests-chart-tab"
                aria-pressed={metric === option}
                onClick={() => { setMetric(option) }}
              >
                {t(option === 'messages' ? 'sessions.shape.messages' : 'sessions.shape.toolCalls')}
              </button>
            ))}
          </div>
          <span className="damping-overview-card-aside">
            {t('sessions.shape.value', { count: formatCount(snapshot.totals.sessions) })}
          </span>
        </div>
      </div>
      <EChart
        className="damping-sessions-shape-echart"
        ariaLabel={`${t('sessions.shape.aria')} · ${summary}`}
        style={{ height: 196 }}
        merge
        buildOption={buildOption(counts, metric, t)}
      />
      <p className="damping-sessions-shape-caption">
        {metric === 'messages'
          ? t('sessions.shape.captionMessages')
          : t('sessions.shape.captionToolCalls')}
      </p>
    </section>
  )
}
