import {
  BACKGROUND_HEAD_BYTES,
  BACKGROUND_MAX_BYTES,
  BACKGROUND_META_ROUTE,
  BACKGROUND_NAME_MAX,
  BACKGROUND_ROUTE,
  detectBackgroundFormat,
  parseBackgroundMetadata,
  type BackgroundErrorCode,
  type BackgroundFormat,
  type BackgroundMetadata,
} from './background'
import type { ThemeTokenModes } from './types'

export type { BackgroundErrorCode, BackgroundFormat, BackgroundMetadata } from './background'

export const BACKGROUND_THEME_SOURCE = 'dsh-damping:background'
export const BACKGROUND_REQUEST_TIMEOUT_MS = 60_000
export const BACKGROUND_SCRIM_PERCENT = Object.freeze({ light: 72, dark: 68 })
export const BACKGROUND_SURFACE_PERCENT = Object.freeze({ base: 35, sidebarFill: 34, sidebarTint: 46, menu: 88 })

export const BACKGROUND_THEME_OVERRIDES: Readonly<Record<string, ThemeTokenModes>> = Object.freeze({
  '--dsw-alias-bg-base': Object.freeze({
    light: `color-mix(in srgb, var(--dsw-static-neutral-bluish-00) ${BACKGROUND_SURFACE_PERCENT.base}%, transparent)`,
    dark: `color-mix(in srgb, var(--dsw-static-neutral-bluish-950) ${BACKGROUND_SURFACE_PERCENT.base}%, transparent)`,
  }),
  '--dsw-specific-sidebar-fill': Object.freeze({
    light: `color-mix(in srgb, var(--dsw-static-neutral-bluish-50) ${BACKGROUND_SURFACE_PERCENT.sidebarFill}%, transparent)`,
    dark: `color-mix(in srgb, var(--dsw-static-neutral-bluish-900) ${BACKGROUND_SURFACE_PERCENT.sidebarFill}%, transparent)`,
  }),
  '--dsw-specific-sidebar-tint': Object.freeze({
    light: `color-mix(in srgb, var(--dsw-static-neutral-bluish-50) ${BACKGROUND_SURFACE_PERCENT.sidebarTint}%, transparent)`,
    dark: `color-mix(in srgb, var(--dsw-static-neutral-bluish-900) ${BACKGROUND_SURFACE_PERCENT.sidebarTint}%, transparent)`,
  }),
  '--dsw-menu-surface-fill': Object.freeze({
    light: `color-mix(in srgb, var(--dsw-static-neutral-bluish-50) ${BACKGROUND_SURFACE_PERCENT.menu}%, transparent)`,
    dark: `color-mix(in srgb, var(--dsw-static-neutral-bluish-850) ${BACKGROUND_SURFACE_PERCENT.menu}%, transparent)`,
  }),
  '--dsw-alias-label-secondary': Object.freeze({
    light: 'var(--dsw-static-neutral-bluish-800)',
    dark: 'var(--dsw-static-neutral-bluish-100)',
  }),
  '--dsw-alias-label-tertiary': Object.freeze({
    light: 'var(--dsw-static-neutral-bluish-750)',
    dark: 'var(--dsw-static-neutral-bluish-200)',
  }),
})

export interface BackgroundSnapshot {
  readonly metadata: BackgroundMetadata | null
  readonly loaded: boolean
  readonly loading: boolean
  readonly saving: boolean
  readonly loadError: BackgroundErrorCode | null
  readonly operationError: BackgroundErrorCode | null
  readonly playbackError: string | null
}

export type BackgroundResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: BackgroundErrorCode }

export type BackgroundInspection =
  | { readonly ok: true; readonly format: BackgroundFormat }
  | { readonly ok: false; readonly error: 'empty' | 'too-large' | 'unsupported' | 'invalid' }

export interface BackgroundService {
  subscribe(listener: () => void): () => void
  getSnapshot(): BackgroundSnapshot
  load(): Promise<BackgroundResult>
  apply(file: File): Promise<BackgroundResult>
  clear(): Promise<BackgroundResult>
  cancelPending(): void
  reportPlaybackError(revision: string): void
  dispose(): void
}

export interface BackgroundServiceOptions {
  readonly fetch?: (input: string, init?: RequestInit) => Promise<Response>
  readonly timeoutMs?: number
}

