import { createWorkspaceFoldersService, type WorkspaceFoldersService } from '../core/workspace-folders-control'
import type { Translate } from '../core/types'
import { WorkspaceFoldersDialog } from '../components/workspace-folders-dialog'
import { FolderIcon } from '../components/icons'

interface ClientWorkspaceItem {
  readonly workspaceId: string
  readonly path: string
  readonly title: string
}

interface ClientWorkspacesFace {
  readonly list: {
    getSnapshot(): { readonly items: readonly ClientWorkspaceItem[] }
  }
  rename(workspaceId: string, title: string): Promise<unknown>
  delete(workspaceId: string): Promise<unknown>
}

interface ClientWorkspaceMenuTarget {
  readonly workspaceId: string
  readonly path: string
  readonly displayTitle: string
}

interface ClientContextMenusFace {
  register(contribution: {
    readonly id: string
    readonly target: 'workspace'
    readonly order: number
    readonly resolve: (target: ClientWorkspaceMenuTarget) => readonly {
      readonly id: string
      readonly label: string
      readonly icon?: { readonly key: string }
      readonly run: () => void | Promise<void>
    }[]
  }): () => void
}

interface ClientScope {
  get?(name: string): unknown
  effect?(callback: () => void | (() => void), label?: string): void
  [name: string]: unknown
}

interface ClientRegisterContext {
  inject?(dependencies: readonly string[], callback: (scope: ClientScope) => void): void
  effect(callback: () => void | (() => void)): void
  slots: {
    inject(name: string, callback: () => unknown): void
    register(options: Record<string, unknown>, component: unknown): unknown
  }
}

function serviceOf<T>(scope: ClientScope, name: string): T | undefined {
  const get = scope.get
  if (typeof get === 'function') {
    const value = get.call(scope, name)
    if (value !== undefined) return value as T
  }
  return scope[name] as T | undefined
}

function ownEffect(scope: ClientScope, callback: () => void | (() => void), label: string): void {
  if (typeof scope.effect === 'function') scope.effect(callback, label)
  else callback()
}

export function registerWorkspaceFoldersClient(
  ctx: ClientRegisterContext,
  t: Translate,
  localeNamespace: string,
): WorkspaceFoldersService {
  const workspaceFolders = createWorkspaceFoldersService()
  ctx.effect(() => () => { workspaceFolders.dispose() })
  ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
    name: 'contextMenu.icon',
    key: 'damping.workspaceFolders',
  }, FolderIcon))
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'damping-workspace-folders',
    locale: localeNamespace,
    inject: () => ({ workspaceFolders }),
  }, WorkspaceFoldersDialog))
  ctx.inject?.(['contextMenus', 'workspaces'], (scope) => {
    const workspaces = serviceOf<ClientWorkspacesFace>(scope, 'workspaces')
    const contextMenus = serviceOf<ClientContextMenusFace>(scope, 'contextMenus')
    if (workspaces === undefined || contextMenus === undefined
      || typeof contextMenus.register !== 'function') return
    const release = workspaceFolders.configure({
      listWorkspaces: () => workspaces.list.getSnapshot().items.map(item => ({
        workspaceId: item.workspaceId,
        path: item.path,
        title: item.title,
      })),
      renameWorkspace: async (workspaceId, title) => { await workspaces.rename(workspaceId, title) },
      deleteWorkspace: async (workspaceId) => { await workspaces.delete(workspaceId) },
    })
    ownEffect(scope, () => () => { release() }, 'dsh-damping: workspace folder client capabilities')
    ownEffect(scope, () => contextMenus.register({
      id: 'damping.workspaceFolders',
      target: 'workspace',
      order: 90,
      resolve: target => [{
        id: 'edit',
        label: t('workspaceFolders.menu'),
        icon: { key: 'damping.workspaceFolders' },
        run: () => {
          workspaceFolders.openEditor(target.workspaceId)
        },
      }],
    }), 'dsh-damping: workspace folder context menu')
  })
  return workspaceFolders
}
