import type { LocaleService } from './context-services'
import type { CostCurrency } from '../core/price-book'

export * from '../core/price-book'

export function formatCost(amount: number, currency: CostCurrency): string {
  const symbol = currency === 'cny' ? '¥' : '$'
  return symbol + (amount >= 1 ? amount.toFixed(2) : amount.toPrecision(2))
}

export function displayCurrencyOf(locale: LocaleService | undefined): CostCurrency {
  return locale !== undefined && typeof locale.getLocale === 'function' && locale.getLocale().active === 'zh' ? 'cny' : 'usd'
}

export function formatPriceRate(amount: number, currency: CostCurrency): string {
  return (currency === 'cny' ? '¥' : '$') + amount.toFixed(2)
}
