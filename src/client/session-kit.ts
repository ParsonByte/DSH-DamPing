import { createElement, type ReactElement } from 'react'
import {
  SESSION_KIT_DELETE_ROUTE,
  SESSION_KIT_MENU_ID,
  SESSION_KIT_MENU_ORDER,
  type SessionDeleteErrorBody,
} from '../core/session-kit'
import type { Translate } from '../core/types'
import type { SessionMenuItemSlotRegistration, BackgroundLayerSlotRegistration } from '../core/types'
import {
  SessionDeleteDialog,
  SessionDeleteMenuItem,
  type SessionDeleteMenuItemProps,
} from '../components/session-kit'

const NS = 'damping'

export type SessionDeleteError = 'live' | 'failed' | null

export type SessionDeleteState =
  | {
    readonly open: false
    readonly phase: 'closed'
    readonly sessionId: ''
    readonly title: ''
    readonly error: null
  }
  | {
    readonly open: true
    readonly phase: 'confirm' | 'deleting' | 'error'
    readonly sessionId: string
    readonly title: string
    readonly error: SessionDeleteError
  }

export interface SessionDeleteController {
  getSnapshot(): SessionDeleteState
  subscribe(listener: () => void): () => void
  request(sessionId: string, title: string): void
  cancel(): void
  confirm(): void
}

export interface SessionDeleteControllerOptions {
  readonly fetch?: typeof fetch
  readonly onDeleted?: () => void
}

const CLOSED_STATE: SessionDeleteState = Object.freeze({
  open: false, phase: 'closed', sessionId: '', title: '', error: null,
})

// State for the delete-confirmation overlay; survives the context menu that opened it.
export function createSessionDeleteController(options: SessionDeleteControllerOptions = {}): SessionDeleteController {
  let snapshot: SessionDeleteState = CLOSED_STATE
  const listeners = new Set<() => void>()
  const update = (next: SessionDeleteState): void => {
    snapshot = next
    for (const listener of [...listeners]) listener()
  }
  const requestFetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init))

  const confirm = (): void => {
    if (!snapshot.open || snapshot.phase === 'deleting') return
    const current = snapshot
    update({ ...current, phase: 'deleting', error: null })
    void (async () => {
      let response: Response
      try {
        response = await requestFetch(SESSION_KIT_DELETE_ROUTE, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId: current.sessionId }),
        })
      } catch {
        update({ ...current, phase: 'error', error: 'failed' })
        return
      }
      let body: SessionDeleteErrorBody = {}
      try {
        body = await response.json() as SessionDeleteErrorBody
      } catch {
        // A malformed error body still maps to a stable failure state.
      }
      if (response.ok) {
        update(CLOSED_STATE)
        options.onDeleted?.()
        return
      }
      if (response.status === 409 && body.code === 'session/live') {
        update({ ...current, phase: 'error', error: 'live' })
        return
      }
      update({ ...current, phase: 'error', error: 'failed' })
    })()
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    request(sessionId, title) {
      update({ open: true, phase: 'confirm', sessionId, title, error: null })
    },
    cancel() {
      if (!snapshot.open || snapshot.phase === 'deleting') return
      update(CLOSED_STATE)
    },
    confirm,
  }
}

interface SessionStatusEntryLike {
  readonly running?: unknown
}

interface SessionStatusLike {
  getSnapshot(): ReadonlyMap<string, SessionStatusEntryLike>
  subscribe(listener: () => void): unknown
}

interface UiSessionLike {
  readonly sessionStatus?: SessionStatusLike
}

interface SessionRowLike {
  readonly displayTitle?: unknown
  readonly parentId?: unknown
}

interface SessionsServiceLike {
  readonly list?: {
    getSnapshot(): { readonly byId: Readonly<Record<string, SessionRowLike>> }
  }
  refresh?(): Promise<void> | void
}

interface CommandUiLike {
  register(contribution: {
    readonly name: string
    label(): string
    description(): string
    available(session: unknown): boolean
    readonly ui: { readonly kind: 'action'; run(session: unknown): void }
  }): () => void
}

interface UiWorkspaceLike {
  openSession(sessionId: string): void
  startSession(): void
}

export interface SessionKitClientContext {
  readonly slots: {
    inject(name: string, callback: () => void): void
    register(
      options: SessionMenuItemSlotRegistration | BackgroundLayerSlotRegistration,
      component: unknown,
    ): () => void
  }
  effect(callback: () => void | (() => void)): void
  get?(name: string): unknown
  inject?(dependencies: readonly string[], callback: (scope: SessionKitClientContext) => void): void
  readonly sessions?: SessionsServiceLike
}

function getService<T>(scope: { get?(name: string): unknown } | undefined, name: string): T | undefined {
  if (scope === undefined || typeof scope.get !== 'function') return undefined
  const value = scope.get(name)
  return value === null ? undefined : value as T | undefined
}

// A finished non-child session should notify only when it was previously running.
export function shouldNotify(previous: boolean | undefined, current: boolean, child: boolean): boolean {
  return !child && previous === true && current === false
}

function notificationCtor(): typeof Notification | undefined {
  return typeof Notification === 'undefined' ? undefined : Notification
}

function isFocused(): boolean {
  if (typeof document === 'undefined' || typeof document.hasFocus !== 'function') return true
  return document.hasFocus() === true
}

