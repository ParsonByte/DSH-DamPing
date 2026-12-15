import assert from 'node:assert/strict'
import test from 'node:test'
import { SLIDER_INSET, SLIDER_KNOB_SIZE, SLIDER_TRACK_HEIGHT } from '../src/client/core/model-control'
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

test('teamwork uses a grouped settings card, state pill, and warning confirmation', () => {
  assert.match(STYLES, /\.damping-pane-head \{/)
  assert.doesNotMatch(STYLES, /\.damping-models-head/)
  assert.match(STYLES, /\.damping-team-row-state \{[^}]*corner-shape: round/)
  assert.match(STYLES, /\.damping-team-row-state\[data-state='on'\] \{/)
  assert.match(STYLES, /\.damping-team-setting \{[^}]*border-radius: 12px/)
  assert.match(STYLES, /\.damping-team-confirm \{[^}]*var\(--dsw-alias-state-warn-primary/)
  assert.match(STYLES, /\.damping-team-confirm-icon \{[^}]*corner-shape: round/)
  assert.match(STYLES, /\.damping-button--danger \{/)
  assert.doesNotMatch(STYLES, /\.damping-button--primary/)
  assert.match(STYLES, /--damping-pane-gutter: 12px/)
  assert.match(STYLES, /\.damping-pane-head \{[^}]*padding: 10px var\(--damping-pane-gutter\) 4px/)
  assert.match(STYLES, /\.damping-pane--team \{[^}]*padding: 0 0 12px/)
  assert.match(STYLES, /\.damping-team-setting \{[^}]*margin: 2px var\(--damping-pane-gutter\) 0/)
  assert.match(STYLES, /\.damping-team-row-state \{[^}]*color: var\(--dsw-alias-label-secondary/)
  assert.match(STYLES, /\.damping-team-row-state\[data-state='on'\] \{[^}]*color: var\(--dsw-alias-label-primary/)
  assert.match(STYLES, /\.damping-team-error \{[^}]*background: color-mix\(in srgb, var\(--dsw-alias-state-error-primary/)
  assert.match(STYLES, /\.damping-team-error \{[^}]*color: var\(--dsw-alias-label-primary/)
  assert.match(STYLES, /\.damping-switch-thumb \{[^}]*background: var\(--dsw-alias-label-primary-foreground/)
  assert.match(STYLES, /\.damping-switch\[aria-checked='false'\] \.damping-switch-thumb \{[^}]*background: var\(--dsw-alias-switch-thumb/)
  assert.match(STYLES, /\.damping-composer-team \{[^}]*height: 28px/)
  assert.match(STYLES, /\.damping-composer-team \{[^}]*color: var\(--dsw-alias-label-secondary/)
  assert.match(STYLES, /\.damping-composer-team-icon \{[^}]*color: currentColor/)
  assert.match(STYLES, /@container \(max-width: 560px\) \{/)
  assert.match(STYLES, /\.damping-composer-team-label \{[^}]*clip-path: inset\(50%\)/)
  assert.doesNotMatch(STYLES, /\.damping-composer-team \{[^}]*background:/)
  assert.doesNotMatch(STYLES, /\.damping-composer-team \{[^}]*border-radius/)
  assert.doesNotMatch(STYLES, /damping-composer-team-dot/)
  assert.doesNotMatch(STYLES, /damping-trigger-team/)
})
