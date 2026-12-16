import type {
  OverviewRangeMeta,
  OverviewUsageTotals,
} from './overview.js'

export const SESSIONS_ROUTE = '/api/dsh-damping/sessions'

export const SESSION_TOOL_LIMIT = 8
export const SESSION_SHAPE_BINS = 6

export interface SessionProjectUsage {
  readonly workspace: string | null
  readonly sessions: number
  readonly calls: number
  readonly tokens: number
  readonly estimatedCost?: number
}

export interface SessionModelUsage {
  readonly provider: string
  readonly providerName: string | null
  readonly model: string
  readonly modelName: string | null
  readonly calls: number
  readonly sessions: number
  readonly tokens: number
  readonly estimatedCost?: number
}

export interface SessionToolUsage {
  readonly name: string
  readonly calls: number
  readonly sessions: number
}

export interface SessionHourCell {
  readonly weekday: number
  readonly hour: number
  readonly calls: number
  readonly tokens: number
  readonly estimatedCost?: number
}

export interface SessionShape {
  readonly messages: readonly number[]
  readonly toolCalls: readonly number[]
}

export interface SessionModelRef {
  readonly provider: string
  readonly providerName: string | null
  readonly model: string
  readonly modelName: string | null
  readonly calls: number
  readonly tokens: number
  readonly estimatedCost?: number
}

export interface SessionUsageEntry {
  readonly id: string
  readonly title: string | null
  readonly workspace: string | null
  readonly firstUsedAt: number
  readonly lastUsedAt: number
  readonly activeMs: number
  readonly calls: number
  readonly toolCalls: number
  readonly tokens: number
  readonly estimatedCost?: number
  readonly inputTokens: number
  readonly outputTokens: number
  readonly cacheReadTokens: number
  readonly cacheWriteTokens: number
  readonly cacheHitRate: number | null
  readonly models: readonly SessionModelRef[]
}

export interface SessionsSnapshot {
  readonly generatedAt: number
  readonly range: OverviewRangeMeta
  readonly totals: OverviewUsageTotals
  readonly duration: {
    readonly activeMs: number
    readonly activeDays: number
  }
  readonly tokenDistribution: {
    readonly median: number
    readonly p90: number
  }
  readonly projects: readonly SessionProjectUsage[]
  readonly models: readonly SessionModelUsage[]
  readonly tools: readonly SessionToolUsage[]
  readonly toolCalls: number
  readonly toolSessions: number
  readonly otherToolCalls: number
  readonly hourly: readonly SessionHourCell[]
  readonly shape: SessionShape
  readonly topSessions: readonly SessionUsageEntry[]
  readonly sessions: readonly SessionUsageEntry[]
  readonly skippedSessions: number
}