function ensurePermission(): () => void {
  const Ctor = notificationCtor()
  if (Ctor === undefined || typeof document === 'undefined') return () => {}
  if (Ctor.permission === 'granted' || Ctor.permission === 'denied') return () => {}
  const ask = (): void => {
    try { void Ctor.requestPermission() } catch {
      // Browser denied or lacks the API; notifications are optional.
    }
  }
  document.addEventListener('pointerdown', ask, { once: true, capture: true })
  return () => {
    if (typeof document.removeEventListener === 'function') {
      document.removeEventListener('pointerdown', ask, { capture: true })
    }
  }
}

function showNotification(title: string, body: string, onClick: () => void): void {
  const Ctor = notificationCtor()
  if (Ctor === undefined || Ctor.permission !== 'granted') return
  try {
    const notification = new Ctor(title, { body })
    notification.onclick = () => {
      try {
        onClick()
      } finally {
        try { notification.close() } catch {
          // The OS may already have dismissed the notification.
        }
      }
    }
  } catch {
    // Unsigned desktop builds and restricted browsers may reject notifications.
  }
}

function refreshSessions(ctx: SessionKitClientContext): () => void {
  return () => {
    const sessions = getService<SessionsServiceLike>(ctx, 'sessions') ?? ctx.sessions
    if (sessions === undefined || typeof sessions.refresh !== 'function') return
    try {
      const pending = sessions.refresh()
      if (pending !== undefined && typeof pending.catch === 'function') void pending.catch(() => {})
    } catch {
      // The Host list will reconcile on the next refresh; deletion already succeeded.
    }
  }
}

function openSession(ctx: SessionKitClientContext, sessionId: string): void {
  const workspace = getService<UiWorkspaceLike>(ctx, 'uiWorkspace')
  if (workspace !== undefined && typeof workspace.openSession === 'function') {
    workspace.openSession(sessionId)
  }
  try {
    if (typeof window !== 'undefined') window.focus()
  } catch {
    // Window focus is controlled by the OS in desktop shells.
  }
}

// Mount the session-kit Client features: row-menu deletion, /clear, and finish notifications.
export function applySessionKitClient(ctx: SessionKitClientContext, t: Translate): void {
  const controller = createSessionDeleteController({ onDeleted: refreshSessions(ctx) })

  ctx.slots.inject('sidebar.workspaces.session.menu.item', () => {
    const MenuEntry = (props: SessionDeleteMenuItemProps): ReactElement => createElement(SessionDeleteMenuItem, {
      ...props,
      t: typeof props.t === 'function' ? props.t : t,
      onDelete: controller.request,
    })
    return ctx.slots.register({
      name: 'sidebar.workspaces.session.menu.item',
      id: SESSION_KIT_MENU_ID,
      order: SESSION_KIT_MENU_ORDER,
      locale: NS,
    }, MenuEntry)
  })

  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'damping-session-delete-dialog',
    locale: NS,
    inject: () => ({ dialog: controller }),
  }, SessionDeleteDialog))

  ctx.inject?.(['commandUi', 'uiWorkspace'], (scope) => {
    const commands = getService<CommandUiLike>(scope, 'commandUi')
    const workspace = getService<UiWorkspaceLike>(scope, 'uiWorkspace')
    if (commands === undefined || workspace === undefined) return
    scope.effect(() => commands.register({
      name: 'clear',
      label: () => t('sessionKit.clearLabel'),
      description: () => t('sessionKit.clearDescription'),
      available: () => true,
      ui: { kind: 'action', run: () => { workspace.startSession() } },
    }))
  })

  ctx.inject?.(['uiSession', 'uiSession:sessionStatus'], (scope) => {
    const uiSession = getService<UiSessionLike>(scope, 'uiSession')
    const status = uiSession?.sessionStatus
    const sessions = getService<SessionsServiceLike>(scope, 'sessions') ?? getService<SessionsServiceLike>(ctx, 'sessions') ?? ctx.sessions
    if (status === undefined || sessions === undefined || sessions.list === undefined) return
    scope.effect(() => {
      const permissionCleanup = ensurePermission()
      const previous = new Map<string, boolean>()
      for (const [id, entry] of status.getSnapshot()) {
        if (typeof entry.running === 'boolean') previous.set(id, entry.running)
      }
      const unsubscribe = status.subscribe(() => {
        const next = status.getSnapshot()
        for (const [id, entry] of next) {
          if (typeof entry.running !== 'boolean') continue
          const row = sessions.list?.getSnapshot().byId[id]
          if (row === undefined) {
            previous.set(id, entry.running)
            continue
          }
          const child = row.parentId !== undefined && row.parentId !== null
          if (!isFocused() && shouldNotify(previous.get(id), entry.running, child)) {
            const title = typeof row.displayTitle === 'string' && row.displayTitle !== ''
              ? row.displayTitle
              : t('sessionKit.notifyUntitled')
            showNotification(title, t('sessionKit.notifyBody'), () => { openSession(ctx, id) })
          }
          previous.set(id, entry.running)
        }
      })
      return () => {
        try {
          if (typeof unsubscribe === 'function') unsubscribe()
        } catch {
          // A disposed status listener must not prevent other cleanup.
        }
        permissionCleanup()
      }
    })
  })
}
