import {
  WORKSPACE_FOLDERS_ROUTE,
  parseWorkspaceFoldersSnapshot,
  workspaceFolderPathKey,
  type WorkspaceFolderInput,
  type WorkspaceFoldersSaveRequest,
  type WorkspaceFoldersSnapshot,
  type WorkspaceFoldersView,
} from './workspace-folders'

export const WORKSPACE_FOLDERS_REQUEST_TIMEOUT_MS = 15_000

export interface WorkspaceFoldersWorkspace {
  readonly workspaceId: string
  readonly path: string
  readonly title: string
}

export interface WorkspaceFoldersCapabilities {
  listWorkspaces(): readonly WorkspaceFoldersWorkspace[]
  renameWorkspace(workspaceId: string, title: string): Promise<void>
  deleteWorkspace(workspaceId: string): Promise<void>
}

export type WorkspaceFoldersClientErrorCode =
  | 'network'
  | 'timeout'
  | 'unavailable'
  | 'invalid'
  | 'invalid-request'
  | 'invalid-title'
  | 'duplicate-title'
  | 'workspace-not-found'
  | 'invalid-folder'
  | 'duplicate-folder'
  | 'invalid-primary'
  | 'primary-not-writable'
  | 'too-many-folders'
  | 'too-large'
  | 'storage'
  | 'rename-failed'
  | 'pick-failed'
  | 'partial-save'
  | 'delete-failed'
  | 'unknown'

export type WorkspaceFoldersLoadPhase = 'idle' | 'loading' | 'ready' | 'error'

export interface WorkspaceFoldersEditor {
  readonly workspaceId: string
  readonly title: string
  readonly anchorPath: string
}

export interface WorkspaceFoldersClientSnapshot {
  readonly phase: WorkspaceFoldersLoadPhase
  readonly error: WorkspaceFoldersClientErrorCode | null
  readonly views: Readonly<Record<string, WorkspaceFoldersView>>
  readonly editor: WorkspaceFoldersEditor | null
  readonly saving: boolean
  readonly saveError: WorkspaceFoldersClientErrorCode | null
  readonly deleting: boolean
  readonly deleteError: WorkspaceFoldersClientErrorCode | null
}

export interface WorkspaceFoldersSaveInput {
  readonly title: string
  readonly folders: readonly WorkspaceFolderInput[]
  readonly primaryPath: string
}

export interface WorkspaceFoldersService {
  subscribe(listener: () => void): () => void
  getSnapshot(): WorkspaceFoldersClientSnapshot
  configure(capabilities: WorkspaceFoldersCapabilities): () => void
  load(force?: boolean): Promise<void>
  openEditor(workspaceId: string): void
  closeEditor(): void
  saveEditor(input: WorkspaceFoldersSaveInput): Promise<boolean>
  deleteEditor(): Promise<boolean>
  dispose(): void
}

export interface WorkspaceFoldersServiceOptions {
  readonly fetch?: (input: string, init?: RequestInit) => Promise<Response>
  readonly timeoutMs?: number
}

class RequestError extends Error {
  constructor(readonly code: WorkspaceFoldersClientErrorCode) {
    super(code)
    this.name = 'WorkspaceFoldersRequestError'
  }
}

const SERVER_ERROR_CODES = new Set<WorkspaceFoldersClientErrorCode>([
  'invalid-request',
  'invalid-folder',
  'duplicate-folder',
  'invalid-primary',
  'primary-not-writable',
  'too-many-folders',
  'too-large',
  'workspace-not-found',
  'storage',
])

function clientErrorCode(value: unknown): WorkspaceFoldersClientErrorCode {
  return typeof value === 'string' && SERVER_ERROR_CODES.has(value as WorkspaceFoldersClientErrorCode)
    ? value as WorkspaceFoldersClientErrorCode
    : 'unknown'
}

