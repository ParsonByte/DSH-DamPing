import assert from 'node:assert/strict'
import test from 'node:test'
import { SLIDER_INSET, SLIDER_KNOB_SIZE, SLIDER_TRACK_HEIGHT } from '../src/client/core/model-control'
import { BACKGROUND_SCRIM_PERCENT, BACKGROUND_THEME_OVERRIDES } from '../src/client/core/background-control'
import { STYLES } from '../src/client/styles/styles'

test('slider CSS uses the reference track and knob geometry', () => {
  assert.equal(SLIDER_TRACK_HEIGHT, 20)
  assert.equal(SLIDER_KNOB_SIZE, 28)
  assert.equal(SLIDER_INSET, 10)
  assert.match(STYLES, new RegExp(`\\.damping-track \\{[^}]*height: ${SLIDER_TRACK_HEIGHT}px`))
  assert.match(STYLES, new RegExp(`\\.damping-knob \\{[^}]*width: ${SLIDER_KNOB_SIZE}px`))
  const positionFormula = `calc(${SLIDER_INSET}px + (100% - ${SLIDER_INSET * 2}px) * var(--damping-pos, 0))`
  assert.equal(STYLES.split(positionFormula).length - 1, 2)
  const tickFormula = `calc(${SLIDER_INSET}px + (100% - ${SLIDER_INSET * 2}px) * var(--damping-tick-pos, 0))`
  assert.ok(STYLES.includes(tickFormula))
  assert.match(STYLES, /\.damping-knob \{[^}]*translate: -50% -50%/)
  assert.match(STYLES, /\.damping-rail \{[^}]*border-radius: 14px/)
  assert.match(STYLES, /\.damping-fill \{[^}]*overflow: hidden/)
  assert.match(STYLES, /\.damping-fill \{[^}]*linear-gradient\(90deg, var\(--damping-fill-from/)
})

test('slider motion moved to GSAP and particles stay clipped inside the fill', () => {
  assert.doesNotMatch(STYLES, /damping-particle-chase/)
  assert.doesNotMatch(STYLES, /\.damping-chevron--open/)
  assert.doesNotMatch(STYLES, /@starting-style/)
  assert.match(STYLES, /\.damping-particle \{[^}]*display: none/)
  assert.match(STYLES, /\.damping-particle\[data-visible\] \{\s*display: block/)
  assert.match(STYLES, /\.damping-trigger-tail \{[^}]*width: 12px/)
  assert.match(STYLES, /\.damping-trigger-spinner \{[^}]*position: absolute/)
  assert.match(STYLES, /\.damping-rail\[aria-disabled='true'\] \{[^}]*opacity: 0\.45/)
  assert.match(STYLES, /--damping-focus-ring: var\(--dsw-alias-state-business-primary/)
  assert.doesNotMatch(STYLES, /--dsw-focus-ring-color/)
})

test('teamwork uses a header icon toggle and an official-style risk confirmation dialog', () => {
  assert.match(STYLES, /\.damping-pane-head \{/)
  assert.doesNotMatch(STYLES, /\.damping-models-head/)
  assert.match(STYLES, /--damping-pane-gutter: 12px/)
  assert.match(STYLES, /\.damping-pane-head \{[^}]*padding: 10px var\(--damping-pane-gutter\) 4px/)
  assert.match(STYLES, /\.damping-root,\n\.damping-menu,\n\.damping-modal-root \{/)
  assert.doesNotMatch(STYLES, /\.damping-team-row/)
  assert.doesNotMatch(STYLES, /\.damping-team-setting/)
  assert.doesNotMatch(STYLES, /\.damping-team-confirm/)
  assert.doesNotMatch(STYLES, /\.damping-switch/)
  assert.doesNotMatch(STYLES, /\.damping-team-empty/)

  const menuZ = STYLES.match(/\.damping-menu \{[^}]*z-index: (\d+)/)
  const modalZ = STYLES.match(/\.damping-modal-root \{[^}]*z-index: (\d+)/)
  assert.ok(menuZ !== null)
  assert.ok(modalZ !== null)
  assert.ok(Number(modalZ[1]) > Number(menuZ[1]))
  assert.match(STYLES, /\.damping-team-toggle\[aria-pressed='true'\] \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /\.damping-team-toggle-spinner \{[^}]*corner-shape: round/)

  assert.match(STYLES, /\.damping-modal-root \{[^}]*position: fixed/)
  assert.match(STYLES, /\.damping-modal-root \{[^}]*padding: max\(24px, var\(--dsh-frame-overlay-top, 24px\)\) 24px/)
  assert.match(STYLES, /\.damping-modal-mask \{[^}]*background: var\(--dsw-alias-bg-mask-1/)
  assert.match(STYLES, /\.damping-modal-mask \{[^}]*backdrop-filter: var\(--dsw-mask-blur/)
  assert.match(STYLES, /\.damping-modal-dialog \{[^}]*width: min\(440px, 100%\)/)
  assert.match(STYLES, /\.damping-modal-dialog \{[^}]*background: var\(--dsw-alias-bg-layer-2/)
  assert.match(STYLES, /\.damping-modal-dialog \{[^}]*box-shadow: var\(--dsw-elevation-prominent/)
  assert.match(STYLES, /\.damping-modal-dialog \{[^}]*border-radius: var\(--dsw-radius-panel/)
  assert.match(STYLES, /\.damping-modal-header \{[^}]*padding: 22px 24px 12px/)
  assert.match(STYLES, /\.damping-modal-body \{[^}]*margin-top: 0/)
  assert.match(STYLES, /\.damping-modal-title \{[^}]*font-size: 16px/)
  assert.match(STYLES, /\.damping-modal-title \{[^}]*font-weight: 500/)
  assert.match(STYLES, /\.damping-modal-warning-icon \{[^}]*color: var\(--dsw-alias-state-warn-primary/)
  assert.match(STYLES, /\.damping-modal-copy \{[^}]*color: var\(--dsw-alias-label-secondary/)
  assert.match(STYLES, /\.damping-modal-copy \{[^}]*font-size: 14px/)
  assert.match(STYLES, /\.damping-modal-check \{[^}]*margin-top: 16px/)
  assert.match(STYLES, /\.damping-check-control \{[^}]*width: 14px/)
  assert.match(STYLES, /\.damping-check-input \{[^}]*appearance: none/)
  assert.match(STYLES, /\.damping-check-input:checked \{[^}]*var\(--dsw-alias-button-primary-fill/)
  assert.match(STYLES, /\.damping-check-mark \{[^}]*visibility: hidden/)
  assert.match(STYLES, /\.damping-check-input:checked \+ \.damping-check-mark \{[^}]*visibility: visible/)
  assert.match(STYLES, /\.damping-check-input:focus-visible \{[^}]*outline: 2px solid/)
  assert.match(STYLES, /\.damping-modal-error \{[^}]*color: var\(--dsw-alias-state-error-primary/)
  assert.match(STYLES, /\.damping-modal-button \{[^}]*height: 36px/)
  assert.match(STYLES, /\.damping-modal-button--outline \{[^}]*inset 0 0 0 var\(--dsh-hairline-width/)
  assert.match(STYLES, /\.damping-modal-button--primary \{[^}]*background: var\(--dsw-alias-button-primary-fill/)
  assert.match(STYLES, /\.damping-modal-button:disabled \{[^}]*opacity: 0\.4/)
  assert.match(STYLES, /\.damping-modal-action \{[^}]*min-width: 72px/)
  assert.match(STYLES, /\.damping-modal-confirm \{[^}]*min-width: 136px/)
  assert.match(STYLES, /@media \(prefers-reduced-motion: reduce\) \{[^}]*\.damping-modal-root/)

  assert.match(STYLES, /\.damping-composer-team \{[^}]*height: 28px/)
  assert.match(STYLES, /\.damping-composer-team \{[^}]*color: var\(--dsw-alias-label-secondary/)
  assert.match(STYLES, /\.damping-composer-team-icon \{[^}]*color: currentColor/)
  assert.match(STYLES, /@container \(max-width: 560px\) \{/)
  assert.match(STYLES, /\.damping-composer-team-label \{[^}]*clip-path: inset\(50%\)/)
  assert.doesNotMatch(STYLES, /\.damping-composer-team \{[^}]*background:/)
  assert.doesNotMatch(STYLES, /\.damping-composer-team \{[^}]*border-radius/)
  assert.doesNotMatch(STYLES, /damping-composer-team-dot/)
  assert.doesNotMatch(STYLES, /\.damping-trigger-team/)
})

test('custom background styles scale media, portal behind the app, and keep accessible controls', () => {
  assert.match(STYLES, /\.damping-background-layer \{[^}]*position: fixed[^}]*inset: 0[^}]*z-index: -1/)
  assert.match(STYLES, /\.damping-background-media \{[^}]*object-fit: cover[^}]*object-position: center/)
  assert.match(STYLES, /\.damping-background-scrim \{[^}]*var\(--dsw-static-neutral-bluish-00/)
  assert.match(STYLES, /body\[data-ds-dark-theme\] \.damping-background-scrim \{[^}]*var\(--dsw-static-neutral-bluish-950/)
  assert.match(STYLES, /body\[data-ds-dark-theme\] \.damping-background-layer \{[^}]*var\(--dsw-static-neutral-bluish-950/)
  assert.match(STYLES, /\.damping-bg-row \{[^}]*container-type: inline-size[^}]*border-bottom: 0\.5px solid var\(--dsw-alias-border-l2\)/)
  assert.match(STYLES, /\.damping-bg-thumb \{[^}]*width: 112px[^}]*height: 63px/)
  assert.match(STYLES, /\.damping-bg-thumb-media \{[^}]*object-fit: cover[^}]*object-position: center/)
  assert.match(STYLES, /\.damping-bg-button \{[^}]*corner-shape: round/)
  assert.match(STYLES, /\.damping-bg-button:focus-visible \{[^}]*outline: 2px solid/)
  assert.match(STYLES, /@container \(max-width: 430px\) \{[^}]*\.damping-bg-layout/)
  assert.match(STYLES, /\.damping-bg-dialog \{[^}]*width: min\(492px, 100%\)/)
  assert.match(STYLES, /\.damping-bg-drop \{[^}]*min-height: 190px[^}]*border: 1px dashed/)
  assert.match(STYLES, /\.damping-bg-preview-media \{[^}]*height: 190px[^}]*object-fit: cover/)
  assert.match(STYLES, /\.damping-bg-modal-error \{[^}]*color: var\(--dsw-alias-state-error-primary/)
  assert.ok(STYLES.includes('.damping-bg-row * {'))
  assert.doesNotMatch(STYLES, /damping-background-layer \{[^}]*background:[^;]*url\(/)
})

test('background scrim and label overrides keep primary, secondary, and tertiary text AA on extreme images', () => {
  const palette: Record<string, readonly [number, number, number]> = {
    '00': [255, 255, 255],
    '50': [249, 250, 251],
    '100': [235, 238, 242],
    '200': [225, 229, 238],
    '750': [67, 69, 74],
    '800': [53, 54, 56],
    '950': [21, 21, 23],
    '1000': [15, 17, 21],
  }
  const luminance = (rgb: readonly [number, number, number]): number => {
    const channels = rgb.map((channel) => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0)
  }
  const contrast = (left: readonly [number, number, number], right: readonly [number, number, number]): number => {
    const a = luminance(left)
    const b = luminance(right)
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  }
  const mix = (
    top: readonly [number, number, number],
    bottom: readonly [number, number, number],
    alpha: number,
  ): [number, number, number] => [
    Math.round(top[0] * alpha + bottom[0] * (1 - alpha)),
    Math.round(top[1] * alpha + bottom[1] * (1 - alpha)),
    Math.round(top[2] * alpha + bottom[2] * (1 - alpha)),
  ]
  const tokenColor = (token: string): [number, number, number] => {
    const match = /^var\(--dsw-static-neutral-bluish-(\d+)\)$/.exec(token)
    assert.ok(match !== null, `unexpected token value ${token}`)
    const color = palette[match[1] ?? '']
    assert.ok(color !== undefined, `unknown palette shade ${match[1] ?? ''}`)
    return [color[0], color[1], color[2]]
  }
  const secondary = BACKGROUND_THEME_OVERRIDES['--dsw-alias-label-secondary']
  const tertiary = BACKGROUND_THEME_OVERRIDES['--dsw-alias-label-tertiary']
  assert.ok(secondary !== undefined && tertiary !== undefined)
  assert.ok(STYLES.includes(`${BACKGROUND_SCRIM_PERCENT.light}%`))
  assert.ok(STYLES.includes(`${BACKGROUND_SCRIM_PERCENT.dark}%`))

  const cases = [
    {
      theme: 'light' as const,
      scrim: palette['00'] as readonly [number, number, number],
      source: [0, 0, 0] as readonly [number, number, number],
      primary: [15, 17, 21] as readonly [number, number, number],
    },
    {
      theme: 'dark' as const,
      scrim: palette['950'] as readonly [number, number, number],
      source: [255, 255, 255] as readonly [number, number, number],
      primary: palette['50'] as readonly [number, number, number],
    },
  ]
  for (const variant of cases) {
    const alpha = BACKGROUND_SCRIM_PERCENT[variant.theme] / 100
    const surface = mix(variant.scrim, variant.source, alpha)
    assert.ok(contrast(variant.primary, surface) >= 4.5, `${variant.theme} primary contrast`)
    assert.ok(contrast(tokenColor(secondary[variant.theme]), surface) >= 4.5, `${variant.theme} secondary contrast`)
    assert.ok(contrast(tokenColor(tertiary[variant.theme]), surface) >= 4.5, `${variant.theme} tertiary contrast`)
  }
})
