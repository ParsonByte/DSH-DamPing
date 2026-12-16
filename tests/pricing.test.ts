import assert from 'node:assert/strict'
import test from 'node:test'
import {
  estimateCacheSaving,
  estimateUsageCost,
  isPeakPricing,
  pricingInfo,
  pricingTierOf,
  ratesAt,
} from '../src/core/pricing'

function beijing(year: number, month: number, day: number, hour: number): number {
  return Date.UTC(year, month - 1, day, hour - 8, 0, 0)
}

test('pricing selects model tiers and peak windows in Beijing time', () => {
  assert.equal(pricingTierOf('deepseek-v4-flash-vision-exp'), 'vision')
  assert.equal(pricingTierOf('deepseek-flash'), 'flash')
  assert.equal(pricingTierOf('deepseek-v4-pro'), 'pro')
  assert.equal(pricingTierOf('unknown-model'), 'pro')
  assert.equal(isPeakPricing(beijing(2026, 9, 15, 10)), true)
  assert.equal(isPeakPricing(beijing(2026, 9, 15, 12)), false)
  assert.equal(isPeakPricing(beijing(2026, 9, 15, 15)), true)
  assert.equal(isPeakPricing(beijing(2026, 9, 19, 10)), false)
  assert.equal(isPeakPricing(beijing(2026, 8, 15, 10)), true)
  assert.equal(isPeakPricing(beijing(2026, 8, 16, 20)), false)
})

test('pricing computes usage cost and cache savings for historical eras', () => {
  const usage = { inputTokens: 1000, cacheReadTokens: 1000, cacheWriteTokens: 1000, outputTokens: 1000 }
  const peak = beijing(2026, 9, 16, 10)
  const offPeak = beijing(2026, 9, 16, 20)
  assert.deepEqual(ratesAt(peak, 'deepseek-flash'), { cacheHit: 0.04, input: 2, output: 8 })
  assert.deepEqual(ratesAt(offPeak, 'deepseek-flash'), { cacheHit: 0.02, input: 1, output: 4 })
  assert.ok(Math.abs(estimateUsageCost(peak, 'deepseek-flash', usage) - 0.01204) < 1e-12)
  assert.ok(Math.abs(estimateUsageCost(offPeak, 'deepseek-flash', usage) - 0.00602) < 1e-12)
  assert.ok(Math.abs(estimateCacheSaving(peak, 'deepseek-flash', 1000) - 0.00196) < 1e-12)
  const flat = beijing(2026, 8, 1, 10)
  assert.equal(estimateUsageCost(flat, 'deepseek-v4-pro', { inputTokens: 1_000_000, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 }), 3)
  const routed = beijing(2026, 9, 20, 20)
  assert.deepEqual(ratesAt(routed, 'deepseek-v4-pro'), { cacheHit: 0.02, input: 1, output: 4 })
  const info = pricingInfo(peak)
  assert.equal(info.currency, 'CNY')
  assert.equal(info.inPeakNow, true)
  assert.equal(info.tiers.length, 2)
})
