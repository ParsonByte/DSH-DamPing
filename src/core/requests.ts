import type {
  OverviewRangeMeta,
  OverviewSeriesBucket,
  OverviewUsageTotals,
} from './overview.js'

export const REQUESTS_ROUTE = '/api/dsh-damping/requests'

export const REQUESTS_ROW_LIMIT = 200
export const REQUESTS_INITIAL_ROWS = 40
export const REQUESTS_HEATMAP_DAYS = 371

export interface RequestPerformanceSummary {
  readonly measuredCalls: number
  readonly firstTokenCalls: number
  readonly averageDurationMs: number | null
  readonly averageFirstTokenMs: number | null
  readonly averageSpeed: number | null
}

export interface RequestModelSummary {
  readonly provider: string
  readonly providerName: string | null
  readonly model: string
  readonly modelName: string | null
  readonly calls: number
  readonly tokens: number
  readonly inputTokens: number
  readonly outputTokens: number
  readonly cacheReadTokens: number
  readonly cacheWriteTokens: number
  readonly sessions: number
  readonly averageDurationMs: number | null
  readonly averageFirstTokenMs: number | null
  readonly speed: number | null
  readonly estimatedCost?: number
}

export interface RequestLogEntry {
  readonly id: string
  readonly time: number
  readonly sessionId: string
  readonly sessionTitle: string | null
  readonly workspace: string | null
  readonly provider: string
  readonly providerName: string | null
  readonly model: string
  readonly modelName: string | null
  readonly tokens: number
  readonly inputTokens: number
  readonly outputTokens: number
  readonly cacheReadTokens: number
  readonly cacheWriteTokens: number
  readonly cacheHitRate: number | null
  readonly durationMs: number | null
  readonly firstTokenMs: number | null
  readonly speed: number | null
  readonly estimatedCost?: number
}

export interface RequestHeatmapDay {
  readonly day: number
  readonly tokens: number
  readonly calls: number
  readonly estimatedCost?: number
}

export interface RequestsSnapshot {
  readonly generatedAt: number
  readonly range: OverviewRangeMeta
  readonly totals: OverviewUsageTotals
  readonly performance: RequestPerformanceSummary
  readonly series: readonly OverviewSeriesBucket[]
  readonly models: readonly RequestModelSummary[]
  readonly requests: readonly RequestLogEntry[]
  readonly heatmap: readonly RequestHeatmapDay[]
  readonly skippedSessions: number
}
