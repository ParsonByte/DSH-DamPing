export const NAME_COLORS = [
  'var(--dsw-alias-state-business-primary)',
  'var(--dsw-alias-state-success-primary)',
  'color-mix(in srgb, var(--dsw-alias-chart-tools) 60%, var(--dsw-alias-state-business-primary))',
  'color-mix(in srgb, var(--dsw-alias-state-warn-primary) 72%, var(--dsw-alias-state-error-primary))',
  'color-mix(in srgb, var(--dsw-alias-chart-messages) 55%, var(--dsw-alias-state-success-primary))',
  'color-mix(in srgb, var(--dsw-alias-state-error-primary) 55%, var(--dsw-alias-state-business-primary))',
  'color-mix(in srgb, var(--dsw-alias-state-business-primary) 60%, var(--dsw-alias-chart-tools))',
  'var(--dsw-alias-state-warn-primary)',
] as const

export function nameColorOf(name: string): string {
  let hash = 5381
  for (let i = 0; i < name.length; i++) hash = ((hash << 5) + hash + name.charCodeAt(i)) >>> 0
  return NAME_COLORS[hash % NAME_COLORS.length]
}
