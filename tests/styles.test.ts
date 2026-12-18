import assert from 'node:assert/strict'
import test from 'node:test'
import { SLIDER_INSET, SLIDER_KNOB_SIZE, SLIDER_TRACK_HEIGHT } from '../src/core/model-control'
import { BACKGROUND_SCRIM_PERCENT, BACKGROUND_SURFACE_PERCENT, BACKGROUND_THEME_OVERRIDES } from '../src/core/background-control'
import { STYLES } from '../src/styles/styles'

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
  assert.match(STYLES, /\.damping-background-layer,\s*\.damping-background-layer \*\s*\{\s*pointer-events: none !important;\s*\}/)
  assert.match(STYLES, /html\[data-platform='darwin'\] \.damping-background-layer,\s*html\[data-platform='darwin'\] \.damping-background-layer \*\s*\{\s*-webkit-app-region: initial !important;\s*\}/)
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
  const mainSurface = BACKGROUND_THEME_OVERRIDES['--dsw-alias-bg-base']
  assert.ok(mainSurface !== undefined)
  for (const mode of ['light', 'dark'] as const) {
    assert.match(mainSurface[mode], new RegExp(`^color-mix\\(in srgb, var\\(--dsw-static-neutral-bluish-.*\\) ${BACKGROUND_SURFACE_PERCENT.base}%, transparent\\)$`))
    const visible = (1 - BACKGROUND_SCRIM_PERCENT[mode] / 100) * (1 - BACKGROUND_SURFACE_PERCENT.base / 100)
    assert.ok(visible >= 0.11, `${mode} main surface keeps the background visible`)
    assert.ok(visible <= 0.22, `${mode} main surface keeps the background from washing out text`)
  }
  assert.equal(BACKGROUND_SURFACE_PERCENT.sidebarFill, 34, 'the sidebar keeps its original background translucency')
  assert.equal(BACKGROUND_SURFACE_PERCENT.sidebarTint, 46)
  assert.equal(BACKGROUND_SURFACE_PERCENT.menu, 88)
  assert.equal(BACKGROUND_SCRIM_PERCENT.light, 72, 'the original scrim keeps the background clearly visible')
  assert.equal(BACKGROUND_SCRIM_PERCENT.dark, 68)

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

test('the panel page styles its floating submenu with host tokens and anchor placement', () => {
  assert.match(STYLES, /\.damping-panel \{[^}]*height: 100%[^}]*container-type: inline-size/)
  assert.match(STYLES, /\.damping-panel-header \{[^}]*var\(--dsh-frame-top-clearance, 0px\)/)
  assert.match(STYLES, /\.damping-nav-anchor \{[^}]*position: absolute[^}]*anchor-name: var\(--damping-panel-anchor\)/)
  assert.match(STYLES, /\.damping-nav-menu \{[^}]*position-anchor: var\(--damping-panel-anchor\)/)
  assert.match(STYLES, /\.damping-nav-menu-material \{[^}]*var\(--dsw-menu-surface-fill[,)][^}]*var\(--dsw-menu-backdrop-filter[,)]/)
  assert.match(STYLES, /\.damping-nav-menu-backing \{[^}]*display: none/)
  assert.match(STYLES, /\.damping-nav-menu\[data-state='open'\] > \*,[\s\S]*?animation: damping-nav-menu-in 140ms ease-out/)
  assert.match(STYLES, /\.damping-nav-menu\[data-state='closed'\] > \*,[\s\S]*?animation: damping-nav-menu-out 140ms ease-in both/)
  assert.match(STYLES, /@keyframes damping-nav-menu-in \{\s*from \{ opacity: 0; \}\s*to \{ opacity: 1; \}\s*\}/)
  assert.match(STYLES, /html\[data-platform='darwin'\] \.damping-nav-menu-backing \{[^}]*anchor-size\(width/)
  assert.match(STYLES, /\.damping-nav-menu-item \{[^}]*min-height: 34px[^}]*padding: 6px 8px[\s\S]*?transition: background-color 120ms ease/)
  assert.match(STYLES, /\.damping-nav-menu-icon \{[^}]*width: 16px[^}]*height: 16px/)
  assert.match(STYLES, /\.damping-nav-menu-item:focus-visible \{[^}]*var\(--dsw-alias-interactive-bg-hover/)
  assert.match(STYLES, /@position-try --damping-nav-menu-above/)
})

