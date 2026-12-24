export interface ChartPalette {
  readonly dark: boolean
  readonly fontFamily: string
  readonly text: string
  readonly textSecondary: string
  readonly textTertiary: string
  readonly grid: string
  readonly border: string
  readonly accent: string
  readonly warn: string
  readonly success: string
  readonly track: string
  readonly surface: string
  readonly overlay: string
  readonly tooltipText: string
}

export function readChartPalette(element: HTMLElement): ChartPalette {
  const style = getComputedStyle(element)
  const dark = document.body?.hasAttribute('data-ds-dark-theme') ?? false
  const read = (name: string): string => style.getPropertyValue(name).trim()
  return {
    dark,
    fontFamily: style.fontFamily || 'system-ui, sans-serif',
    text: read('--dsw-alias-label-primary'),
    textSecondary: read('--dsw-alias-label-secondary'),
    textTertiary: read('--dsw-alias-label-secondary'),
    grid: read('--dsw-alias-border-l2'),
    border: read('--dsw-alias-border-l2'),
    accent: read('--dsw-alias-state-business-primary'),
    warn: read('--dsw-alias-state-warn-primary'),
    success: read('--dsw-alias-state-success-primary'),
    track: read('--dsw-alias-interactive-bg-hover'),
    surface: read('--dsw-alias-bg-layer-1'),
    overlay: read('--dsw-alias-tooltip-bg'),
    tooltipText: read('--dsw-alias-tooltip-label'),
  }
}

export function withAlpha(color: string, alpha: number): string {
  const value = color.trim()
  const clamped = Math.max(0, Math.min(1, alpha))
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/iu.exec(value)
  if (hex !== null) {
    let raw = hex[1] ?? ''
    if (raw.length === 3 || raw.length === 4) raw = [...raw].map(char => char + char).join('')
    const red = Number.parseInt(raw.slice(0, 2), 16)
    const green = Number.parseInt(raw.slice(2, 4), 16)
    const blue = Number.parseInt(raw.slice(4, 6), 16)
    return `rgba(${red},${green},${blue},${clamped})`
  }
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/iu.exec(value)
  if (rgb !== null) return `rgba(${rgb[1]},${rgb[2]},${rgb[3]},${clamped})`
  return value
}

export function chartTooltip(palette: ChartPalette): Record<string, unknown> {
  return {
    confine: true,
    transitionDuration: 0,
    backgroundColor: palette.overlay,
    borderWidth: 0,
    padding: [6, 8],
    textStyle: { color: palette.tooltipText, fontSize: 13, fontFamily: palette.fontFamily },
    extraCssText: 'border-radius:var(--dsw-radius-sm);box-shadow:var(--dsw-elevation-prominent);font-family:inherit;',
  }
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/gu, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] ?? char)
}

export function chartTooltipRows(
  palette: ChartPalette,
  title: string,
  rows: readonly (readonly [string, string])[],
): string {
  const body = rows.map(([label, value]) =>
    `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:16px;font-size:13px;line-height:20px;color:${palette.tooltipText}"><span style="opacity:.72">${escapeHtml(label)}</span><strong style="color:${palette.tooltipText};font-weight:600;font-variant-numeric:tabular-nums">${escapeHtml(value)}</strong></div>`).join('')
  return `<div style="min-width:132px"><div style="font-size:11px;line-height:16px;color:${palette.tooltipText};opacity:.65;margin-bottom:4px">${escapeHtml(title)}</div>${body}</div>`
}
