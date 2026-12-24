# Frontend UI Rules

These rules apply to every Client UI, styling, copy, or slot change.

## Stack and Ownership

- Build on React from the DSH host module table, the baseline shared
  `@deepseek-ai/dsh-client-ui-primitives` package, local plugin-specific components, inline SVG
  icons, and the plugin's own plain CSS. Reuse native shared atoms (StateDot, Tooltip, Menu, Tag,
  MarkdownText, JsonTree, FileTypeIcon, clipboard/composition helpers, and Button where its
  geometry fits) before writing a local equivalent; `src/components/ui-kit.tsx` re-exports
  these atoms under the plugin's established import names. Do not add a second component
  library, CSS framework, animation library, icon package, or styling runtime. GSAP core
  (`gsap`) remains the animation runtime for non-chart UI; ECharts 6 is the approved charting
  runtime (tree-shaken imports, wrapped in a local responsive component that reads DSH theme
  tokens). Do not add GSAP plugins or a second charting library. Do not runtime-import another
  feature plugin.
- Render the popover from the plugin's own React subtree through the official `useDocumentPortal`
  document portal and position it with CSS anchor positioning relative to the trigger. Do not
  compute fixed viewport coordinates in JavaScript, replace the app root, or read/modify another
  plugin's DOM, classes, or styles.
- The 星澜 global panel entry may locate only the host `button` that immediately wraps its
  `sidebar.panellist` slot root to wire the menu trigger and restore `aria-haspopup`,
  `aria-expanded`, and `aria-controls` on cleanup, and may move its own enclosing panel entry
  directly after DSH's More menu anchor in the DOM (restoring it on unmount) because DSH renders
  More after every panel row and CSS order alone would mismatch keyboard and screen-reader
  order. Keep this scoped to that wrapper and host `nav`; never read host classes or style other
  DOM.
- Render the teamwork disable confirmation through `useDocumentPortal` above the menu layer.
  Recreate DSH's official warning RiskConfirmation with local markup and theme tokens when the
  native RiskConfirmation cannot carry the required async-progress and inline-error states. It
  uses `role="dialog"`, `aria-modal="true"`, labelled and described
  content, requires its acknowledgement checkbox before enabling the primary action, traps Tab,
  closes on Escape, mask click, or cancel only while not saving, restores focus to the teamwork
  button (then the model trigger), and keeps save failures inline.
- A documented host-plugin style exception is the DSH Timeline task-tree picker: dark-theme-only
  `body[data-ds-dark-theme] .dsh-timeline .timeline-tree-picker select` and `option` rules in
  `styles.ts` may use DSH theme tokens for `color-scheme`, background, text, and checked state so
  the native Windows dropdown stays legible. Keep the override limited to that picker; never
  query or modify Timeline DOM from React.
- Render the background layer through `useDocumentPortal` as its own fixed, pointer-transparent
  `z-index: -1` decorative subtree with `aria-hidden`; do not read or restyle host DOM. The
  background picker is a portaled modal with a document-capture Tab trap (it must still trap
  when a focused control becomes disabled), focus restored to the Change/Choose button, and
  Cancel/Escape allowed while saving to abort the request. Removal is an inline two-step
  confirmation before the Host deletes the asset.
- Every keydown, outside-click, pointer, resize, and scroll listener added outside the React
  subtree must have an idempotent cleanup in the owning effect.

## Tokens, Color, and Theme

- Style surfaces, text, borders, icons, hover states, focus, and error/status colors with the
  DSH theme tokens (`--dsw-alias-*`, `--dsw-specific-*`). Use token variable references rather
  than copying their resolved colors. Do not add private fallback palettes or literal
  hex/rgb/hsl colors to feature CSS; the background layer's `light-dark()` static palette and
  the slider artwork are the only documented exceptions. Theme-dependent CSS uses
  `light-dark()` with theme variables; only the Timeline task-tree picker keeps the documented
  dark-attribute selector. Radius, focus, and elevation use the native tokens: R4/R8/R12/R16/R20/R28
  by role; focus rings use `--dsw-focus-ring-width` and `--dsw-focus-ring-color`; elevated
  surfaces use `border: 0` plus `--dsw-elevation-*`, never a neutral border plus elevation.
- The reasoning slider's position-driven fill and ink stops are the one intentional literal-color
  area: Codex parity requires colors to vary continuously with level position. Define both light
  and dark stops as named constants consumed through CSS custom properties, and keep the contrast
  checks passing against the real menu surfaces. Panel chrome uses DSH's native menu material
  (`--dsw-menu-surface-fill`, `--dsw-menu-backdrop-filter`, elevation) and label tokens. Do not
  scatter literal colors elsewhere in components or CSS, and do not key colors to effort ids.
