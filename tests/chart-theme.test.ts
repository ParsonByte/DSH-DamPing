import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { readChartPalette, withAlpha } from '../src/core/chart-theme'
import { installDom } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

test('withAlpha converts hex and rgb theme colors while preserving unknown formats', () => {
  assert.equal(withAlpha('#3a7af5', 0.5), 'rgba(58,122,245,0.5)')
  assert.equal(withAlpha('#abc', 1), 'rgba(170,187,204,1)')
  assert.equal(withAlpha('rgb(10, 20, 30)', 0.25), 'rgba(10,20,30,0.25)')
  assert.equal(withAlpha('oklch(60% 0.1 200)', 0.4), 'oklch(60% 0.1 200)')
})

test('readChartPalette resolves DSH theme tokens and switches dark fallbacks', () => {
  const element = document.createElement('div')
  document.body.append(element)
  try {
    const light = readChartPalette(element)
    assert.equal(light.dark, false)
    assert.equal(light.accent, '#3a7af5')
    assert.match(light.fontFamily, /./u)
    element.style.setProperty('--dsw-alias-label-secondary', '#5f6672')
    element.style.setProperty('--dsw-alias-label-tertiary', '#81858c')
    assert.equal(readChartPalette(element).textTertiary, '#5f6672')
    document.body.setAttribute('data-ds-dark-theme', '')
    element.style.setProperty('--dsw-alias-state-business-primary', '#6d9cff')
    element.style.setProperty('--dsw-alias-label-primary', '#f1f2f4')
    const dark = readChartPalette(element)
    assert.equal(dark.dark, true)
    assert.equal(dark.accent, '#6d9cff')
    assert.equal(dark.text, '#f1f2f4')
  } finally {
    document.body.removeAttribute('data-ds-dark-theme')
    element.remove()
  }
})
