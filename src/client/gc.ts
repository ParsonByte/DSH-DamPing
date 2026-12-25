import { GC_SECTION_ID, GC_SECTION_ORDER } from '../core/gc'
import type { DshClientContext, Translate } from '../core/types'
import { GcSection, GcSettingsIcon } from '../components/gc-section'

const NS = 'damping'

export function applyGcClient(ctx: DshClientContext, t: Translate): void {
  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: GC_SECTION_ID,
    order: GC_SECTION_ORDER,
    label: () => t('gc.nav'),
    locale: NS,
  }, GcSection))
  ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: GC_SECTION_ID,
  }, GcSettingsIcon))
}
