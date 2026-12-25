export interface ModelReasoningEffort {
  id: string
  name: string
}

export interface ModelReasoning {
  defaultEffort?: string
  efforts: readonly ModelReasoningEffort[]
}

export interface ModelBadge {
  text: string | Record<string, string>
  tone?: string
}

export interface CatalogModel {
  id: string
  name: string
  description?: string
  badge?: ModelBadge
  reasoning?: ModelReasoning
}

export interface ProviderGroup {
  id: string
  name: string
  models: readonly CatalogModel[]
}

export interface CatalogFailure {
  id: string
  name: string
  message: string
}

export interface ModelSelection {
  provider: string
  model: string
  reasoningEffort?: string
}

export type DirectoryStatus = 'idle' | 'loading' | 'ready' | 'selecting' | 'error'

export interface DirectorySnapshot {
  current: ModelSelection | null
  retainedEffort?: string
  routable: boolean | null
  groups: readonly ProviderGroup[]
  failures: readonly CatalogFailure[]
  status: DirectoryStatus
  pending: ModelSelection | null
  error: string | null
}

export interface DirectoryStore {
  subscribe(listener: () => void): () => void
  getSnapshot(): DirectorySnapshot
}

export interface RemoteFailure {
  code: string
  message: string
}

export type SelectResult = { ok: true; value?: unknown } | { ok: false; error: RemoteFailure }

export interface SelectorInjected {
  available: boolean
  sessionId: string
  directory: DirectoryStore
  load: () => void
  select: (selection: ModelSelection) => Promise<SelectResult | undefined>
  resolveText: (text: string | Record<string, string>) => string
  selectTeamMode: (enabled: boolean) => Promise<SelectResult | undefined>
}

export type Translate = (key: string, params?: Record<string, string | number>) => string

export interface ThemeSnapshotLike {
  active: { colorScheme: 'light' | 'dark' }
}

export interface ThemeTokenModes {
  light: string
  dark: string
}

export interface ThemeServiceLike {
  overrideTokens(source: string, tokens: Readonly<Record<string, ThemeTokenModes>>): () => void
}

export interface PortalProps {
  children?: ReactNode
}

export interface ModelSlotRegistration {
  name: 'conversation.input.model'
  locale: string
  priority: number
  inject: (sessionId: string) => SelectorInjected
}

export interface TeamStatusSlotRegistration {
  name: 'conversation.input.left'
  id: string
  locale: string
}

export interface PromptActivitySlotRegistration {
  name: 'conversation.input.activity'
  locale: string
  inject?: () => Record<string, unknown>
}

export interface GeneralItemSlotRegistration {
  name: 'settings.general.item'
  id: string
  order: number
  locale: string
  inject: () => Record<string, unknown>
}

export interface BackgroundLayerSlotRegistration {
  name: 'shell.overlay'
  id: string
  order?: number
  locale?: string
  inject: () => Record<string, unknown>
}

export interface PanelPageSlotRegistration {
  name: 'main'
  key: string
  locale: string
  inject: () => Record<string, unknown>
}

export interface PanelNavSlotRegistration {
  name: 'sidebar.panellist'
  id: string
  order: number
  label: () => string
  locale: string
  inject: () => Record<string, unknown>
}

export interface SessionMenuItemSlotRegistration {
  name: 'sidebar.workspaces.session.menu.item'
  id: string
  order?: number
  locale?: string
}

export interface SettingsSectionSlotRegistration {
  name: 'settings.section'
  id: string
  order: number
  label: () => string
  locale?: string
  inject?: () => Record<string, unknown>
}

export interface SettingsSectionIconSlotRegistration {
  name: 'settings.section.icon'
  id: string
}

export type ClientSlotRegistration =
  | ModelSlotRegistration
  | TeamStatusSlotRegistration
  | PromptActivitySlotRegistration
  | GeneralItemSlotRegistration
  | BackgroundLayerSlotRegistration
  | PanelPageSlotRegistration
  | PanelNavSlotRegistration
  | SessionMenuItemSlotRegistration
  | SettingsSectionSlotRegistration
  | SettingsSectionIconSlotRegistration

export interface DshClientContext {
  effect(callback: () => void | (() => void)): void
  locale: {
    register(namespace: string, dictionaries: Record<string, Record<string, string>>): () => void
    resolveText(text: string | Record<string, string>): string
    bind(namespace: string): Translate
  }
  theme: ThemeServiceLike
  layout: {
    selectPanel(panelId: string | null): void
  }
  slots: {
    inject(name: string, callback: () => void): void
    register(options: ClientSlotRegistration, component: unknown): () => void
  }
  modelDirectories: {
    directoryFor(sessionId: string): {
      store: DirectoryStore
      load(): Promise<unknown>
      select(selection: ModelSelection): Promise<SelectResult>
    }
  }
  sessions: {
    subagentAddress(sessionId: string): { mode?: string } | undefined
  }
  inject?(
    dependencies: string[],
    callback: (scope: DshRemoteScope) => void,
  ): void
}

export interface DshRemoteScope extends DshClientContext {
  remote: {
    agentTeams: {
      setEnabled(sessionId: string, enabled: boolean): Promise<SelectResult>
    }
  }
}
import type { ReactNode } from 'react'
