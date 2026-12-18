
import type { RecapLanguage, RecapScope } from '../core/recap'
import { makeRetentionCache, registerRetentionCleanup } from './context-retention'
import { recapErrorKey, requestRecap } from './recap-client'

export type RecapStatus = 'closed' | 'loading' | 'ready' | 'empty' | 'error'

export interface RecapSnapshot {
  readonly status: RecapStatus
  readonly scope: RecapScope
  readonly text: string
  readonly errorKey: string | null
  readonly truncated: boolean
  readonly revision: number
}

export interface RecapStore {
  subscribe(listener: () => void): () => void
  getSnapshot(): RecapSnapshot
  open(scope: RecapScope, language: RecapLanguage): void
  refresh(): void
  retry(): void
  close(): void
  dispose(): void
}

const CLOSED: RecapSnapshot = { status: 'closed', scope: 'all', text: '', errorKey: null, truncated: false, revision: 0 }

// DSH caches slot inject results, so a slot-bound store must outlive the retention TTL.
const pinned = new Set<string>()

const stores = makeRetentionCache<string, RecapStore>('recapStores', {
  onEvict: store => { store.dispose() },
  evictable: (store, sessionId) => store.getSnapshot().status === 'closed' && !pinned.has(sessionId),
})

function createStore(sessionId: string): RecapStore {
  let snapshot: RecapSnapshot = CLOSED
  let revision = 0
  let controller: AbortController | null = null
  let lastScope: RecapScope = 'all'
  let lastLanguage: RecapLanguage = 'en'
  const listeners = new Set<() => void>()

  const emit = (next: RecapSnapshot): void => {
    snapshot = next
    for (const listener of [...listeners]) listener()
  }

  const start = (scope: RecapScope, language: RecapLanguage): void => {
    controller?.abort()
    const currentController = new AbortController()
    controller = currentController
    lastScope = scope
    lastLanguage = language
    revision += 1
    const currentRevision = revision
    emit({ status: 'loading', scope, text: '', errorKey: null, truncated: false, revision: currentRevision })
    void requestRecap(sessionId, scope, language, currentController.signal).then(
      (result) => {
        if (currentRevision !== revision) return
        controller = null
        if (result === null) {
          emit({ status: 'empty', scope, text: '', errorKey: null, truncated: false, revision: currentRevision })
        } else {
          emit({ status: 'ready', scope, text: result.text, errorKey: null, truncated: result.truncated, revision: currentRevision })
        }
      },
      (error: unknown) => {
        if (currentController.signal.aborted || currentRevision !== revision) return
        controller = null
        emit({ status: 'error', scope, text: '', errorKey: recapErrorKey(error), truncated: false, revision: currentRevision })
      },
    )
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: () => snapshot,
    open: start,
    refresh() {
      if (snapshot.status === 'closed' || snapshot.status === 'loading') return
      start(lastScope, lastLanguage)
    },
    retry() {
      if (snapshot.status === 'error') start(lastScope, lastLanguage)
    },
    close() {
      controller?.abort()
      controller = null
      revision += 1
      emit({ ...CLOSED, revision })
    },
    dispose() {
      controller?.abort()
      controller = null
      revision += 1
      if (snapshot.status !== 'closed') {
        snapshot = { ...CLOSED, revision }
        for (const listener of [...listeners]) listener()
      }
      listeners.clear()
    },
  }
}

export function recapStoreOf(sessionId: string): RecapStore {
  const existing = stores.get(sessionId)
  if (existing !== undefined) return existing
  const store = createStore(sessionId)
  stores.set(sessionId, store)
  return store
}

export function recapStoreForSlot(sessionId: string): RecapStore {
  pinned.add(sessionId)
  return recapStoreOf(sessionId)
}

registerRetentionCleanup(() => {
  stores.dispose()
  pinned.clear()
})
