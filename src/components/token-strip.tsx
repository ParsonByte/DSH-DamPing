import { useMemo, type ReactElement } from 'react'
import type { ContextBreakdown, RequestRecord, Snapshot, SurfaceNode, TokenUsage } from '../core/context-types'
import { RING_COLOR } from '../client/context-categories'
import type { ViewKit } from '../client/context-viewkit'
import { DuneReserve, DuneStrip, type DuneBand } from './dune-strip'
import { tokenLabelOf } from './token-rows'
import { tokenSequenceOf, type TokenSequenceInput, type TokenSequenceSlice } from '../client/context-token-sequence'

export interface TokenStripProps {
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
  hoverKey?: string | null
  onHoverKey?: (key: string | null) => void
}

export function tokenSliceTipOf(kit: ViewKit, slice: TokenSequenceSlice): string {
  const { t, fmt } = kit
  const meta: string[] = []
  if (slice.generated === true) meta.push(t('tokens.generated'))
  if (slice.hint !== undefined) meta.push(slice.hint)
  if (slice.turn !== undefined && slice.step !== undefined) meta.push(t('tip.stepAt', { t: slice.turn, s: slice.step }))
  const label = tokenLabelOf(kit, slice.key)
  return `${label}${meta.length > 0 ? ` · ${meta.join(' · ')}` : ''} ≈${fmt(slice.value)}`
}

export function tokenBandsOf(kit: ViewKit, input: TokenSequenceInput): DuneBand[] {
  return tokenSequenceOf(input).map(slice => ({
    key: slice.key,
    value: slice.value,
    color: RING_COLOR[slice.key],
    tip: tokenSliceTipOf(kit, slice),
  }))
}

export function makeTokenStrip(kit: ViewKit): (props: TokenStripProps) => ReactElement | null {
  const { t } = kit
  return function TokenStrip(props: TokenStripProps): ReactElement | null {
    const bands = useMemo<DuneBand[]>(() => tokenBandsOf(kit, {
      usage: props.usage,
      current: props.current,
      breakdown: props.breakdown,
      generated: {
        reasoning: props.generatedReasoning,
        answers: props.generatedAnswerTokens,
        calls: props.generatedCallTokens,
      },
      nodes: props.nodes,
      requests: props.requests,
    }), [
      kit, props.usage, props.current, props.breakdown, props.generatedReasoning,
      props.generatedAnswerTokens, props.generatedCallTokens, props.locale, props.nodes, props.requests,
    ])
    if (bands.length === 0) return props.reserve === true ? <DuneReserve /> : null
    return (
      <DuneStrip
        bands={bands}
        ariaLabel={t('tokens.strip')}
        hoverKey={props.hoverKey}
        onHoverKey={props.onHoverKey}
      />
    )
  }
}
