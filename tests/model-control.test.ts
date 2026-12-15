import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildEffortLevels, buildTrailParticles, effortIndexOf, EFFORT_PALETTE_STOPS_DARK, EFFORT_PALETTE_STOPS_LIGHT, filterModelGroups,
  findModelChoice, flattenModels, fractionFromClientX, isModelSelectable, KNOB_DARK, KNOB_LIGHT,
  levelFraction, nearestLevelIndex, PARTICLE_PALETTE, particleBaseDuration, particleCountFor,
  particleSpeedFactor, paletteForPosition, PEAK_PALETTE_DARK, PEAK_PALETTE_LIGHT, selectionForEffort,
  selectionForModel, selectionErrorText, SLIDER_INSET, SLIDER_KNOB_SIZE, SLIDER_TRACK_HEIGHT,
  SURFACE_DARK, SURFACE_LIGHT, TRACK_DARK, TRACK_LIGHT,
} from '../src/client/core/model-control'
import { en, zh } from '../src/client/i18n/messages'
import type { CatalogModel, ModelReasoning, ProviderGroup } from '../src/client/core/types'
import { translator } from './support/test-env'

const t = translator(zh)

function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16)
  const channel = (shift: number): number => {
    const normalized = ((value >> shift) & 255) / 255
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
}

function contrast(first: string, second: string): number {
  const a = luminance(first)
  const b = luminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

test('palettes keep text and control contrast in both themes', () => {
  for (const theme of [
    { name: 'light', stops: EFFORT_PALETTE_STOPS_LIGHT, track: TRACK_LIGHT, knob: KNOB_LIGHT, surface: SURFACE_LIGHT, dark: false },
    { name: 'dark', stops: EFFORT_PALETTE_STOPS_DARK, track: TRACK_DARK, knob: KNOB_DARK, surface: SURFACE_DARK, dark: true },
  ]) {
    for (const stop of theme.stops) {
      assert.ok(contrast(stop.fill, theme.track) >= 3, `${theme.name}@${stop.at}: fill vs track`)
      assert.ok(contrast(theme.knob, stop.fill) >= 2.2, `${theme.name}@${stop.at}: knob vs fill`)
      assert.ok(contrast(stop.ink, theme.surface) >= 4.5, `${theme.name}@${stop.at}: ink vs surface`)
    }
    for (let step = 0; step <= 100; step += 1) {
      const position = step / 100
      const palette = paletteForPosition(position, theme.dark)
      assert.ok(contrast(palette.fill, theme.track) >= 3, `${theme.name}@${position}: fill vs track`)
      assert.ok(contrast(theme.knob, palette.fill) >= 2.2, `${theme.name}@${position}: knob vs fill`)
      assert.ok(contrast(palette.ink, theme.surface) >= 4.5, `${theme.name}@${position}: ink vs surface`)
    }
  }
})

test('Chinese and English dictionaries expose the same keys with copy', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  for (const dictionary of [zh, en]) {
    for (const value of Object.values(dictionary)) assert.ok(value.trim().length > 0)
  }
})

test('only ordinary and continuable subagent sessions can select a model', () => {
  assert.equal(isModelSelectable(undefined), true)
  assert.equal(isModelSelectable({ mode: 'continuable' }), true)
  assert.equal(isModelSelectable({ mode: 'external' }), false)
})

test('effort levels follow published order and names', () => {
  const reasoning: ModelReasoning = {
    defaultEffort: 'high',
    efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }],
  }
  assert.deepEqual(buildEffortLevels(reasoning, 'third-party', 'high', undefined, t), [
    { id: 'low', name: 'Low' }, { id: 'high', name: 'High' },
  ])
  assert.equal(effortIndexOf([{ id: 'low', name: 'Low' }], 'high'), -1)
})

