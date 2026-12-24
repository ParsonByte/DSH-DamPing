import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { chartTooltip, chartTooltipRows, readChartPalette, withAlpha } from '../src/core/chart-theme'
import { installDom } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

test('withAlpha converts hex and rgb theme colors while preserving unknown formats', () => {
  assert.equal(withAlpha('#3a7af5', 0.5), 'rgba(58,122,245,0.5)')
  assert.equal(withAlpha('#abc', 1), 'rgba(170,187,204,1)')
  assert.equal(withAlpha('rgb(10, 20, 30)', 0.25), 'rgba(10,20,30,0.25)')
  assert.equal(withAlpha('oklch(60% 0.1 200)', 0.4), 'oklch(60% 0.1 200)')
})

test('readChartPalette resolves DSH semantic tokens without a private fallback palette', () => {
  const element = document.createElement('div')
  document.body.append(element)
  const tokens: Readonly<Record<string, string>> = {
    '--dsw-alias-label-primary': '#0f1115',
    '--dsw-alias-label-secondary': '#61666b',
    '--dsw-alias-border-l2': 'rgba(0, 0, 0, 0.1)',
    '--dsw-alias-state-business-primary': '#4176e6',
    '--dsw-alias-state-warn-primary': '#f59e0b',
    '--dsw-alias-state-success-primary': '#22c55e',
    '--dsw-alias-interactive-bg-hover': 'rgba(38, 49, 72, 0.06)',
    '--dsw-alias-bg-layer-1': '#ffffff',
    '--dsw-alias-tooltip-bg': 'rgb(21, 21, 23)',
    '--dsw-alias-tooltip-label': '#ffffff',
  }
  const setTokens = (values: Readonly<Record<string, string>>): void => {
    for (const [name, value] of Object.entries(values)) element.style.setProperty(name, value)
  }
  setTokens(tokens)
  try {
    const light = readChartPalette(element)
    assert.equal(light.dark, false)
    assert.equal(light.text, '#0f1115')
    assert.equal(light.textSecondary, '#61666b')
    assert.equal(light.textTertiary, '#61666b')
    assert.equal(light.accent, '#4176e6')
    assert.equal(light.grid, 'rgba(0, 0, 0, 0.1)')
    assert.equal(light.track, 'rgba(38, 49, 72, 0.06)')
    assert.equal(light.overlay, 'rgb(21, 21, 23)')
    assert.equal(light.tooltipText, '#ffffff')
    assert.match(light.fontFamily, /./u)
    const tooltip = chartTooltip(light)
    assert.equal(tooltip.backgroundColor, light.overlay)
    assert.equal(tooltip.borderWidth, 0)
    assert.match(String(tooltip.extraCssText), /var\(--dsw-elevation-prominent\)/)
    assert.doesNotMatch(String(tooltip.extraCssText), /rgba?\(|#[0-9a-f]{3,8}/iu)
    const rows = chartTooltipRows(light, 'Token mix', [['Input', '12.3M']])
    assert.match(rows, /#ffffff/)
    assert.doesNotMatch(rows, /#61666b|#0f1115/)

    document.body.setAttribute('data-ds-dark-theme', '')
    setTokens({
      '--dsw-alias-state-business-primary': '#7aaaff',
      '--dsw-alias-label-primary': '#f9fafb',
      '--dsw-alias-label-secondary': '#cfd3d6',
      '--dsw-alias-border-l2': 'rgba(255, 255, 255, 0.12)',
    })
    const dark = readChartPalette(element)
    assert.equal(dark.dark, true)
    assert.equal(dark.accent, '#7aaaff')
    assert.equal(dark.text, '#f9fafb')
    assert.equal(dark.textSecondary, '#cfd3d6')
    assert.equal(dark.grid, 'rgba(255, 255, 255, 0.12)')
  } finally {
    document.body.removeAttribute('data-ds-dark-theme')
    element.remove()
  }
})
