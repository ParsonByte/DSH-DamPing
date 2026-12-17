export const WORKSPACE_FOLDERS_ROUTE = '/api/dsh-damping/workspace-folders'
export const WORKSPACE_FOLDER_LIMIT = 24
export const WORKSPACE_FOLDERS_MAX_BODY_BYTES = 256 * 1024
export const WORKSPACE_FOLDER_PATH_MAX = 4096
export const WORKSPACE_FOLDERS_WORKSPACE_ID_MAX = 200

export const WORKSPACE_FOLDER_ACCESS = [
  'read-only',
  'write-only',
  'read-write',
] as const

export type WorkspaceFolderAccess = (typeof WORKSPACE_FOLDER_ACCESS)[number]

export interface WorkspaceFolderInput {
  readonly path: string
  readonly access: WorkspaceFolderAccess
}

export interface WorkspaceFolderView extends WorkspaceFolderInput {
  readonly name: string
  readonly primary: boolean
}

export interface WorkspaceFoldersView {
  readonly workspaceId: string
  readonly anchorPath: string
  readonly primaryPath: string
  readonly folders: readonly WorkspaceFolderView[]
  readonly managed: boolean
}

export interface WorkspaceFoldersSnapshot {
  readonly workspaces: readonly WorkspaceFoldersView[]
}

export interface WorkspaceFoldersSaveRequest {
  readonly workspaceId: string
  readonly folders: readonly WorkspaceFolderInput[]
  readonly primaryPath: string
}

export function isWorkspaceFolderAccess(value: unknown): value is WorkspaceFolderAccess {
  return value === 'read-only' || value === 'write-only' || value === 'read-write'
}

export function accessAllowsRead(access: WorkspaceFolderAccess): boolean {
  return access === 'read-only' || access === 'read-write'
}

export function accessAllowsWrite(access: WorkspaceFolderAccess): boolean {
  return access === 'write-only' || access === 'read-write'
}

export function folderNameOf(path: string): string {
  const trimmed = path.replace(/[\\/]+$/u, '')
  if (trimmed === '') return path
  const separator = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
  return trimmed.slice(separator + 1)
}

export function workspaceFolderPathKey(path: string): string {
  const normalized = path.replace(/\\/gu, '/')
  if (normalized === '/' || /^[A-Za-z]:\/$/u.test(normalized)) return normalized
  return normalized.replace(/\/+$/u, '')
}

export function isWorkspaceFolderPolicyActive(
  folders: readonly WorkspaceFolderInput[],
  primaryPath: string,
  anchorPath: string,
): boolean {
  if (folders.length === 0) return false
  return folders.length > 1
    || primaryPath !== anchorPath
    || folders.some(folder => folder.access !== 'read-write')
}

export function makeWorkspaceFoldersView(
  workspaceId: string,
  anchorPath: string,
  folders: readonly WorkspaceFolderInput[],
  primaryPath: string,
): WorkspaceFoldersView {
  const managed = isWorkspaceFolderPolicyActive(folders, primaryPath, anchorPath)
  return {
    workspaceId,
    anchorPath,
    primaryPath,
    managed,
    folders: folders.map(folder => ({
      path: folder.path,
      name: folderNameOf(folder.path),
      access: folder.access,
      primary: folder.path === primaryPath,
    })),
  }
}

export function defaultWorkspaceFoldersView(
  workspaceId: string,
  anchorPath: string,
): WorkspaceFoldersView {
  return makeWorkspaceFoldersView(
    workspaceId,
    anchorPath,
    [{ path: anchorPath, access: 'read-write' }],
    anchorPath,
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

export function parseWorkspaceFoldersSnapshot(value: unknown): WorkspaceFoldersSnapshot | undefined {
  if (!isRecord(value) || !Array.isArray(value.workspaces)) return undefined
  const workspaces: WorkspaceFoldersView[] = []
  const seenWorkspaceIds = new Set<string>()
  for (const candidate of value.workspaces) {
    if (!isRecord(candidate)) return undefined
    const { workspaceId, anchorPath, primaryPath, managed, folders } = candidate
    if (!nonEmptyString(workspaceId) || !nonEmptyString(anchorPath)
      || typeof primaryPath !== 'string' || primaryPath.length > WORKSPACE_FOLDER_PATH_MAX
      || typeof managed !== 'boolean' || !Array.isArray(folders)
      || folders.length > WORKSPACE_FOLDER_LIMIT || seenWorkspaceIds.has(workspaceId)) {
      return undefined
    }
    const parsedFolders: WorkspaceFolderView[] = []
    const seenPaths = new Set<string>()
    for (const folder of folders) {
      if (!isRecord(folder) || !nonEmptyString(folder.path) || !nonEmptyString(folder.name)
        || !isWorkspaceFolderAccess(folder.access) || typeof folder.primary !== 'boolean') {
        return undefined
      }
      if (seenPaths.has(folder.path)) return undefined
      seenPaths.add(folder.path)
      parsedFolders.push({
        path: folder.path,
        name: folder.name,
        access: folder.access,
        primary: folder.primary,
      })
    }
    if (parsedFolders.length === 0) {
      if (primaryPath !== '') return undefined
    } else {
      const primaries = parsedFolders.filter(folder => folder.primary)
      if (!nonEmptyString(primaryPath) || primaries.length !== 1 || primaries[0]?.path !== primaryPath) {
        return undefined
      }
      if (primaries[0]?.access !== 'read-write') return undefined
    }
    const expectedManaged = isWorkspaceFolderPolicyActive(parsedFolders, primaryPath, anchorPath)
    if (managed !== expectedManaged) return undefined
    seenWorkspaceIds.add(workspaceId)
    workspaces.push({
      workspaceId,
      anchorPath,
      primaryPath,
      folders: parsedFolders,
      managed,
    })
  }
  return { workspaces }
}
