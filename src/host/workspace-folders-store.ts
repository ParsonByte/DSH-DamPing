import { randomUUID } from 'node:crypto'
import { mkdir, readFile, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import {
  WORKSPACE_FOLDER_LIMIT,
  WORKSPACE_FOLDER_PATH_MAX,
  WORKSPACE_FOLDERS_WORKSPACE_ID_MAX,
  isWorkspaceFolderAccess,
  makeWorkspaceFoldersView,
  defaultWorkspaceFoldersView,
  type WorkspaceFolderAccess,
  type WorkspaceFolderInput,
  type WorkspaceFoldersSaveRequest,
  type WorkspaceFoldersSnapshot,
  type WorkspaceFoldersView,
} from '../core/workspace-folders.js'

export interface WorkspaceLike {
  readonly id: string
  readonly path: string
  readonly title?: string
  readonly sessionIds?: readonly string[]
}

export interface WorkspaceRegistryLike {
  list(): readonly WorkspaceLike[]
  get(id: string): WorkspaceLike | undefined
}

export interface StoredWorkspaceFolder {
  readonly path: string
  readonly access: WorkspaceFolderAccess
}

export interface WorkspaceFolderRecord {
  readonly workspaceId: string
  readonly anchorPath: string
  readonly primaryPath: string
  readonly folders: readonly StoredWorkspaceFolder[]
  readonly updatedAt: string
}

export type WorkspaceFoldersErrorCode =
  | 'invalid-request'
  | 'workspace-not-found'
  | 'invalid-folder'
  | 'duplicate-folder'
  | 'invalid-primary'
  | 'primary-not-writable'
  | 'too-many-folders'
  | 'storage'

export class WorkspaceFoldersError extends Error {
  readonly code: WorkspaceFoldersErrorCode
  readonly status: number

  constructor(code: WorkspaceFoldersErrorCode, status: number, message: string) {
    super(message)
    this.name = 'WorkspaceFoldersError'
    this.code = code
    this.status = status
  }
}

interface StoredFileV1 {
  readonly version: 1
  readonly workspaces: readonly WorkspaceFolderRecord[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isErrno(error: unknown, code: string): boolean {
  return (error as NodeJS.ErrnoException | null)?.code === code
}

function hasControlCharacter(value: string): boolean {
  return /[\u0000-\u001f\u007f]/u.test(value)
}

function pathKey(path: string): string {
  return process.platform === 'win32' ? path.toLowerCase() : path
}

export function resolveWorkspaceFoldersDataFile(
  env: NodeJS.ProcessEnv = process.env,
  homeDirectory: string = homedir(),
): string {
  const configured = env.DSH_HOME?.trim()
  const home = configured ? resolve(configured) : join(homeDirectory, '.dsh')
  return join(home, 'data', 'dsh-damping', 'workspace-folders.json')
}

function parseSaveRequest(raw: unknown): WorkspaceFoldersSaveRequest {
  if (!isRecord(raw)) throw new WorkspaceFoldersError('invalid-request', 400, 'request body must be an object')
  const { workspaceId, folders, primaryPath } = raw
  if (typeof workspaceId !== 'string' || workspaceId.length === 0
    || workspaceId.length > WORKSPACE_FOLDERS_WORKSPACE_ID_MAX || hasControlCharacter(workspaceId)) {
    throw new WorkspaceFoldersError('invalid-request', 400, 'workspaceId is invalid')
  }
  if (typeof primaryPath !== 'string' || primaryPath.length > WORKSPACE_FOLDER_PATH_MAX) {
    throw new WorkspaceFoldersError('invalid-request', 400, 'primaryPath is invalid')
  }
  if (!Array.isArray(folders)) {
    throw new WorkspaceFoldersError('invalid-request', 400, 'folders must be an array')
  }
  if (folders.length > WORKSPACE_FOLDER_LIMIT) {
    throw new WorkspaceFoldersError('too-many-folders', 400, 'too many folders')
  }
  const parsed: WorkspaceFolderInput[] = []
  for (const folder of folders) {
    if (!isRecord(folder) || typeof folder.path !== 'string' || folder.path.length === 0
      || folder.path.length > WORKSPACE_FOLDER_PATH_MAX || hasControlCharacter(folder.path)
      || !isWorkspaceFolderAccess(folder.access)) {
      throw new WorkspaceFoldersError('invalid-folder', 400, 'folder entry is invalid')
    }
    parsed.push({ path: folder.path, access: folder.access })
  }
  if (parsed.length === 0) {
    if (primaryPath !== '') throw new WorkspaceFoldersError('invalid-primary', 400, 'primaryPath must be empty without folders')
  } else if (!parsed.some(folder => folder.path === primaryPath)) {
    throw new WorkspaceFoldersError('invalid-primary', 400, 'primaryPath must name one listed folder')
  } else if (parsed.find(folder => folder.path === primaryPath)?.access !== 'read-write') {
    throw new WorkspaceFoldersError('primary-not-writable', 400, 'the primary folder must be read-write')
  }
  return { workspaceId, folders: parsed, primaryPath }
}

function parseStoredRecord(raw: unknown): WorkspaceFolderRecord {
  if (!isRecord(raw) || typeof raw.workspaceId !== 'string' || raw.workspaceId.length === 0
    || typeof raw.anchorPath !== 'string' || raw.anchorPath.length === 0
    || typeof raw.primaryPath !== 'string' || raw.primaryPath.length > WORKSPACE_FOLDER_PATH_MAX
    || typeof raw.updatedAt !== 'string'
    || !Array.isArray(raw.folders) || raw.folders.length > WORKSPACE_FOLDER_LIMIT) {
    throw new Error('invalid workspace folder record')
  }
  const seen = new Set<string>()
  const folders: StoredWorkspaceFolder[] = []
  for (const folder of raw.folders) {
    if (!isRecord(folder) || typeof folder.path !== 'string' || folder.path.length === 0
      || folder.path.length > WORKSPACE_FOLDER_PATH_MAX || hasControlCharacter(folder.path)
      || !isWorkspaceFolderAccess(folder.access)) {
      throw new Error('invalid stored folder')
    }
    const key = pathKey(folder.path)
    if (seen.has(key)) throw new Error('duplicate stored folder')
    seen.add(key)
    folders.push({ path: folder.path, access: folder.access })
  }
  if (folders.length === 0) {
    if (raw.primaryPath !== '') throw new Error('stored primary folder must be empty without folders')
  } else if (!folders.some(folder => folder.path === raw.primaryPath)) {
    throw new Error('stored primary folder is not listed')
  }
  const normalizedFolders = folders.map<StoredWorkspaceFolder>(folder => (
    folder.path === raw.primaryPath && folder.access !== 'read-write'
      ? { ...folder, access: 'read-write' }
      : folder
  ))
  return {
    workspaceId: raw.workspaceId,
    anchorPath: raw.anchorPath,
    primaryPath: raw.primaryPath,
    folders: normalizedFolders,
    updatedAt: raw.updatedAt,
  }
}

async function canonicalDirectory(path: string): Promise<string> {
  if (!isAbsolute(path)) throw new WorkspaceFoldersError('invalid-folder', 400, 'folder path must be absolute')
  try {
    const canonical = await realpath(path)
    const info = await stat(canonical)
    if (!info.isDirectory()) throw new WorkspaceFoldersError('invalid-folder', 400, 'folder path is not a directory')
    return canonical
  } catch (error) {
    if (error instanceof WorkspaceFoldersError) throw error
    if (isErrno(error, 'ENOENT') || isErrno(error, 'ENOTDIR') || isErrno(error, 'EACCES')
      || isErrno(error, 'EINVAL') || isErrno(error, 'ELOOP') || isErrno(error, 'ENAMETOOLONG')) {
      throw new WorkspaceFoldersError('invalid-folder', 400, 'folder path is not an accessible directory')
    }
    throw error
  }
}

export class WorkspaceFoldersStore {
  readonly dataFile: string
  private records = new Map<string, WorkspaceFolderRecord>()
  private ready: Promise<void> | undefined
  private loaded = false
  private tail: Promise<void> = Promise.resolve()
  private readonly listeners = new Set<() => void>()

  constructor(
    dataDirOrFile: string,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {
    this.dataFile = dataDirOrFile.endsWith('.json') ? dataDirOrFile : join(dataDirOrFile, 'workspace-folders.json')
  }

  get isLoaded(): boolean {
    return this.loaded
  }

  ensureLoaded(): Promise<void> {
    if (this.loaded) return Promise.resolve()
    if (this.ready === undefined) {
      this.ready = this.readDisk().catch((error: unknown) => {
        this.ready = undefined
        throw error
      })
    }
    return this.ready
  }

  getRecord(workspaceId: string): WorkspaceFolderRecord | undefined {
    return this.records.get(workspaceId)
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  snapshot(workspaces: readonly WorkspaceLike[]): WorkspaceFoldersSnapshot {
    return {
      workspaces: workspaces.map(workspace => this.viewOf(workspace)),
    }
  }

  async save(raw: unknown, registry: Pick<WorkspaceRegistryLike, 'get' | 'list'>): Promise<WorkspaceFoldersView> {
    const request = parseSaveRequest(raw)
    return this.enqueue(async () => {
      await this.ensureLoaded()
      const workspace = registry.get(request.workspaceId)
      if (workspace === undefined) {
        throw new WorkspaceFoldersError('workspace-not-found', 404, 'workspace was not found')
      }
      const canonicalByInput = new Map<string, string>()
      const seenCanonical = new Set<string>()
      const folders: StoredWorkspaceFolder[] = []
      for (const folder of request.folders) {
        const canonical = await canonicalDirectory(folder.path)
        const key = pathKey(canonical)
        if (seenCanonical.has(key)) {
          throw new WorkspaceFoldersError('duplicate-folder', 400, 'the same folder is listed more than once')
        }
        seenCanonical.add(key)
        canonicalByInput.set(folder.path, canonical)
        folders.push({ path: canonical, access: folder.access })
      }
      const primaryPath = folders.length === 0 ? '' : canonicalByInput.get(request.primaryPath)
      if (primaryPath === undefined) {
        throw new WorkspaceFoldersError('invalid-primary', 400, 'primaryPath must name one listed folder')
      }
      const record: WorkspaceFolderRecord = {
        workspaceId: workspace.id,
        anchorPath: workspace.path,
        primaryPath,
        folders,
        updatedAt: this.now(),
      }
      const nextRecords = new Map<string, WorkspaceFolderRecord>()
      const liveIds = new Set(registry.list().map(item => item.id))
      for (const [id, stored] of this.records) {
        if (liveIds.has(id)) nextRecords.set(id, stored)
      }
      nextRecords.set(workspace.id, record)
      await this.writeAtomic({
        version: 1,
        workspaces: [...nextRecords.values()],
      })
      this.records = nextRecords
      for (const listener of [...this.listeners]) listener()
      return this.viewOf(workspace)
    })
  }

  private viewOf(workspace: WorkspaceLike): WorkspaceFoldersView {
    const record = this.records.get(workspace.id)
    if (record === undefined) return defaultWorkspaceFoldersView(workspace.id, workspace.path)
    return makeWorkspaceFoldersView(workspace.id, workspace.path, record.folders, record.primaryPath)
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation, operation)
    this.tail = result.then(() => undefined, () => undefined)
    return result
  }

  private async readDisk(): Promise<void> {
    let raw: string
    try {
      raw = await readFile(this.dataFile, 'utf8')
    } catch (error) {
      if (isErrno(error, 'ENOENT')) {
        this.records = new Map()
        this.loaded = true
        for (const listener of [...this.listeners]) listener()
        return
      }
      throw new WorkspaceFoldersError('storage', 500, 'workspace folder storage could not be read')
    }
    let document: unknown
    try {
      document = JSON.parse(raw)
    } catch {
      throw new WorkspaceFoldersError('storage', 500, 'workspace folder storage is not valid JSON')
    }
    if (!isRecord(document) || document.version !== 1 || !Array.isArray(document.workspaces)) {
      throw new WorkspaceFoldersError('storage', 500, 'workspace folder storage has an unsupported shape')
    }
    const next = new Map<string, WorkspaceFolderRecord>()
    try {
      for (const entry of document.workspaces) {
        const record = parseStoredRecord(entry)
        if (next.has(record.workspaceId)) throw new Error('duplicate workspace folder record')
        next.set(record.workspaceId, record)
      }
    } catch {
      throw new WorkspaceFoldersError('storage', 500, 'workspace folder storage is invalid')
    }
    this.records = next
    this.loaded = true
    for (const listener of [...this.listeners]) listener()
  }

  private async writeAtomic(document: StoredFileV1): Promise<void> {
    const temporary = `${this.dataFile}.${randomUUID()}.tmp`
    try {
      await mkdir(dirname(this.dataFile), { recursive: true, mode: 0o700 })
      await writeFile(temporary, `${JSON.stringify(document, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
      await rename(temporary, this.dataFile)
    } catch {
      await unlink(temporary).catch((error: unknown) => {
        if (!isErrno(error, 'ENOENT')) throw error
      })
      throw new WorkspaceFoldersError('storage', 500, 'workspace folder storage could not be written')
    }
  }
}
