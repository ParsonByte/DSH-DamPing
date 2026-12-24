import type { ModelReasoning, ModelSelection, ProviderGroup, Translate } from './types'

// Mirrors the official model-selection menu: DeepSeek providers hide the off level unless it is active.
export const OFF_HIDDEN_PROVIDERS: ReadonlySet<string> = new Set(['deepseek-account', 'deepseek-official'])

export interface EffortLevel {
  id?: string
  name: string
}

export interface EffortPalette {
  fill: string
  ink: string
}

export interface TrailParticle {
  key: number
  top: number
  size: number
  length: number
  tempo: number
  phase: number
  opacity: number
}

export interface ModelChoice<G extends ProviderGroup = ProviderGroup> {
  group: G
  model: G['models'][number]
}

export interface PaletteStop {
  at: number
  fill: string
  ink: string
}

export const EFFORT_PALETTE_STOPS_LIGHT: readonly PaletteStop[] = [
  { at: 0, fill: '#3a83f7', ink: '#1e4ca0' },
  { at: 0.33, fill: '#4f7af3', ink: '#233fa0' },
  { at: 0.66, fill: '#6d61e6', ink: '#3f2da6' },
  { at: 0.85, fill: '#8848e9', ink: '#5d20ad' },
  { at: 1, fill: '#9a3dee', ink: '#681db5' },
]

export const EFFORT_PALETTE_STOPS_DARK: readonly PaletteStop[] = [
  { at: 0, fill: '#448dff', ink: '#9cc8ff' },
  { at: 0.33, fill: '#6e90ff', ink: '#aebdff' },
  { at: 0.66, fill: '#928fff', ink: '#c4b0ff' },
  { at: 0.85, fill: '#b18dff', ink: '#d0a8ff' },
  { at: 1, fill: '#c08fff', ink: '#d9b3ff' },
]

export const TRACK_LIGHT = '#ececef'
export const TRACK_DARK = '#303036'
export const KNOB_LIGHT = '#ffffff'
export const KNOB_DARK = '#ffffff'
export const TICK_IDLE_LIGHT = '#b6b6b8'
export const TICK_IDLE_DARK = 'rgba(255, 255, 255, 0.38)'
export const TICK_ACTIVE = 'rgba(255, 255, 255, 0.62)'
// Native menu glass composited over the DSH base surface (white in light, #151517 in dark).
export const SURFACE_LIGHT = '#ffffff'
export const SURFACE_DARK = '#26272b'
export const SLIDER_TRACK_HEIGHT = 20
export const SLIDER_KNOB_SIZE = 28
export const SLIDER_INSET = SLIDER_TRACK_HEIGHT / 2

export interface ParticlePalette {
  fill: string
  ring: string
  glow: string
}

export interface PeakPalette {
  from: string
  mid: string
  to: string
}

// Stardust sits over the blue-purple fill in both themes, so it stays light even in light mode.
export const PARTICLE_PALETTE: ParticlePalette = {
  fill: '#eaf0ff',
  ring: 'rgba(255, 255, 255, 0.36)',
  glow: 'rgba(234, 240, 255, 0.70)',
}

export const PEAK_PALETTE_LIGHT: PeakPalette = {
  from: '#3b83f6',
  mid: '#a779fe',
  to: '#7448ee',
}

export const PEAK_PALETTE_DARK: PeakPalette = {
  from: '#4c9aff',
  mid: '#b18dff',
  to: '#9a7bff',
}

export function isModelSelectable(address: { mode?: string } | undefined): boolean {
  return address === undefined || address.mode === 'continuable'
}

export function findModelChoice(groups: readonly ProviderGroup[], selection: ModelSelection | null | undefined): ModelChoice | undefined {
  if (selection === null || selection === undefined) return undefined
  for (const group of groups) {
    if (group.id !== selection.provider) continue
    for (const model of group.models) {
      if (model.id === selection.model) return { group, model }
    }
  }
  return undefined
}

export function providerDisplayName(group: ProviderGroup, t: Translate): string {
  return group.id === 'deepseek-account' ? t('provider.account') : group.name
}

export function buildEffortLevels(
  reasoning: ModelReasoning | undefined,
  providerId: string,
  currentEffort: string | undefined,
  retainedEffort: string | undefined,
  t: Translate,
): EffortLevel[] {
  if (reasoning === undefined) return []
  const hidesOff = OFF_HIDDEN_PROVIDERS.has(providerId)
  const offered = hidesOff
    ? reasoning.efforts.filter(effort => effort.id !== 'off' || effort.id === reasoning.defaultEffort || effort.id === currentEffort)
    : reasoning.efforts
  const levels: EffortLevel[] = []
  if (reasoning.defaultEffort === undefined) levels.push({ name: t('effort.default') })
  for (const effort of offered) {
    levels.push({ id: effort.id, name: effort.name.trim() === '' ? effort.id : effort.name })
  }
  if (currentEffort !== undefined && !levels.some(level => level.id === currentEffort)) {
    levels.push({ id: currentEffort, name: retainedEffort !== undefined && retainedEffort !== '' ? retainedEffort : currentEffort })
  }
  return levels
}