test('third-party models preserve every published effort, including off and ultra', () => {
  const reasoning: ModelReasoning = {
    defaultEffort: 'high',
    efforts: [
      { id: 'off', name: 'Off' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' },
      { id: 'max', name: 'Max' }, { id: 'ultra', name: 'Ultra' },
    ],
  }
  assert.deepEqual(buildEffortLevels(reasoning, 'third-party', 'high', undefined, t).map(level => level.id), ['off', 'low', 'high', 'max', 'ultra'])
})

test('DeepSeek providers mirror the official menu and hide off unless it is active by default or selection', () => {
  const reasoning: ModelReasoning = {
    defaultEffort: 'medium',
    efforts: [{ id: 'off', name: 'Off' }, { id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }],
  }
  assert.deepEqual(buildEffortLevels(reasoning, 'deepseek-account', 'medium', undefined, t).map(level => level.id), ['medium', 'high'])
  assert.deepEqual(buildEffortLevels(reasoning, 'deepseek-official', 'off', undefined, t).map(level => level.id), ['off', 'medium', 'high'])
  assert.deepEqual(buildEffortLevels(reasoning, 'third-party', 'medium', undefined, t).map(level => level.id), ['off', 'medium', 'high'])
})

test('missing provider default gets a localized default level', () => {
  const reasoning: ModelReasoning = { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }] }
  const levels = buildEffortLevels(reasoning, 'third-party', undefined, undefined, t)
  assert.deepEqual(levels, [{ name: '默认' }, { id: 'low', name: 'Low' }, { id: 'high', name: 'High' }])
  assert.equal(effortIndexOf(levels, undefined), 0)
})

test('effort names fall back to the id and a retained current effort stays representable', () => {
  const reasoning: ModelReasoning = { defaultEffort: 'high', efforts: [{ id: 'low', name: '  ' }, { id: 'high', name: 'High' }] }
  assert.equal(buildEffortLevels(reasoning, 'third-party', 'legacy', 'Legacy Plus', t).at(-1)?.name, 'Legacy Plus')
  assert.equal(buildEffortLevels(reasoning, 'third-party', 'legacy', undefined, t).at(-1)?.name, 'legacy')
  assert.equal(buildEffortLevels(reasoning, 'third-party', 'high', undefined, t)[0]?.name, 'low')
  assert.deepEqual(buildEffortLevels(undefined, 'third-party', 'high', undefined, t), [])
})

test('selection builders omit absent reasoning effort and never invent levels', () => {
  assert.deepEqual(selectionForEffort('p', 'm', 'high'), { provider: 'p', model: 'm', reasoningEffort: 'high' })
  assert.deepEqual(selectionForEffort('p', 'm', undefined), { provider: 'p', model: 'm' })
  assert.deepEqual(selectionForModel('p', 'm'), { provider: 'p', model: 'm' })
})

test('model search is case-insensitive and covers names, ids, and descriptions', () => {
  const groups: ProviderGroup[] = [{
    id: 'group', name: 'Group', models: [
      { id: 'alpha', name: 'Alpha', description: 'Fast daily driver' },
      { id: 'beta', name: 'Beta Pro' },
    ] as CatalogModel[],
  }]
  assert.deepEqual(filterModelGroups(groups, 'BETA').flatMap(group => group.models.map(model => model.id)), ['beta'])
  assert.deepEqual(filterModelGroups(groups, 'DAILY').flatMap(group => group.models.map(model => model.id)), ['alpha'])
  assert.deepEqual(filterModelGroups(groups, '  '), groups)
  assert.deepEqual(filterModelGroups(groups, 'missing'), [])
  assert.deepEqual(flattenModels(groups).map(choice => choice.model.id), ['alpha', 'beta'])
})

test('selection lookup rejects routes outside the catalog', () => {
  const groups: ProviderGroup[] = [{ id: 'p', name: 'P', models: [{ id: 'm', name: 'M' }] }]
  assert.equal(findModelChoice(groups, { provider: 'p', model: 'm' })?.model.name, 'M')
  assert.equal(findModelChoice(groups, { provider: 'p', model: 'other' }), undefined)
  assert.equal(findModelChoice(groups, null), undefined)
})

test('slider math clamps levels, pointer positions, and invalid rail widths', () => {
  assert.equal(SLIDER_TRACK_HEIGHT, 20)
  assert.equal(SLIDER_KNOB_SIZE, 28)
  assert.equal(SLIDER_INSET, 10)
  assert.equal(levelFraction(0, 3), 0)
  assert.equal(levelFraction(1, 3), 0.5)
  assert.equal(levelFraction(2, 3), 1)
  assert.equal(levelFraction(99, 3), 1)
  assert.equal(levelFraction(0, 1), 0.5)
  assert.equal(nearestLevelIndex(0.26, 3), 1)
  assert.equal(nearestLevelIndex(-2, 3), 0)
  assert.equal(nearestLevelIndex(2, 3), 2)
  assert.equal(nearestLevelIndex(0.9, 0), 0)
  assert.equal(fractionFromClientX(100, 100, 248), 0)
  assert.equal(fractionFromClientX(110, 100, 248), 0)
  assert.equal(fractionFromClientX(100 + 10 + 114, 100, 248), 0.5)
  assert.equal(fractionFromClientX(0, 100, 248), 0)
  assert.equal(fractionFromClientX(999, 100, 248), 1)
  assert.equal(fractionFromClientX(150, 100, 20), 0)
  assert.equal(fractionFromClientX(Number.NaN, 100, 248), 0)
})