async function readErrorCode(response: Response): Promise<WorkspaceFoldersClientErrorCode> {
  try {
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && !Array.isArray(body)) {
      return clientErrorCode((body as { error?: unknown }).error)
    }
  } catch {
    // Response bodies are untrusted; a missing or non-JSON error body falls back to status handling.
  }
  return response.status === 401 || response.status === 403 || response.status === 404
    ? 'unavailable'
    : response.status === 413
      ? 'too-large'
      : 'unknown'
}

function viewsById(snapshot: WorkspaceFoldersSnapshot): Readonly<Record<string, WorkspaceFoldersView>> {
  return Object.fromEntries(snapshot.workspaces.map(view => [view.workspaceId, view]))
}

export function createWorkspaceFoldersService(
  options: WorkspaceFoldersServiceOptions = {},
): WorkspaceFoldersService {
  const fetcher = options.fetch ?? ((input: string, init?: RequestInit) => globalThis.fetch(input, init))
  const timeoutMs = options.timeoutMs ?? WORKSPACE_FOLDERS_REQUEST_TIMEOUT_MS
  const listeners = new Set<() => void>()
  const lifetime = new AbortController()
  let capabilities: WorkspaceFoldersCapabilities | undefined
  let inFlight: Promise<void> | null = null
  let snapshot: WorkspaceFoldersClientSnapshot = Object.freeze({
    phase: 'idle',
    error: null,
    views: Object.freeze({}),
    editor: null,
    saving: false,
    saveError: null,
    deleting: false,
    deleteError: null,
  })

  const publish = (patch: Partial<WorkspaceFoldersClientSnapshot>): void => {
    snapshot = Object.freeze({ ...snapshot, ...patch })
    for (const listener of [...listeners]) listener()
  }

  const request = async (init: RequestInit): Promise<Response> => {
    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    const onLifetimeAbort = (): void => { controller.abort() }
    if (lifetime.signal.aborted) controller.abort()
    else lifetime.signal.addEventListener('abort', onLifetimeAbort, { once: true })
    try {
      return await fetcher(WORKSPACE_FOLDERS_ROUTE, {
        ...init,
        credentials: 'same-origin',
        signal: controller.signal,
      })
    } catch {
      throw new RequestError(timedOut ? 'timeout' : lifetime.signal.aborted ? 'unavailable' : 'network')
    } finally {
      clearTimeout(timer)
      lifetime.signal.removeEventListener('abort', onLifetimeAbort)
    }
  }

  const load = (force = false): Promise<void> => {
    if (inFlight !== null) return inFlight
    if (!force && snapshot.phase === 'ready') return Promise.resolve()
    publish({ phase: 'loading', error: null })
    const run = (async () => {
      try {
        const response = await request({
          method: 'GET',
          headers: { accept: 'application/json' },
        })
        if (!response.ok) throw new RequestError(await readErrorCode(response))
        let body: unknown
        try {
          body = await response.json()
        } catch {
          throw new RequestError('invalid')
        }
        const parsed = parseWorkspaceFoldersSnapshot(body)
        if (parsed === undefined) throw new RequestError('invalid')
        publish({ phase: 'ready', error: null, views: viewsById(parsed) })
      } catch (error) {
        const code = error instanceof RequestError ? error.code : 'unknown'
        publish({ phase: 'error', error: code })
      }
    })()
    const tracked = run.finally(() => {
      if (inFlight === tracked) inFlight = null
    })
    inFlight = tracked
    return tracked
  }

  const openEditor = (workspaceId: string): void => {
    const workspace = capabilities?.listWorkspaces().find(item => item.workspaceId === workspaceId)
    if (workspace === undefined) return
    publish({
      editor: { workspaceId, title: workspace.title, anchorPath: workspace.path },
      saveError: null,
      deleteError: null,
    })
    void load(true)
  }

  const closeEditor = (): void => {
    if (snapshot.saving || snapshot.deleting) return
    publish({ editor: null, saveError: null, deleteError: null })
  }

  const saveEditor = async (input: WorkspaceFoldersSaveInput): Promise<boolean> => {
    const current = snapshot
    const editor = current.editor
    if (editor === null || current.saving || current.deleting) return false
    const title = input.title.trim()
    const fail = (code: WorkspaceFoldersClientErrorCode): false => {
      publish({ saving: false, saveError: code })
      return false
    }
    if (title === '') {
      publish({ saveError: 'invalid-title' })
      return false
    }
    if (input.folders.length === 0) {
      if (input.primaryPath !== '') {
        publish({ saveError: 'invalid-primary' })
        return false
      }
    } else {
      const paths = new Set<string>()
      for (const folder of input.folders) {
        const key = workspaceFolderPathKey(folder.path)
        if (paths.has(key)) {
          publish({ saveError: 'duplicate-folder' })
          return false
        }
        paths.add(key)
      }
      if (!input.folders.some(folder => folder.path === input.primaryPath)) {
        publish({ saveError: 'invalid-primary' })
        return false
      }
      if (input.folders.find(folder => folder.path === input.primaryPath)?.access !== 'read-write') {
        publish({ saveError: 'primary-not-writable' })
        return false
      }
    }
    if (capabilities === undefined) {
      publish({ saveError: 'unavailable' })
      return false
    }
    const caps = capabilities
    if (caps.listWorkspaces().some(item => item.workspaceId !== editor.workspaceId && item.title === title)) {
      publish({ saveError: 'duplicate-title' })
      return false
    }
    publish({ saving: true, saveError: null, deleteError: null })
    let renamed = false
    if (title !== editor.title) {
      try {
        await caps.renameWorkspace(editor.workspaceId, title)
        renamed = true
      } catch {
        return fail('rename-failed')
      }
    }
    const failWithRollback = async (code: WorkspaceFoldersClientErrorCode): Promise<false> => {
      if (!renamed) return fail(code)
      try {
        await caps.renameWorkspace(editor.workspaceId, editor.title)
        return fail(code)
      } catch {
        return fail('partial-save')
      }
    }
    const payload: WorkspaceFoldersSaveRequest = {
      workspaceId: editor.workspaceId,
      folders: input.folders.map(folder => ({ path: folder.path, access: folder.access })),
      primaryPath: input.primaryPath,
    }
    try {
      const response = await request({
        method: 'PUT',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
        },
        body: JSON.stringify(payload),
      })
      if (!response.ok) return await failWithRollback(await readErrorCode(response))
      let body: unknown
      try {
        body = await response.json()
      } catch {
        return await failWithRollback('invalid')
      }
      const parsed = parseWorkspaceFoldersSnapshot(body)
      if (parsed === undefined) return await failWithRollback('invalid')
      publish({
        phase: 'ready',
        error: null,
        views: viewsById(parsed),
        editor: null,
        saving: false,
        saveError: null,
        deleteError: null,
      })
      return true
    } catch (error) {
      return await failWithRollback(error instanceof RequestError ? error.code : 'unknown')
    }
  }

  const deleteEditor = async (): Promise<boolean> => {
    const current = snapshot
    const editor = current.editor
    if (editor === null || current.saving || current.deleting) return false
    if (capabilities === undefined) {
      publish({ deleteError: 'unavailable' })
      return false
    }
    const caps = capabilities
    publish({ deleting: true, deleteError: null, saveError: null })
    try {
      await caps.deleteWorkspace(editor.workspaceId)
    } catch {
      publish({ deleting: false, deleteError: 'delete-failed' })
      return false
    }
    const views = { ...snapshot.views }
    delete views[editor.workspaceId]
    publish({ deleting: false, deleteError: null, editor: null, views })
    return true
  }

  const configure = (next: WorkspaceFoldersCapabilities): (() => void) => {
    capabilities = next
    return () => {
      if (capabilities === next) capabilities = undefined
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: () => snapshot,
    configure,
    load,
    openEditor,
    closeEditor,
    saveEditor,
    deleteEditor,
    dispose() {
      lifetime.abort()
      listeners.clear()
    },
  }
}
