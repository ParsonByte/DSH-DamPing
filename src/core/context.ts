export const CONTEXT_ROUTE = '/api/dsh-damping/context'
export const CONTEXT_TIMELINE_LIMIT = 200

export type ContextCategoryId = 'system' | 'tools' | 'toolResults' | 'conversation' | 'remaining'
export type ContextItemKind = 'system' | 'tools' | 'toolResult' | 'conversation'

export interface ContextCategory {
  readonly id: ContextCategoryId
  readonly tokens: number
}

export interface ContextItem {
  readonly id: string
  readonly kind: ContextItemKind
  readonly name: string | null
  readonly turn: number | null
  readonly tokens: number
  readonly calls: number | null
}

export interface ContextRequestPoint {
  readonly id: string
  readonly time: number
  readonly promptTokens: number
  readonly outputTokens: number
  readonly cacheHitRate: number | null
  readonly estimatedCost?: number
}

export interface ContextWindowSummary {
  readonly sessionId: string
  readonly title: string | null
  readonly workspace: string | null
  readonly provider: string
  readonly providerName: string | null
  readonly model: string
  readonly modelName: string | null
  readonly contextWindow: number
  readonly usedTokens: number
  readonly remainingTokens: number
  readonly usedShare: number
  readonly cacheHitRate: number | null
  readonly latestRequestAt: number
  readonly requestCount: number
  readonly categories: readonly ContextCategory[]
  readonly items: readonly ContextItem[]
  readonly requests: readonly ContextRequestPoint[]
  readonly estimatedCost?: number
}

export interface ContextSessionOption {
  readonly id: string
  readonly title: string | null
  readonly workspace: string | null
  readonly lastUsedAt: number
  readonly contextWindow: number
  readonly usedTokens: number
}

export interface ContextSnapshot {
  readonly generatedAt: number
  readonly sessions: readonly ContextSessionOption[]
  readonly current: ContextWindowSummary | null
  readonly skippedSessions: number
}
