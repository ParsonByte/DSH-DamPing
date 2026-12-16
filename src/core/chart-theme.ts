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
}

export function readChartPalette(element: HTMLElement): ChartPalette {
  const style = getComputedStyle(element)
  const dark = document.body?.hasAttribute('data-ds-dark-theme') ?? false
  const read = (name: string, fallback: string): string => style.getPropertyValue(name).trim() || fallback
  return {
    dark,
    fontFamily: style.fontFamily || 'system-ui, sans-serif',
    text: read('--dsw-alias-label-primary', dark ? '#e6e8eb' : '#1f2328'),
    textSecondary: read('--dsw-alias-label-secondary', dark ? '#a7adb8' : '#5f6672'),
    textTertiary: read('--dsw-alias-label-secondary', dark ? '#a7adb8' : '#5f6672'),
    grid: read('--dsw-alias-border-l2', dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'),
    border: read('--dsw-alias-border-l2', dark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)'),
    accent: read('--dsw-alias-state-business-primary', dark ? '#6d9cff' : '#3a7af5'),
    warn: read('--dsw-alias-state-warn-primary', dark ? '#e6b35a' : '#c8841a'),
    success: read('--dsw-alias-state-success-primary', dark ? '#56c98a' : '#2ea65b'),
    track: read('--dsw-alias-interactive-bg-hover', dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)'),
    surface: read('--dsw-alias-bg-layer-1', dark ? '#1b1d21' : '#ffffff'),
    overlay: read('--dsw-alias-bg-overlay', dark ? '#262a31' : '#ffffff'),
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
    borderColor: palette.border,
    borderWidth: 0.5,
    padding: [8, 10],
    textStyle: { color: palette.text, fontSize: 12, fontFamily: palette.fontFamily },
    extraCssText: 'border-radius:10px;box-shadow:var(--dsw-elevation-prominent, 0 8px 24px rgba(0,0,0,.12));font-family:inherit;',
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
    `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:16px;font-size:12px;line-height:18px;color:${palette.textSecondary}"><span>${escapeHtml(label)}</span><strong style="color:${palette.text};font-weight:600;font-variant-numeric:tabular-nums">${escapeHtml(value)}</strong></div>`).join('')
  return `<div style="min-width:132px"><div style="font-size:11px;line-height:16px;color:${palette.textTertiary};margin-bottom:4px">${escapeHtml(title)}</div>${body}</div>`
}
