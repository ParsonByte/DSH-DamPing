import { realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, resolve as resolvePath, sep } from 'node:path'
import {
  accessAllowsRead,
  accessAllowsWrite,
  folderNameOf,
  isWorkspaceFolderPolicyActive,
  type WorkspaceFolderAccess,
} from '../core/workspace-folders.js'
import type {
  WorkspaceFolderRecord,
  WorkspaceFoldersStore,
  WorkspaceLike,
  WorkspaceRegistryLike,
} from './workspace-folders-store.js'

export const WORKSPACE_FOLDER_DENIED_CODE = 'DAMPING_WORKSPACE_FOLDER_DENIED'
export const WORKSPACE_FOLDER_DENIED_NAME = 'DamPingWorkspaceFolderPermission'

export interface FolderGuardSessionLike {
  readonly id: string
  readonly header?: {
    readonly cwd?: string
    readonly origin?: string
    readonly parentSession?: string
  }
  deriveMessages?(): readonly { readonly role?: string }[]
}

export interface FolderGuardAgentLike {
  readonly session?: FolderGuardSessionLike
}

export interface WorkspaceFolderGuardExecution {
  readonly name: string
  readonly arguments: unknown
  readonly agent?: FolderGuardAgentLike
  readonly host?: unknown
}

export interface WorkspaceFolderDenial {
  readonly reason: string
  readonly info: {
    readonly name: typeof WORKSPACE_FOLDER_DENIED_NAME
    readonly code: typeof WORKSPACE_FOLDER_DENIED_CODE
  }
}

export interface ActiveWorkspaceFolders {
  readonly workspaceId: string
  readonly anchorPath: string
  readonly primaryPath: string
  readonly folders: readonly { readonly path: string; readonly access: WorkspaceFolderAccess }[]
}

export interface WorkspaceFolderGuardOptions {
  readonly store: Pick<WorkspaceFoldersStore, 'getRecord'>
  readonly registry: Pick<WorkspaceRegistryLike, 'list'>
  readonly workingDirectory?: {
    get(session: FolderGuardSessionLike): string | undefined
  }
  readonly realpath?: (path: string) => string
  readonly platform?: NodeJS.Platform
  readonly homeDirectory?: string
}

interface ToolRequirement {
  readonly kind: 'read' | 'write' | 'execute'
  readonly paths: readonly string[]
}