const WIRE_ERRORS = new Set<string>(['empty', 'too-large', 'unsupported', 'invalid', 'storage'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function errorForStatus(status: number): BackgroundErrorCode {
  if (status === 413) return 'too-large'
  if (status === 415) return 'unsupported'
  if (status === 401 || status === 403 || status === 404) return 'unavailable'
  if (status >= 500) return 'storage'
  return 'unknown'
}

async function errorFromResponse(response: Response): Promise<BackgroundErrorCode> {
  let body: unknown
  try {
    body = await response.json()
  } catch {
    return errorForStatus(response.status)
  }
  if (isRecord(body) && typeof body.error === 'string' && WIRE_ERRORS.has(body.error)) {
    return body.error as BackgroundErrorCode
  }
  return errorForStatus(response.status)
}

async function metadataFromResponse(response: Response): Promise<BackgroundMetadata | null> {
  let body: unknown
  try {
    body = await response.json()
  } catch {
    return null
  }
  try {
    return parseBackgroundMetadata(body)
  } catch {
    return null
  }
}

export async function inspectBackgroundFile(file: File): Promise<BackgroundInspection> {
  if (file.size === 0) return { ok: false, error: 'empty' }
  if (file.size > BACKGROUND_MAX_BYTES) return { ok: false, error: 'too-large' }
  let head: Uint8Array
  try {
    head = new Uint8Array(await file.slice(0, BACKGROUND_HEAD_BYTES).arrayBuffer())
  } catch {
    return { ok: false, error: 'invalid' }
  }
  const format = detectBackgroundFormat(head)
  if (format === null) return { ok: false, error: 'unsupported' }
  return { ok: true, format }
}

interface Operation {
  readonly signal: AbortSignal
  timedOut(): boolean
  aborted(): boolean
  finish(): void
}

export function createBackgroundService(options: BackgroundServiceOptions = {}): BackgroundService {
  const fetcher = options.fetch ?? ((input: string, init?: RequestInit) => globalThis.fetch(input, init))
  const lifetime = new AbortController()
  const listeners = new Set<() => void>()
  let alive = true
  let tail: Promise<void> = Promise.resolve()
  let operationAbort: AbortController | null = null
  let snapshot: BackgroundSnapshot = Object.freeze({
    metadata: null,
    loaded: false,
    loading: false,
    saving: false,
    loadError: null,
    operationError: null,
    playbackError: null,
  })

  const publish = (patch: Partial<BackgroundSnapshot>): void => {
    if (!alive) return
    snapshot = Object.freeze({ ...snapshot, ...patch })
    for (const listener of [...listeners]) listener()
  }

  const serialize = <T,>(operation: () => Promise<T>): Promise<T> => {
    const result = tail.then(operation, operation)
    tail = result.then(() => undefined, () => undefined)
    return result
  }

  const beginOperation = (): Operation => {
    const controller = new AbortController()
    operationAbort = controller
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, options.timeoutMs ?? BACKGROUND_REQUEST_TIMEOUT_MS)
    return {
      signal: controller.signal,
      timedOut: () => timedOut,
      aborted: () => controller.signal.aborted,
      finish() {
        clearTimeout(timer)
        if (operationAbort === controller) operationAbort = null
      },
    }
  }

  const load = async (): Promise<BackgroundResult> => {
    if (!alive) return { ok: false, error: 'unavailable' }
    publish({ loading: true, loadError: null })
    let response: Response
    try {
      response = await fetcher(BACKGROUND_META_ROUTE, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json' },
        signal: lifetime.signal,
      })
    } catch {
      if (lifetime.signal.aborted) return { ok: false, error: 'unavailable' }
      publish({ loading: false, loaded: true, loadError: 'network' })
      return { ok: false, error: 'network' }
    }
    if (!alive) return { ok: false, error: 'unavailable' }
    if (response.status === 404) {
      publish({
        metadata: null,
        loaded: true,
        loading: false,
        loadError: null,
        playbackError: null,
      })
      return { ok: true }
    }
    if (!response.ok) {
      const error = await errorFromResponse(response)
      publish({ loaded: true, loading: false, loadError: error })
      return { ok: false, error }
    }
    const metadata = await metadataFromResponse(response)
    if (metadata === null) {
      publish({ loaded: true, loading: false, loadError: 'invalid' })
      return { ok: false, error: 'invalid' }
    }
    publish({
      metadata,
      loaded: true,
      loading: false,
      loadError: null,
      playbackError: null,
    })
    return { ok: true }
  }

  const apply = (file: File): Promise<BackgroundResult> => serialize(async () => {
    if (!alive) return { ok: false, error: 'unavailable' }
    publish({ saving: true, operationError: null })
    const inspection = await inspectBackgroundFile(file)
    if (!alive) return { ok: false, error: 'unavailable' }
    if (!inspection.ok) {
      publish({ saving: false, operationError: inspection.error })
      return { ok: false, error: inspection.error }
    }
    const name = file.name.slice(0, BACKGROUND_NAME_MAX * 2)
    const operation = beginOperation()
    const interrupted = (): BackgroundResult | null => {
      if (!alive || lifetime.signal.aborted) return { ok: false, error: 'unavailable' }
      if (operation.timedOut()) {
        publish({ saving: false, operationError: 'timeout' })
        return { ok: false, error: 'timeout' }
      }
      if (operation.aborted()) {
        publish({ saving: false, operationError: null })
        void load()
        return { ok: false, error: 'cancelled' }
      }
      return null
    }
    try {
      let response: Response
      try {
        response = await fetcher(`${BACKGROUND_ROUTE}?name=${encodeURIComponent(name)}`, {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
          body: file,
          signal: operation.signal,
        })
      } catch {
        const interruptedResult = interrupted()
        if (interruptedResult !== null) return interruptedResult
        publish({ saving: false, operationError: 'network' })
        return { ok: false, error: 'network' }
      }
      const afterResponse = interrupted()
      if (afterResponse !== null) return afterResponse
      if (!response.ok) {
        const error = await errorFromResponse(response)
        const afterError = interrupted()
        if (afterError !== null) return afterError
        publish({ saving: false, operationError: error })
        return { ok: false, error }
      }
      const metadata = await metadataFromResponse(response)
      const afterMetadata = interrupted()
      if (afterMetadata !== null) return afterMetadata
      if (metadata === null) {
        publish({ saving: false, operationError: 'invalid' })
        return { ok: false, error: 'invalid' }
      }
      publish({
        metadata,
        loaded: true,
        loading: false,
        saving: false,
        loadError: null,
        operationError: null,
        playbackError: null,
      })
      return { ok: true }
    } finally {
      operation.finish()
    }
  })

  const clear = (): Promise<BackgroundResult> => serialize(async () => {
    if (!alive) return { ok: false, error: 'unavailable' }
    publish({ saving: true, operationError: null })
    const operation = beginOperation()
    const interrupted = (): BackgroundResult | null => {
      if (!alive || lifetime.signal.aborted) return { ok: false, error: 'unavailable' }
      if (operation.timedOut()) {
        publish({ saving: false, operationError: 'timeout' })
        return { ok: false, error: 'timeout' }
      }
      if (operation.aborted()) {
        publish({ saving: false, operationError: null })
        void load()
        return { ok: false, error: 'cancelled' }
      }
      return null
    }
    try {
      let response: Response
      try {
        response = await fetcher(BACKGROUND_ROUTE, {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
          signal: operation.signal,
        })
      } catch {
        const interruptedResult = interrupted()
        if (interruptedResult !== null) return interruptedResult
        publish({ saving: false, operationError: 'network' })
        return { ok: false, error: 'network' }
      }
      const afterResponse = interrupted()
      if (afterResponse !== null) return afterResponse
      if (!response.ok && response.status !== 404) {
        const error = await errorFromResponse(response)
        const afterError = interrupted()
        if (afterError !== null) return afterError
        publish({ saving: false, operationError: error })
        return { ok: false, error }
      }
      publish({
        metadata: null,
        loaded: true,
        loading: false,
        saving: false,
        loadError: null,
        operationError: null,
        playbackError: null,
      })
      return { ok: true }
    } finally {
      operation.finish()
    }
  })

  const reportPlaybackError = (revision: string): void => {
    if (!alive || snapshot.metadata?.revision !== revision || snapshot.playbackError === revision) return
    publish({ playbackError: revision })
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: () => snapshot,
    load,
    apply,
    clear,
    cancelPending() {
      operationAbort?.abort()
    },
    reportPlaybackError,
    dispose() {
      if (!alive) return
      alive = false
      lifetime.abort()
      operationAbort?.abort()
      listeners.clear()
    },
  }
}
