import { selectPreservedTurnRange, type CompactionWindowNode } from '../core/compaction-window.js'

export interface WindowSessionLike {
  readonly surface: { readonly nodes: readonly number[] }
  readEvents(): Promise<readonly unknown[]>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export async function selectSessionCompactionRange(
  session: WindowSessionLike,
  preserveTurns?: number,
): Promise<{ readonly start: number; readonly end: number } | null> {
  const surface = session.surface.nodes
  const surfaceSet = new Set(surface)
  const events = await session.readEvents()
  const bySeq = new Map<number, CompactionWindowNode>()
  let turn = 0
  for (const raw of events) {
    if (!isRecord(raw)) continue
    if (raw.type === 'turn/start' && isRecord(raw.data) && typeof raw.data.turn === 'number') {
      turn = raw.data.turn
    }
    if (typeof raw.seq === 'number' && surfaceSet.has(raw.seq)) {
      bySeq.set(raw.seq, {
        seq: raw.seq,
        turn,
        type: typeof raw.type === 'string' ? raw.type : '',
      })
    }
  }
  const nodes: CompactionWindowNode[] = []
  for (const seq of surface) {
    const node = bySeq.get(seq)
    if (node !== undefined) nodes.push(node)
  }
  return selectPreservedTurnRange(nodes, preserveTurns)
}
