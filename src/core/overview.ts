export const OVERVIEW_ROUTE = '/api/dsh-damping/overview'

export const OVERVIEW_RANGES = ['today', '24h', '7d', '30d', 'all'] as const

export type OverviewRangeId = (typeof OVERVIEW_RANGES)[number]
export type OverviewBucketUnit = 'hour' | 'day' | 'week'

export const OVERVIEW_DEFAULT_RANGE: OverviewRangeId = 'today'

export function isOverviewRangeId(value: unknown): value is OverviewRangeId {
  return typeof value === 'string' && (OVERVIEW_RANGES as readonly string[]).includes(value)
}

export interface OverviewUsageTotals {
  readonly tokens: number
  readonly inputTokens: number
  readonly outputTokens: number
  readonly cacheReadTokens: number
  readonly cacheWriteTokens: number
  readonly calls: number
  readonly sessions: number
  readonly models: number
  readonly cacheHitRate: number | null
  readonly estimatedCost?: number
  readonly cacheSavings?: number
}

export interface OverviewRangeMeta {
  readonly id: OverviewRangeId
  readonly from: number | null
  readonly to: number
  readonly unit: OverviewBucketUnit
}

export interface OverviewSeriesBucket {
  readonly start: number
  readonly end: number
  readonly tokens: number
  readonly calls: number
  readonly cost?: number
}

export interface OverviewModelSummary {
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
  readonly estimatedCost?: number
}

export interface OverviewSessionModelSummary {
  readonly provider: string
  readonly model: string
  readonly modelName: string | null
  readonly calls: number
  readonly tokens: number
}

export interface OverviewSessionSummary {
  readonly id: string
  readonly title: string | null
  readonly workspace: string | null
  readonly createdAt: number
  readonly lastUsedAt: number
  readonly calls: number
  readonly tokens: number
  readonly inputTokens: number
  readonly outputTokens: number
  readonly cacheReadTokens: number
  readonly cacheWriteTokens: number
  readonly models: readonly OverviewSessionModelSummary[]
  readonly estimatedCost?: number
}

export interface OverviewSnapshot {
  readonly generatedAt: number
  readonly range: OverviewRangeMeta
  readonly totals: OverviewUsageTotals
  readonly series: readonly OverviewSeriesBucket[]
  readonly models: readonly OverviewModelSummary[]
  readonly sessions: readonly OverviewSessionSummary[]
  readonly skippedSessions: number
  readonly previous?: OverviewUsageTotals
}
