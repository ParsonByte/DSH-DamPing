const BASE = 'var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7))'

export function contextTone(weight: number): string {
  const value = Math.max(16, Math.min(100, Math.round(weight)))
  return value >= 100
    ? BASE
    : `color-mix(in srgb, ${BASE} ${value}%, var(--dsw-alias-bg-layer-1, #ffffff))`
}

export const SESSION_PART_WEIGHT: Record<string, number> = {
  system: 100,
  tools: 82,
  user: 66,
  inject: 52,
  skill: 40,
  assistant: 30,
  tool: 24,
}

export const TOKEN_PART_WEIGHT: Record<string, number> = {
  system: 100,
  tools: 84,
  user: 69,
  inject: 56,
  skill: 46,
  toolCalls: 38,
  thinking: 31,
  answers: 25,
  unattributed: 20,
}
