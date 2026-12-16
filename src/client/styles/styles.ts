import { SLIDER_INSET, SLIDER_KNOB_SIZE, SLIDER_TRACK_HEIGHT } from '../core/model-control'
import { BACKGROUND_SCRIM_PERCENT } from '../core/background-control'

export const STYLES = `
.damping-root,
.damping-menu,
.damping-modal-root {
  --damping-focus-ring: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
  --damping-divider: color-mix(in srgb, var(--dsw-alias-label-primary, #15171b) 9%, transparent);
  --damping-soft-fill: color-mix(in srgb, var(--dsw-alias-label-primary, #15171b) 4.5%, transparent);
  --damping-pane-gutter: 12px;
}

.damping-bg-row {
  --damping-focus-ring: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

.damping-background-layer {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  background: var(--dsw-static-neutral-bluish-50, #f9fafb);
}

body[data-ds-dark-theme] .damping-background-layer {
  background: var(--dsw-static-neutral-bluish-950, #151517);
}

.damping-background-media {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  object-fit: cover;
  object-position: center;
  pointer-events: none;
}

.damping-background-scrim {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--dsw-static-neutral-bluish-00, #ffffff) ${BACKGROUND_SCRIM_PERCENT.light}%, transparent);
  pointer-events: none;
}

body[data-ds-dark-theme] .damping-background-scrim {
  background: color-mix(in srgb, var(--dsw-static-neutral-bluish-950, #151517) ${BACKGROUND_SCRIM_PERCENT.dark}%, transparent);
}

.damping-root {
  position: relative;
  min-width: 0;
  font-family: inherit;
}

.damping-root button,
.damping-menu button,
.damping-modal-root button,
.damping-bg-row button {
  font-family: inherit;
}

.damping-trigger {
  anchor-name: var(--damping-anchor);
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 360px;
  height: 28px;
  padding: 0 4px 0 8px;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  cursor: pointer;
}

.damping-trigger:focus-visible {
  box-shadow: 0 0 0 2px var(--damping-focus-ring, #3a83f7);
}

@media (hover: hover) {
  .damping-trigger:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-trigger:disabled {
  color: var(--dsw-alias-label-dimmed, #9aa0a6);
  cursor: default;
}

.damping-trigger-icon {
  display: var(--dsh-composer-model-icon-display, none);
  flex: 0 0 auto;
  color: var(--dsw-alias-label-caption, #8a8f98);
}

.damping-trigger-label {
  display: var(--dsh-composer-model-text-display, inline-flex);
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
}

.damping-trigger-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-trigger-effort {
  display: var(--dsh-composer-model-text-display, block);
  flex-shrink: 1000;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
}

.damping-composer-team {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  height: 28px;
  padding: 0 4px;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
  user-select: none;
  cursor: default;
}

.damping-composer-team-icon {
  display: block;
  flex: none;
  width: 14px;
  height: 14px;
  color: currentColor;
  transform-origin: center;
}

.damping-composer-team-label {
  display: block;
}

@container (max-width: 560px) {
  .damping-composer-team-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

.damping-chevron {
  display: block;
  flex: 0 0 auto;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
}

.damping-trigger-tail {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 12px;
  width: 12px;
  height: 12px;
}

.damping-trigger-spinner {
  position: absolute;
  inset: -2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  border: 1.5px solid color-mix(in srgb, var(--damping-focus-ring, #3a83f7) 22%, transparent);
  border-top-color: var(--damping-focus-ring, #3a83f7);
  animation: damping-spin 800ms linear infinite;
  pointer-events: none;
}

.damping-badge {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  border-radius: 999px;
  corner-shape: round;
  padding: 1px 8px;
  font-size: 11px;
  line-height: 17px;
  font-weight: 500;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.damping-badge[data-tone='outline'] {
  border: 0.5px solid var(--dsw-alias-border-l4, rgba(127, 127, 127, 0.35));
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
}

.damping-badge[data-tone='solid'] {
  background: var(--dsw-alias-label-primary, #15171b);
  color: var(--dsw-alias-bg-layer-3, #ffffff);
}

.damping-badge[data-tone='neutral'] {
  background: var(--dsw-alias-bg-module-platform, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-secondary, #5f6368);
}

.damping-badge[data-tone='quiet'] {
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
}

.damping-badge[data-tone='success'] {
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2e9e5b) 10%, transparent);
  color: var(--dsw-alias-state-success-primary, #2e9e5b);
}

.damping-badge[data-tone='info'] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 10%, transparent);
  color: var(--dsw-alias-state-business-primary, #3a83f7);
}

.damping-badge[data-tone='warning'] {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #9a6a00) 12%, transparent);
  color: var(--dsw-alias-state-warn-primary, #9a6a00);
}

.damping-badge[data-tone='danger'] {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #c03636) 10%, transparent);
  color: var(--dsw-alias-state-error-primary, #c03636);
}

.damping-menu {
  box-sizing: border-box;
  position: fixed;
  position-anchor: var(--damping-anchor);
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  left: 12px;
  right: anchor(right);
  bottom: calc(anchor(top) + 8px);
  align-self: safe end;
  justify-self: safe end;
  width: min(312px, calc(100vw - 24px));
  height: fit-content;
  max-height: min(440px, calc(100dvh - 96px));
  margin: 0;
  z-index: 1200;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
  border-radius: var(--dsw-radius-lg, 14px);
  corner-shape: round;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.18));
  color: var(--dsw-alias-label-primary, #15171b);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-2, #ffffff)));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--dsw-elevation-prominent, 0 8px 30px rgba(0, 0, 0, 0.16)), var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.08));
  font-size: 13px;
  line-height: 20px;
  text-align: left;
  transform-origin: 100% 100%;
  opacity: 0;
  transform: translateY(6px) scale(0.98);
  pointer-events: none;
}

.damping-menu[data-state='open'] {
  pointer-events: auto;
}

.damping-menu *,
.damping-root * {
  box-sizing: border-box;
}

.damping-pane--effort {
  padding: 6px var(--damping-pane-gutter) 12px;
}

.damping-effort-head {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 48px;
}

.damping-effort-model {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  min-width: 0;
  padding: 4px 10px;
  border: none;
  border-radius: 10px;
  outline: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.damping-effort-model:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.10));
}

.damping-effort-model:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: -2px;
}

.damping-effort-title-row {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
}

.damping-effort-title {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  line-height: 22px;
  font-weight: 600;
}

.damping-effort-title--plain {
  color: var(--dsw-alias-label-primary, #15171b);
}

.damping-effort-chevron {
  flex: 0 0 auto;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
}

.damping-effort-sub {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
  font-size: 12px;
  line-height: 18px;
}

.damping-icon {
  display: block;
}

.damping-icon--small {
  width: 12px;
  height: 12px;
}

.damping-icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 50%;
  corner-shape: round;
  outline: none;
  background: var(--damping-soft-fill);
  color: var(--dsw-alias-label-secondary, #5f6368);
  cursor: pointer;
}

.damping-icon-button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-icon-button:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: -2px;
}

.damping-icon-button:disabled {
  color: var(--dsw-alias-label-dimmed, #9aa0a6);
  cursor: default;
  opacity: 0.7;
}

.damping-head-space {
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
}

.damping-rail {
  position: relative;
  height: ${SLIDER_KNOB_SIZE}px;
  margin-top: 8px;
  border-radius: ${SLIDER_KNOB_SIZE / 2}px;
  corner-shape: round;
  outline: none;
  cursor: pointer;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.damping-rail:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: 4px;
}

.damping-rail[data-dragging] {
  cursor: grabbing;
}

.damping-rail[aria-disabled='true'] {
  cursor: default;
  opacity: 0.45;
}

.damping-rail[aria-disabled='true'] .damping-particles {
  display: none;
}

.damping-track {
  position: absolute;
  top: 50%;
  right: 0;
  left: 0;
  height: ${SLIDER_TRACK_HEIGHT}px;
  border-radius: ${SLIDER_INSET}px;
  corner-shape: round;
  background: var(--damping-track, #e8e7e8);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.05), inset 0 0 0 1px var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  pointer-events: none;
  transform: translateY(-50%);
}

.damping-fill {
  position: absolute;
  top: 50%;
  left: 0;
  width: calc(${SLIDER_INSET}px + (100% - ${SLIDER_INSET * 2}px) * var(--damping-pos, 0));
  height: ${SLIDER_TRACK_HEIGHT}px;
  overflow: hidden;
  border-radius: ${SLIDER_INSET}px;
  corner-shape: round;
  background: linear-gradient(90deg, var(--damping-fill-from, #3a83f7) 0%, var(--damping-fill, #3a83f7) 100%);
  box-shadow: 0 0 14px color-mix(in srgb, var(--damping-fill, #3a83f7) 26%, transparent);
  pointer-events: none;
  transform: translateY(-50%);
}

.damping-peak-fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--damping-peak-from, #3b83f6) 0%, var(--damping-peak-mid, #a779fe) 65%, var(--damping-peak-to, #7448ee) 100%);
  opacity: 0;
  pointer-events: none;
}

.damping-particles {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  overflow: hidden;
  pointer-events: none;
}

.damping-particle {
  position: absolute;
  top: var(--p-top, 10px);
  left: 100%;
  width: var(--p-length, 5px);
  height: var(--p-size, 3px);
  border-radius: 999px;
  corner-shape: round;
  background: var(--damping-particle-bg, #eaf0ff);
  box-shadow: 0 0 0 0.5px var(--damping-particle-ring, transparent), 0 0 4px var(--damping-particle-glow, rgba(234, 240, 255, 0.7));
  opacity: 0;
  display: none;
  pointer-events: none;
  will-change: transform, opacity;
}

.damping-particle[data-visible] {
  display: block;
}

.damping-knob {
  position: absolute;
  top: 50%;
  left: calc(${SLIDER_INSET}px + (100% - ${SLIDER_INSET * 2}px) * var(--damping-pos, 0));
  width: ${SLIDER_KNOB_SIZE}px;
  height: ${SLIDER_KNOB_SIZE}px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--damping-knob-bg, #ffffff);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.32), 0 0 0 0.5px rgba(0, 0, 0, 0.08);
  pointer-events: none;
  translate: -50% -50%;
  transform-origin: center;
  will-change: transform;
}

.damping-tick {
  position: absolute;
  top: 50%;
  left: calc(${SLIDER_INSET}px + (100% - ${SLIDER_INSET * 2}px) * var(--damping-tick-pos, 0));
  width: 4px;
  height: 4px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--damping-tick-idle, #b6b6b8);
  pointer-events: none;
  translate: -50% -50%;
  transition: background-color 180ms ease;
}

.damping-tick[data-passed] {
  background: var(--damping-tick-active, rgba(255, 255, 255, 0.55));
}

.damping-banner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin: 8px var(--damping-pane-gutter) 0;
  padding: 7px 9px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 18px;
}

.damping-banner--error {
  background: var(--dsw-alias-interactive-bg-hover-danger, rgba(220, 60, 60, 0.10));
  color: var(--dsw-alias-state-error-primary, #c03636);
}

.damping-banner--warning {
  margin: 0 var(--damping-pane-gutter) 4px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.10));
  color: var(--dsw-alias-state-warn-primary, #9a6a00);
}

.damping-banner-action {
  flex: 0 0 auto;
  padding: 0;
  border: none;
  border-radius: 2px;
  outline: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.damping-banner-action:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.damping-pane--models {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.damping-pane-head {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 4px;
  height: 46px;
  padding: 10px var(--damping-pane-gutter) 4px;
}

.damping-pane-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary, #15171b);
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-search {
  position: relative;
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  margin: 2px var(--damping-pane-gutter) 6px;
  border-radius: 10px;
  corner-shape: round;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.10));
  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
}

.damping-search:focus-within {
  box-shadow: 0 0 0 2px var(--damping-focus-ring, #3a83f7);
}

.damping-search-icon {
  position: absolute;
  top: 50%;
  left: 9px;
  flex: 0 0 auto;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
  pointer-events: none;
  transform: translateY(-50%);
}

.damping-search-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 32px;
  padding: 0 30px 0 29px;
  border: none;
  border-radius: 10px;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #15171b);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
}

.damping-search-input::placeholder {
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
}

.damping-search-clear {
  position: absolute;
  top: 50%;
  right: 3px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 50%;
  corner-shape: round;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #5f6368);
  cursor: pointer;
  transform: translateY(-50%);
}

.damping-search-clear:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-search-clear:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: -2px;
}

@media (pointer: coarse) {
  .damping-search-input {
    font-size: 16px;
  }
}

.damping-models-scroll {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0 var(--damping-pane-gutter) 10px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.32)) transparent;
}

.damping-models-scroll::-webkit-scrollbar {
  width: 6px;
}

.damping-models-scroll::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.32));
}

.damping-models-scroll[hidden] {
  display: none;
}

.damping-provider-group + .damping-provider-group {
  margin-top: 6px;
  padding-top: 2px;
  border-top: 1px solid var(--damping-divider, var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12)));
}

.damping-provider-name {
  padding: 10px 10px 5px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
  font-size: 12px;
  line-height: 18px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.damping-model-option {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 38px;
  padding: 6px 10px;
  border: none;
  border-radius: 10px;
  corner-shape: round;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #15171b);
  font-size: 13px;
  line-height: 18px;
  text-align: left;
  cursor: pointer;
}

.damping-model-option[aria-checked='true'] {
  background: var(--damping-soft-fill);
}

.damping-model-option[data-active]:not(:disabled),
.damping-model-option:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-model-option:focus-visible {
  box-shadow: 0 0 0 2px var(--damping-focus-ring, #3a83f7);
}

.damping-model-option:disabled {
  color: var(--dsw-alias-label-dimmed, #9aa0a6);
  cursor: default;
}

.damping-model-option-copy {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  gap: 6px;
  min-width: 0;
}

.damping-model-option-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-model-option[aria-checked='true'] .damping-model-option-name {
  font-weight: 500;
}

.damping-model-option-check {
  display: grid;
  place-items: center;
  flex: 0 0 16px;
  width: 16px;
  height: 16px;
  color: var(--dsw-alias-label-secondary, #5f6368);
}

.damping-model-option[aria-checked='true'] .damping-model-option-check {
  color: var(--damping-focus-ring, #3a83f7);
}

.damping-models-status,
.damping-empty {
  padding: 16px var(--damping-pane-gutter);
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
  font-size: 12px;
  line-height: 18px;
  text-align: center;
}

.damping-team-toggle[aria-pressed='true'] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7)) 14%, transparent);
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

@media (hover: hover) {
  .damping-team-toggle[aria-pressed='true']:hover:not(:disabled) {
    background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7)) 20%, transparent);
  }
}

.damping-team-toggle-icon {
  width: 16px;
  height: 16px;
}

.damping-team-toggle-spinner {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  border: 1.5px solid color-mix(in srgb, var(--damping-focus-ring, #3a83f7) 22%, transparent);
  border-top-color: var(--damping-focus-ring, #3a83f7);
  animation: damping-spin 800ms linear infinite;
}

.damping-modal-root {
  box-sizing: border-box;
  position: fixed;
  inset: 0;
  z-index: 1300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
  pointer-events: auto;
  font-family: inherit;
}

.damping-modal-root *,
.damping-modal-root *::before,
.damping-modal-root *::after {
  box-sizing: border-box;
}

.damping-modal-mask {
  position: absolute;
  inset: var(--dsh-frame-chrome-top, 0px) 0 0;
  background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.2));
  backdrop-filter: var(--dsw-mask-blur, blur(2px));
  -webkit-backdrop-filter: var(--dsw-mask-blur, blur(2px));
}

.damping-modal-dialog {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(440px, 100%);
  max-height: 100%;
  padding: 0 0 24px;
  overflow: hidden;
  border: 0;
  border-radius: var(--dsw-radius-panel, 16px);
  background: var(--dsw-alias-bg-layer-2, #ffffff);
  box-shadow: var(--dsw-elevation-prominent, 0 12px 32px rgba(0, 0, 0, 0.16));
  color: var(--dsw-alias-label-primary, #15171b);
  font-family: inherit;
  font-size: 14px;
  line-height: 22px;
  text-align: left;
}

@supports (height: 100dvh) {
  .damping-modal-dialog {
    max-height: calc(100dvh - 48px);
  }
}

.damping-modal-dialog:focus {
  outline: none;
}

.damping-modal-content {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.damping-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 22px 24px 12px;
}

.damping-modal-title {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  margin: 0;
  color: var(--dsw-alias-label-primary, #15171b);
  font-size: 16px;
  line-height: 24px;
  font-weight: 500;
}

.damping-modal-warning-icon {
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 3px;
  color: var(--dsw-alias-state-warn-primary, #c47f00);
}

.damping-modal-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #5f6368);
  cursor: pointer;
}

@media (hover: hover) {
  .damping-modal-close:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-modal-close:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: 2px;
}

.damping-modal-close:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.damping-modal-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin-top: 0;
  padding: 0 24px;
}

.damping-modal-copy {
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 14px;
  line-height: 22px;
}

.damping-modal-copy p {
  margin: 0;
}

.damping-modal-copy p + p {
  margin-top: 12px;
}

.damping-modal-check {
  display: inline-flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 16px;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  cursor: pointer;
}

.damping-check-control {
  position: relative;
  display: inline-flex;
  flex: none;
  width: 14px;
  height: 14px;
  margin-top: 3px;
}

.damping-check-input {
  appearance: none;
  -webkit-appearance: none;
  box-sizing: border-box;
  flex: 0 0 auto;
  width: 14px;
  height: 14px;
  margin: 0;
  border: 0.5px solid var(--dsw-alias-border-l4, rgba(127, 127, 127, 0.35));
  border-radius: var(--dsw-radius-xs, 4px);
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  cursor: inherit;
}

.damping-check-input:checked {
  border-color: var(--dsw-alias-button-primary-fill, var(--dsw-alias-state-business-primary, #3a83f7));
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-state-business-primary, #3a83f7));
}

.damping-check-mark {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
  margin: auto;
  color: var(--dsw-alias-label-primary-foreground, #ffffff);
  visibility: hidden;
  pointer-events: none;
}

.damping-check-mark svg {
  width: 12px;
  height: 12px;
}

.damping-check-input:checked + .damping-check-mark {
  visibility: visible;
}

.damping-check-input:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: 2px;
}

.damping-modal-check:has(.damping-check-input:disabled) {
  cursor: default;
  opacity: 0.5;
}

@media (forced-colors: active) {
  .damping-check-input {
    appearance: auto;
    -webkit-appearance: auto;
  }

  .damping-check-mark {
    display: none;
  }
}

.damping-modal-error {
  margin: 12px 0 0;
  color: var(--dsw-alias-state-error-primary, #c03636);
  font-size: 14px;
  line-height: 22px;
  overflow-wrap: anywhere;
}

.damping-modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 0 24px;
}

.damping-modal-button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: var(--dsw-radius-md, 10px);
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #15171b);
  font-family: inherit;
  font-size: 14px;
  line-height: 22px;
  cursor: pointer;
}

.damping-modal-button:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.damping-modal-button--outline {
  border: 0.5px solid transparent;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.35)));
}

@media (hover: hover) {
  .damping-modal-button--outline:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-modal-button--primary {
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-state-business-primary, #3a83f7));
  color: var(--dsw-alias-label-primary-foreground, #ffffff);
}

@media (hover: hover) {
  .damping-modal-button--primary:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-state-business-primary, #3a83f7));
  }
}

.damping-modal-button:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: 2px;
}

.damping-modal-action {
  min-width: 72px;
}

.damping-modal-confirm {
  min-width: 136px;
}

.damping-bg-row {
  container-type: inline-size;
  box-sizing: border-box;
  padding: 16px 0;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 14px;
  line-height: 22px;
}

.damping-bg-row *,
.damping-bg-row *::before,
.damping-bg-row *::after {
  box-sizing: border-box;
}

.damping-bg-layout {
  display: flex;
  align-items: center;
  gap: 24px;
  min-width: 0;
}

.damping-bg-copy {
  flex: 1 1 auto;
  min-width: 0;
}

.damping-bg-title {
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
}

.damping-bg-desc {
  margin-top: 4px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.damping-bg-status {
  margin-top: 4px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.damping-bg-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}

.damping-bg-link {
  padding: 0;
  border: none;
  border-radius: 2px;
  outline: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.damping-bg-link:focus-visible {
  outline: 2px solid var(--damping-focus-ring);
  outline-offset: 2px;
}

.damping-bg-control {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 12px;
  min-width: 0;
}

.damping-bg-thumb {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 112px;
  height: 63px;
  overflow: hidden;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-tertiary);
}

.damping-bg-thumb[data-empty] {
  border-style: dashed;
}

.damping-bg-thumb-media {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.damping-bg-thumb-icon {
  width: 22px;
  height: 22px;
  color: var(--dsw-alias-label-caption);
}

.damping-bg-thumb-spinner {
  width: 18px;
  height: 18px;
}

.damping-bg-action-col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
}

.damping-bg-tag {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 1px 7px;
  overflow: hidden;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
  line-height: 17px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-bg-buttons {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.damping-bg-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 32px;
  padding: 0 12px;
  border: 0.5px solid transparent;
  border-radius: 999px;
  corner-shape: round;
  outline: none;
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}

.damping-bg-button--primary {
  border-color: var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-layer-1);
}

.damping-bg-button--quiet {
  background: transparent;
  color: var(--dsw-alias-label-secondary);
}

.damping-bg-button--danger {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 34%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent);
  color: var(--dsw-alias-state-error-primary);
}

@media (hover: hover) {
  .damping-bg-button:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }

  .damping-bg-button--danger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent);
  }
}

.damping-bg-button:focus-visible {
  outline: 2px solid var(--damping-focus-ring);
  outline-offset: 2px;
}

.damping-bg-button:disabled {
  color: var(--dsw-alias-label-dimmed);
  cursor: default;
  opacity: 0.65;
}

.damping-bg-button-icon {
  flex: none;
  width: 14px;
  height: 14px;
}

@container (max-width: 430px) {
  .damping-bg-layout {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .damping-bg-control {
    justify-content: space-between;
  }
}

.damping-bg-dialog {
  width: min(492px, 100%);
  gap: 16px;
  padding-bottom: 20px;
}

.damping-bg-title-icon {
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 3px;
  color: var(--dsw-alias-label-secondary);
}

.damping-bg-body {
  gap: 12px;
}

.damping-bg-modal-copy {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}

.damping-bg-drop {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 190px;
  overflow: hidden;
  border: 1px dashed var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-module-platform);
  transition: border-color 120ms ease, background-color 120ms ease;
}

.damping-bg-drop[data-dragging] {
  border-color: var(--damping-focus-ring);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-module-platform));
}

.damping-bg-drop:not([data-empty]) {
  border-style: solid;
}

.damping-bg-drop-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 24px;
  color: var(--dsw-alias-label-secondary);
  text-align: center;
}

.damping-bg-drop-icon {
  width: 24px;
  height: 24px;
  margin-bottom: 4px;
  color: var(--dsw-alias-label-tertiary);
}

.damping-bg-drop-title {
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 500;
  line-height: 22px;
}

.damping-bg-drop-hint {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.damping-bg-preview-media {
  display: block;
  width: 100%;
  height: 190px;
  object-fit: cover;
  object-position: center;
  background: var(--dsw-alias-bg-module-platform);
}

.damping-bg-paused {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  text-align: center;
}

.damping-bg-paused-icon {
  width: 22px;
  height: 22px;
  color: var(--dsw-alias-label-tertiary);
}

.damping-bg-preview-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
}

.damping-bg-preview-name {
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-bg-picker-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.damping-bg-limit,
.damping-bg-reading {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.damping-bg-reading {
  color: var(--dsw-alias-label-secondary);
}

.damping-bg-formats {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.damping-bg-note {
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.damping-bg-modal-error {
  margin: 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}

.damping-bg-apply {
  min-width: 108px;
}

.damping-bg-file-input {
  display: none;
}

.damping-trigger,
.damping-icon-button,
.damping-effort-model,
.damping-model-option,
.damping-search-clear,
.damping-team-toggle,
.damping-modal-close,
.damping-modal-button,
.damping-bg-button {
  transition-property: background-color, color, box-shadow, opacity;
  transition-duration: 120ms;
  transition-timing-function: ease;
}

.damping-spinner {
  flex: 0 0 auto;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.30));
  border-top-color: var(--damping-focus-ring, #3a83f7);
  animation: damping-spin 800ms linear infinite;
}

.damping-spinner--small {
  width: 10px;
  height: 10px;
}

@keyframes damping-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .damping-root *,
  .damping-menu,
  .damping-menu *,
  .damping-modal-root,
  .damping-modal-root *,
  .damping-bg-row * {
    transition: none !important;
    animation: none !important;
  }

  .damping-particles {
    display: none !important;
  }
}
`
