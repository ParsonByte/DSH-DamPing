
import type { ClientCtx } from './context-services'

export type ClientLanguage = 'zh' | 'en'

export function clientLanguageFor(ctx: ClientCtx): ClientLanguage {
  try {
    const active = ctx.locale.getLocale?.().active ?? ''
    return active.toLowerCase().startsWith('zh') ? 'zh' : 'en'
  } catch {
    // A pending command claim can settle after the plugin context is replaced.
    return 'en'
  }
}
