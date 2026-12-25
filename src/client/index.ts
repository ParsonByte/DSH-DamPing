import { en, zh } from '../i18n/messages'
import { createBackgroundService } from '../core/background-control'
import { isModelSelectable } from '../core/model-control'
import { PANEL_ID, PANEL_ORDER } from '../core/panel-sections'
import { createPanelService } from '../core/panel-state'
import { AgentTeamComposerStatus } from '../components/agent-team'
import { BackgroundSettingsRow, BackgroundSurface } from '../components/background'
import { PanelNavTrigger, PanelPage } from '../components/panel'
import { PromptOptimizeButton } from '../components/prompt-optimize-button'
import {
  createPromptOptimizeCommandService,
  registerPromptOptimizeShortcut,
  type PromptOptimizeShortcutsFace,
} from './prompt-optimize-shortcuts'
import { ModelSelector } from '../components/selector'
import type { DshClientContext, DshRemoteScope, ModelSelection, SelectResult } from '../core/types'
import { applyContextClient } from '../client/context-register'
import { createBtwNativeController } from './btw-native'
import { registerBtwNative } from './register-btw'
import { applySessionKitClient, type SessionKitClientContext } from './session-kit'
import { applyGcClient } from './gc'
import type { ClientCtx } from './context-services'

const NS = 'damping'

export const inject = ['slots', 'modelDirectories', 'sessions', 'locale', 'theme', 'layout']

export function apply(ctx: DshClientContext): void {
  let teamRemote: DshRemoteScope['remote']['agentTeams'] | null = null
  interface ConversationPromptAttachments {
    resolveDraftAttachments?(ids: readonly string[]): readonly { kind?: unknown; id?: unknown }[]
    serializeDraftAttachments?(ids: readonly string[]): Promise<{ attachments?: readonly unknown[] }>
  }
  const serializePromptImages = async (ids: readonly string[]): Promise<readonly unknown[]> => {
    const get = (ctx as unknown as { get?(name: string): unknown }).get
    const conversation = typeof get === 'function' ? get.call(ctx, 'conversation') as ConversationPromptAttachments | undefined : undefined
    if (conversation === undefined || typeof conversation.resolveDraftAttachments !== 'function'
      || typeof conversation.serializeDraftAttachments !== 'function') {
      throw new Error('conversation attachment service is unavailable')
    }
    const imageIds = conversation.resolveDraftAttachments(ids)
      .filter(attachment => attachment?.kind === 'image' && typeof attachment.id === 'string')
      .map(attachment => attachment.id as string)
    if (imageIds.length === 0) return []
    const result = await conversation.serializeDraftAttachments(imageIds)
    return Array.isArray(result?.attachments) ? result.attachments : []
  }
  const background = createBackgroundService()
  const panel = createPanelService()
  ctx.inject?.(['remote', 'remote:agentTeams'], (scope) => {
    teamRemote = scope.remote.agentTeams
    scope.effect(() => () => { teamRemote = null })
  })
  ctx.effect(() => ctx.locale.register(NS, { zh, en }))
  const t = ctx.locale.bind(NS)
  applySessionKitClient(ctx as unknown as SessionKitClientContext, t)
  applyGcClient(ctx, t)
  const promptOptimizeCommand = createPromptOptimizeCommandService()
  ctx.inject?.(['shortcuts'], (scope) => {
    const shortcuts = (scope as unknown as { shortcuts?: PromptOptimizeShortcutsFace }).shortcuts
      ?? (scope as unknown as { get?(name: string): unknown }).get?.('shortcuts') as PromptOptimizeShortcutsFace | undefined
    if (shortcuts === undefined || typeof shortcuts.register !== 'function') return
    scope.effect(() => registerPromptOptimizeShortcut(shortcuts, t, promptOptimizeCommand))
  })
  const btwController = createBtwNativeController()
  const contextRuntime = applyContextClient(ctx, btwController)
  registerBtwNative(ctx as unknown as ClientCtx, t, btwController)
  ctx.effect(() => {
    void background.load()
    return () => { background.dispose() }
  })
  ctx.slots.inject('conversation.input.model', () => ctx.slots.register({
    name: 'conversation.input.model',
    locale: NS,
    priority: -1,
    inject(sessionId: string) {
      const directory = ctx.modelDirectories.directoryFor(sessionId)
      const available = isModelSelectable(ctx.sessions.subagentAddress(sessionId))
      return {
        available,
        sessionId,
        directory: directory.store,
        load: () => {
          if (!available) return
          // Load failures are already published on the directory store.
          directory.load().catch(() => undefined)
        },
        select: (selection: ModelSelection) => {
          if (!available) return Promise.resolve(undefined)
          return directory.select(selection)
        },
        selectTeamMode: (enabled: boolean): Promise<SelectResult | undefined> => {
          if (!available || teamRemote === null) return Promise.resolve(undefined)
          return teamRemote.setEnabled(sessionId, enabled)
        },
        resolveText: (text: string | Record<string, string>) => ctx.locale.resolveText(text),
      }
    },
  }, ModelSelector))
  ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: 'damping-team',
    locale: NS,
  }, AgentTeamComposerStatus))
  ctx.slots.inject('conversation.input.activity', () => {
    try {
      return ctx.slots.register({
        name: 'conversation.input.activity',
        locale: NS,
        inject: () => ({ serializePromptImages, promptOptimizeCommand }),
      }, PromptOptimizeButton)
    } catch {
      return () => {}
    }
  })
  ctx.slots.inject('settings.general.item', () => ctx.slots.register({
    name: 'settings.general.item',
    id: 'damping-background',
    order: 12,
    locale: NS,
    inject: () => ({ background }),
  }, BackgroundSettingsRow))
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: PANEL_ID,
    locale: NS,
    inject: () => ({ panel, contextRuntime }),
  }, PanelPage))
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: PANEL_ID,
    order: PANEL_ORDER,
    label: () => t('panel.title'),
    locale: NS,
    inject: () => ({
      panel,
      openPanel: () => { ctx.layout.selectPanel(PANEL_ID) },
    }),
  }, PanelNavTrigger))
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'damping-background',
    inject: () => ({ background, theme: ctx.theme }),
  }, BackgroundSurface))
}
