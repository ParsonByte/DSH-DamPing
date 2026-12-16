import type { IdleCompactionThreshold, ToggleOnOff } from './context-types.js'

export const DEFAULT_AUTO_COMPACT_TURN_END: ToggleOnOff = 'on'

export const DEFAULT_AUTO_COMPACT_IDLE_THRESHOLD: IdleCompactionThreshold = '90'

export const COMPACTION_WARNING_BUFFER_RATIO = 0.1

export function isToggleOnOff(value: unknown): value is ToggleOnOff {
  return value === 'on' || value === 'off'
}

export function isIdleCompactionThreshold(value: unknown): value is IdleCompactionThreshold {
  return value === 'off' || value === '90' || value === '85' || value === '80'
}

export function idleCompactionRatio(value: IdleCompactionThreshold): number | null {
  return value === 'off' ? null : Number(value) / 100
}

export function idleCompactionDue(
  tokens: number,
  contextWindow: number | undefined,
  threshold: IdleCompactionThreshold,
): boolean {
  const ratio = idleCompactionRatio(threshold)
  if (ratio === null || contextWindow === undefined || !Number.isFinite(contextWindow) || contextWindow <= 0) return false
  return Number.isFinite(tokens) && tokens > 0 && tokens / contextWindow >= ratio
}

export function compactionWarningDue(
  tokens: number,
  contextWindow: number | undefined,
  threshold: IdleCompactionThreshold,
): boolean {
  if (contextWindow === undefined || !Number.isFinite(contextWindow) || contextWindow <= 0) return false
  const triggerRatio = idleCompactionRatio(threshold) ?? 0.9
  const warningRatio = Math.max(0, Math.round((triggerRatio - COMPACTION_WARNING_BUFFER_RATIO) * 1000) / 1000)
  return Number.isFinite(tokens) && tokens > 0 && tokens / contextWindow >= warningRatio
}
