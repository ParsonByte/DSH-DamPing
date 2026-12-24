export interface ConversationNodeLike {
  kind: string
  seq: number
  messageId?: unknown
  content?: readonly unknown[]
  blocks?: readonly unknown[]
  call?: { name: string; argsRaw: string } | null
  isError?: boolean
  summary?: string | null
  subCalls?: readonly unknown[]
  meta?: unknown
}

export type UseChatLike = <T>(selector: (snapshot: unknown) => T) => T

export function seatOf<T>(value: unknown, fallback: T): T {
  return typeof value === 'function' ? value as T : fallback
}

const NO_CHAT = (() => {}) as UseChatLike
const derivedLegacyNodes = new WeakMap<object, readonly ConversationNodeLike[]>()

const SEAT_PROP = /^use[A-Z]/

function recordOf(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
}

function legacyNodesOfChat(raw: readonly unknown[]): readonly ConversationNodeLike[] {
  const legacy: ConversationNodeLike[] = []
  for (const item of raw) {
    const node = recordOf(item)
    if (node === undefined) continue
    const kind = node.kind
    const visibility = node.visibility
    if (visibility !== 'visible' && kind !== 'assistant-step') continue
    const data = recordOf(node.data)
    switch (kind) {
      case 'user':
      case 'steering':
      case 'context':
      case 'command':
      case 'turn-error':
      case 'turn-max-tokens':
      case 'unknown':
        if (data !== undefined) legacy.push(data as unknown as ConversationNodeLike)
        break
      case 'compaction':
        if (data !== undefined && data.kind !== 'compaction-progress') {
          legacy.push(data as unknown as ConversationNodeLike)
        }
        break
      case 'assistant-step': {
        if (data === undefined || data.status === 'running') break
        const finalNode = recordOf(data.finalNode)
        if (finalNode !== undefined) legacy.push(finalNode as unknown as ConversationNodeLike)
        break
      }
      case 'tool-call': {
        const root = recordOf(data?.root)
        if (root !== undefined && root.kind === 'tool-result') {
          legacy.push(root as unknown as ConversationNodeLike)
        }
        break
      }
      case 'manual-compaction': {
        const command = recordOf(data?.command)
        if (command !== undefined) legacy.push(command as unknown as ConversationNodeLike)
        const compaction = recordOf(data?.compaction)
        if (compaction !== undefined) legacy.push(compaction as unknown as ConversationNodeLike)
        break
      }
      case 'model-retry': {
        const attempts = data?.attempts
        if (!Array.isArray(attempts)) break
        for (const attempt of attempts) {
          const record = recordOf(attempt)
          if (record !== undefined) legacy.push(record as unknown as ConversationNodeLike)
        }
        break
      }
      default:
        break
    }
  }
  legacy.sort((left, right) => left.seq - right.seq)
  return legacy
}

export function seatKeyOf(props: object): string {
  let key = ''
  for (const name of Object.keys(props)) {
    if (!SEAT_PROP.test(name)) continue
    const value: unknown = (props as Record<string, unknown>)[name]
    key += `${name}:${typeof value === 'function' ? '1' : '0'};`
  }
  return key
}

export function conversationNodesOf(props: {
  useChat?: UseChatLike
}): readonly ConversationNodeLike[] | undefined {
  const read = seatOf(props.useChat, NO_CHAT)
  try {
    return read((s: unknown) => {
      if (s === null || typeof s !== 'object') return undefined
      const snapshot = s as {
        legacy?: unknown
        nodes?: { values?: () => readonly unknown[] }
      }
      const legacy = snapshot.legacy as { nodes?: unknown } | null | undefined
      if (legacy !== null && typeof legacy === 'object' && Array.isArray(legacy.nodes)) {
        return legacy.nodes as readonly ConversationNodeLike[]
      }
      const store = snapshot.nodes
      if (store === null || typeof store !== 'object' || typeof store.values !== 'function') return undefined
      const cached = derivedLegacyNodes.get(s)
      if (cached !== undefined) return cached
      const nodes = legacyNodesOfChat(store.values())
      derivedLegacyNodes.set(s, nodes)
      return nodes
    })
  } catch {}
  return undefined
}

export function conversationBySeqOf(nodes: readonly ConversationNodeLike[]): Map<number, ConversationNodeLike> {
  const map = new Map<number, ConversationNodeLike>()
  for (const node of nodes) map.set(node.seq, node)
  return map
}

export interface SessionStandardProps {
  sessionId?: string
  useProjection?: (key: string) => unknown
  useChat?: UseChatLike
}

export interface ContextViewProps extends SessionStandardProps {
  host?: 'sidebar'
}

const NO_PROJECTION = ((): null => null) as (key: string) => unknown

export function projectionOf<T>(props: SessionStandardProps, key: string, narrow: (value: unknown) => T | null): T | null {
  const read = seatOf(props.useProjection, NO_PROJECTION)
  return narrow(read(key))
}
