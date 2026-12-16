import { PROMPT_OPTIMIZE_SHORTCUT_ID } from '../core/prompt-optimize'
import type { Translate } from '../i18n/messages'

interface ShortcutBindingLike {
  readonly code: string
  readonly modifiers: readonly string[]
}

interface ShortcutCommandLike {
  readonly id: string
  readonly label: () => string
  readonly aliases: readonly string[]
  readonly defaults: Readonly<Record<string, ShortcutBindingLike>>
  readonly regions: readonly string[]
  readonly modals: readonly string[]
  resolve(context: { readonly modal: string | null; readonly region: string }):
    | { status: 'handled'; run(): void }
    | { status: 'blocked'; reason: string }
}

export interface PromptOptimizeShortcutsFace {
  register(command: ShortcutCommandLike): () => void
}

export interface PromptOptimizeCommandService {
  subscribe(listener: () => void): () => void
  trigger(): void
  available(): boolean
}

export function createPromptOptimizeCommandService(): PromptOptimizeCommandService {
  const listeners = new Set<() => void>()
  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    trigger() {
      for (const listener of [...listeners]) listener()
    },
    available: () => listeners.size > 0,
  }
}

const DEFAULT_BINDING: ShortcutBindingLike = { code: 'KeyE', modifiers: ['primary', 'shift'] }

export function registerPromptOptimizeShortcut(
  shortcuts: PromptOptimizeShortcutsFace,
  t: Translate,
  command: PromptOptimizeCommandService,
): () => void {
  return shortcuts.register({
    id: PROMPT_OPTIMIZE_SHORTCUT_ID,
    label: () => t('prompt.optimize'),
    aliases: ['optimize prompt', 'prompt optimization', 'prompt improve', '优化提示词', '提示词优化'],
    defaults: {
      'desktop:macos': DEFAULT_BINDING,
      'desktop:windows': DEFAULT_BINDING,
      'desktop:linux': DEFAULT_BINDING,
      'web:macos': DEFAULT_BINDING,
      'web:windows': DEFAULT_BINDING,
    },
    regions: ['page', 'editable'],
    modals: [],
    resolve: () => {
      if (!command.available()) {
        return { status: 'blocked', reason: t('prompt.shortcutUnavailable') }
      }
      return { status: 'handled', run: () => { command.trigger() } }
    },
  })
}
