import type { ContextBreakdown, ContextPressure, ContextTimeline, TokenUsage } from '../core/context-types'
import { contextBreakdownOf, contextPressureOf, projectionOf, tokenUsageOf, type SessionStandardProps } from './context-services'
import { useTimelineSource, type TimelineSource } from './context-timeline-source'

interface ContextSession {
  source: TimelineSource
  data: ContextTimeline | null
  pressure: ContextPressure | null
  breakdown: ContextBreakdown | null
  usage: TokenUsage | null
}

export function useContextSession(props: SessionStandardProps): ContextSession {
  const source = useTimelineSource(props)
  return {
    source,
    data: source.data,
    pressure: projectionOf(props, 'contextPressure', contextPressureOf),
    breakdown: projectionOf(props, 'contextBreakdown', contextBreakdownOf),
    usage: projectionOf(props, 'tokenUsage', tokenUsageOf),
  }
}
