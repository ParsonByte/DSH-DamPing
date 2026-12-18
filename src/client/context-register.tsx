import { createElement as h, useSyncExternalStore, type ReactElement } from 'react'
import { makeViewKit } from './context-viewkit'
import { createContextSettings } from './context-settings'
import { makeAgentHeads } from './context-agent-heads'
import { makeContextView } from '../components/context-view'
import { makeFleetView } from '../components/fleet-view'
import { watchSidebarContextTab } from './context-sidebar'
import { watchPlacement } from './context-placement'
import { watchGate } from './context-toggle-gate'
import { registerContextCommand } from './context-command'
import type { BtwCommandController } from './btw-command'
import { modalStoreForSlot } from './context-modal-store'
import { focusRecapComposer } from './recap-command'
import { recapStoreForSlot } from './recap-store'
import { handoffStoreForSlot } from './handoff-store'
import { openHandoffResult } from './handoff-command'
import { watchDesktopFiles } from './context-dsh-faces'
import { watchHistoryFaces } from './context-history-page'
import { registerCostRefresh, resetCostRefresh } from './context-cost-refresh'
import { resetTimelineDetailStores } from './context-timeline-source'
import { clearAttachmentPaths } from './context-attachment-source'
import { resetVersionSource } from './context-version-source'
import { disposeRetention } from './context-retention'
import { asRecord } from './context-wire'
import type { ClientCtx, ContextViewProps } from './context-services'
import { STYLES } from '../styles/styles'
import { makeInsightsComposition, makeInsightsOverview, makeInsightsSessions } from '../components/context-insights-panels'
import { makeContextModal } from '../components/context-modal'
import { makeRecapModal } from '../components/recap-modal'
import { makeHandoffResult } from '../components/handoff-result'
import { makeContextSection } from '../components/context-panel'
import { makeContextJumpButton } from '../components/context-jump'
import { makePluginConfigCard } from '../components/settings-card'
import type { Translate } from '../i18n/messages'
import type { ViewKit } from './context-viewkit'
import type { ContextSettings, ConfigFormsFace, SettingsField } from './context-settings'

export interface ContextRuntime {
  readonly ctx: ClientCtx
  readonly kit: ViewKit
  readonly t: Translate
  readonly settings: ContextSettings
  readonly InsightsOverview: (props: { busy?: boolean }) => ReactElement | null
  readonly InsightsSessions: (props: { busy?: boolean }) => ReactElement | null
  readonly InsightsComposition: (props: { sessionId?: string; busy?: boolean }) => ReactElement | null
}

const NS = 'damping'

const CONTEXT_TAB_ID = 'damping-context'

const FLEET_TAB_ID = 'damping-team'

const CONFIG_NS = 'damping'

const CONFIG_KEY = 'dsh-damping'

const JUMP_SLOT = 'conversation.chat.assistant-actions'

const JUMP_ID = 'context-jump'

function refreshCostDependents(ctx: ClientCtx): void {
  try {
    const sessions = ctx.get('sessions') as {
      refresh?(): unknown
      getSnapshot?(): unknown
      refreshProjections?(id: string): unknown
    } | undefined
    if (sessions === undefined) return
    void Promise.resolve(sessions.refresh?.()).catch(() => {})
    const state = asRecord(sessions.getSnapshot?.())
    const current = typeof state?.current === 'string' ? state.current : undefined
    if (current !== undefined) void Promise.resolve(sessions.refreshProjections?.(current)).catch(() => {})
  } catch {
  }
}

function styled(render: (props: Record<string, unknown>) => ReactElement | null): (props: Record<string, unknown>) => ReactElement | null {
  return function StyledContextView(props: Record<string, unknown>): ReactElement | null {
    return (
      <>
        <style>{STYLES}</style>
        {render(props)}
      </>
    )
  }
}

