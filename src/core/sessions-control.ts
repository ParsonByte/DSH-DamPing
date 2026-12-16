import { isOverviewRangeId, type OverviewBucketUnit } from './overview'
import {
  SESSION_SHAPE_BINS,
  SESSION_TOOL_LIMIT,
  SESSIONS_ROUTE,
  type SessionsSnapshot,
} from './sessions'
import {
  requestSnapshot,
  type OverviewRequestOptions,
  type SnapshotResult,
} from './overview-control'
import type { OverviewRangeId } from './overview'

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
  return isRecord(value)
    && hasNumbers(value, [
      'tokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens',
      'calls', 'sessions', 'models',
    ])
    && isNumberOrNull(value['cacheHitRate'])
}

function isProject(value: unknown): boolean {
  return isRecord(value)
    && isStringOrNull(value['workspace'])
    && hasNumbers(value, ['sessions', 'calls', 'tokens'])
}

function isModel(value: unknown): boolean {
  return isRecord(value)
    && typeof value['provider'] === 'string'
    && isStringOrNull(value['providerName'])
    && typeof value['model'] === 'string'
    && isStringOrNull(value['modelName'])
    && hasNumbers(value, ['calls', 'sessions', 'tokens'])
}

function isTool(value: unknown): boolean {
  return isRecord(value)
    && typeof value['name'] === 'string'
    && hasNumbers(value, ['calls', 'sessions'])
}

function isHourCell(value: unknown): boolean {
  return isRecord(value)
    && hasNumbers(value, ['weekday', 'hour', 'calls', 'tokens'])
    && isNumber(value['weekday']) && value['weekday'] >= 0 && value['weekday'] <= 6
    && isNumber(value['hour']) && value['hour'] >= 0 && value['hour'] <= 23
}

function isShape(value: unknown): boolean {
  if (!isRecord(value)) return false
  const messages = value['messages']
  const toolCalls = value['toolCalls']
  return Array.isArray(messages) && messages.length === SESSION_SHAPE_BINS && messages.every(isNumber)
    && Array.isArray(toolCalls) && toolCalls.length === SESSION_SHAPE_BINS && toolCalls.every(isNumber)
}

function isSessionModel(value: unknown): boolean {
  return isRecord(value)
    && typeof value['provider'] === 'string'
    && isStringOrNull(value['providerName'])
    && typeof value['model'] === 'string'
    && isStringOrNull(value['modelName'])
    && hasNumbers(value, ['calls', 'tokens'])
}

function isSessionEntry(value: unknown): boolean {
  if (!isRecord(value)) return false
  return typeof value['id'] === 'string'
    && isStringOrNull(value['title'])
    && isStringOrNull(value['workspace'])
    && hasNumbers(value, [
      'firstUsedAt', 'lastUsedAt', 'activeMs', 'calls', 'toolCalls', 'tokens',
      'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens',
    ])
    && isNumberOrNull(value['cacheHitRate'])
    && Array.isArray(value['models'])
    && value['models'].every(isSessionModel)
}

export function isSessionsSnapshot(value: unknown): value is SessionsSnapshot {
  if (!isRecord(value) || !isNumber(value['generatedAt']) || !isNumber(value['skippedSessions'])) return false
  if (!isRangeMeta(value['range']) || !isTotals(value['totals'])) return false
  const duration = value['duration']
  if (!isRecord(duration) || !hasNumbers(duration, ['activeMs', 'activeDays'])) return false
  const distribution = value['tokenDistribution']
  if (!isRecord(distribution) || !hasNumbers(distribution, ['median', 'p90'])) return false
  if (!Array.isArray(value['projects']) || !value['projects'].every(isProject)) return false
  if (!Array.isArray(value['models']) || !value['models'].every(isModel)) return false
  if (!Array.isArray(value['tools']) || value['tools'].length > SESSION_TOOL_LIMIT
    || !value['tools'].every(isTool)) return false
  if (!hasNumbers(value, ['toolCalls', 'toolSessions', 'otherToolCalls'])) return false
  if (!Array.isArray(value['hourly']) || value['hourly'].length !== 168
    || !value['hourly'].every(isHourCell)) return false
  if (!isShape(value['shape'])) return false
  if (!Array.isArray(value['topSessions']) || !value['topSessions'].every(isSessionEntry)) return false
  return Array.isArray(value['sessions']) && value['sessions'].every(isSessionEntry)
}

export async function requestSessionsSnapshot(
  range: OverviewRangeId,
  options: OverviewRequestOptions = {},
): Promise<SnapshotResult<SessionsSnapshot>> {
  return await requestSnapshot(SESSIONS_ROUTE, range, isSessionsSnapshot, options)
}

export function formatLongDuration(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value <= 0) return '—'
  if (value >= 3_600_000) {
    const hours = Math.floor(value / 3_600_000)
    const minutes = Math.floor((value % 3_600_000) / 60_000)
    return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`
  }
  if (value >= 60_000) {
    const minutes = Math.floor(value / 60_000)
    const seconds = Math.round((value % 60_000) / 1000)
    return `${minutes}m ${seconds}s`
  }
  if (value >= 1000) return `${Math.round(value / 1000)}s`
  return `${Math.round(value)}ms`
}
