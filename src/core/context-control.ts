import {
  CONTEXT_ROUTE,
  type ContextSnapshot,
} from './context'
import type {
  OverviewErrorCode,
  OverviewRequestOptions,
  SnapshotResult,
} from './overview-control'

export const CONTEXT_AUTO_REFRESH_MS = 8_000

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

function isCategory(value: unknown): boolean {
  return isRecord(value)
    && typeof value['id'] === 'string'
    && ['system', 'tools', 'toolResults', 'conversation', 'remaining'].includes(value['id'])
    && isNumber(value['tokens'])
}

function isItem(value: unknown): boolean {
  return isRecord(value)
    && typeof value['id'] === 'string'
    && typeof value['kind'] === 'string'
    && ['system', 'tools', 'toolResult', 'conversation'].includes(value['kind'])
    && isStringOrNull(value['name'])
    && isNumberOrNull(value['turn'])
    && isNumber(value['tokens'])
    && isNumberOrNull(value['calls'])
}

function isRequestPoint(value: unknown): boolean {
  return isRecord(value)
    && typeof value['id'] === 'string'
    && isNumber(value['time'])
    && hasNumbers(value, ['promptTokens', 'outputTokens'])
    && isNumberOrNull(value['cacheHitRate'])
}

function isSessionOption(value: unknown): boolean {
  return isRecord(value)
    && typeof value['id'] === 'string'
    && isStringOrNull(value['title'])
    && isStringOrNull(value['workspace'])
    && hasNumbers(value, ['lastUsedAt', 'contextWindow', 'usedTokens'])
}

function isContextWindow(value: unknown): boolean {
  if (!isRecord(value)) return false
  return typeof value['sessionId'] === 'string'
    && isStringOrNull(value['title'])
    && isStringOrNull(value['workspace'])
    && typeof value['provider'] === 'string'
    && isStringOrNull(value['providerName'])
    && typeof value['model'] === 'string'
    && isStringOrNull(value['modelName'])
    && hasNumbers(value, [
      'contextWindow', 'usedTokens', 'remainingTokens', 'usedShare',
      'latestRequestAt', 'requestCount',
    ])
    && isNumberOrNull(value['cacheHitRate'])
    && Array.isArray(value['categories']) && value['categories'].every(isCategory)
    && Array.isArray(value['items']) && value['items'].every(isItem)
    && Array.isArray(value['requests']) && value['requests'].every(isRequestPoint)
}

export function isContextSnapshot(value: unknown): value is ContextSnapshot {
  if (!isRecord(value) || !isNumber(value['generatedAt']) || !isNumber(value['skippedSessions'])) return false
  if (!Array.isArray(value['sessions']) || !value['sessions'].every(isSessionOption)) return false
  return value['current'] === null || isContextWindow(value['current'])
}

export async function requestContextSnapshot(
  sessionId: string | null,
  options: OverviewRequestOptions = {},
): Promise<SnapshotResult<ContextSnapshot>> {
  const callerSignal = options.signal
  const aborted = (): boolean => callerSignal?.aborted === true
  if (aborted()) return { ok: false, error: 'cancelled' }
  const fetcher = options.fetch ?? ((input: string, init?: RequestInit) => globalThis.fetch(input, init))
  const controller = new AbortController()
  let timedOut = false
  const timeoutMs = options.timeoutMs ?? 30_000
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const forwardAbort = (): void => { controller.abort() }
  callerSignal?.addEventListener('abort', forwardAbort, { once: true })
  try {
    const query = new URLSearchParams()
    if (sessionId !== null) query.set('session', sessionId)
    if (options.refresh === true) query.set('refresh', '1')
    const serialized = query.toString()
    const suffix = serialized === '' ? '' : `?${serialized}`
    let response: Response
    try {
      response = await fetcher(`${CONTEXT_ROUTE}${suffix}`, {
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
    if (!isContextSnapshot(body)) return { ok: false, error: 'invalid' }
    return { ok: true, snapshot: body }
  } finally {
    clearTimeout(timer)
    callerSignal?.removeEventListener('abort', forwardAbort)
  }
}

export type ContextErrorCode = OverviewErrorCode