- Stardust inside the filled slider layer is intentionally fixed light (`PARTICLE_PALETTE`) in
  both themes so it never turns into dark specks over the blue-purple fill. Keep it
  contrast-tested against every fill stop in both themes instead of switching its color by theme.
- Theme is chosen from the official DSH dark-theme signal on the document, not only from
  `prefers-color-scheme`, so fixed theme preferences match the surrounding UI. Verify the actual
  signal in the running installed theme before relying on it.
- Respect reduced motion: any transition or animation must be removed or made effectively
  instant under `prefers-reduced-motion: reduce`. Prefer transform/opacity for motion; color
  transitions are allowed. GSAP effects must use `useReducedMotion()` to jump to the end state
  (zero duration or `gsap.set`) and still be covered by the CSS reduced-motion override. Never
  hide required state or feedback behind motion.
- When reduced motion is active, hide dynamic backgrounds and remove their theme override so
  the default DSH surface returns. Static/dynamic background media uses `object-fit: cover` and
  center positioning; the background scrim and label overrides must stay AA contrast-tested
  against pure black/white source extremes.
- Keep round controls truly round: capsule and circular controls (badge, slider knob, ticks,
  switch and its thumb, circular icon buttons, search clear) need `corner-shape: round` to cancel
  the host's global superellipse rule. Never put `corner-shape: round` on an ordinary
  radius-token surface; it should keep the host's superellipse curve. Use a transparent
  pseudo-element to enlarge a small switch hit area to its full row when appropriate.
- Use GSAP for orchestrated non-chart motion (slider position/fill, knob press scale, stardust chase, peak
  fade, trigger chevron rotation, popover/pane/team-confirm entrance). Run every GSAP tween or
  timeline from a component effect and kill or revert it on cleanup. Hover/focus/checked color
  feedback and loading spinners may remain CSS transitions/keyframes; do not add another
  animation runtime. The 星澜 sidebar float menu is the documented exception: its
  backdrop-filter material must not sit under an animated opacity/transform container, so its
  enter/exit uses the same child-opacity CSS keyframes as DSH `MenuSurface` (no surface tween).
  Chart transitions and chart hover feedback use ECharts' built-in
  animation/tooltip, disabled or reduced to instant under `prefers-reduced-motion: reduce`, and
  charts read theme colors from DSH tokens (with a mutation observer so light/dark switches
  repaint). Keep an accessible text/table fallback for chart data.
- The trigger chevron must remain mounted while a selection is pending. Put the spinner in its
  reserved slot instead of swapping it with the chevron.

## Slider Accessibility and Interaction

- The slider uses `role="slider"`, `tabIndex=0` unless disabled, localized `aria-label`,
  `aria-valuemin=0`, `aria-valuemax=levels.length - 1`, `aria-valuenow`, and a localized
  `aria-valuetext` naming the current level. Use `aria-disabled` rather than removing keyboard
  focus while a selection is pending.
- Pointer and keyboard share one clamped level index. Pointer input snaps on release; keyboard
  `ArrowLeft`/`ArrowDown`, `ArrowRight`/`ArrowUp`, `Home`, and `End` move by one level or to the
  ends. Keys must not scroll the page while the slider is focused.
- Commit only levels the selected model actually publishes. Do not emit a selection when nothing
  changed. A close, cancel, or failed selection must restore the committed snapshot.
- The trigger is a real `button` with `type="button"`, an accessible name that includes model and
  effort, `aria-haspopup`, `aria-expanded`, and `aria-busy` while pending. Disabled/locked states
  are real states, not styling alone.
- The model chooser uses proper menu semantics (or an equally accessible listbox pattern),
  labels, selected state, and visible focus. `Escape` closes or backs out one pane at a time and
  returns focus to the trigger; after selecting a model, return focus to a predictable control.
- Meet WCAG 2.1 AA contrast for text and interactive elements in both themes. Do not use
  outline:none without a visible `:focus-visible` replacement. Keep touch/click hit areas for the
  slider knob usable while leaving the knob itself `pointer-events: none` if the rail owns the
  gesture, so dragging cannot be interrupted by hit-target changes.

## Copy and Localization

- All visible text, accessible names, titles, error fallbacks, and status messages are localized
  through the Client locale service. Add every new key to both `zh` and `en` dictionaries.
  Interpolate values; never concatenate sentences with model names.
- Effort labels come from the model's published `name`; fall back to its `id` only when no name is
  provided. Do not map model ids onto a hardcoded vocabulary to invent labels.
- Do not leave debug copy, TODO text, or template copy that promises unimplemented behavior.

## Review

- Confirm no second component library, styling system, animation library, or icon package
  appears in any manifest.
- Confirm GSAP is imported only as the core `gsap` package, effects clean up, and reduced-motion
  paths are instant.
- Confirm new UI uses shared tokens, preserves keyboard and ARIA behavior, honors reduced motion,
  and works in both themes at desktop and narrow-composer widths.
