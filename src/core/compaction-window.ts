export const MINIMUM_PRESERVED_TURNS = 2

export interface CompactionWindowNode {
  readonly seq: number
  readonly turn: number
  readonly type: string
}

export function selectPreservedTurnRange(
  nodes: readonly CompactionWindowNode[],
  preserveTurns: number = MINIMUM_PRESERVED_TURNS,
): { readonly start: number; readonly end: number } | null {
  if (nodes.length === 0 || preserveTurns < 1) return null
  const startIndex = nodes[0]?.type === 'system/message' ? 1 : 0
  const compactable = nodes.slice(startIndex)
  if (compactable.length < 2) return null
  const turns: number[] = []
  for (const node of compactable) if (!turns.includes(node.turn)) turns.push(node.turn)
  if (turns.length <= preserveTurns) return null
  const preserved = new Set(turns.slice(-preserveTurns))
  const keepIndex = compactable.findIndex(node => preserved.has(node.turn))
  if (keepIndex <= 0) return null
  const start = compactable[0]
  const end = compactable[keepIndex - 1]
  if (start === undefined || end === undefined) return null
  return { start: start.seq, end: end.seq }
}
