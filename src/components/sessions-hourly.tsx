import { useState, type ReactNode } from 'react'
import type { SessionHourCell, SessionsSnapshot } from '../core/sessions'
import {
  chartTooltip,
  chartTooltipRows,
  withAlpha,
  type ChartPalette,
} from '../core/chart-theme'
import type { EChartsCoreOption } from '../core/echarts'
import { formatCount, formatTokenCount } from '../core/overview-control'
import type { Translate } from '../core/types'
import { DataDialog } from './data-dialog'
import { EChart } from './echart'

interface HourDatum {
  readonly value: [number, number, number]
  readonly cell: SessionHourCell
}

function weekdayKey(weekday: number): string {
  return `sessions.hourly.weekday.${weekday}`
}

function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`
}

function buildOption(snapshot: SessionsSnapshot, t: Translate): (palette: ChartPalette) => EChartsCoreOption {
  return (palette) => {
    const maxCalls = Math.max(1, ...snapshot.hourly.map(cell => cell.calls))
    const data: HourDatum[] = snapshot.hourly.map(cell => ({
      value: [cell.hour, cell.weekday, cell.calls],
      cell,
    }))
    return {
      textStyle: { fontFamily: palette.fontFamily },
      grid: { left: 30, right: 4, top: 18, bottom: 2, containLabel: false },
      xAxis: {
        type: 'category',
        data: Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0')),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          interval: (index: number) => index === 0 || index === 6 || index === 12 || index === 18,
          color: palette.textTertiary,
          fontSize: 12,
          margin: 6,
          fontFamily: palette.fontFamily,
        },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: [0, 1, 2, 3, 4, 5, 6].map(day => t(weekdayKey(day))),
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
        max: maxCalls,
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
          const datum = (params as { data?: HourDatum }).data
          if (datum === undefined) return ''
          const { cell } = datum
          return chartTooltipRows(palette, `${t(weekdayKey(cell.weekday))} ${hourLabel(cell.hour)}`, [
            [t('sessions.hourly.calls'), formatCount(cell.calls)],
            [t('requests.heatmap.tokens'), formatCount(cell.tokens)],
          ])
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
}

export function SessionsHourly({
  snapshot,
  t,
  hidden = false,
}: {
  readonly snapshot: SessionsSnapshot
  readonly t: Translate
  readonly hidden?: boolean
}): ReactNode {
  let busiest: SessionHourCell | null = null
  const [tableOpen, setTableOpen] = useState(false)
  for (const cell of snapshot.hourly) {
    if (cell.calls > 0 && (busiest === null || cell.calls > busiest.calls
      || (cell.calls === busiest.calls && (cell.weekday < busiest.weekday
        || (cell.weekday === busiest.weekday && cell.hour < busiest.hour))))) {
      busiest = cell
    }
  }
  const busiestText = busiest === null
    ? null
    : t('sessions.hourly.busiest', {
        day: t(weekdayKey(busiest.weekday)),
        time: hourLabel(busiest.hour),
      })
  const chartLabel = `${t('sessions.hourly.aria')}${busiestText === null ? '' : ` · ${busiestText}`}`
  return (
    <section
      className="damping-overview-card damping-sessions-hourly"
      aria-label={t('sessions.hourly.title')}
      hidden={hidden}
    >
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('sessions.hourly.title')}</h3>
        <span className="damping-overview-card-aside">{t('sessions.hourly.localCalls')}</span>
      </div>
      <div className="damping-sessions-hourly-scroll">
        <EChart
          className="damping-sessions-hourly-chart"
          ariaLabel={chartLabel}
          style={{ height: 178, minWidth: 320 }}
          merge
          buildOption={buildOption(snapshot, t)}
        />
      </div>
      <div className="damping-sessions-hourly-foot">
        <span>{busiestText ?? '—'}</span>
        <span className="damping-sessions-hourly-legend" aria-hidden="true">
          <span>{t('requests.heatmap.less')}</span>
          {[0, 1, 2, 3, 4].map(levelValue => (
            <span
              key={levelValue}
              className="damping-requests-heatmap-cell damping-sessions-hourly-legend-cell"
              data-level={levelValue}
            />
          ))}
          <span>{t('requests.heatmap.more')}</span>
        </span>
      </div>
      <div className="damping-overview-data">
        <button
          type="button"
          className="damping-overview-data-trigger"
          aria-haspopup="dialog"
          onClick={() => { setTableOpen(true) }}
        >
          {t('sessions.hourly.tableToggle')}
        </button>
      </div>
      <DataDialog
        open={tableOpen}
        onClose={() => { setTableOpen(false) }}
        title={t('sessions.hourly.tableToggle')}
        subtitle={t('sessions.hourly.title')}
        t={t}
      >
        {tableOpen && (
          <div className="damping-overview-table-wrap">
            <table className="damping-overview-table damping-sessions-hourly-table">
              <thead>
                <tr>
                  <th scope="col">{t('sessions.hourly.local')}</th>
                  {Array.from({ length: 24 }, (_, hour) => (
                    <th key={hour} scope="col">{String(hour).padStart(2, '0')}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 7 }, (_, weekday) => (
                  <tr key={weekday}>
                    <th scope="row">{t(weekdayKey(weekday))}</th>
                    {Array.from({ length: 24 }, (_, hour) => {
                      const cell = snapshot.hourly[weekday * 24 + hour]
                      return <td key={hour}>{formatCount(cell?.calls ?? 0)}</td>
                    })}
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
