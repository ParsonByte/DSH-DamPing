export const BTW_RESOURCE_PREFIX = 'dsh-resource://damping-btw/session/'
const BTW_LEGACY_TAB_KIND = 'damping-btw'

export function btwSideAddress(sessionId: string): string {
  return `${BTW_RESOURCE_PREFIX}${encodeURIComponent(sessionId)}`
}

export function parseBtwSideAddress(address: string): string | undefined {
  if (!address.startsWith(BTW_RESOURCE_PREFIX)) return undefined
  const encoded = address.slice(BTW_RESOURCE_PREFIX.length)
  if (encoded === '' || /[/?#]/u.test(encoded)) return undefined
  try {
    return decodeURIComponent(encoded)
  } catch {
    return undefined
  }
}

export interface BtwStartResult {
  readonly ok: boolean
  readonly errorKey?: string
}

interface BtwSessionSummary {
  readonly origin?: string
  readonly parentId?: string
  readonly parentSessionId?: string
}

interface BtwSessionListState {
  readonly byId: Readonly<Record<string, BtwSessionSummary | undefined>>
}

interface BtwPromptResult {
  readonly ok: boolean
}

interface BtwSessionFace {
  prompt(content: readonly { readonly type: 'text'; readonly text: string }[], mode: 'queue' | 'steer'): Promise<BtwPromptResult>
  cancel?(): Promise<unknown>
}

export interface BtwSessionBinding {
  readonly session: BtwSessionFace
  readonly ctx?: unknown
}

export interface BtwSessionReference {
  readonly binding: BtwSessionBinding
  release(): void
}

export interface BtwSessionsFace {
  readonly list: { getSnapshot(): BtwSessionListState }
  fork(options: {
    readonly sessionId: string
    readonly origin?: 'side'
    readonly increaseTitle?: boolean
    readonly onCreated?: (childId: string) => void
  }): Promise<string>
  retain(sessionId: string, options: unknown): BtwSessionReference
  binding?(sessionId: string): BtwSessionBinding | undefined
}

interface BtwOpenTab {
  readonly sessionId: string
  readonly tabId: string
  readonly kind: string
  readonly contentId: string
}

/** The small slice of DSH's right-Sidebar service that this feature still uses. */
export interface BtwSidebarRightFace {
  readonly openTabs?: { getSnapshot(): readonly BtwOpenTab[] }
  readonly mounted?: {
    getSnapshot(): string | undefined
    subscribe(listener: () => void): () => void
  }
  closeIn?(sessionId: string, tabId: string): void
}

export interface BtwUiWorkspaceFace {
  archiveSession?(sessionId: string, options?: { readonly stopActivity?: boolean }): Promise<void>
}

export interface BtwWindowSnapshot {
  readonly ownerSessionId: string
  readonly childId: string
  readonly minimized: boolean
}

export type BtwMinimizedSnapshot = BtwWindowSnapshot

export interface BtwConversationFace {
  readonly input: {
    for(actx: unknown): { focus(): void }
  }
}

export interface BtwNativeServices {
  readonly sessions: BtwSessionsFace
  readonly sidebarRight: BtwSidebarRightFace
  readonly uiWorkspace?: BtwUiWorkspaceFace
  readonly conversation?: BtwConversationFace
}

function forkErrorKey(error: unknown): string {
  if (error instanceof Error && error.name === 'SessionForkError') {
    const rpcError = (error as { rpcError?: { code?: unknown } }).rpcError
    if (rpcError?.code === 'session/fork-unavailable') return 'btw.errorNoConversation'
    if (rpcError?.code === 'gateway/bad-request') return 'btw.errorUnavailable'
  }
  return 'btw.errorStart'
}

async function forkSideSession(sessions: BtwSessionsFace, sessionId: string): Promise<{ readonly ok: true; readonly childId: string } | { readonly ok: false; readonly errorKey: string }> {
  let created: string | undefined
  try {
    const childId = await sessions.fork({
      sessionId,
      origin: 'side',
      onCreated: (id) => { created = id },
    })
    if (typeof childId === 'string' && childId !== '') return { ok: true, childId }
    if (created !== undefined) return { ok: true, childId: created }
    return { ok: false, errorKey: 'btw.errorStart' }
  } catch (error) {
    if (created !== undefined) return { ok: true, childId: created }
    return { ok: false, errorKey: forkErrorKey(error) }
  }
}

export class BtwNativeController {
  private services: BtwNativeServices | undefined
  private readonly children = new Map<string, string>()
  private readonly queues = new Map<string, Promise<unknown>>()
  private readonly windows = new Map<string, BtwWindowSnapshot>()
  private readonly windowListeners = new Set<() => void>()
  private windowSnapshot: BtwWindowSnapshot | undefined
  private stopMounted: (() => void) | undefined

  attach(services: BtwNativeServices): void {
    this.stopMounted?.()
    this.services = services
    // Migrate float tabs from the previous Sidebar-hosted implementation into the
    // plugin-owned overlay window without requiring the user to redo the question.
    for (const entry of services.sidebarRight.openTabs?.getSnapshot() ?? []) {
      if (entry.kind !== BTW_LEGACY_TAB_KIND) continue
      const childId = parseBtwSideAddress(entry.contentId)
      if (childId === undefined) continue
      this.children.set(entry.sessionId, childId)
      this.windows.set(entry.sessionId, { ownerSessionId: entry.sessionId, childId, minimized: false })
      try {
        services.sidebarRight.closeIn?.(entry.sessionId, entry.tabId)
      } catch {
      }
    }
    this.stopMounted = services.sidebarRight.mounted?.subscribe(() => { this.refreshWindowSnapshot() })
    this.refreshWindowSnapshot()
  }

  detach(): void {
    this.stopMounted?.()
    this.stopMounted = undefined
    this.services = undefined
    this.children.clear()
    this.queues.clear()
    this.windows.clear()
    this.windowSnapshot = undefined
    this.notifyWindow()
  }

  get available(): boolean {
    return this.services !== undefined
  }

  subscribeWindow(listener: () => void): () => void {
    this.windowListeners.add(listener)
    return () => { this.windowListeners.delete(listener) }
  }

  getWindowSnapshot(): BtwWindowSnapshot | undefined {
    return this.windowSnapshot
  }

  getMinimizedSnapshot(): BtwWindowSnapshot | undefined {
    const current = this.windowSnapshot
    return current !== undefined && current.minimized ? current : undefined
  }

  private notifyWindow(): void {
    for (const listener of [...this.windowListeners]) listener()
  }

  private refreshWindowSnapshot(): void {
    const mounted = this.services?.sidebarRight.mounted?.getSnapshot()
    const next = mounted === undefined ? undefined : this.windows.get(mounted)
    if (next === this.windowSnapshot) return
    this.windowSnapshot = next
    this.notifyWindow()
  }

  start(sessionId: string, question: string): Promise<BtwStartResult> {
    const services = this.services
    if (services === undefined) return Promise.resolve({ ok: false, errorKey: 'btw.errorUnavailable' })
    return this.enqueue(sessionId, () => this.startNow(services, sessionId, question))
  }

  private enqueue<T>(sessionId: string, operation: () => Promise<T>): Promise<T> {
    const previous = this.queues.get(sessionId) ?? Promise.resolve()
    const run = previous.catch(() => undefined).then(operation)
    this.queues.set(sessionId, run)
    return run.finally(() => {
      if (this.queues.get(sessionId) === run) this.queues.delete(sessionId)
    })
  }

  private resolveChild(services: BtwNativeServices, sessionId: string): string | undefined {
    const known = this.children.get(sessionId) ?? this.windows.get(sessionId)?.childId
    if (known === undefined) return undefined
    if (services.sessions.list.getSnapshot().byId[known] !== undefined) return known
    this.children.delete(sessionId)
    return undefined
  }

  private showWindow(ownerSessionId: string, childId: string): void {
    this.children.set(ownerSessionId, childId)
    this.windows.set(ownerSessionId, { ownerSessionId, childId, minimized: false })
    this.refreshWindowSnapshot()
  }

  private async startNow(services: BtwNativeServices, sessionId: string, question: string): Promise<BtwStartResult> {
    const summary = services.sessions.list.getSnapshot().byId[sessionId]
    if (summary?.origin === 'subagent' || summary?.origin === 'side') {
      return { ok: false, errorKey: 'btw.errorUnavailable' }
    }
    let childId = this.resolveChild(services, sessionId)
    if (childId === undefined) {
      const forked = await forkSideSession(services.sessions, sessionId)
      if (!forked.ok) return { ok: false, errorKey: forked.errorKey }
      childId = forked.childId
    }
    this.showWindow(sessionId, childId)
    if (question !== '') {
      let reference: BtwSessionReference
      try {
        reference = services.sessions.retain(childId, {
          source: 'damping-btw',
          facets: { conversation: true },
        })
      } catch {
        return { ok: false, errorKey: 'btw.errorStart' }
      }
      try {
        const result = await reference.binding.session.prompt([{ type: 'text', text: question }], 'queue')
        if (result.ok !== true) return { ok: false, errorKey: 'btw.errorStart' }
      } catch {
        return { ok: false, errorKey: 'btw.errorStart' }
      } finally {
        reference.release()
      }
    }
    return { ok: true }
  }

  minimize(ownerSessionId?: string): void {
    const services = this.services
    if (services === undefined || ownerSessionId === undefined) return
    const current = this.windows.get(ownerSessionId)
    if (current === undefined || current.minimized) return
    this.windows.set(ownerSessionId, { ...current, minimized: true })
    this.refreshWindowSnapshot()
    try {
      const binding = services.sessions.binding?.(ownerSessionId)
      if (binding?.ctx === undefined || services.conversation === undefined) return
      services.conversation.input.for(binding.ctx).focus()
    } catch {
    }
  }

  restoreMinimized(ownerSessionId: string): boolean {
    if (this.services === undefined) return false
    const current = this.windows.get(ownerSessionId)
    if (current === undefined || !current.minimized) return false
    this.windows.set(ownerSessionId, { ...current, minimized: false })
    this.refreshWindowSnapshot()
    return true
  }

  clear(ownerSessionId: string, childId: string): Promise<boolean> {
    const services = this.services
    if (services === undefined) return Promise.resolve(false)
    if (this.windows.get(ownerSessionId)?.childId === childId) {
      this.windows.delete(ownerSessionId)
      this.refreshWindowSnapshot()
    }
    for (const [key, value] of this.children) {
      if (value === childId) this.children.delete(key)
    }
    return this.enqueue(ownerSessionId, () => this.clearNow(services, childId))
  }

  private async clearNow(services: BtwNativeServices, childId: string): Promise<boolean> {
    let archived = false
    try {
      if (services.uiWorkspace?.archiveSession !== undefined) {
        await services.uiWorkspace.archiveSession(childId, { stopActivity: true })
        archived = true
      }
    } catch {
    }
    if (!archived) {
      try {
        const binding = services.sessions.binding?.(childId)
        if (binding !== undefined && typeof binding.session.cancel === 'function') await binding.session.cancel()
      } catch {
      }
    }
    return true
  }
}

export function createBtwNativeController(): BtwNativeController {
  return new BtwNativeController()
}
