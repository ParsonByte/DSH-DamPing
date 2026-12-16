import type { ReactElement } from 'react'
import { METRIC_TEXT, metricPercentLabel, type TimelineMetric } from '../client/context-timeline-metric'
import type { ViewKit } from '../client/context-viewkit'

interface MetricAxisProps {
  metric: TimelineMetric | null
  max: number | null
  kit: ViewKit
}

export function MetricAxis({ metric, max, kit }: MetricAxisProps): ReactElement | null {
  if (metric === null) return null
  const label = (value: number): string =>
    metric === 'duration' ? kit.fmtDuration(value) : metric === 'cache' ? metricPercentLabel(value) : kit.fmt(value)
  const at = (value: number): string => (max === null ? '—' : label(value))
  const top = max ?? 0
  const rows = [
    ['top', at(top)],
    ['q3', at(Math.round(top * 3 / 4))],
    ['mid', at(Math.round(top / 2))],
    ['q1', at(Math.round(top / 4))],
    ['bot', '0'],
  ] as const
  return (
    <div className="damping-context-axis damping-context-axis-r damping-context-axis-milestones" title={kit.t(METRIC_TEXT[metric].axis)}>
      <span className="damping-context-axis-sizer" aria-hidden="true">
        {rows.map(([row, text]) => <span key={row}>{text}</span>)}
      </span>
      {rows.map(([row, text]) => <span key={row} className={`damping-context-axis-${row}`}>{text}</span>)}
    </div>
  )
}
