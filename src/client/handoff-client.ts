import { HANDOFF_ROUTE, type HandoffLanguage, type HandoffResult } from '../core/handoff'

export class HandoffError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly noteSaved = false,
  ) {
    super(message)
    this.name = 'HandoffError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function resultOf(value: unknown): HandoffResult | null {
  if (!isRecord(value)) return null
  const sessionId = value.sessionId
  const title = value.title
  const noteSaved = value.noteSaved
  const copiedNotes = value.copiedNotes
  if (typeof sessionId !== 'string' || sessionId === '') return null
  if (typeof title !== 'string' || title === '') return null
  if (noteSaved !== true) return null
  if (typeof copiedNotes !== 'number' || !Number.isFinite(copiedNotes) || copiedNotes < 0) return null
  const coveredThroughSeq = value.coveredThroughSeq
  if (coveredThroughSeq !== undefined
    && (typeof coveredThroughSeq !== 'number' || !Number.isInteger(coveredThroughSeq) || coveredThroughSeq < 0)) return null
  return {
    sessionId,
    title,
    noteSaved: true,
    copiedNotes,
    ...(value.alreadyExisted === true ? { alreadyExisted: true } : {}),
    ...(value.reusedNote === true ? { reusedNote: true } : {}),
    ...(coveredThroughSeq === undefined ? {} : { coveredThroughSeq }),
    ...(value.transcriptTruncated === true ? { transcriptTruncated: true } : {}),
  }
}

export async function requestHandoff(
  sessionId: string,
  extra: string,
  handoffId: string,
  language: HandoffLanguage,
  signal: AbortSignal,
): Promise<HandoffResult> {
  let response: Response
  try {
    response = await fetch(HANDOFF_ROUTE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId, extra, handoffId, language }),
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new HandoffError('network', 'handoff request failed')
  }
  let parsed: unknown
  try {
    parsed = await response.json()
  } catch {
    throw new HandoffError('invalid-response', 'handoff returned invalid JSON')
  }
  const envelope = isRecord(parsed) ? parsed : null
  if (!response.ok) throw new HandoffError(String(response.status), 'handoff failed')
  if (envelope?.ok !== true) {
    const error = isRecord(envelope?.error) ? envelope.error : null
    throw new HandoffError(
      typeof error?.code === 'string' ? error.code : 'handoff-failed',
      typeof error?.message === 'string' ? error.message : 'handoff failed',
      error?.noteSaved === true,
    )
  }
  const result = resultOf(envelope.result)
  if (result === null) throw new HandoffError('handoff-invalid-result', 'handoff returned an invalid result')
  return result
}

export function handoffErrorKey(error: unknown): string {
  if (!(error instanceof HandoffError)) return 'handoff.error'
  switch (error.code) {
    case 'dsh-damping/handoff-empty':
      return 'handoff.errorEmpty'
    case 'dsh-damping/handoff-timeout':
      return 'handoff.errorTimeout'
    case 'dsh-damping/handoff-cancelled':
      return 'handoff.errorCancelled'
    case 'dsh-damping/handoff-session-failed':
    case 'dsh-damping/handoff-note-copy-failed':
      return 'handoff.errorPartial'
    case 'dsh-damping/handoff-notes-failed':
      return 'handoff.errorNotes'
    case 'dsh-damping/handoff-note-limit':
      return 'handoff.errorNoteLimit'
    case 'dsh-damping/session-unavailable':
    case 'dsh-damping/model-unavailable':
      return 'handoff.errorUnavailable'
    case 'dsh-damping/handoff-busy':
      return 'handoff.errorBusy'
    case 'dsh-damping/bad-request':
      return 'handoff.errorExtra'
    default:
      if (error.noteSaved) return 'handoff.errorPartial'
      return 'handoff.error'
  }
}
