import { makeBtwConversation, makeBtwMinimizedIndicator, makeBtwWindowLayer } from '../components/btw-tab'
import {
  parseBtwSideAddress,
  type BtwConversationFace,
  type BtwNativeController,
  type BtwSessionReference,
  type BtwSessionsFace,
  type BtwSidebarRightFace,
  type BtwUiWorkspaceFace,
} from './btw-native'
import type { ClientCtx } from './context-services'
import type { Translate } from '../i18n/messages'
import { requestBtwFork } from './btw-client'

interface BtwSlotsFace {
  inject(name: string, callback: () => unknown): unknown
  register(options: Record<string, unknown>, component: unknown): unknown
}

interface BtwResourcesFace {
  register(provider: unknown): () => void
}

interface BtwUiConversationFace {
  binding(binding: unknown): { setInheritedHistoryFolded(folded: boolean): void }
}

interface BtwScopeEffect {
  effect?(callback: () => unknown, label?: string): void
}

function serviceOf<T>(scope: unknown, name: string): T | undefined {
  const get = (scope as { get?: (name: string) => unknown } | null)?.get
  if (typeof get === 'function') {
    const value = get.call(scope, name)
    if (value !== undefined) return value as T
  }
  return (scope as Record<string, unknown>)[name] as T | undefined
}

export function registerBtwNative(ctx: ClientCtx, t: Translate, controller: BtwNativeController): void {
  const slots = ctx.slots as unknown as BtwSlotsFace
  const WindowLayer = makeBtwWindowLayer(t)
  const Conversation = makeBtwConversation()
  const MinimizedIndicator = makeBtwMinimizedIndicator(t)
  const subscribeWindow = (listener: () => void): (() => void) => controller.subscribeWindow(listener)
  const getWindowSnapshot = () => controller.getWindowSnapshot()
  const getMinimizedSnapshot = () => controller.getMinimizedSnapshot()
  const restore = (ownerSessionId: string): void => { controller.restoreMinimized(ownerSessionId) }
  const effect = (ctx as unknown as BtwScopeEffect).effect
  const onEffect = (callback: () => unknown, label: string): void => {
    if (typeof effect === 'function') effect.call(ctx, callback, label)
    else callback()
  }
  onEffect(() => slots.inject('shell.overlay', () => slots.register({
    name: 'shell.overlay',
    id: 'damping-btw-window',
    children: { 'damping-btw.conversation': { kind: 'single', scope: 'session' } },
    inject: () => ({
      subscribe: subscribeWindow,
      getSnapshot: getWindowSnapshot,
      minimize: (ownerSessionId: string) => { controller.minimize(ownerSessionId) },
      clear: (ownerSessionId: string, childId: string) => controller.clear(ownerSessionId, childId),
    }),
  }, WindowLayer)), 'dsh-damping: btw window overlay')
  onEffect(() => slots.inject('damping-btw.conversation', () => slots.register({
    name: 'damping-btw.conversation',
  }, Conversation)), 'dsh-damping: btw conversation slot')
  onEffect(() => slots.inject('shell.overlay', () => slots.register({
    name: 'shell.overlay',
    id: 'damping-btw-minimized',
    inject: () => ({
      subscribe: subscribeWindow,
      getSnapshot: getMinimizedSnapshot,
      restore,
    }),
  }, MinimizedIndicator)), 'dsh-damping: btw minimized indicator')

  ctx.inject(['sessions', 'resources', 'sidebarRight', 'uiConversation', 'uiWorkspace', 'conversation'], (raw) => {
    const sessions = serviceOf<BtwSessionsFace>(raw, 'sessions')
    const resources = serviceOf<BtwResourcesFace>(raw, 'resources')
    const sidebarRight = serviceOf<BtwSidebarRightFace>(raw, 'sidebarRight')
    const uiConversation = serviceOf<BtwUiConversationFace>(raw, 'uiConversation')
    const uiWorkspace = serviceOf<BtwUiWorkspaceFace>(raw, 'uiWorkspace')
    const conversation = serviceOf<BtwConversationFace>(raw, 'conversation')
    if (sessions === undefined || resources === undefined || sidebarRight === undefined
      || uiConversation === undefined || uiWorkspace === undefined || conversation === undefined) return
    controller.attach({
      sessions,
      sidebarRight,
      uiWorkspace,
      conversation,
      forkSideSession: sessionId => requestBtwFork(sessionId, t('btw.title')),
    })
    const scopeEffect = (raw as BtwScopeEffect).effect
    const onScopeEffect = (callback: () => unknown, label: string): void => {
      if (typeof scopeEffect === 'function') scopeEffect.call(raw, callback, label)
      else callback()
    }
    onScopeEffect(() => () => { controller.detach() }, 'dsh-damping: btw controller')
    onScopeEffect(() => resources.register({
      protocol: 'damping-btw',
      async *open(address: string, { signal }: { readonly signal: AbortSignal }) {
        const childId = parseBtwSideAddress(address)
        if (childId === undefined) {
          yield { ok: false, error: { code: 'gateway/bad-request', message: 'Invalid side-question address' } }
          return
        }
        if (signal.aborted) return
        let reference: BtwSessionReference
        try {
          reference = sessions.retain(childId, {
            source: 'damping-btw',
            facets: { conversation: true },
            signal,
          })
        } catch {
          yield { ok: false, error: { code: 'gateway/internal', message: 'Side-question conversation could not be opened' } }
          return
        }
        try {
          const conversation = uiConversation.binding(reference.binding)
          const unfold = (): void => { conversation.setInheritedHistoryFolded(false) }
          signal.addEventListener('abort', unfold, { once: true })
          try {
            conversation.setInheritedHistoryFolded(true)
            yield { ok: true, value: reference }
            await new Promise<void>((resolve) => {
              if (signal.aborted) resolve()
              else signal.addEventListener('abort', () => { resolve() }, { once: true })
            })
          } finally {
            signal.removeEventListener('abort', unfold)
            conversation.setInheritedHistoryFolded(false)
          }
        } finally {
          reference.release()
        }
      },
    }), 'dsh-damping: btw resources')
  })
}