export function effortIndexOf(levels: readonly EffortLevel[], effortId: string | undefined): number {
  return levels.findIndex(level => level.id === effortId)
}

export function selectionForEffort(providerId: string, modelId: string, effortId: string | undefined): ModelSelection {
  return effortId === undefined ? { provider: providerId, model: modelId } : { provider: providerId, model: modelId, reasoningEffort: effortId }
}

export function selectionForModel(providerId: string, modelId: string): ModelSelection {
  return { provider: providerId, model: modelId }
}

export function filterModelGroups(groups: readonly ProviderGroup[], query: string): ProviderGroup[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return [...groups]
  const matches: ProviderGroup[] = []
  for (const group of groups) {
    const models = group.models.filter(model =>
      model.name.toLowerCase().includes(needle)
      || model.id.toLowerCase().includes(needle)
      || (model.description?.toLowerCase().includes(needle) ?? false))
    if (models.length > 0) matches.push({ ...group, models })
  }
  return matches
}

export function flattenModels(groups: readonly ProviderGroup[]): ModelChoice[] {
  return groups.flatMap(group => group.models.map(model => ({ group, model })))
}

function mixHex(from: string, to: string, amount: number): string {
  const left = Number.parseInt(from.slice(1), 16)
  const right = Number.parseInt(to.slice(1), 16)
  const mixChannel = (shift: number): string => {
    const a = (left >> shift) & 0xff
    const b = (right >> shift) & 0xff
    return Math.round(a + (b - a) * amount).toString(16).padStart(2, '0')
  }
  return `#${mixChannel(16)}${mixChannel(8)}${mixChannel(0)}`
}

export function paletteForPosition(position: number, dark: boolean): EffortPalette {
  const stops = dark ? EFFORT_PALETTE_STOPS_DARK : EFFORT_PALETTE_STOPS_LIGHT
  const clamped = clamp01(position)
  for (let index = 1; index < stops.length; index += 1) {
    const from = stops[index - 1]
    const to = stops[index]
    if (from === undefined || to === undefined) continue
    if (clamped <= to.at) {
      const amount = (clamped - from.at) / (to.at - from.at)
      return { fill: mixHex(from.fill, to.fill, amount), ink: mixHex(from.ink, to.ink, amount) }
    }
  }
  const last = stops[stops.length - 1]
  return { fill: last?.fill ?? '#6d61e6', ink: last?.ink ?? (dark ? '#eeeaff' : '#3f2da6') }
}

export function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

export function levelFraction(index: number, count: number): number {
  if (count <= 1) return 0.5
  return clamp01(Math.min(count - 1, Math.max(0, index)) / (count - 1))
}

export function nearestLevelIndex(fraction: number, count: number): number {
  if (count <= 1) return 0
  return Math.min(count - 1, Math.max(0, Math.round(clamp01(fraction) * (count - 1))))
}

export function fractionFromClientX(clientX: number, left: number, width: number): number {
  if (!(width > SLIDER_INSET * 2)) return 0
  return clamp01((clientX - left - SLIDER_INSET) / (width - SLIDER_INSET * 2))
}

function noise(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 4.1414) * 43758.5453
  return value - Math.floor(value)
}

export const PARTICLE_BASE_DURATION = 2.6

export function particleSpeedFactor(position: number): number {
  return 0.35 + 1.65 * Math.pow(clamp01(position), 1.5)
}

export function particleCountFor(position: number, total: number): number {
  const max = Math.max(0, Math.floor(total))
  if (max <= 3) return max
  const energy = Math.pow(clamp01(position), 1.4)
  return Math.min(max, Math.round(3 + (max - 3) * energy))
}

export function particleBaseDuration(particle: TrailParticle): number {
  return PARTICLE_BASE_DURATION * particle.tempo
}

export function buildTrailParticles(count = 22): TrailParticle[] {
  const particles: TrailParticle[] = []
  for (let index = 0; index < count; index += 1) {
    const vertical = ((index + 1) * 0.7548776662466927) % 1
    const sizeNoise = noise(index * 3 + 17)
    const timing = noise(index * 5 + 23)
    const size = 1.2 + sizeNoise * 1.6
    particles.push({
      key: index,
      top: 4 + vertical * 12,
      size,
      length: size * (1 + timing * 1.8),
      tempo: 0.92 + timing * 0.16,
      phase: ((index + 1) * 0.6180339887498949) % 1,
      opacity: 0.55 + vertical * 0.45,
    })
  }
  return particles
}

export function selectionErrorText(message: string, t: Translate): string {
  if (message.startsWith('session/writer-held') || message.includes('writer-held')) return t('error.sessionInUse')
  return t('error.select', { message })
}
