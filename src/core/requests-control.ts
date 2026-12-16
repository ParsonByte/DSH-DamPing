import {
  isOverviewRangeId,
  type OverviewBucketUnit,
  type OverviewRangeId,
} from './overview'
import {
  REQUESTS_HEATMAP_DAYS,
  REQUESTS_ROUTE,
  REQUESTS_ROW_LIMIT,
  type RequestsSnapshot,
} from './requests'
import {
  requestSnapshot,
  type OverviewRequestOptions,
  type SnapshotResult,
} from './overview-control'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isNumberOrNull(value: unknown): value is number | null {
  return value === null || isNumber(value)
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

function isRangeMeta(value: unknown): boolean {
  if (!isRecord(value)) return false
  return isOverviewRangeId(value['id'])
    && isBucketUnit(value['unit'])
    && (value['from'] === null || isNumber(value['from']))
    && isNumber(value['to'])
}

function isTotals(value: unknown): boolean {
  if (!isRecord(value)) return false
  return hasNumbers(value, [
    'tokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens',
    'calls', 'sessions', 'models',
  ]) && isNumberOrNull(value['cacheHitRate'])
}

function isPerformance(value: unknown): boolean {
  if (!isRecord(value)) return false
  return hasNumbers(value, ['measuredCalls', 'firstTokenCalls'])
    && isNumberOrNull(value['averageDurationMs'])
    && isNumberOrNull(value['averageFirstTokenMs'])
    && isNumberOrNull(value['averageSpeed'])
}

function isSeriesBucket(value: unknown): boolean {
  return isRecord(value) && hasNumbers(value, ['start', 'end', 'tokens', 'calls'])
}

function isModel(value: unknown): boolean {
  if (!isRecord(value)) return false
  return typeof value['provider'] === 'string'
    && isStringOrNull(value['providerName'])
    && typeof value['model'] === 'string'
    && isStringOrNull(value['modelName'])
    && hasNumbers(value, [
      'calls', 'tokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'sessions',
    ])
    && isNumberOrNull(value['averageDurationMs'])
    && isNumberOrNull(value['averageFirstTokenMs'])
    && isNumberOrNull(value['speed'])
}

function isRequest(value: unknown): boolean {
  if (!isRecord(value)) return false
  return typeof value['id'] === 'string'
    && isNumber(value['time'])
    && typeof value['sessionId'] === 'string'
    && isStringOrNull(value['sessionTitle'])
    && isStringOrNull(value['workspace'])
    && typeof value['provider'] === 'string'
    && isStringOrNull(value['providerName'])
    && typeof value['model'] === 'string'
    && isStringOrNull(value['modelName'])
    && hasNumbers(value, ['tokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens'])
    && isNumberOrNull(value['cacheHitRate'])
    && isNumberOrNull(value['durationMs'])
    && isNumberOrNull(value['firstTokenMs'])
    && isNumberOrNull(value['speed'])
}

function isHeatmapDay(value: unknown): boolean {
  return isRecord(value) && hasNumbers(value, ['day', 'tokens', 'calls'])
}

export function isRequestsSnapshot(value: unknown): value is RequestsSnapshot {
  if (!isRecord(value) || !isNumber(value['generatedAt']) || !isNumber(value['skippedSessions'])) return false
  if (!isRangeMeta(value['range']) || !isTotals(value['totals']) || !isPerformance(value['performance'])) return false
  const series = value['series']
  if (!Array.isArray(series) || !series.every(isSeriesBucket)) return false
  const models = value['models']
  if (!Array.isArray(models) || !models.every(isModel)) return false
  const requests = value['requests']
  if (!Array.isArray(requests) || requests.length > REQUESTS_ROW_LIMIT || !requests.every(isRequest)) return false
  const heatmap = value['heatmap']
  return Array.isArray(heatmap)
    && heatmap.length === REQUESTS_HEATMAP_DAYS
    && heatmap.every(isHeatmapDay)
}

export async function requestRequestsSnapshot(
  range: OverviewRangeId,
  options: OverviewRequestOptions = {},
): Promise<SnapshotResult<RequestsSnapshot>> {
  return await requestSnapshot(REQUESTS_ROUTE, range, isRequestsSnapshot, options)
}

export function formatDurationMs(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0) return '—'
  if (value < 1000) return `${Math.round(value)}ms`
  if (value < 60_000) return `${(value / 1000).toFixed(1)}s`
  const minutes = Math.floor(value / 60_000)
  const seconds = Math.round((value % 60_000) / 1000)
  return `${minutes}m${seconds}s`
}

export function formatSpeed(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0) return '—'
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/u, '')}K token/s`
  if (value >= 100) return `${Math.round(value).toLocaleString()} token/s`
  if (value >= 10) return `${value.toFixed(1)} token/s`
  return `${value.toFixed(2)} token/s`
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatRequestTime(time: number, includeDate: boolean): string {
  const date = new Date(time)
  const clock = `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
  return includeDate ? `${pad2(date.getMonth() + 1)}/${pad2(date.getDate())} ${clock}` : clock
}

export function formatHeatmapDay(day: number): string {
  const date = new Date(day)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

export function formatHeatmapDate(day: number): string {
  const date = new Date(day)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}
