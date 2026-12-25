import {
  GC_BUCKET_IDS,
  GC_CLEAN_ROUTE,
  GC_SCAN_ROUTE,
  type GcBucket,
  type GcCleanResult,
  type GcFailureReason,
  type GcGarbage,
  type GcOrphanCheck,
  type GcReport,
  type GcUsage,
  type GcUsageRow,
} from './gc'
import type { Translate } from './types'

const FAILURE_REASONS: readonly GcFailureReason[] = ['permission', 'missing', 'space', 'failed']
const ORPHAN_CHECKS: readonly GcOrphanCheck[] = ['ok', 'no-sessions', 'unreadable']

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isUsage(value: unknown): value is GcUsage {
  return isRecord(value) && isCount(value.bytes) && isCount(value.files)
}

function isUsageRow(value: unknown): value is GcUsageRow {
  return isUsage(value) && typeof (value as { id?: unknown }).id === 'string'
}

function isBucket(value: unknown): value is GcBucket {
  return isUsageRow(value) && (GC_BUCKET_IDS as readonly string[]).includes(value.id)
}

function isGarbage(value: unknown): value is GcGarbage {
  return isRecord(value)
    && isCount(value.bytes)
    && isCount(value.files)
    && typeof value.orphanCheck === 'string'
    && (ORPHAN_CHECKS as readonly string[]).includes(value.orphanCheck)
    && Array.isArray(value.buckets)
    && value.buckets.every(isBucket)
}

export function isGcReport(value: unknown): value is GcReport {
  return isRecord(value)
    && typeof value.home === 'string'
    && typeof value.generatedAt === 'number'
    && Number.isFinite(value.generatedAt)
    && isUsage(value.total)
    && Array.isArray(value.categories)
    && value.categories.every(isUsageRow)
    && Array.isArray(value.types)
    && value.types.every(isUsageRow)
    && isGarbage(value.garbage)
}

function isFailure(value: unknown): value is { reason: GcFailureReason } {
  return isRecord(value)
    && typeof value.reason === 'string'
    && (FAILURE_REASONS as readonly string[]).includes(value.reason)
}

export function isGcCleanResult(value: unknown): value is GcCleanResult {
  return isRecord(value)
    && isUsage(value.freed)
    && Array.isArray(value.failed)
    && value.failed.every(isFailure)
    && isGcReport(value.scan)
}

export function formatGcBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  const text = value >= 100 ? String(Math.round(value)) : value.toFixed(1)
  return `${text} ${units[index]}`
}

export function gcSharePercent(bytes: number, total: number): number {
  if (total <= 0 || bytes <= 0) return 0
  return (bytes / total) * 100
}

export function formatGcShare(bytes: number, total: number): string {
  const percent = gcSharePercent(bytes, total)
  if (percent <= 0) return '0%'
  if (percent < 1) return '<1%'
  return `${Math.round(percent)}%`
}

export function gcBarWidth(bytes: number, total: number): string {
  return `${Math.min(100, gcSharePercent(bytes, total))}%`
}

export class GcRequestError extends Error {
  constructor(readonly code: string, readonly status?: number) {
    super(code)
    this.name = 'GcRequestError'
  }
}

async function requestJson(path: string, init?: RequestInit): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch {
    throw new GcRequestError('network')
  }
  let body: unknown
  try {
    body = await response.json()
  } catch {
    if (!response.ok) throw new GcRequestError('http', response.status)
    throw new GcRequestError('invalid-response', response.status)
  }
  if (isRecord(body) && typeof body.error === 'string') {
    throw new GcRequestError(body.error, response.status)
  }
  if (!response.ok) throw new GcRequestError('http', response.status)
  return body
}

export async function requestGcScan(): Promise<GcReport> {
  const body = await requestJson(GC_SCAN_ROUTE, { headers: { 'cache-control': 'no-store' } })
  if (!isGcReport(body)) throw new GcRequestError('invalid-response')
  return body
}

export async function requestGcClean(): Promise<GcCleanResult> {
  const body = await requestJson(GC_CLEAN_ROUTE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  })
  if (!isGcCleanResult(body)) throw new GcRequestError('invalid-response')
  return body
}

export function gcErrorText(error: unknown, action: 'scan' | 'clean', t: Translate): string {
  if (!(error instanceof GcRequestError)) return t('gc.errFailed')
  switch (error.code) {
    case 'permission':
      return t(action === 'clean' ? 'gc.errDeletePermission' : 'gc.errPermission')
    case 'missing':
      return t(action === 'clean' ? 'gc.errDeleteMissing' : 'gc.errMissing')
    case 'space':
      return t('gc.errSpace')
    case 'bad-request':
      return t('gc.errBadRequest')
    case 'invalid-response':
      return t('gc.errInvalidResponse')
    case 'network':
      return t('gc.errNetwork')
    case 'http':
      return t('gc.errHttp', { status: error.status ?? 0 })
    default:
      return t('gc.errFailed')
  }
}

export function gcFailureText(reason: GcFailureReason, t: Translate): string {
  switch (reason) {
    case 'permission':
      return t('gc.errDeletePermission')
    case 'missing':
      return t('gc.errDeleteMissing')
    case 'space':
      return t('gc.errSpace')
    default:
      return t('gc.errFailed')
  }
}
