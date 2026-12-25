export const GC_SCAN_ROUTE = '/api/dsh-damping/gc/scan'
export const GC_CLEAN_ROUTE = '/api/dsh-damping/gc/clean'

export const GC_SECTION_ID = 'damping-gc'
export const GC_SECTION_ORDER = 30

export const GC_BUCKET_IDS = ['cache', 'logs', 'temp', 'orphans'] as const
export type GcBucketId = (typeof GC_BUCKET_IDS)[number]

export type GcOrphanCheck = 'ok' | 'no-sessions' | 'unreadable'

export type GcFailureReason = 'permission' | 'missing' | 'space' | 'failed'

export interface GcUsageRow {
  readonly id: string
  readonly bytes: number
  readonly files: number
}

export interface GcUsage {
  readonly bytes: number
  readonly files: number
}

export interface GcBucket {
  readonly id: GcBucketId
  readonly bytes: number
  readonly files: number
}

export interface GcGarbage {
  readonly bytes: number
  readonly files: number
  readonly orphanCheck: GcOrphanCheck
  readonly buckets: readonly GcBucket[]
}

export interface GcReport {
  readonly home: string
  readonly generatedAt: number
  readonly total: GcUsage
  readonly categories: readonly GcUsageRow[]
  readonly types: readonly GcUsageRow[]
  readonly garbage: GcGarbage
}

export interface GcCleanFailure {
  readonly reason: GcFailureReason
}

export interface GcCleanResult {
  readonly freed: GcUsage
  readonly failed: readonly GcCleanFailure[]
  readonly scan: GcReport
}

export interface GcErrorBody {
  readonly error: string
}

export function isGcBucketId(value: unknown): value is GcBucketId {
  return typeof value === 'string' && (GC_BUCKET_IDS as readonly string[]).includes(value)
}
