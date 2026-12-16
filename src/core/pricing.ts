/**
 * Local CNY cost estimates for DeepSeek API usage.
 *
 * Rates follow the public price tables documented by Cassius0924/dsh-usage-dashboard
 * (MIT) for DeepSeek's historical, peak/off-peak, and V4.1-Flash eras. They are
 * estimates only: discounts, grants, and the provider's final bill always win.
 * Update this table when DeepSeek changes prices.
 */

export type PricingTier = 'pro' | 'flash' | 'vision'

export interface PricingRates {
  readonly cacheHit: number
  readonly input: number
  readonly output: number
}

export interface PricingRow {
  readonly model: string
  readonly peak: PricingRates
  readonly offPeak: PricingRates
}

export interface PricingInfo {
  readonly currency: 'CNY'
  readonly switchDate: string
  readonly inPeakNow: boolean
  readonly peakWindows: readonly string[]
  readonly tiers: readonly PricingRow[]
}

const PEAK_PRICING_FROM_MS = Date.UTC(2026, 7, 16, 16, 0, 0)
const V41_FLASH_PRICING_FROM_MS = Date.UTC(2026, 8, 10, 4, 0, 0)
const PRO_ROUTED_TO_FLASH_FROM_MS = Date.UTC(2026, 8, 14, 4, 0, 0)
const BEIJING_OFFSET_MS = 8 * 3_600_000
const PEAK_WINDOWS: ReadonlyArray<readonly [number, number]> = [[9, 12], [14, 18]]

const FLAT_RATES: Record<PricingTier, PricingRates> = {
  pro: { cacheHit: 0.025, input: 3, output: 6 },
  flash: { cacheHit: 0.02, input: 1, output: 2 },
  vision: { cacheHit: 0.02, input: 1, output: 2 },
}

const PEAK_RATES_08_17: Record<PricingTier, PricingRates> = {
  pro: { cacheHit: 0.3, input: 9, output: 27 },
  flash: { cacheHit: 0.1, input: 3, output: 9 },
  vision: { cacheHit: 0.1, input: 3, output: 9 },
}

const PEAK_RATES_09_10: Record<PricingTier, PricingRates> = {
  pro: { cacheHit: 0.3, input: 9, output: 27 },
  flash: { cacheHit: 0.04, input: 2, output: 8 },
  vision: { cacheHit: 0.04, input: 2, output: 8 },
}

interface PriceEra {
  readonly fromMs: number
  readonly peak: Record<PricingTier, PricingRates>
  readonly weekdaysOnly: boolean
}

const PRICE_ERAS: readonly PriceEra[] = [
  { fromMs: PEAK_PRICING_FROM_MS, peak: PEAK_RATES_08_17, weekdaysOnly: false },
  { fromMs: V41_FLASH_PRICING_FROM_MS, peak: PEAK_RATES_09_10, weekdaysOnly: true },
]

function eraAt(timeMs: number): PriceEra {
  let era = PRICE_ERAS[0] as PriceEra
  for (const candidate of PRICE_ERAS) if (timeMs >= candidate.fromMs) era = candidate
  return era
}

function halved(rates: PricingRates): PricingRates {
  return { cacheHit: rates.cacheHit / 2, input: rates.input / 2, output: rates.output / 2 }
}

export function pricingTierOf(model: string): PricingTier {
  const name = model.toLowerCase()
  if (name.includes('vision')) return 'vision'
  if (name.includes('flash')) return 'flash'
  return 'pro'
}

function billedTierOf(timeMs: number, model: string): PricingTier {
  const tier = pricingTierOf(model)
  return tier === 'pro' && timeMs >= PRO_ROUTED_TO_FLASH_FROM_MS ? 'flash' : tier
}

function isBeijingWeekday(timeMs: number): boolean {
  const day = new Date(timeMs + BEIJING_OFFSET_MS).getUTCDay()
  return day >= 1 && day <= 5
}

export function isPeakPricing(timeMs: number): boolean {
  if (eraAt(timeMs).weekdaysOnly && !isBeijingWeekday(timeMs)) return false
  const hour = Math.floor(((timeMs + BEIJING_OFFSET_MS) % 86_400_000 + 86_400_000) % 86_400_000 / 3_600_000)
  return PEAK_WINDOWS.some(([from, to]) => hour >= from && hour < to)
}

export function ratesAt(timeMs: number, model: string): PricingRates {
  if (timeMs < PEAK_PRICING_FROM_MS) return FLAT_RATES[pricingTierOf(model)]
  const peak = eraAt(timeMs).peak[billedTierOf(timeMs, model)]
  return isPeakPricing(timeMs) ? peak : halved(peak)
}

export interface PricingUsage {
  readonly inputTokens: number
  readonly outputTokens: number
  readonly cacheReadTokens: number
  readonly cacheWriteTokens: number
}

export function estimateUsageCost(timeMs: number, model: string, usage: PricingUsage): number {
  const rates = ratesAt(timeMs, model)
  return (
    usage.inputTokens * rates.input
    + usage.cacheReadTokens * rates.cacheHit
    + usage.cacheWriteTokens * rates.input
    + usage.outputTokens * rates.output
  ) / 1_000_000
}

export function estimateCacheSaving(timeMs: number, model: string, cacheReadTokens: number): number {
  const rates = ratesAt(timeMs, model)
  return cacheReadTokens * Math.max(0, rates.input - rates.cacheHit) / 1_000_000
}

export function pricingInfo(nowMs: number): PricingInfo {
  const era = eraAt(nowMs)
  const row = (model: string, tier: PricingTier): PricingRow => ({
    model,
    peak: era.peak[tier],
    offPeak: halved(era.peak[tier]),
  })
  return {
    currency: 'CNY',
    switchDate: '2026-08-17',
    inPeakNow: isPeakPricing(nowMs),
    peakWindows: ['09:00–12:00', '14:00–18:00'],
    tiers: [row('deepseek-flash', 'flash'), row('deepseek-v4-pro', 'pro')],
  }
}