test('overview page styles cards, bars, rows, and reduced motion with host tokens', () => {
  assert.match(STYLES, /\.damping-overview \{[^}]*display: flex[^}]*flex-direction: column/)
  assert.match(STYLES, /\.damping-panel-header\.damping-overview-header \{[^}]*flex-wrap: wrap/)
  assert.match(STYLES, /\.damping-overview-toolbar \{[^}]*margin-left: auto/)
  assert.match(STYLES, /\.damping-overview-kpis \{[^}]*grid-template-columns: repeat\(auto-fit, minmax\(150px, 1fr\)\)/)
  assert.match(STYLES, /\.damping-overview-bar \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /\.damping-overview-bar \{[^}]*height: 0%/)
  assert.doesNotMatch(STYLES.match(/\.damping-overview-bar \{[^}]*\}/)?.[0] ?? '', /opacity/u)
  assert.match(STYLES, /\.damping-overview-bar-slot:focus-visible \{/)
  assert.match(STYLES, /\.damping-overview-tooltip \{[^}]*position: absolute[^}]*pointer-events: none/)
  assert.match(STYLES, /\.damping-overview-meter-fill \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /\.damping-overview-data-summary \{[^}]*cursor: pointer/)
  assert.match(STYLES, /\.damping-overview-table \{[^}]*border-collapse: collapse/)
  assert.match(STYLES, /\.damping-overview-row \{[^}]*grid-template-columns: minmax\(150px, 1\.1fr\)/)
  assert.match(STYLES, /\.damping-overview-row\.damping-overview-session-row \{[^}]*grid-template-columns: minmax\(0, 1fr\) auto minmax\(190px, auto\)/)
  assert.match(STYLES, /@container \(max-width: 900px\) \{(?:(?!@container)[\s\S])*?\.damping-overview-kpis\[data-count='5'\]/)
  assert.match(STYLES, /@container \(max-width: 760px\) \{(?:(?!@container)[\s\S])*?\.damping-overview-kpis \{[^}]*repeat\(2/)
  assert.match(STYLES, /@container \(max-width: 760px\) \{(?:(?!@container)[\s\S])*?\.damping-overview-kpis\[data-count='5'\] \{[^}]*repeat\(2/)
  assert.match(STYLES, /\.damping-panel,\s*\.damping-panel \* \{[^}]*animation: none !important/)
})

test('requests page styles five KPIs, segmented tabs, tables, and heatmap with host tokens', () => {
  assert.match(STYLES, /\.damping-requests-kpis \{[^}]*grid-template-columns: repeat\(auto-fit, minmax\(125px, 1fr\)\)/)
  assert.match(STYLES, /\.damping-requests-kpi-value--speed \{[^}]*font-size: 19px/)
  assert.match(STYLES, /\.damping-requests-chart-tab\[aria-pressed='true'\] \{/)
  assert.match(STYLES, /\.damping-requests-table \{[^}]*border-collapse: collapse/)
  assert.match(STYLES, /\.damping-requests-log-table \{[^}]*table-layout: fixed/)
  assert.match(STYLES, /\.damping-requests-col-speed \{[^}]*width: 96px/)
  assert.match(STYLES, /\.damping-requests-table\.damping-requests-log-table th,[\s\S]*?white-space: nowrap/)
  assert.match(STYLES, /\.damping-requests-heatmap-cell\[data-level='4'\] \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /@container \(max-width: 920px\) \{(?:(?!@container)[\s\S])*?\.damping-requests-kpis \{[^}]*repeat\(3/)
  assert.match(STYLES, /@container \(max-width: 760px\) \{(?:(?!@container)[\s\S])*?\.damping-requests-kpis \{[^}]*repeat\(2/)
  assert.match(STYLES, /@container \(max-width: 1020px\) \{(?:(?!@container)[\s\S])*?\.damping-requests-table\.damping-requests-log-table \{\s*display: block;/)
  assert.match(STYLES, /\.damping-requests-log-table td\.damping-requests-input \{\s*grid-area: input;/)
})

test('sessions page styles distributions, tools, hourly grid, shape, and recent rows with host tokens', () => {
  assert.match(STYLES, /\.damping-sessions-activity-grid \{[^}]*grid-template-columns: minmax\(0, 1\.15fr\) minmax\(0, 0\.85fr\)/)
  assert.match(STYLES, /\.damping-sessions-dist-meter span \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /\.damping-sessions-tool-row \{[^}]*grid-template-columns: 7px minmax\(70px, 1\.1fr\)/)
  assert.match(STYLES, /\.damping-sessions-hourly-grid \{[^}]*min-width: 300px/)
  assert.match(STYLES, /\.damping-sessions-shape-fill \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /\.damping-sessions-recent-title \{[^}]*text-overflow: ellipsis/)
  assert.match(STYLES, /@container \(max-width: 760px\) \{(?:(?!@container)[\s\S])*?\.damping-sessions-activity-grid/)
})

test('context page styles window metrics, composition map, items, and timeline with host tokens', () => {
  assert.match(STYLES, /\.damping-context-metrics \{[^}]*grid-template-columns: repeat\(auto-fit, minmax\(170px, 1fr\)\)/)
  assert.match(STYLES, /\.damping-context-map \{[^}]*height: 180px/)
  assert.match(STYLES, /\.damping-context-tile--toolResults,[\s\S]*?var\(--dsw-alias-state-warn-primary/)
  assert.match(STYLES, /\.damping-context-item-row \{[^}]*grid-template-columns: 8px minmax\(100px, 1\.2fr\)/)
  assert.match(STYLES, /\.damping-context-timeline-bar \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /@container \(max-width: 760px\) \{(?:(?!@container)[\s\S])*?\.damping-context-metrics/)
})

test('ECharts wrappers keep responsive chart canvases and chart-specific spacing', () => {
  assert.match(STYLES, /\.damping-echart \{\s*width: 100%;\s*min-width: 0;/)
  assert.match(STYLES, /\.damping-echart svg \{[^}]*display: block/)
  assert.match(STYLES, /\.damping-context-map-chart \{[^}]*border-radius: 10px/)
  assert.match(STYLES, /\.damping-sessions-tool-stack-chart \{[^}]*border-radius: 4px/)
})

test('data dialogs are centered modal surfaces with scrollable wide bodies', () => {
  assert.match(STYLES, /\.damping-overview-data-trigger \{[^}]*cursor: pointer/)
  assert.match(STYLES, /\.damping-data-dialog \{[^}]*width: min\(980px, 100%\)/)
  assert.match(STYLES, /\.damping-data-dialog-body \{[^}]*min-height: 0/)
  assert.match(STYLES, /\.damping-data-dialog \.damping-sessions-profile \{[^}]*border: 0/)
  assert.match(STYLES, /\.damping-data-dialog \.damping-sessions-hourly-table \{[^}]*table-layout: fixed/)
})

test('session grids stretch cards to equal height and context metrics align their tracks', () => {
  assert.match(STYLES, /\.damping-sessions-lower-grid \{[^}]*align-items: stretch/)
  assert.match(STYLES, /\.damping-sessions-dist-card,\s*\.damping-sessions-activity-grid > \.damping-overview-card,\s*\.damping-sessions-lower-grid > \.damping-overview-card \{[^}]*height: 100%/)
  assert.match(STYLES, /\.damping-context-usage-track \{[^}]*margin-top: 0/)
  assert.match(STYLES, /\.damping-context-cache-value \{[^}]*min-height: 32px/)
})

test('panel views stay alive and responsive queries use container-relative padding', () => {
  assert.match(STYLES, /\.damping-panel-view \{[^}]*display: flex[^}]*flex: 1/)
  assert.match(STYLES, /\.damping-panel-view\[hidden\] \{\s*display: none/)
  assert.match(STYLES, /\.damping-panel-header \{[^}]*clamp\(20px, 4cqi, 48px\)/)
  assert.match(STYLES, /\.damping-panel-content \{[^}]*clamp\(20px, 4cqi, 48px\)/)
  assert.doesNotMatch(STYLES, /4vw/)
  assert.equal(STYLES.match(/\.damping-overview-kpis \{[^}]*grid-template-columns: repeat\(auto-fit/g)?.length, 1)
  assert.equal(STYLES.match(/\.damping-requests-kpis \{[^}]*grid-template-columns: repeat\(auto-fit/g)?.length, 1)
  assert.equal(STYLES.match(/\.damping-context-metrics \{[^}]*grid-template-columns: repeat\(auto-fit/g)?.length, 1)
})

test('informational muted text uses the secondary token and a 12px floor', () => {
  assert.doesNotMatch(STYLES, /--dsw-alias-label-tertiary/)
  assert.doesNotMatch(STYLES, /font-size: (?:10|11)px;/)
  assert.match(STYLES, /\.damping-overview-meta \{[^}]*color: var\(--dsw-alias-label-secondary/)
})

test('overlay motion and navigation focus states are explicit', () => {
  assert.doesNotMatch(STYLES, /\.damping-nav-menu \{[^}]*transform-origin: 0 0/)
  assert.match(STYLES, /\.damping-nav-menu\[data-state='open'\] > \*,[\s\S]*?animation: damping-nav-menu-in 140ms ease-out/)
  assert.match(STYLES, /\.damping-nav-menu-item \{[^}]*transition: background-color 120ms ease/)
  assert.match(STYLES, /\.damping-nav-menu-item:focus-visible \{[^}]*outline: 2px solid/)
  assert.doesNotMatch(STYLES, /\.damping-nav-menu-item:focus-visible \{[^}]*outline: none/)
  assert.match(STYLES, /\.damping-modal-root\[data-state='closed'\] \{[^}]*pointer-events: none/)
  assert.match(STYLES, /interpolate-size: allow-keywords/)
  assert.match(STYLES, /\.damping-background-slide \{[^}]*position: absolute/)
  assert.match(STYLES, /\.damping-background-slide\[data-pending\] \{[^}]*opacity: 0/)
})

test('the minimized btw pill keeps an opaque solid background on hover and focus', () => {
  const base = STYLES.match(/\.damping-btw-minimized \{[^}]*\}/)?.[0] ?? ''
  assert.match(base, /background: var\(--dsw-alias-bg-layer-1, #ffffff\)/)
  const state = STYLES.match(/\.damping-btw-minimized:hover,[^{]*\{[^}]*\}/)?.[0] ?? ''
  assert.match(state, /background: color-mix\(in srgb, var\(--dsw-alias-bg-layer-1, #ffffff\) 94%, var\(--dsw-alias-label-primary, #15171b\) 6%\)/)
  assert.doesNotMatch(state, /interactive-bg-hover|transparent|opacity|backdrop-filter/)
  assert.match(STYLES, /\.damping-btw-minimized:focus-visible \{[^}]*outline: 2px solid/)
})

test('the btw window hides the goal bar inherited from the main session', () => {
  assert.match(STYLES, /\.damping-btw-window \[data-goal-bar\] \{ display: none; \}/)
  assert.doesNotMatch(STYLES, /^\s*\[data-goal-bar\]\s*\{/m, 'the main conversation goal bar must stay visible')
})

test('the workspace folder dialog uses host tokens, visible focus, and a narrow layout', () => {
  assert.match(STYLES, /\.damping-modal-dialog\.damping-workspace-folders-dialog \{ width: min\(560px, 100%\); \}/)
  assert.match(STYLES, /\.damping-workspace-folders-list \{[^}]*max-height: 310px[^}]*overflow-y: auto/)
  assert.match(STYLES, /\.damping-workspace-folders-name:focus-visible \{[^}]*outline: 2px solid/)
  assert.match(STYLES, /\.damping-workspace-folders-access:focus-visible \{[^}]*outline: 2px solid/)
  assert.match(STYLES, /\.damping-workspace-folders-access \{[^}]*appearance: none; -webkit-appearance: none;/)
  assert.match(STYLES, /\.damping-workspace-folders-access-wrap \{[^}]*position: relative/)
  assert.match(STYLES, /\.damping-workspace-folders-access-chevron \{[^}]*position: absolute/)
  assert.match(STYLES, /\.damping-workspace-folders-access-lock \{[^}]*width: 12px/)
  assert.match(STYLES, /\.damping-workspace-folders-access--primary \{[^}]*color: var\(--dsw-alias-label-primary/)
  assert.match(STYLES, /\.damping-workspace-folders-access--primary \{[^}]*cursor: default/)
  assert.match(STYLES, /\.damping-workspace-folders-primary:has\(input:focus-visible\) \{[^}]*outline: 2px solid/)
  assert.match(STYLES, /\.damping-workspace-folders-add:focus-visible \{[^}]*outline: 2px solid/)
  assert.match(STYLES, /\.damping-workspace-folders-add--empty \{[^}]*min-height: 128px/)
  assert.match(STYLES, /\.damping-workspace-folders-remove-workspace \{[^}]*var\(--dsw-alias-state-error-primary/)
  assert.match(STYLES, /\.damping-workspace-folders-spinner \{[^}]*corner-shape: round/)
  assert.match(STYLES, /@media \(max-width: 560px\) \{\s*\.damping-workspace-folders-row \{ grid-template-columns: 20px minmax\(0, 1fr\)/)
  assert.match(STYLES, /\.damping-workspace-folders-primary:has\(input:checked\) \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /\.damping-workspace-folders-primary:has\(input:checked\) \{[^}]*color: var\(--dsw-alias-label-primary/)
  assert.match(STYLES, /\.damping-workspace-folders-primary:has\(input:checked\) \.damping-workspace-folders-star \{[^}]*var\(--dsw-alias-state-business-primary/)
  assert.match(STYLES, /\.damping-workspace-folders-row--primary \{[^}]*var\(--dsw-alias-state-business-primary/)
})

test('the dark-theme timeline task-tree picker keeps its native dropdown legible', () => {
  assert.match(STYLES, /body\[data-ds-dark-theme\] \.dsh-timeline \.timeline-tree-picker select \{[^}]*color-scheme: dark/)
  assert.match(STYLES, /body\[data-ds-dark-theme\] \.dsh-timeline \.timeline-tree-picker select \{[^}]*color: var\(--dsw-alias-label-primary/)
  const option = STYLES.match(/body\[data-ds-dark-theme\] \.dsh-timeline \.timeline-tree-picker select option \{[^}]*\}/)?.[0] ?? ''
  assert.match(option, /background-color: var\(--dsw-alias-bg-layer-1, var\(--dsw-alias-bg-base/)
  assert.match(option, /color: var\(--dsw-alias-label-primary/)
  const checked = STYLES.match(/body\[data-ds-dark-theme\] \.dsh-timeline \.timeline-tree-picker select option:checked \{[^}]*\}/)?.[0] ?? ''
  assert.match(checked, /background-color: var\(--dsw-alias-state-business-primary/)
  assert.match(checked, /color: var\(--dsw-alias-label-primary-foreground, #0f1115\)/)
  const outside = STYLES.replace(/body\[data-ds-dark-theme\] \.dsh-timeline \.timeline-tree-picker select[^{]*\{[^}]*\}/g, '')
  assert.doesNotMatch(outside, /\.dsh-timeline\b/, 'the timeline override must stay scoped to the task-tree picker')
  // Resolved DSH dark tokens: business-primary #7aaaff on label-primary-foreground #0f1115.
  const channel = (value: number): number => {
    const normalized = value / 255
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
  }
  const luminance = (hex: string): number => {
    const value = Number.parseInt(hex.slice(1), 16)
    return 0.2126 * channel((value >> 16) & 0xff)
      + 0.7152 * channel((value >> 8) & 0xff)
      + 0.0722 * channel(value & 0xff)
  }
  const ratio = (first: string, second: string): number => {
    const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a)
    return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05)
  }
  assert.ok(ratio('#7aaaff', '#0f1115') >= 4.5)
  assert.ok(ratio('#3a83f7', '#0f1115') >= 4.5)
})

test('the recap and handoff overlays respect the macOS window-frame insets and stack above page chrome', () => {
  const backdrop = STYLES.match(/\.damping-recap-backdrop \{[^}]*\}/)?.[0] ?? ''
  assert.match(backdrop, /z-index: 1300/)
  assert.match(backdrop, /padding: max\(24px, var\(--dsh-frame-overlay-top, 24px\)\) 24px 24px/)
  assert.match(backdrop, /-webkit-backdrop-filter: blur\(3px\)/)
  assert.match(STYLES, /@media \(max-width: 640px\) \{\s*\.damping-recap-backdrop \{[^}]*padding: max\(8px, var\(--dsh-frame-overlay-top, 8px\)\) 8px 8px/)
  assert.match(STYLES, /\.damping-modal-root \{[^}]*padding: max\(24px, var\(--dsh-frame-overlay-top, 24px\)\) 24px/)
})

test('the handoff loading copy stacks its description and elapsed time instead of crowding one row', () => {
  const copy = STYLES.match(/\.damping-handoff-pending-copy \{[^}]*\}/)?.[0] ?? ''
  assert.match(copy, /display: flex/)
  assert.match(copy, /flex-direction: column/)
  assert.match(copy, /min-width: 0/)
})