const EXECUTE_TOOLS = new Set([
  'bash',
  'pwsh',
  'terminal_open',
  'terminal_send',
  'run_code',
  'enter_worktree',
  'exit_worktree',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function compareKey(path: string, platform: NodeJS.Platform): string {
  return platform === 'win32' ? path.toLowerCase() : path
}

function normalizedRoot(root: string): string {
  const trimmed = root.replace(/[\\/]+$/u, '')
  return trimmed === '' ? sep : trimmed
}

function pathWithin(root: string, target: string, platform: NodeJS.Platform): boolean {
  const base = normalizedRoot(root)
  const key = (value: string): string => compareKey(value, platform)
  if (key(target) === key(base)) return true
  const prefix = base.endsWith(sep) ? base : `${base}${sep}`
  return key(target).startsWith(key(prefix))
}

function samePath(left: string, right: string, platform: NodeJS.Platform): boolean {
  return compareKey(resolvePath(left), platform) === compareKey(resolvePath(right), platform)
}

function expandHomePrefix(requested: string, platform: NodeJS.Platform, homeDirectory: string): string {
  if (requested === '~' || requested.startsWith('~/')) return `${homeDirectory}${requested.slice(1)}`
  if (platform === 'win32' && requested.startsWith('~\\')) return `${homeDirectory}${requested.slice(1)}`
  return requested
}

function canonicalPath(
  rawPath: string,
  cwd: string,
  realpath: (path: string) => string,
  platform: NodeJS.Platform,
  homeDirectory: string,
): string {
  const requested = expandHomePrefix(rawPath, platform, homeDirectory)
  const absolute = isAbsolute(requested) ? resolvePath(requested) : resolvePath(cwd, requested)
  const suffix: string[] = []
  let cursor = absolute
  for (;;) {
    try {
      const canonical = realpath(cursor)
      return suffix.length === 0 ? canonical : join(canonical, ...suffix.reverse())
    } catch (error) {
      const code = (error as NodeJS.ErrnoException | null)?.code
      if (code !== 'ENOENT' && code !== 'ENOTDIR') throw error
      const parent = dirname(cursor)
      if (parent === cursor) return absolute
      suffix.push(basename(cursor))
      cursor = parent
    }
  }
}

function contextOfWorkspace(
  workspace: WorkspaceLike,
  store: Pick<WorkspaceFoldersStore, 'getRecord'>,
): ActiveWorkspaceFolders | undefined {
  const record = store.getRecord(workspace.id)
  if (record === undefined) return undefined
  if (!isWorkspaceFolderPolicyActive(record.folders, record.primaryPath, workspace.path)) return undefined
  return {
    workspaceId: workspace.id,
    anchorPath: workspace.path,
    primaryPath: record.primaryPath,
    folders: record.folders,
  }
}

export function activeWorkspaceFoldersForSession(
  session: FolderGuardSessionLike,
  registry: Pick<WorkspaceRegistryLike, 'list'>,
  store: Pick<WorkspaceFoldersStore, 'getRecord'>,
  options: { readonly workingDirectory?: { get(session: FolderGuardSessionLike): string | undefined }; readonly platform?: NodeJS.Platform } = {},
): ActiveWorkspaceFolders | undefined {
  if (session.header?.origin === 'side') return undefined
  const workspaces = registry.list()
  const visited = new Set<string>()
  let currentId: string | undefined = session.id
  while (currentId !== undefined && !visited.has(currentId)) {
    visited.add(currentId)
    const workspace = workspaces.find(item => item.sessionIds?.includes(currentId as string) === true)
    if (workspace !== undefined) return contextOfWorkspace(workspace, store)
    currentId = currentId === session.id ? session.header?.parentSession : undefined
  }
  const candidates = [
    session.header?.cwd,
    options.workingDirectory?.get(session),
  ].filter((value): value is string => typeof value === 'string' && value !== '')
  const platform = options.platform ?? process.platform
  for (const candidate of candidates) {
    const owner = workspaces.find(workspace => samePath(workspace.path, candidate, platform))
    if (owner !== undefined) return contextOfWorkspace(owner, store)
  }
  for (const candidate of candidates) {
    const owner = workspaces.find((workspace) => {
      const record = store.getRecord(workspace.id)
      return record !== undefined && record.primaryPath !== ''
        && samePath(record.primaryPath, candidate, platform)
    })
    if (owner !== undefined) return contextOfWorkspace(owner, store)
  }
  let containingWorkspace: { readonly workspace: WorkspaceLike; readonly depth: number } | undefined
  for (const candidate of candidates) {
    for (const workspace of workspaces) {
      const record = store.getRecord(workspace.id)
      if (record === undefined) continue
      for (const folder of record.folders) {
        if (!pathWithin(folder.path, candidate, platform)) continue
        if (containingWorkspace === undefined || folder.path.length > containingWorkspace.depth) {
          containingWorkspace = { workspace, depth: folder.path.length }
        }
      }
    }
  }
  if (containingWorkspace !== undefined) {
    return contextOfWorkspace(containingWorkspace.workspace, store)
  }
  return undefined
}

const PATCH_ADD = '*** Add File: '
const PATCH_DELETE = '*** Delete File: '
const PATCH_UPDATE = '*** Update File: '
const PATCH_MOVE = '*** Move to: '
const PATCH_END = '*** End Patch'
const PATCH_END_OF_FILE = '*** End of File'

function trimWhiteSpace(value: string): string {
  return value.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, '')
}

function trimEndWhiteSpace(value: string): string {
  return value.replace(/\p{White_Space}+$/u, '')
}

export function applyPatchTargets(input: string): readonly string[] {
  const targets: string[] = []
  const lines = trimWhiteSpace(input).split(/\r?\n/u)
  if (lines.length < 2) return []
  let kind: 'add' | 'delete' | 'update' | undefined
  let moveSeen = false
  let updateHasHunk = false
  let ended = false
  const first = trimWhiteSpace(lines[0] ?? '') === '*** Begin Patch' ? 1 : 0
  for (let index = first; index < lines.length; index += 1) {
    const line = lines[index] as string
    const last = index === lines.length - 1
    const header = kind === 'update' && !last ? trimEndWhiteSpace(line) : trimWhiteSpace(line)
    if (ended) continue
    if (header === PATCH_END) {
      ended = true
      continue
    }
    if (header.startsWith(PATCH_ADD)) {
      targets.push(header.slice(PATCH_ADD.length))
      kind = 'add'
      continue
    }
    if (header.startsWith(PATCH_DELETE)) {
      targets.push(header.slice(PATCH_DELETE.length))
      kind = 'delete'
      continue
    }
    if (header.startsWith(PATCH_UPDATE)) {
      targets.push(header.slice(PATCH_UPDATE.length))
      kind = 'update'
      moveSeen = false
      updateHasHunk = false
      continue
    }
    if (kind !== 'update') continue
    const text = trimEndWhiteSpace(line)
    if (!updateHasHunk && !moveSeen && text.startsWith(PATCH_MOVE)) {
      targets.push(text.slice(PATCH_MOVE.length))
      moveSeen = true
      continue
    }
    if (text === '@@' || text.startsWith('@@ ')) {
      updateHasHunk = true
      continue
    }
    if (text === PATCH_END_OF_FILE) continue
    updateHasHunk = true
  }
  return targets.filter(target => target.length > 0)
}

function stringArgument(args: Record<string, unknown>, key: string): string | undefined {
  return typeof args[key] === 'string' ? args[key] : undefined
}

export function toolRequirement(name: string, rawArgs: unknown): ToolRequirement | undefined {
  if (EXECUTE_TOOLS.has(name)) return { kind: 'execute', paths: [] }
  if (!isRecord(rawArgs)) return undefined
  if (name === 'read' || name === 'read_image') {
    const path = stringArgument(rawArgs, 'file_path')
    return path === undefined ? undefined : { kind: 'read', paths: [path] }
  }
  if (name === 'write' || name === 'edit') {
    const path = stringArgument(rawArgs, 'file_path')
    return path === undefined ? undefined : { kind: 'write', paths: [path] }
  }
  if (name === 'glob' || name === 'grep') {
    if (rawArgs.path !== undefined && typeof rawArgs.path !== 'string') return undefined
    return { kind: 'read', paths: [typeof rawArgs.path === 'string' && rawArgs.path !== '' ? rawArgs.path : '.'] }
  }
  if (name === 'apply_patch') {
    const input = stringArgument(rawArgs, 'input')
    if (input === undefined) return undefined
    const paths = applyPatchTargets(input)
    return paths.length === 0 ? undefined : { kind: 'write', paths }
  }
  if (name === 'str_replace_editor') {
    const path = stringArgument(rawArgs, 'path')
    if (path === undefined) return undefined
    return { kind: rawArgs.command === 'view' ? 'read' : 'write', paths: [path] }
  }
  if (name === 'document_render' || name === 'document_convert' || name === 'document_recalculate') {
    const input = stringArgument(rawArgs, 'input')
    return input === undefined ? undefined : { kind: 'read', paths: [input] }
  }
  if (name === 'present') {
    if (!Array.isArray(rawArgs.files)) return undefined
    const paths: string[] = []
    for (const file of rawArgs.files) {
      if (!isRecord(file)) return undefined
      const path = stringArgument(file, 'path')
      if (path === undefined) return undefined
      paths.push(path)
    }
    return paths.length === 0 ? undefined : { kind: 'read', paths }
  }
  return undefined
}

function denial(reason: string): WorkspaceFolderDenial {
  return {
    reason,
    info: { name: WORKSPACE_FOLDER_DENIED_NAME, code: WORKSPACE_FOLDER_DENIED_CODE },
  }
}

function accessLabel(access: WorkspaceFolderAccess): string {
  return access === 'read-only' ? 'read-only' : access === 'write-only' ? 'write-only' : 'read-write'
}

export function workspaceFoldersPromptText(context: ActiveWorkspaceFolders): string {
  const lines = [
    'Workspace folder policy (user-configured and enforced for file tools):',
    ...context.folders.map((folder) => {
      const primary = folder.path === context.primaryPath ? ', primary' : ''
      return `- ${JSON.stringify(folderNameOf(folder.path))} [${accessLabel(folder.access)}${primary}]: ${JSON.stringify(folder.path)}`
    }),
    'Access semantics: read-only = read/search only; write-only = create/modify only (no read/list/search); read-write = both.',
    'File tools may access only paths inside these directories. Reads and searches require read access; writes, edits, patches, moves, and deletes require write access. Paths outside these directories are denied.',
    'The primary folder is the working directory for new sessions.',
    context.folders.some(folder => folder.access !== 'read-write')
      ? 'Command execution tools (bash, pwsh, terminal_open, terminal_send, run_code, enter_worktree, exit_worktree) are unavailable in this workspace while any folder is read-only or write-only. Use the directly exposed file tools instead; in a run_code-only (PTC) preset no tools are available until every folder is read-write.'
      : 'All configured folders are read-write, so command execution tools remain available.',
  ]
  return lines.join('\n')
}

export function createWorkspaceFolderGuard(
  options: WorkspaceFolderGuardOptions,
): (execution: WorkspaceFolderGuardExecution) => WorkspaceFolderDenial | undefined {
  const platform = options.platform ?? process.platform
  const realpath = options.realpath ?? realpathSync.native
  const homeDirectory = options.homeDirectory ?? homedir()
  return (execution) => {
    const session = execution.agent?.session
    if (session === undefined) return undefined
    const context = activeWorkspaceFoldersForSession(session, options.registry, options.store, {
      workingDirectory: options.workingDirectory,
      platform,
    })
    if (context === undefined) return undefined
    const requirement = toolRequirement(execution.name, execution.arguments)
    if (requirement === undefined) return undefined
    if (execution.host !== undefined) {
      return denial(
        `Workspace folder permissions cannot verify paths on a non-local execution host, so "${execution.name}" is blocked while folder permissions are active.`,
      )
    }
    if (requirement.kind === 'execute') {
      if (!context.folders.some(folder => folder.access !== 'read-write')) return undefined
      return denial(
        `Workspace folder permissions block "${execution.name}" while any configured folder is read-only or write-only. Use directly exposed DSH file tools according to each folder's access; in a run_code-only (PTC) preset no tools are available until every folder is read-write.`,
      )
    }
    const cwd = options.workingDirectory?.get(session) ?? session.header?.cwd
    for (const rawPath of requirement.paths) {
      if (cwd === undefined && !isAbsolute(rawPath)) {
        return denial(`Workspace folder permissions could not resolve the relative path ${JSON.stringify(rawPath)} because the session has no working directory.`)
      }
      let target: string
      try {
        target = canonicalPath(rawPath, cwd ?? process.cwd(), realpath, platform, homeDirectory)
      } catch {
        return denial(`Workspace folder permissions could not resolve path ${JSON.stringify(rawPath)}.`)
      }
      let containing: WorkspaceFolderRecord['folders'][number] | undefined
      for (const folder of context.folders) {
        if (!pathWithin(folder.path, target, platform)) continue
        if (containing === undefined || folder.path.length > containing.path.length) containing = folder
      }
      if (containing === undefined) {
        return denial(`Path ${JSON.stringify(rawPath)} is outside the configured workspace folders and is not accessible.`)
      }
      if (requirement.kind === 'read' && !accessAllowsRead(containing.access)) {
        return denial(`Folder ${JSON.stringify(folderNameOf(containing.path))} is write-only; reading, listing, or searching it is not permitted.`)
      }
      if (requirement.kind === 'write' && !accessAllowsWrite(containing.access)) {
        return denial(`Folder ${JSON.stringify(folderNameOf(containing.path))} is read-only; creating, modifying, moving, or deleting files is not permitted.`)
      }
    }
    return undefined
  }
}
