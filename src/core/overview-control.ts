import {
  isOverviewRangeId,
  OVERVIEW_ROUTE,
  type OverviewBucketUnit,
  type OverviewRangeId,
  type OverviewSnapshot,
} from './overview'

export const OVERVIEW_REQUEST_TIMEOUT_MS = 30_000
export const OVERVIEW_AUTO_REFRESH_MS = 15_000

export type OverviewErrorCode = 'network' | 'timeout' | 'unavailable' | 'invalid' | 'cancelled'

export type SnapshotResult<T> =
  | { readonly ok: true; readonly snapshot: T }
  | { readonly ok: false; readonly error: OverviewErrorCode }

export type OverviewResult = SnapshotResult<OverviewSnapshot>

export interface OverviewRequestOptions {
  readonly refresh?: boolean
  readonly signal?: AbortSignal
  readonly fetch?: (input: string, init?: RequestInit) => Promise<Response>
  readonly timeoutMs?: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function hasNumbers(record: Record<string, unknown>, keys: readonly string[]): boolean {
  return keys.every(key => isNumber(record[key]))
}

function isBucketUnit(value: unknown): value is OverviewBucketUnit {
  return value === 'hour' || value === 'day' || value === 'week'
}

function isModelSummary(value: unknown): boolean {
  if (!isRecord(value)) return false
  return typeof value['provider'] === 'string'
    && typeof value['model'] === 'string'
    && isStringOrNull(value['providerName'])
    && isStringOrNull(value['modelName'])
    && hasNumbers(value, ['calls', 'tokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'sessions'])
}

function isSessionModel(value: unknown): boolean {
  if (!isRecord(value)) return false
  return typeof value['provider'] === 'string'
    && typeof value['model'] === 'string'
    && isStringOrNull(value['modelName'])
    && hasNumbers(value, ['calls', 'tokens'])
}

function isSessionSummary(value: unknown): boolean {
  if (!isRecord(value)) return false
  return typeof value['id'] === 'string'
    && isStringOrNull(value['title'])
    && isStringOrNull(value['workspace'])
    && hasNumbers(value, ['createdAt', 'lastUsedAt', 'calls', 'tokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens'])
    && Array.isArray(value['models'])
    && value['models'].every(isSessionModel)
}

export function isOverviewSnapshot(value: unknown): value is OverviewSnapshot {
  if (!isRecord(value) || !isNumber(value['generatedAt']) || !isNumber(value['skippedSessions'])) return false
  const range = value['range']
  if (!isRecord(range) || !isOverviewRangeId(range['id']) || !isBucketUnit(range['unit'])) return false
  if (!(range['from'] === null || isNumber(range['from'])) || !isNumber(range['to'])) return false
  const totals = value['totals']
  if (!isRecord(totals)
    || !hasNumbers(totals, ['tokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'calls', 'sessions', 'models'])
    || !(totals['cacheHitRate'] === null || isNumber(totals['cacheHitRate']))) return false
  const series = value['series']
  if (!Array.isArray(series) || !series.every(point => isRecord(point) && hasNumbers(point, ['start', 'end', 'tokens', 'calls']))) return false
  const models = value['models']
  if (!Array.isArray(models) || !models.every(isModelSummary)) return false
  const sessions = value['sessions']
  return Array.isArray(sessions) && sessions.every(isSessionSummary)
}

export async function requestSnapshot<T>(
  route: string,
  range: OverviewRangeId,
  validate: (value: unknown) => value is T,
  options: OverviewRequestOptions = {},
): Promise<SnapshotResult<T>> {
  const callerSignal = options.signal
  const aborted = (): boolean => callerSignal?.aborted === true
  if (aborted()) return { ok: false, error: 'cancelled' }
  const fetcher = options.fetch ?? ((input: string, init?: RequestInit) => globalThis.fetch(input, init))
  const controller = new AbortController()
  let timedOut = false
  const timeoutMs = options.timeoutMs ?? OVERVIEW_REQUEST_TIMEOUT_MS
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const forwardAbort = (): void => { controller.abort() }
  callerSignal?.addEventListener('abort', forwardAbort, { once: true })
  try {
    const query = `range=${encodeURIComponent(range)}${options.refresh === true ? '&refresh=1' : ''}`
    let response: Response
    try {
      response = await fetcher(`${route}?${query}`, {
        method: 'GET',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
        signal: controller.signal,
      })
    } catch {
      if (aborted()) return { ok: false, error: 'cancelled' }
      if (timedOut) return { ok: false, error: 'timeout' }
      return { ok: false, error: 'network' }
    }
    if (!response.ok) return { ok: false, error: 'unavailable' }
    let body: unknown
    try {
      body = await response.json()
    } catch {
      if (aborted()) return { ok: false, error: 'cancelled' }
      if (timedOut) return { ok: false, error: 'timeout' }
      return { ok: false, error: 'invalid' }
    }
    if (!validate(body)) return { ok: false, error: 'invalid' }
    return { ok: true, snapshot: body }
  } finally {
    clearTimeout(timer)
    callerSignal?.removeEventListener('abort', forwardAbort)
  }
}

export async function requestOverviewSnapshot(
  range: OverviewRangeId,
  options: OverviewRequestOptions = {},
): Promise<OverviewResult> {
  return await requestSnapshot(OVERVIEW_ROUTE, range, isOverviewSnapshot, options)
}

export function formatTokenCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  const units: readonly (readonly [number, string])[] = [
    [1_000_000_000, 'B'],
    [1_000_000, 'M'],
    [1_000, 'K'],
  ]
  for (const [threshold, suffix] of units) {
    if (value >= threshold) {
      return `${(value / threshold).toFixed(1).replace(/\.0$/u, '')}${suffix}`
    }
  }
  return String(Math.round(value))
}

export function formatPercentage(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  return `${(Math.max(0, Math.min(1, value)) * 100).toFixed(2)}%`
}

export function formatCount(value: number): string {
  return Math.max(0, Math.round(value)).toLocaleString()
}

export function formatShare(tokens: number, total: number): string {
  if (!(total > 0) || tokens <= 0) return '0%'
  return `${Math.round((tokens / total) * 1000) / 10}%`
}

export function formatCny(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  if (value === 0) return '¥0.00'
  if (value > 0 && value < 0.01) return '<¥0.01'
  if (value < 1000) return `¥${value.toFixed(2)}`
  return `¥${Math.round(value).toLocaleString('en-US')}`
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatClock(time: number): string {
  const date = new Date(time)
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function formatDateTime(time: number): string {
  const date = new Date(time)
  return `${date.getMonth() + 1}/${date.getDate()} ${formatClock(time)}`
}

export function formatBucketLabel(time: number, unit: OverviewBucketUnit): string {
  const date = new Date(time)
  if (unit === 'hour') return `${pad2(date.getHours())}:00`
  return `${date.getMonth() + 1}/${date.getDate()}`
}

export function formatBucketDetail(time: number, unit: OverviewBucketUnit): string {
  const date = new Date(time)
  if (unit === 'hour') return `${date.getMonth() + 1}/${date.getDate()} ${pad2(date.getHours())}:00`
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}