export function applyContextClient(raw: unknown, btw?: BtwCommandController): ContextRuntime {
  const ctx = raw as unknown as ClientCtx
  const t = ctx.locale.bind(NS)
  const kit = makeViewKit(t, ctx.locale)
  ctx.effect(() => () => {
    resetTimelineDetailStores()
    clearAttachmentPaths()
    resetVersionSource()
    resetCostRefresh()
    disposeRetention()
  }, 'dsh-damping: warm-up timers')
  ctx.effect(() => registerCostRefresh(() => { refreshCostDependents(ctx) }), 'dsh-damping: cost refresh')
  watchDesktopFiles(ctx)
  watchHistoryFaces(ctx)
  const settings = createContextSettings()
  const heads = makeAgentHeads()
  const ContextView = makeContextView(ctx, kit, settings, heads)
  const FleetView = makeFleetView(ctx, kit, heads)
  const ContextTab = styled(props => h(ContextView, props as ContextViewProps))
  const FleetTab = styled(props => h(FleetView, props as unknown as Parameters<typeof FleetView>[0]))
  const SidebarContext = (props: ContextViewProps): ReactElement => (
    <>
      <style>{STYLES}</style>
      {h(ContextView, props)}
    </>
  )

  ctx.effect(() => watchPlacement(settings, {
    tab: () => ctx.slots.inject('conversation.view', () => ctx.slots.register(
      { name: 'conversation.view', id: CONTEXT_TAB_ID, order: 20, locale: NS, label: () => t('tab.context') },
      ContextTab,
    )),
    sidebar: () => watchSidebarContextTab(ctx, SidebarContext, t, NS),
  }), 'dsh-damping: placement')

  ctx.effect(() => watchGate(
    settings.store,
    () => settings.fleetTab() === 'show',
    () => [ctx.slots.inject('conversation.view', () => ctx.slots.register(
      { name: 'conversation.view', id: FLEET_TAB_ID, order: 30, locale: NS, label: () => t('tab.fleet') },
      FleetTab,
    ))],
  ), 'dsh-damping: fleet tab')

  const JumpView = makeContextJumpButton(ctx, kit, settings)
  const JumpButton = styled(props => h(JumpView, props as never))
  ctx.slots.inject(JUMP_SLOT, () =>
    ctx.slots.register(
      { name: JUMP_SLOT, id: JUMP_ID, order: 20, locale: NS },
      JumpButton,
    ))

  const installSection = (): (() => void) => {
    try {
      const ContextSection = makeContextSection(ctx, kit)
      const Section = styled(props => h(ContextSection, props as never))
      const dispose = ctx.slots.inject('conversation.session.panel.section', () => {
        try {
          return ctx.slots.register(
            { name: 'conversation.session.panel.section', id: 'dsh-damping', order: 10, locale: NS, label: () => t('panel.title') },
            Section,
          )
        } catch {
          return () => {}
        }
      })
      return typeof dispose === 'function' ? dispose as () => void : () => {}
    } catch {
      return () => {}
    }
  }
  ctx.effect(() => watchGate(
    settings.store,
    () => settings.sessionPanelCard() === 'show',
    () => [installSection()],
  ), 'dsh-damping: session panel card')

  registerContextCommand(ctx, kit, btw)
  const ContextModal = makeContextModal(ctx, kit, settings)
  const ModalSurface = styled(props => h(ContextModal, props as never))
  ctx.slots.inject('conversation.input.overlay', () =>
    ctx.slots.register(
      { name: 'conversation.input.overlay',
        id: 'context-modal',
        order: 10,
        locale: NS,
        inject: (sessionId = '') => ({ hooks: { contextModal: modalStoreForSlot(sessionId) }, warm: true }) },
      props => h(ModalSurface, props as never),
    ))

  const RecapModal = makeRecapModal(kit.t)
  const RecapSurface = styled(props => h(RecapModal, props as never))
  ctx.slots.inject('conversation.input.overlay', () =>
    ctx.slots.register(
      { name: 'conversation.input.overlay',
        id: 'recap-modal',
        order: 20,
        locale: NS,
        inject: (sessionId = '') => {
          const store = recapStoreForSlot(sessionId)
          return {
            hooks: { recap: store },
            recapActions: {
              close: () => { store.close() },
              refresh: () => { store.refresh() },
              retry: () => { store.retry() },
            },
            focusComposer: () => { focusRecapComposer(ctx, sessionId) },
          }
        } },
      props => h(RecapSurface, props as never),
    ))

  const HandoffResult = makeHandoffResult(kit.t)
  const HandoffSurface = styled(props => h(HandoffResult, props as never))
  ctx.slots.inject('conversation.input.overlay', () =>
    ctx.slots.register(
      { name: 'conversation.input.overlay',
        id: 'handoff-result',
        order: 30,
        locale: NS,
        inject: (sessionId = '') => {
          const store = handoffStoreForSlot(sessionId)
          return {
            hooks: { handoff: store },
            handoffActions: {
              close: () => { store.close() },
              cancel: () => { store.cancel() },
              openSession: (newSessionId: string) => {
                openHandoffResult(ctx, store, newSessionId)
              },
            },
            focusComposer: () => { focusRecapComposer(ctx, sessionId) },
          }
        } },
      props => h(HandoffSurface, props as never),
    ))

  const PluginConfigCard = makePluginConfigCard(kit)
  const cardFace = (): {
    hooks: { contextSettings: typeof settings.store }
    set: (field: SettingsField, value: string) => void
  } => ({
    hooks: { contextSettings: settings.store },
    set: (field, value) => { settings.set(field, value) },
  })

  ctx.inject(['configForms'], (raw) => {
    const c = raw as unknown as ClientCtx & { configForms?: ConfigFormsFace; effect(cb: () => void | (() => void), label?: string): void }
    const forms = c.configForms
    if (forms === undefined || typeof forms.get !== 'function' || typeof forms.whileServed !== 'function') return
    c.effect(() => settings.attach(forms.get(CONFIG_NS)), 'dsh-damping: config forms')
    c.effect(() => forms.whileServed([CONFIG_NS], () =>
      c.slots.inject('plugins.bundle.config', () =>
        c.slots.register(
          { name: 'plugins.bundle.config', key: CONFIG_KEY, locale: NS, inject: cardFace },
          props => h(PluginConfigCard, props as never),
        ),
      ) as unknown as () => void,
    ), 'dsh-damping: plugins-page card')
  })

  const gateInsights = <A extends unknown[]>(render: (...args: A) => ReactElement | null): ((...args: A) => ReactElement | null) =>
    function GatedInsights(...args: A): ReactElement | null {
      const visible = useSyncExternalStore(settings.store.subscribe, () => settings.insightsEntry() === 'show')
      return visible ? render(...args) : null
    }

  const deps = { ctx, kit, settings }
  return {
    ctx,
    kit,
    t,
    settings,
    InsightsOverview: gateInsights(makeInsightsOverview(deps)),
    InsightsSessions: gateInsights(makeInsightsSessions(deps)),
    InsightsComposition: gateInsights(makeInsightsComposition(deps)),
  }
}
