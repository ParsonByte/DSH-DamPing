import type { ReactNode } from 'react'
import type {
  ContextCategoryId,
  ContextItem,
  ContextWindowSummary,
} from '../core/context'
import {
  chartTooltip,
  chartTooltipRows,
  withAlpha,
  type ChartPalette,
} from '../core/chart-theme'
import { echarts, type EChartsCoreOption } from '../core/echarts'
import {
  formatCount,
  formatCny,
  formatDateTime,
  formatPercentage,
  formatShare,
  formatTokenCount,
} from '../core/overview-control'
import type { Translate } from '../core/types'
import { EChart } from './echart'

export type ContextTimelineMetric = 'prompt' | 'output' | 'cache'

const CATEGORY_KEYS: Record<ContextCategoryId, string> = {
  system: 'context.category.system',
  tools: 'context.category.tools',
  toolResults: 'context.category.toolResults',
  conversation: 'context.category.conversation',
  remaining: 'context.category.remaining',
}

function categoryColor(id: ContextCategoryId, palette: ChartPalette): string {
  if (id === 'system') return withAlpha(palette.accent, 0.26)
  if (id === 'tools') return withAlpha(palette.accent, 0.5)
  if (id === 'toolResults') return withAlpha(palette.warn, 0.48)
  if (id === 'conversation') return withAlpha(palette.accent, 0.74)
  return palette.track
}

interface ContextTreemapNode {
  readonly id: string
  readonly name: string
  readonly value: number
  readonly itemStyle: { readonly color: string }
  readonly label?: { readonly show: boolean }
  readonly children?: readonly ContextTreemapNode[]
}

function categoryBase(id: ContextCategoryId, palette: ChartPalette): string {
  if (id === 'tools') return palette.success
  if (id === 'toolResults') return palette.warn
  return palette.accent
}

function categoryFill(id: ContextCategoryId, palette: ChartPalette, alpha: number): string {
  return withAlpha(categoryBase(id, palette), alpha)
}

function contextItemCategory(kind: ContextItem['kind']): ContextCategoryId {
  return kind === 'toolResult' ? 'toolResults' : kind
}

function contextItemLabel(item: ContextItem, t: Translate): string {
  if (item.kind === 'system') return t('context.category.system')
  if (item.kind === 'tools') return t('context.items.tools')
  if (item.kind === 'conversation') return t('context.items.turn', { turn: String(item.turn ?? 0) })
  return item.name === null || item.name === 'unknown' ? t('context.items.unknownTool') : item.name
}

export function ContextCompositionChart({
  current,
  t,
}: {
  readonly current: ContextWindowSummary
  readonly t: Translate
}): ReactNode {
  const contentCategories = current.categories.filter(category =>
    category.id !== 'remaining' && category.tokens > 0)
  const ariaLabel = `${t('context.window.title')} · ${contentCategories
    .map(category => `${t(CATEGORY_KEYS[category.id])} ${formatTokenCount(category.tokens)}`)
    .join(' · ')} · ${t('context.composition.scope', {
      remaining: formatTokenCount(current.remainingTokens),
  })}`
  const buildOption = (palette: ChartPalette): EChartsCoreOption => {
    const labelMinTokens = Math.max(1, current.usedTokens * 0.06)
    const nodes: ContextTreemapNode[] = contentCategories.map((category) => {
      const items = current.items.filter(item =>
        item.tokens > 0 && contextItemCategory(item.kind) === category.id)
      if (items.length <= 1) {
        const leaf = items[0]
        return {
          id: category.id,
          name: leaf === undefined ? t(CATEGORY_KEYS[category.id]) : contextItemLabel(leaf, t),
          value: category.tokens,
          itemStyle: { color: categoryFill(category.id, palette, category.id === 'system' ? 0.3 : 0.55) },
          ...(category.tokens >= labelMinTokens ? {} : { label: { show: false } }),
        }
      }
      const children: ContextTreemapNode[] = items.map((item, index) => {
        const ratio = items.length <= 1 ? 0.5 : index / (items.length - 1)
        const alpha = category.id === 'toolResults'
          ? 0.26 + ratio * 0.44
          : 0.32 + ratio * 0.4
        return {
          id: `${category.id}:${item.id}`,
          name: contextItemLabel(item, t),
          value: item.tokens,
          itemStyle: { color: categoryFill(category.id, palette, alpha) },
          ...(item.tokens >= labelMinTokens ? {} : { label: { show: false } }),
        }
      })
      return {
        id: category.id,
        name: t(CATEGORY_KEYS[category.id]),
        value: category.tokens,
        itemStyle: { color: categoryFill(category.id, palette, 0.18) },
        children,
      }
    })
    const labelFormatter = (params: unknown): string => {
      const datum = params as { name?: string; value?: unknown }
      return `${datum.name ?? ''}\n${formatTokenCount(Number(datum.value ?? 0))}`
    }
    return {
      textStyle: { fontFamily: palette.fontFamily },
      tooltip: {
        ...chartTooltip(palette),
        trigger: 'item',
        formatter: (params: unknown): string => {
          const info = params as { value?: unknown; treePathInfo?: readonly { name?: string }[] }
          const path = (info.treePathInfo ?? [])
            .map(entry => entry.name)
            .filter((name): name is string => typeof name === 'string' && name !== '')
          const value = Number(info.value ?? 0)
          return chartTooltipRows(palette, path.join(' / ') || t('context.composition.title'), [
            [t('requests.kpi.tokens'), formatTokenCount(value)],
            [t('context.column.share'), formatShare(value, current.usedTokens)],
          ])
        },
      },
      series: [{
        type: 'treemap',
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
        visibleMin: 0,
        itemStyle: {
          borderColor: palette.surface,
          borderWidth: 3,
          gapWidth: 4,
          borderRadius: 8,
        },
        levels: [
          { itemStyle: { borderWidth: 0, gapWidth: 6 } },
          {
            itemStyle: { borderWidth: 0, gapWidth: 4 },
            upperLabel: { show: false },
            label: {
              show: true,
              color: palette.text,
              fontSize: 12,
              lineHeight: 16,
              fontFamily: palette.fontFamily,
              formatter: labelFormatter,
            },
          },
          {
            itemStyle: {
              borderWidth: 2,
              borderColor: palette.surface,
              gapWidth: 2,
              borderRadius: 6,
            },
            label: {
              show: true,
              color: palette.text,
              fontSize: 12,
              lineHeight: 14,
              overflow: 'truncate',
              ellipsis: '…',
              fontFamily: palette.fontFamily,
              formatter: labelFormatter,
            },
          },
        ],
        label: { show: true, formatter: labelFormatter },
        emphasis: { itemStyle: { borderColor: palette.textSecondary, borderWidth: 2 } },
        data: nodes,
      }],
    }
  }
  return (
    <EChart
      key={current.sessionId}
      className="damping-context-map-chart"
      ariaLabel={ariaLabel}
      style={{ height: 238 }}
      merge
      buildOption={buildOption}
    />
  )
}

