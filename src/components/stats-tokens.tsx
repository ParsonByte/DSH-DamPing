import { useState, type ReactElement } from 'react'
import type { ContextBreakdown, RequestRecord, Snapshot, SurfaceNode, TokenUsage } from '../core/context-types'
import { billedParts } from '../client/context-categories'
import { cacheHitPercent } from '../client/context-format'
import { numOf } from '../client/context-services'
import type { ViewKit } from '../client/context-viewkit'
import { IconDatabase } from './primitives'

import { SliceList } from './slice-list'
import type { DonutProps } from './donut'
import { tokenRowsOf } from './token-rows'
import { makeTokenStrip } from './token-strip'

const NO_USAGE: TokenUsage = { uncachedInputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }

export interface StatsTokensProps {
  usage: TokenUsage | null
  current: Snapshot['current']
  breakdown: ContextBreakdown | null
  generatedReasoning?: number
  generatedAnswerTokens?: number
  generatedCallTokens?: number
  locale?: string
  nodes?: readonly SurfaceNode[]
  requests?: readonly RequestRecord[]
  reserve?: boolean
}

export function makeStatsTokens(kit: ViewKit, Donut: (props: DonutProps) => ReactElement): (props: StatsTokensProps) => ReactElement {
  const { t, fmt } = kit
  const TokenStrip = makeTokenStrip(kit)
  return function StatsTokens(props: StatsTokensProps): ReactElement {
    const [hoverKey, setHoverKey] = useState<string | null>(null)
    const input = props.usage !== null
      ? numOf(props.usage.uncachedInputTokens) + numOf(props.usage.cacheReadTokens) + numOf(props.usage.cacheWriteTokens)
      : 0
    const output = props.usage !== null ? numOf(props.usage.outputTokens) : 0
    const total = input + output
    const hit = props.usage === null
      ? null
      : cacheHitPercent(numOf(props.usage.cacheReadTokens), input)
    const parts = billedParts(props.current, props.breakdown, props.usage ?? NO_USAGE, {
      reasoning: props.generatedReasoning,
      answers: props.generatedAnswerTokens,
      calls: props.generatedCallTokens,
    })
    const shown = parts.some(p => p.value > 0) ? parts.filter(p => p.value > 0) : parts
    const rows = tokenRowsOf(kit, shown, total)
    return (
      <div className="damping-context-card damping-context-col-donut damping-context-u-flex-1 damping-context-u-minw-360">
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <IconDatabase size={14} />
            {t('tokens.title')}
          </span>
          {hit !== null && (
            <span className="damping-context-card-rate" title={t('stats.cacheHitTip')}>{t('stats.cacheHit')} {hit}%</span>
          )}
        </div>
        <div className="damping-context-donut-row damping-context-u-flex damping-context-u-items-center damping-context-u-justify-start damping-context-u-gap-3 damping-context-u-minw-0 damping-context-u-card320-gap-2 damping-context-u-card240-flex-wrap">
          <Donut
            segments={shown}
            size={96}
            centerTop={props.usage === null ? '—' : fmt(total)}
            centerSub={t('tokens.total')}
            hoverKey={hoverKey}
            onHoverKey={setHoverKey}
          />
          <SliceList rows={rows} hoverKey={hoverKey} onHoverKey={setHoverKey} />
        </div>
        <TokenStrip
          usage={props.usage}
          current={props.current}
          breakdown={props.breakdown}
          generatedReasoning={props.generatedReasoning}
          generatedAnswerTokens={props.generatedAnswerTokens}
          generatedCallTokens={props.generatedCallTokens}
          locale={props.locale}
          nodes={props.nodes}
          requests={props.requests}
          reserve={props.reserve}
          hoverKey={hoverKey}
          onHoverKey={setHoverKey}
        />
      </div>
    )
  }
}
