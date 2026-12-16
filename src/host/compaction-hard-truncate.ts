import { randomUUID } from 'node:crypto'

export interface HardTruncateSessionLike {
  readonly surface: { readonly nodes: readonly number[] }
  append(type: string, data: unknown, opts: unknown): unknown
}

export function hardTruncateRange(
  session: HardTruncateSessionLike,
  range: { readonly start: number; readonly end: number },
): number {
  const nodes = session.surface.nodes
  const startIndex = nodes.indexOf(range.start)
  const endIndex = nodes.indexOf(range.end)
  if (startIndex < 0 || endIndex < startIndex) return 0
  const shadowed = nodes.slice(startIndex, endIndex + 1)
  if (shadowed.length === 0) return 0
  const text = `Earlier conversation history (${shadowed.length} context items) was hard-truncated as a last-resort context safeguard because compaction could not produce a valid summary. Recent turns were preserved. Use search_session_history if an exact old detail is needed.`
  session.append(
    'user/message',
    {
      id: randomUUID(),
      role: 'user',
      content: [{ type: 'text', text }],
      source: { kind: 'compact-checkpoint', compactionId: randomUUID() },
    },
    {
      surfaceOp: { op: 'replace', startSeq: range.start, endSeq: range.end },
      sourceEventSeqs: shadowed,
    },
  )
  return shadowed.length
}