export function ContextTimelineChart({
  current,
  metric,
  t,
}: {
  readonly current: ContextWindowSummary
  readonly metric: ContextTimelineMetric
  readonly t: Translate
}): ReactNode {
  const requests = current.requests
  const latest = requests[requests.length - 1]
  const ariaLabel = metric === 'prompt'
    ? `${t('context.timeline.aria')} · ${t('context.timeline.summary', {
        prompt: formatTokenCount(latest?.promptTokens ?? 0),
        output: formatTokenCount(latest?.outputTokens ?? 0),
      })}`
    : metric === 'output'
      ? `${t('context.timeline.aria')} · ${t('context.timeline.outputSummary', {
          output: formatTokenCount(latest?.outputTokens ?? 0),
        })}`
      : `${t('context.timeline.aria')} · ${formatPercentage(latest?.cacheHitRate ?? null)}`
  const buildOption = (palette: ChartPalette): EChartsCoreOption => {
    const values = requests.map(request => metric === 'prompt'
      ? request.promptTokens
      : metric === 'output'
        ? request.outputTokens
        : request.cacheHitRate ?? 0)
    const accent = metric === 'prompt' ? palette.accent : metric === 'output' ? palette.success : palette.warn
    const labelled = new Set(requests.length <= 2
      ? requests.map((_, index) => index)
      : [0, Math.floor((requests.length - 1) / 2), requests.length - 1])
    const seriesData = values.map((value, index) => index === values.length - 1
      ? {
          value,
          symbolSize: 8,
          label: {
            show: true,
            position: 'top',
            distance: 6,
            formatter: metric === 'cache' ? formatPercentage(value) : formatTokenCount(value),
            color: palette.textSecondary,
            fontSize: 12,
            fontFamily: palette.fontFamily,
          },
        }
      : value)
    return {
    textStyle: { fontFamily: palette.fontFamily },
    grid: { left: 4, right: 12, top: 20, bottom: 4, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        interval: (index: number) => labelled.has(index),
        formatter: (value: string) => {
          const time = Number(value)
          return Number.isFinite(time) ? formatDateTime(time) : value
        },
        color: palette.textSecondary,
        fontSize: 12,
        margin: 10,
        fontFamily: palette.fontFamily,
      },
      data: requests.map(request => request.time),
    },
    yAxis: {
      type: 'value',
      min: 0,
      ...(metric === 'cache' ? { max: 1 } : {}),
      show: true,
      splitNumber: 2,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: palette.textSecondary,
        fontSize: 12,
        formatter: (value: number) => metric === 'cache'
          ? `${Math.round(value * 100)}%`
          : formatTokenCount(value),
        fontFamily: palette.fontFamily,
      },
      splitLine: { lineStyle: { color: palette.grid } },
    },
    tooltip: {
      ...chartTooltip(palette),
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: palette.border, width: 1, type: 'dashed' } },
      formatter: (params: unknown): string => {
        const first = (Array.isArray(params) ? params[0] : params) as { dataIndex?: number } | undefined
        const point = first?.dataIndex === undefined ? undefined : requests[first.dataIndex]
        if (point === undefined) return ''
        return chartTooltipRows(palette, formatDateTime(point.time), [
          [t('requests.list.input'), formatCount(point.promptTokens)],
          [t('requests.list.output'), formatCount(point.outputTokens)],
          [t('requests.list.cacheHit'), formatPercentage(point.cacheHitRate)],
          ...(typeof point.estimatedCost === 'number'
            ? [[t('requests.list.cost'), formatCny(point.estimatedCost)] as [string, string]]
            : []),
        ])
      },
    },
    series: [{
      type: 'line',
      data: seriesData,
      smooth: 0.25,
      showSymbol: true,
      symbol: 'circle',
      symbolSize: 4,
      label: { show: false },
      lineStyle: { color: accent, width: 2 },
      itemStyle: { color: accent },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: withAlpha(accent, palette.dark ? 0.38 : 0.28) },
          { offset: 1, color: withAlpha(accent, 0.01) },
        ]),
      },
      emphasis: { focus: 'series' },
    }],
    }
  }
  return (
    <EChart
      className="damping-context-timeline-chart"
      ariaLabel={ariaLabel}
      style={{ height: 128 }}
      merge
      buildOption={buildOption}
    />
  )
}
