import type { HandoffResult } from '../core/handoff'
import { makeRetentionCache, registerRetentionCleanup } from './context-retention'

export interface HandoffSnapshot {
  readonly status: 'closed' | 'pending' | 'open'
  readonly result: HandoffResult | null
}

export interface HandoffStore {
  subscribe(listener: () => void): () => void
  getSnapshot(): HandoffSnapshot
  /** Stable idempotency key for one request fingerprint until a result is received. */
  ensureAttemptId(requestKey: string, create: () => string): string
  /** Returns a per-submit ownership token, or null while another submission owns the store. */
  begin(cancel?: () => void): number | null
  isCurrent(attempt: number): boolean
  cancel(): void
  open(result: HandoffResult): void
  close(): void
  dispose(): void
}

const CLOSED: HandoffSnapshot = { status: 'closed', result: null }

// DSH caches slot inject results, so a slot-bound store must outlive the retention TTL.
const pinned = new Set<string>()

interface StoredAttempt {
  readonly id: string
  readonly key: string
}

function storageOf(): Storage | undefined {
  try {
    return (globalThis as unknown as { sessionStorage?: Storage }).sessionStorage
  } catch {
    return undefined
  }
}

function attemptStorageKey(sessionId: string): string {
  return `dsh-damping:handoff-attempt:${sessionId}`
}

function readStoredAttempt(sessionId: string): StoredAttempt | undefined {
  const storage = storageOf()
  if (storage === undefined) return undefined
  try {
    const raw = storage.getItem(attemptStorageKey(sessionId))
    if (raw === null) return undefined
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object') return undefined
    const value = parsed as { id?: unknown; key?: unknown }
    if (typeof value.id !== 'string' || value.id === '' || typeof value.key !== 'string') return undefined
    return { id: value.id, key: value.key }
  } catch {
    return undefined
  }
}

function writeStoredAttempt(sessionId: string, attempt: StoredAttempt | undefined): void {
  const storage = storageOf()
  if (storage === undefined) return
  try {
    if (attempt === undefined) storage.removeItem(attemptStorageKey(sessionId))
    else storage.setItem(attemptStorageKey(sessionId), JSON.stringify(attempt))
  } catch {}
}

const stores = makeRetentionCache<string, HandoffStore>('handoffStores', {
  onEvict: store => { store.dispose() },
  evictable: (store, sessionId) => store.getSnapshot().status === 'closed' && !pinned.has(sessionId),
})

function createStore(sessionId: string): HandoffStore {
  let snapshot = CLOSED
  let cancelPending: (() => void) | undefined
  let attempt: StoredAttempt | undefined
  let activeAttempt: number | undefined
  let sequence = 0
  const listeners = new Set<() => void>()
  const emit = (next: HandoffSnapshot): void => {
    snapshot = next
    for (const listener of [...listeners]) listener()
  }
  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: () => snapshot,
    ensureAttemptId(requestKey, create) {
      if (attempt?.key === requestKey) return attempt.id
      const stored = readStoredAttempt(sessionId)
      attempt = stored?.key === requestKey ? stored : { id: create(), key: requestKey }
      writeStoredAttempt(sessionId, attempt)
      return attempt.id
    },
    begin(cancel) {
      if (snapshot.status === 'pending' && activeAttempt !== undefined) return null
      sequence += 1
      activeAttempt = sequence
      cancelPending = cancel
      emit({ status: 'pending', result: null })
      return activeAttempt
    },
    isCurrent: candidate => activeAttempt === candidate,
    cancel() {
      const cancel = cancelPending
      cancelPending = undefined
      if (snapshot.status === 'pending') {
        activeAttempt = undefined
        emit(CLOSED)
      }
      cancel?.()
    },
    open(result) {
      cancelPending = undefined
      activeAttempt = undefined
      attempt = undefined
      writeStoredAttempt(sessionId, undefined)
      emit({ status: 'open', result })
    },
    close() {
      cancelPending = undefined
      activeAttempt = undefined
      if (snapshot.status === 'closed' && snapshot.result === null) return
      emit(CLOSED)
    },
    dispose() {
      const cancel = cancelPending
      cancelPending = undefined
      activeAttempt = undefined
      cancel?.()
      if (snapshot.status !== 'closed' || snapshot.result !== null) {
        snapshot = CLOSED
        for (const listener of [...listeners]) listener()
      }
      listeners.clear()
      snapshot = CLOSED
    },
  }
}

export function handoffStoreOf(sessionId: string): HandoffStore {
  const existing = stores.get(sessionId)
  if (existing !== undefined) return existing
  const store = createStore(sessionId)
  stores.set(sessionId, store)
  return store
}

export function handoffStoreForSlot(sessionId: string): HandoffStore {
  pinned.add(sessionId)
  return handoffStoreOf(sessionId)
}

registerRetentionCleanup(() => {
  stores.dispose()
  pinned.clear()
})
