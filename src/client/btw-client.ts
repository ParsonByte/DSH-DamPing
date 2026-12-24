import { BTW_FORK_ROUTE } from '../core/btw'

export class BtwForkError extends Error {
  constructor(readonly code: string, message: string) {
    super(message)
    this.name = 'BtwForkError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export async function requestBtwFork(sessionId: string, title: string): Promise<string> {
  let response: Response
  try {
    response = await fetch(BTW_FORK_ROUTE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId, title }),
    })
  } catch {
    throw new BtwForkError('network', 'btw fork request failed')
  }
  let parsed: unknown
  try {
    parsed = await response.json()
  } catch {
    throw new BtwForkError('invalid-response', 'btw fork returned invalid JSON')
  }
  const envelope = isRecord(parsed) ? parsed : null
  if (!response.ok) throw new BtwForkError(String(response.status), 'btw fork failed')
  if (envelope?.ok === true) {
    if (typeof envelope.sessionId === 'string' && envelope.sessionId !== '') return envelope.sessionId
    throw new BtwForkError('btw-invalid-result', 'btw fork returned no session id')
  }
  const error = isRecord(envelope?.error) ? envelope.error : null
  throw new BtwForkError(
    typeof error?.code === 'string' ? error.code : 'btw-failed',
    typeof error?.message === 'string' ? error.message : 'btw fork failed',
  )
}

export function btwForkErrorKey(error: unknown): string {
  const code = error instanceof BtwForkError ? error.code : ''
  if (code === 'dsh-damping/btw-no-conversation') return 'btw.errorNoConversation'
  if (code === 'dsh-damping/btw-unavailable' || code === 'dsh-damping/bad-request') {
    return 'btw.errorUnavailable'
  }
  return 'btw.errorStart'
}
