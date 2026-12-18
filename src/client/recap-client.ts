
import { RECAP_ROUTE, type RecapLanguage, type RecapScope } from '../core/recap'

export class RecapError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
    this.name = 'RecapError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export interface RecapResult {
  readonly text: string
  readonly truncated: boolean
}

export async function requestRecap(
  sessionId: string,
  scope: RecapScope,
  language: RecapLanguage,
  signal: AbortSignal,
): Promise<RecapResult | null> {
  let response: Response
  try {
    response = await fetch(RECAP_ROUTE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId, scope, language }),
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new RecapError('network', 'recap request failed')
  }
  let parsed: unknown
  try {
    parsed = await response.json()
  } catch {
    throw new RecapError('invalid-response', 'recap returned invalid JSON')
  }
  const envelope = isRecord(parsed) ? parsed : null
  if (!response.ok) throw new RecapError(String(response.status), 'recap failed')
  if (envelope?.ok !== true) {
    const error = isRecord(envelope?.error) ? envelope.error : null
    const code = typeof error?.code === 'string' ? error.code : 'recap-failed'
    if (code === 'dsh-damping/recap-empty') return null
    throw new RecapError(code, typeof error?.message === 'string' ? error.message : 'recap failed')
  }
  if (typeof envelope.text !== 'string' || envelope.text.trim() === '') {
    throw new RecapError('recap-empty', 'recap returned no text')
  }
  return { text: envelope.text.trim(), truncated: envelope.truncated === true }
}

export function recapErrorKey(error: unknown): string {
  const code = error instanceof RecapError ? error.code : ''
  if (code === 'dsh-damping/recap-timeout') return 'recap.errorTimeout'
  if (code === 'dsh-damping/session-unavailable' || code === 'dsh-damping/model-unavailable') {
    return 'recap.errorUnavailable'
  }
  return 'recap.error'
}