test('palette is a continuous function of position, not of effort ids', () => {
  assert.deepEqual(paletteForPosition(0, false), { fill: EFFORT_PALETTE_STOPS_LIGHT[0]?.fill, ink: EFFORT_PALETTE_STOPS_LIGHT[0]?.ink })
  assert.deepEqual(paletteForPosition(1, true), { fill: EFFORT_PALETTE_STOPS_DARK.at(-1)?.fill, ink: EFFORT_PALETTE_STOPS_DARK.at(-1)?.ink })
  assert.deepEqual(paletteForPosition(-1, false), paletteForPosition(0, false))
  assert.deepEqual(paletteForPosition(2, true), paletteForPosition(1, true))
  assert.notDeepEqual(paletteForPosition(0.4, false), paletteForPosition(0.6, false))
})

test('trail particles are deterministic and stay within the rail bounds', () => {
  const first = buildTrailParticles()
  const second = buildTrailParticles()
  assert.deepEqual(first, second)
  assert.equal(first.length, 22)
  assert.equal(new Set(first.map(particle => particle.key)).size, 22)
  assert.equal(new Set(first.map(particle => particle.phase)).size, 22)
  for (const particle of first) {
    assert.ok(particle.top >= 4 && particle.top <= 16)
    assert.ok(particle.size >= 1.2 && particle.size <= 2.8)
    assert.ok(particle.length >= particle.size)
    assert.ok(particle.length <= 7.84)
    assert.ok(particle.tempo >= 0.92 && particle.tempo <= 1.08)
    assert.ok(particle.phase >= 0 && particle.phase < 1)
    assert.ok(particle.opacity >= 0.55 && particle.opacity <= 1)
  }
  assert.equal(buildTrailParticles(4).length, 4)
  assert.deepEqual(buildTrailParticles(0), [])
})

test('particle count and chase speed grow continuously from the lowest to the highest level', () => {
  assert.equal(particleSpeedFactor(0), 0.35)
  assert.equal(particleSpeedFactor(1), 2)
  assert.equal(particleCountFor(0, 22), 3)
  assert.equal(particleCountFor(1, 22), 22)
  assert.ok(particleCountFor(0.5, 22) > 3 && particleCountFor(0.5, 22) < 22)
  let previousSpeed = 0
  let previousCount = 0
  for (let step = 0; step <= 100; step += 1) {
    const position = step / 100
    const speed = particleSpeedFactor(position)
    const count = particleCountFor(position, 22)
    assert.ok(speed >= previousSpeed)
    assert.ok(count >= previousCount)
    previousSpeed = speed
    previousCount = count
  }
  const particles = buildTrailParticles()
  const slow = particles.slice(0, particleCountFor(0, particles.length))
  const fast = particles.slice(0, particleCountFor(1, particles.length))
  const durationAt = (particle: (typeof particles)[number], position: number): number =>
    particleBaseDuration(particle) / particleSpeedFactor(position)
  for (const particle of slow) assert.ok(durationAt(particle, 0) > 6.5)
  for (const particle of fast) assert.ok(durationAt(particle, 1) < 1.5)
  assert.notEqual(durationAt(fast[0], 1), durationAt(fast[1], 1))
})

test('stardust stays light and readable over every fill stop in both themes', () => {
  assert.ok(luminance(PARTICLE_PALETTE.fill) > 0.7)
  for (const { dark, peaks } of [
    { dark: false, peaks: PEAK_PALETTE_LIGHT },
    { dark: true, peaks: PEAK_PALETTE_DARK },
  ]) {
    for (let step = 0; step <= 100; step += 1) {
      const palette = paletteForPosition(step / 100, dark)
      assert.ok(contrast(PARTICLE_PALETTE.fill, palette.fill) >= 2, `${dark ? 'dark' : 'light'}@${step / 100}`)
    }
    for (const [name, stop] of Object.entries(peaks)) {
      assert.ok(contrast(PARTICLE_PALETTE.fill, stop) >= 2, `${dark ? 'dark' : 'light'} peak ${name}`)
    }
  }
})

test('selection failures favour the localized session-in-use message', () => {
  assert.equal(selectionErrorText('session/writer-held: busy', t), zh['error.sessionInUse'])
  assert.equal(selectionErrorText('boom: nope', t), '模型操作失败：boom: nope')
})
