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

.damping-background-slide {
  position: absolute;
  inset: 0;
  opacity: 1;
  pointer-events: none;
}

.damping-background-slide[data-pending] {
  opacity: 0;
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
  color: var(--dsw-alias-label-secondary, #6f7378);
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
  color: var(--dsw-alias-label-secondary, #6f7378);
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
  font-size: 12px;
  line-height: 17px;
  font-weight: 500;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.damping-badge[data-tone='outline'] {
  border: 0.5px solid var(--dsw-alias-border-l4, rgba(127, 127, 127, 0.35));
  color: var(--dsw-alias-label-secondary, #6f7378);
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
  color: var(--dsw-alias-label-secondary, #6f7378);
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
  interpolate-size: allow-keywords;
  transition: height 180ms cubic-bezier(0.22, 1, 0.36, 1);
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
  color: var(--dsw-alias-label-secondary, #6f7378);
}

.damping-effort-sub {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary, #6f7378);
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
  color: var(--dsw-alias-label-secondary, #6f7378);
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
  color: var(--dsw-alias-label-secondary, #6f7378);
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
  color: var(--dsw-alias-label-secondary, #6f7378);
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
  color: var(--dsw-alias-label-secondary, #6f7378);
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

.damping-modal-root[data-state='closed'] {
  pointer-events: none;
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
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.damping-bg-status {
  margin-top: 4px;
  color: var(--dsw-alias-label-secondary);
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
  color: var(--dsw-alias-label-secondary);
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
  font-size: 12px;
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
  color: var(--dsw-alias-label-secondary);
}

.damping-bg-drop-title {
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 500;
  line-height: 22px;
}

.damping-bg-drop-hint {
  color: var(--dsw-alias-label-secondary);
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
  color: var(--dsw-alias-label-secondary);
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
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.damping-bg-reading {
  color: var(--dsw-alias-label-secondary);
}

.damping-bg-formats {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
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

.damping-panel {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: 100%;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
  container-type: inline-size;
}

.damping-panel-view {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.damping-panel-view[hidden] {
  display: none;
}

.damping-panel-header {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  padding: calc(28px + var(--dsh-frame-top-clearance, 0px)) clamp(20px, 4cqi, 48px) 20px;
}

.damping-panel-brand {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.damping-panel-title {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
}

.damping-panel-content {
  flex: 1;
  box-sizing: border-box;
  min-width: 0;
  min-height: 0;
  padding: 0 clamp(20px, 4cqi, 48px) 32px;
  overflow-y: auto;
}

.damping-panel-section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  line-height: 24px;
}

.damping-overview {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding-bottom: 8px;
}

.damping-panel-header.damping-overview-header {
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  padding-bottom: 12px;
}

.damping-overview-brand {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
}

.damping-overview-divider {
  flex: none;
  width: 0.5px;
  height: 30px;
  background: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}

.damping-overview-heading {
  min-width: 0;
}

.damping-overview-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
  color: var(--dsw-alias-label-primary);
}

.damping-overview-subtitle {
  margin: 2px 0 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary);
}

.damping-overview-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-left: auto;
  gap: 8px;
}

.damping-overview-ranges {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-layer-1, transparent);
}

.damping-overview-range {
  white-space: nowrap;
  padding: 5px 10px;
  border: none;
  border-radius: calc(var(--dsw-radius-md, 10px) - 2px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

@media (hover: hover) {
  .damping-overview-range:hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
    color: var(--dsw-alias-label-primary);
  }
}

.damping-overview-range[aria-pressed='true'] {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}

.damping-overview-refresh {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 11px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-md, 10px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 120ms ease, opacity 120ms ease;
}

@media (hover: hover) {
  .damping-overview-refresh:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-overview-refresh:disabled {
  opacity: 0.55;
  cursor: default;
}

.damping-overview-refresh-icon {
  width: 14px;
  height: 14px;
}

.damping-overview-range:focus-visible,
.damping-overview-refresh:focus-visible,
.damping-overview-retry:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
  outline-offset: -2px;
}

.damping-overview-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 14px;
  min-height: 18px;
  margin-top: -2px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary, #6f7378);
}

.damping-overview-note {
  color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-label-secondary, #6f7378));
}

.damping-overview-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 160px;
  padding: 24px;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-alias-bg-layer-1, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
  text-align: center;
}

.damping-overview-error {
  flex-direction: column;
  gap: 12px;
}

.damping-overview-stale-note {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.damping-overview-retry {
  height: 32px;
  padding: 0 14px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-md, 10px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 120ms ease;
}

@media (hover: hover) {
  .damping-overview-retry:hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-overview-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.damping-overview-kpi {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 14px 16px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-alias-bg-layer-1, transparent);
}

.damping-overview-kpi-label {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}

.damping-overview-kpi-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 24px;
  font-weight: 600;
  line-height: 32px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}

.damping-overview-kpi-detail {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary, #6f7378);
}

.damping-overview-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 16px 18px;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-alias-bg-layer-1, transparent);
}

.damping-overview-card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.damping-overview-card-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}

.damping-overview-card-aside {
  flex: none;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.damping-overview-card-empty {
  margin: 0;
  padding: 18px 0 8px;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary);
}

.damping-overview-chart {
  gap: 12px;
}

.damping-overview-plot {
  position: relative;
}

.damping-overview-bars {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 132px;
  padding-top: 4px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}

.damping-overview-bar-slot {
  flex: 1 1 0;
  display: flex;
  align-items: flex-end;
  height: 100%;
  min-width: 2px;
  padding: 0;
  border: 0;
  border-radius: 3px 3px 0 0;
  background: transparent;
  cursor: default;
  outline: none;
  transition: background-color 120ms ease;
}

.damping-overview-bar {
  display: block;
  width: 100%;
  height: 0%;
  border-radius: 3px 3px 0 0;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

@media (hover: hover) {
  .damping-overview-bar-slot:hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-overview-bar-slot:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
  outline-offset: -2px;
}

.damping-overview-tooltip {
  position: absolute;
  top: 2px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 128px;
  max-width: 220px;
  box-sizing: border-box;
  padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1, #ffffff));
  box-shadow: var(--dsw-elevation-prominent, 0 4px 16px rgba(0, 0, 0, 0.12));
  color: var(--dsw-alias-label-primary);
  translate: -50% 0;
  pointer-events: none;
  visibility: hidden;
  opacity: 0;
}

.damping-overview-tooltip-time {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
}

.damping-overview-tooltip-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  font-size: 12px;
  line-height: 18px;
}

.damping-overview-tooltip-row span {
  color: var(--dsw-alias-label-secondary);
}

.damping-overview-tooltip-row strong {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.damping-overview-axis {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-variant-numeric: tabular-nums;
}

.damping-overview-data {
  padding-top: 8px;
  border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}

.damping-overview-data-summary {
  width: fit-content;
  border-radius: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}

.damping-overview-data-summary:hover {
  color: var(--dsw-alias-label-primary);
}

.damping-overview-data-summary:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
  outline-offset: 2px;
}

.damping-overview-table-wrap {
  margin-top: 8px;
  overflow-x: auto;
}

.damping-overview-table {
  width: 100%;
  border-collapse: collapse;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}

.damping-overview-table th,
.damping-overview-table td {
  padding: 5px 8px;
  border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  font-weight: 400;
  text-align: right;
  white-space: nowrap;
}

.damping-overview-table thead th {
  border-top: none;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
}

.damping-overview-table th:first-child,
.damping-overview-table td:first-child {
  text-align: left;
}

.damping-overview-sections {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.damping-overview-rows {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-overview-row {
  display: grid;
  grid-template-columns: minmax(150px, 1.1fr) minmax(120px, 1.8fr) minmax(190px, auto);
  align-items: center;
  gap: 10px 18px;
  min-width: 0;
  padding: 12px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}

.damping-overview-row.damping-overview-session-row {
  grid-template-columns: minmax(0, 1fr) auto minmax(190px, auto);
}

.damping-overview-row:first-child {
  padding-top: 4px;
  border-top: none;
}

.damping-overview-row-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.damping-overview-row-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}

.damping-overview-row-sub {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary, #6f7378);
}

.damping-overview-row-meter {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.damping-overview-meter-track {
  flex: 1;
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-overview-meter-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

.damping-overview-share {
  flex: none;
  width: 44px;
  text-align: right;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}

.damping-overview-row-values {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  min-width: 0;
  text-align: right;
}

.damping-overview-row-tokens {
  white-space: nowrap;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
  font-variant-numeric: tabular-nums;
}

.damping-overview-session-models {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.damping-overview-chip {
  display: inline-flex;
  align-items: center;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 1px 7px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 999px;
  corner-shape: round;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
}

.damping-overview-chip--quiet {
  color: var(--dsw-alias-label-secondary, #6f7378);
}

.damping-overview-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 28px 20px;
  border: 0.5px dashed var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-lg, 14px);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}

.damping-overview-empty strong {
  font-size: 15px;
  line-height: 22px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}

.damping-overview-empty p {
  margin: 0;
}

.damping-overview-chart-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px 12px;
}

.damping-echart {
  width: 100%;
  min-width: 0;
}

.damping-echart svg {
  display: block;
  overflow: visible;
}

.damping-overview-chart-canvas {
  margin-top: 2px;
}

.damping-sessions-dist-chart {
  margin: 1px 0;
}

.damping-sessions-tools-chart {
  margin-top: 1px;
}

.damping-sessions-tool-stack-chart {
  margin: 2px 0;
  overflow: hidden;
  border-radius: 4px;
}

.damping-sessions-shape-echart {
  margin-top: 2px;
}

.damping-requests-heatmap-chart {
  margin-top: 2px;
}

.damping-context-map-chart {
  overflow: hidden;
  border-radius: 10px;
}

.damping-context-timeline-chart {
  margin-top: 2px;
}

.damping-requests-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
  gap: 10px;
}

.damping-requests-kpi {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 12px 13px;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-alias-bg-layer-1, transparent);
}

.damping-requests-kpi-label {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}

.damping-requests-kpi-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 23px;
  font-weight: 600;
  line-height: 30px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}

.damping-requests-kpi-value--speed {
  font-size: 19px;
}

.damping-requests-kpi-detail {
  min-height: 34px;
  font-size: 12px;
  line-height: 17px;
  color: var(--dsw-alias-label-secondary, #6f7378);
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.damping-requests-kpi-meter {
  height: 3px;
  margin-top: 2px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-requests-kpi-meter span {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

.damping-requests-card-heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.damping-requests-card-sub {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary, #6f7378);
}

.damping-requests-chart-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08));
}

.damping-requests-chart-tab {
  padding: 3px 9px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

@media (hover: hover) {
  .damping-requests-chart-tab:hover {
    color: var(--dsw-alias-label-primary);
  }
}

.damping-requests-chart-tab[aria-pressed='true'] {
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}

.damping-requests-chart-tab:focus-visible,
.damping-requests-search-input:focus-visible,
.damping-requests-select:focus-visible,
.damping-requests-more:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
  outline-offset: 2px;
}

.damping-requests-table-wrap {
  min-width: 0;
  margin: 0 -4px;
  overflow-x: auto;
}

.damping-requests-table {
  width: 100%;
  border-collapse: collapse;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}

.damping-requests-models-table {
  min-width: 560px;
}

.damping-requests-log-table {
  min-width: 840px;
  table-layout: fixed;
}

.damping-requests-col-time {
  width: 102px;
}

.damping-requests-col-session {
  width: 21%;
}

.damping-requests-col-model {
  width: 26%;
}

.damping-requests-col-input {
  width: 96px;
}

.damping-requests-col-output {
  width: 50px;
}

.damping-requests-col-cache {
  width: 62px;
}

.damping-requests-col-duration {
  width: 56px;
}

.damping-requests-col-speed {
  width: 96px;
}

.damping-requests-table.damping-requests-log-table th,
.damping-requests-table.damping-requests-log-table td {
  padding-right: 8px;
  padding-left: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-requests-table.damping-requests-log-table th:nth-child(2),
.damping-requests-table.damping-requests-log-table td:nth-child(2),
.damping-requests-table.damping-requests-log-table th:nth-child(3),
.damping-requests-table.damping-requests-log-table td:nth-child(3) {
  text-align: left;
}

.damping-requests-table th,
.damping-requests-table td {
  padding: 9px 10px;
  font-weight: 400;
  text-align: right;
  vertical-align: middle;
}

.damping-requests-table thead th {
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
}

.damping-requests-table tbody tr {
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}

.damping-requests-table tbody tr:last-child {
  border-bottom: none;
}

@media (hover: hover) {
  .damping-requests-table tbody tr:hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08));
  }
}

.damping-requests-table th:first-child,
.damping-requests-table td:first-child,
.damping-requests-table tbody th {
  padding-left: 8px;
  text-align: left;
}

.damping-requests-table tbody th {
  max-width: 280px;
}

.damping-requests-model-name,
.damping-requests-primary {
  display: block;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}

.damping-requests-cell-sub {
  display: block;
  max-width: 260px;
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
  font-weight: 400;
}

.damping-requests-emphasis {
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}

.damping-requests-time {
  white-space: nowrap;
}

.damping-requests-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.damping-requests-search-input {
  flex: 1 1 220px;
  min-width: 0;
  height: 32px;
  box-sizing: border-box;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1, transparent);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
}

.damping-requests-search-input::placeholder {
  color: var(--dsw-alias-label-secondary, #6f7378);
}

.damping-requests-select {
  height: 32px;
  max-width: 280px;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1, transparent);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
}

.damping-requests-note {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 18px;
}

.damping-requests-load-more {
  display: flex;
  justify-content: center;
  padding-top: 2px;
}

.damping-requests-more {
  padding: 6px 14px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 120ms ease;
}

@media (hover: hover) {
  .damping-requests-more:hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-requests-heatmap-card .damping-overview-card-head {
  flex-wrap: wrap;
  align-items: flex-start;
}

.damping-requests-heatmap-scroll {
  min-width: 0;
  overflow-x: auto;
  padding-bottom: 2px;
}

.damping-requests-heatmap-grid {
  display: grid;
  width: 100%;
  min-width: 765px;
  align-items: center;
  gap: 3px;
}

.damping-requests-heatmap-month {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 14px;
  white-space: nowrap;
}

.damping-requests-heatmap-weekday {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 11px;
  white-space: nowrap;
}

.damping-requests-heatmap-cell {
  display: inline-block;
  width: 100%;
  height: 11px;
  border-radius: 2.5px;
  box-sizing: border-box;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-requests-heatmap-cell[data-level='1'] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 25%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-requests-heatmap-cell[data-level='2'] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 45%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-requests-heatmap-cell[data-level='3'] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 70%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-requests-heatmap-cell[data-level='4'] {
  background: var(--dsw-alias-state-business-primary, #3a83f7);
}

.damping-requests-heatmap-legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 14px;
}

.damping-requests-heatmap-legend .damping-requests-heatmap-cell {
  flex: none;
  width: 11px;
}

.damping-sessions-distributions,
.damping-sessions-activity-grid,
.damping-sessions-lower-grid {
  display: grid;
  gap: 14px;
  align-items: stretch;
}

.damping-sessions-distributions {
  display: block;
}

.damping-sessions-activity-grid {
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
}

.damping-sessions-activity-grid[data-tab] {
  grid-template-columns: minmax(0, 1fr);
}

.damping-sessions-activity-switch {
  display: flex;
  justify-content: flex-end;
}

.damping-sessions-distributions-card .damping-sessions-dist-card[hidden],
.damping-sessions-activity-grid > .damping-overview-card[hidden] {
  display: none;
}

.damping-sessions-lower-grid {
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
}

.damping-sessions-dist-card {
  gap: 12px;
}

.damping-sessions-dist-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-sessions-dist-row {
  display: grid;
  grid-template-columns: minmax(90px, 1.15fr) minmax(60px, 1.05fr) auto;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.damping-sessions-dist-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 18px;
}

.damping-sessions-dist-meter {
  height: 5px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-sessions-dist-meter span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

.damping-sessions-dist-value {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.damping-sessions-more {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-tools {
  gap: 10px;
}

.damping-sessions-tool-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-sessions-tool-row {
  display: grid;
  grid-template-columns: 7px minmax(70px, 1.1fr) minmax(50px, 1.5fr) 44px 40px;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: 12px;
  line-height: 18px;
}

.damping-sessions-tool-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}

.damping-sessions-tool-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
}

.damping-sessions-tool-meter {
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-sessions-tool-meter span {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.damping-sessions-tool-count,
.damping-sessions-tool-percent {
  text-align: right;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.damping-sessions-tool-percent {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
}

.damping-sessions-tool-stack {
  display: flex;
  height: 6px;
  margin-top: 2px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-sessions-tool-stack span {
  display: block;
  height: 100%;
  min-width: 1px;
}

.damping-sessions-tool-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-tool-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-sessions-hourly {
  gap: 10px;
}

.damping-sessions-hourly-scroll {
  min-width: 0;
  overflow-x: auto;
}

.damping-sessions-hourly-grid {
  display: grid;
  width: 100%;
  min-width: 300px;
  align-items: center;
  gap: 3px;
}

.damping-sessions-hourly-hour {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 12px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.damping-sessions-hourly-weekday {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 12px;
  white-space: nowrap;
}

.damping-sessions-hourly-cell {
  height: 11px;
  min-width: 0;
}

.damping-sessions-hourly-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 10px;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-hourly-legend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.damping-sessions-hourly-legend .damping-requests-heatmap-cell {
  flex: none;
  width: 11px;
}

.damping-sessions-hourly-table {
  min-width: 560px;
}

.damping-sessions-shape {
  gap: 10px;
}

.damping-sessions-shape-chart {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
  height: 172px;
  align-items: end;
  padding-top: 2px;
}

.damping-sessions-shape-bin {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  height: 100%;
  min-width: 0;
}

.damping-sessions-shape-count {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

.damping-sessions-shape-track {
  display: flex;
  flex: 1;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
  min-height: 0;
}

.damping-sessions-shape-fill {
  display: block;
  width: 100%;
  max-width: 44px;
  height: 0%;
  border-radius: 4px 4px 0 0;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

.damping-sessions-shape-label {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.damping-sessions-shape-caption {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-top-list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-sessions-top-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: 12px;
  row-gap: 2px;
  align-items: baseline;
  padding: 10px 0;
}

.damping-sessions-top-row:first-child {
  padding-top: 2px;
}

.damping-sessions-top-row + .damping-sessions-top-row {
  border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}

.damping-sessions-top-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
}

.damping-sessions-top-value {
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.damping-sessions-top-sub {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-top-meta {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
  text-align: right;
}

.damping-sessions-recent-filter {
  display: flex;
}

.damping-sessions-recent-list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-sessions-recent-row {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  padding: 11px 2px;
}

.damping-sessions-recent-row + .damping-sessions-recent-row {
  border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}

@media (hover: hover) {
  .damping-sessions-recent-row:hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08));
  }
}

.damping-sessions-recent-main {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.damping-sessions-recent-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
}

.damping-sessions-recent-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-recent-values {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  min-width: 0;
}

.damping-sessions-recent-tokens {
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.damping-context-session-select {
  max-width: 340px;
}

.damping-context-window {
  gap: 14px;
}

.damping-context-window-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 16px;
}

.damping-context-heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.damping-context-session-title {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  font-weight: 500;
  line-height: 22px;
}

.damping-context-session-sub {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 18px;
}

.damping-context-window-meta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.damping-context-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary, #2da44e);
}

.damping-context-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 24px;
}

.damping-context-metric {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.damping-context-metric-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.damping-context-used {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
}

.damping-context-used strong {
  color: var(--dsw-alias-label-primary);
  font-size: 28px;
  font-weight: 600;
  line-height: 36px;
  font-variant-numeric: tabular-nums;
}

.damping-context-used span {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}

.damping-context-cache-value {
  color: var(--dsw-alias-label-primary);
  font-size: 24px;
  font-weight: 600;
  line-height: 32px;
  font-variant-numeric: tabular-nums;
}

.damping-context-metric-detail {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 18px;
}

.damping-context-usage-track {
  height: 5px;
  margin-top: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-context-usage-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

.damping-context-cache-track span {
  background: var(--dsw-alias-state-success-primary, #2da44e);
}

.damping-context-section-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.damping-context-section-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}

.damping-context-estimate-badge {
  padding: 1px 6px;
  border-radius: 6px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1));
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-context-map {
  display: flex;
  gap: 6px;
  height: 180px;
  min-width: 0;
}

.damping-context-tile {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  justify-content: space-between;
  gap: 2px;
  min-width: 0;
  padding: 10px;
  box-sizing: border-box;
  overflow: hidden;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 10px;
  color: var(--dsw-alias-label-primary);
}

.damping-context-tile-label,
.damping-context-tile-value,
.damping-context-tile-share {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-context-tile-label {
  font-size: 12px;
  line-height: 16px;
}

.damping-context-tile-value {
  font-size: 15px;
  font-weight: 600;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
}

.damping-context-tile-share {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 14px;
  font-variant-numeric: tabular-nums;
}

.damping-context-tile--system,
.damping-context-category-dot--system {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 38%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-context-tile--tools,
.damping-context-category-dot--tools {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 64%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-context-tile--toolResults,
.damping-context-category-dot--toolResults {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #e6a23c) 52%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-context-tile--conversation,
.damping-context-category-dot--conversation {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 82%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-context-tile--remaining {
  border-style: dashed;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08));
  color: var(--dsw-alias-label-secondary);
}

.damping-context-category-dot--remaining {
  border: 1px dashed var(--dsw-alias-border-l3, var(--dsw-alias-label-secondary, #6f7378));
  background: transparent;
}

.damping-context-category-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-context-category-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}

.damping-context-category-item strong {
  color: var(--dsw-alias-label-secondary);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.damping-context-category-dot {
  display: inline-block;
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.damping-context-estimate-note {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-context-items {
  gap: 10px;
}

.damping-context-filter-tabs {
  flex-wrap: wrap;
  align-self: flex-start;
}

.damping-context-item-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-context-item-row {
  display: grid;
  grid-template-columns: 8px minmax(100px, 1.2fr) minmax(48px, auto) minmax(60px, 1fr) 56px;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.damping-context-item-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}

.damping-context-item-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.damping-context-item-badge-sub {
  color: var(--dsw-alias-label-secondary, #6f7378);
}

.damping-context-item-meter {
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-context-item-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

.damping-context-item-fill--toolResults {
  background: var(--dsw-alias-state-warn-primary, #e6a23c);
}

.damping-context-item-fill--conversation {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 82%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-context-item-tokens {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}

.damping-context-timeline-card {
  gap: 10px;
}

.damping-context-timeline-note {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-context-timeline-scroll {
  min-width: 0;
  overflow-x: auto;
  padding-bottom: 2px;
}

.damping-context-timeline {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  width: 100%;
  height: 84px;
  min-width: 260px;
  padding: 4px 2px 0;
  box-sizing: border-box;
}

.damping-context-timeline-bar {
  display: block;
  flex: 1 1 0;
  min-width: 2px;
  max-width: 10px;
  border-radius: 2px 2px 0 0;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
  opacity: 0.82;
}

.damping-context-timeline-summary {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}

.damping-context-timeline-table {
  min-width: 520px;
}

@container (max-width: 920px) {
  .damping-requests-kpis {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@container (max-width: 900px) {
  .damping-overview-kpis[data-count='5'] {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@container (max-width: 760px) {
  .damping-overview-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .damping-overview-kpis[data-count='5'] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .damping-requests-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .damping-sessions-distributions,
  .damping-sessions-activity-grid,
  .damping-sessions-lower-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .damping-context-metrics {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .damping-context-map {
    height: 160px;
  }

  .damping-overview-row {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .damping-overview-row.damping-overview-session-row {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .damping-overview-row-meter,
  .damping-overview-session-models {
    grid-column: 1 / -1;
  }

  .damping-overview-row-values {
    grid-column: 2;
    grid-row: 1;
  }

  .damping-overview-brand,
  .damping-overview-divider,
  .damping-overview-subtitle {
    display: none;
  }

  .damping-panel-header.damping-overview-header {
    padding-top: calc(18px + var(--dsh-frame-top-clearance, 0px));
    padding-bottom: 10px;
  }

  .damping-overview-heading {
    flex: 1 1 auto;
  }

  .damping-overview-toolbar {
    margin-left: 0;
  }

  .damping-overview-refresh {
    width: 32px;
    padding: 0;
    justify-content: center;
  }

  .damping-overview-refresh span {
    display: none;
  }
}

@container (max-width: 560px) {
  .damping-panel-header {
    padding-left: 20px;
    padding-right: 20px;
    padding-bottom: 14px;
  }

  .damping-panel-content {
    padding-left: 20px;
    padding-right: 20px;
  }

  .damping-sessions-recent-row {
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .damping-sessions-recent-values {
    align-items: flex-start;
  }

  .damping-context-window-meta {
    white-space: normal;
  }

  .damping-context-tile {
    padding: 8px;
  }
}

.damping-nav-root {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.damping-nav-anchor {
  position: absolute;
  inset: 0;
  pointer-events: none;
  anchor-name: var(--damping-panel-anchor);
}

.damping-nav-menu {
  --damping-menu-window-top: max(12px, var(--dsh-frame-overlay-top, 12px));
  --damping-menu-above-inset: max(12px, calc(anchor(top) + 4px));
  position: fixed;
  anchor-name: var(--damping-panel-surface);
  position-anchor: var(--damping-panel-anchor);
  transform-origin: 0 0;
  isolation: isolate;
  top: max(var(--damping-menu-window-top), calc(anchor(bottom) + 4px));
  bottom: 12px;
  left: max(12px, anchor(left));
  right: 12px;
  justify-self: start;
  align-self: start;
  width: 288px;
  max-width: calc(100vw - 24px);
  height: fit-content;
  max-height: calc(100dvh - 24px);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 4px;
  overflow-y: auto;
  border: 0;
  border-radius: var(--dsw-radius-lg, 14px);
  corner-shape: round;
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent, 0 8px 30px rgba(0, 0, 0, 0.16));
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  z-index: 1100;
  position-try-fallbacks: --damping-nav-menu-above, --damping-nav-menu-window;
}

.damping-nav-menu-material {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-overlay, #ffffff));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  pointer-events: none;
}

.damping-nav-menu-backing {
  display: none;
}

html[data-platform='darwin'] .damping-nav-menu-backing {
  display: block;
  position: fixed;
  position-anchor: var(--damping-panel-surface);
  top: anchor(top);
  left: anchor(left);
  width: anchor-size(width, 0px);
  height: anchor-size(height, 0px);
  z-index: -1;
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-alias-bg-base);
  pointer-events: none;
}

@position-try --damping-nav-menu-above {
  top: var(--damping-menu-window-top);
  bottom: var(--damping-menu-above-inset);
  align-self: end;
}

@position-try --damping-nav-menu-window {
  top: var(--damping-menu-window-top);
  bottom: 12px;
  align-self: safe start;
}

.damping-nav-menu-item {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 34px;
  margin: 0;
  padding: 6px 8px;
  box-sizing: border-box;
  border: none;
  border-radius: var(--dsw-radius-md, 10px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}

.damping-nav-menu-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  color: var(--dsw-alias-menu-icon, currentColor);
}

.damping-nav-menu-icon svg {
  width: 14px;
  height: 14px;
}

.damping-nav-menu-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (hover: hover) {
  .damping-nav-menu-item:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.damping-nav-menu-item:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover);
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
  outline-offset: -2px;
}

.damping-nav-menu-item[aria-current='page'] {
  background: var(--dsw-alias-interactive-bg-hover);
  font-weight: 500;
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

  .damping-panel,
  .damping-panel * {
    transition: none !important;
    animation: none !important;
  }

  .damping-particles {
    display: none !important;
  }
}

.damping-overview-kpi-label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.damping-overview-kpi-delta {
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  border-radius: 5px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08));
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.damping-overview-kpi-delta[data-direction='up'] {
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
}

.damping-overview-kpi-delta[data-direction='down'] {
  color: var(--dsw-alias-state-success-primary, #2da44e);
}

.damping-overview-analysis-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 14px;
}

.damping-overview-mix-chart {
  position: relative;
  min-width: 0;
}

.damping-overview-mix-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  pointer-events: none;
}

.damping-overview-mix-center strong {
  color: var(--dsw-alias-label-primary);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
  font-variant-numeric: tabular-nums;
}

.damping-overview-mix-center span {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-overview-mix-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-overview-mix-legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.damping-overview-mix-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dsw-alias-state-business-primary, #3a7af5);
}

.damping-overview-mix-dot--cacheRead {
  background: var(--dsw-alias-state-success-primary, #2ea65b);
}

.damping-overview-mix-dot--cacheWrite {
  background: var(--dsw-alias-state-warn-primary, #c8841a);
}

.damping-overview-mix-dot--output {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a7af5) 42%, transparent);
}

.damping-overview-mix-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.damping-overview-mix-value {
  margin-left: auto;
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.damping-overview-insight-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-overview-insight-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-width: 0;
  padding-bottom: 9px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}

.damping-overview-insight-row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.damping-overview-insight-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.damping-overview-insight-label {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-overview-insight-detail {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
}

.damping-overview-insight-value {
  max-width: 55%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.damping-overview-pricing-note {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-requests-col-cost {
  width: 78px;
}

.damping-requests-log-table {
  min-width: 930px;
}

.damping-requests-models-table {
  min-width: 640px;
}

.damping-requests-cost {
  color: var(--dsw-alias-label-primary);
  white-space: nowrap;
}

.damping-sessions-top-row {
  display: block;
  padding: 0;
}

.damping-sessions-recent-row {
  display: block;
  padding: 0;
}

.damping-sessions-row-trigger {
  display: block;
  width: 100%;
  margin: 0;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  box-sizing: border-box;
  transition: background-color 0.15s ease;
}

.damping-sessions-row-trigger:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, #3a7af5);
  outline-offset: 2px;
}

@media (hover: hover) {
  .damping-sessions-row-trigger:hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08));
  }
}

.damping-sessions-top-trigger {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: 12px;
  row-gap: 2px;
  align-items: baseline;
  padding: 10px 4px;
}

.damping-sessions-top-row:first-child .damping-sessions-top-trigger {
  padding-top: 2px;
}

.damping-sessions-recent-trigger {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 11px 4px;
}

.damping-sessions-profile {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 2px 0 8px;
  padding: 12px 14px;
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 12px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.06));
}

.damping-sessions-profile-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 12px;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-profile-head strong {
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
}

.damping-sessions-profile-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
  gap: 8px 12px;
}

.damping-sessions-profile-stats div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.damping-sessions-profile-stats span {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-profile-stats strong {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}

.damping-sessions-profile-breakdown {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

.damping-sessions-profile-models {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.damping-sessions-profile-label {
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-profile-models ul {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.damping-sessions-profile-model {
  display: grid;
  grid-template-columns: minmax(70px, auto) minmax(0, 1fr);
  gap: 2px 10px;
  align-items: center;
  min-width: 0;
  font-size: 12px;
  line-height: 16px;
}

.damping-sessions-profile-model-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}

.damping-sessions-profile-model-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.damping-sessions-profile-meter {
  grid-column: 1 / -1;
  display: block;
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.damping-sessions-profile-meter span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--dsw-alias-state-business-primary, #3a7af5);
}

.damping-sessions-profile-note {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
}

@container (max-width: 760px) {
  .damping-overview-analysis-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .damping-sessions-recent-trigger {
    flex-wrap: wrap;
    align-items: flex-start;
  }

  .damping-sessions-top-trigger {
    font-size: 12px;
  }
}

.damping-context-composition-scope {
  margin-left: auto;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
}

.damping-context-live {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--dsw-alias-state-success-primary, #2da44e);
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
}

.damping-context-category-dot--tools {
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #2ea65b) 55%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-context-category-dot--conversation {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 62%, var(--dsw-alias-bg-layer-1, #ffffff));
}

.damping-overview-data-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  width: fit-content;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}

.damping-overview-data-trigger::before {
  content: '▸';
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 1;
}

.damping-overview-data-trigger:hover {
  color: var(--dsw-alias-label-primary);
}

.damping-overview-data-trigger:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, #3a7af5);
  outline-offset: 2px;
}

.damping-data-dialog {
  width: min(980px, 100%);
  gap: 12px;
  padding-bottom: 20px;
  max-height: min(820px, 100%);
}

.damping-data-dialog-heading {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.damping-data-dialog-subtitle {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-secondary, #6f7378);
  font-size: 12px;
  line-height: 18px;
}

.damping-data-dialog-body {
  gap: 10px;
  min-height: 0;
  padding-bottom: 4px;
}

.damping-data-dialog .damping-overview-table-wrap {
  margin-top: 0;
}

.damping-data-dialog .damping-overview-table th,
.damping-data-dialog .damping-overview-table td {
  padding: 7px 10px;
}

.damping-data-dialog .damping-sessions-profile {
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.damping-data-dialog .damping-overview-table tbody tr:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.06));
}

.damping-context-used {
  min-height: 32px;
  align-items: baseline;
}

.damping-context-used strong {
  font-size: 26px;
  line-height: 32px;
}

.damping-context-cache-value {
  min-height: 32px;
  font-size: 26px;
  line-height: 32px;
}

.damping-context-usage-track {
  margin-top: 0;
}

.damping-sessions-dist-card,
.damping-sessions-activity-grid > .damping-overview-card,
.damping-sessions-lower-grid > .damping-overview-card {
  height: 100%;
}

.damping-data-dialog .damping-sessions-hourly-table {
  width: 100%;
  min-width: 620px;
  table-layout: fixed;
}

.damping-data-dialog .damping-sessions-hourly-table th,
.damping-data-dialog .damping-sessions-hourly-table td {
  padding: 6px 3px;
  font-size: 12px;
}

.damping-data-dialog .damping-sessions-hourly-table th:first-child {
  width: 68px;
}

@container (max-width: 1020px) {
  .damping-requests-log-wrap {
    overflow-x: visible;
  }

  .damping-requests-table.damping-requests-log-table {
    display: block;
    min-width: 0;
    table-layout: auto;
  }

  .damping-requests-log-table colgroup {
    display: none;
  }

  .damping-requests-log-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .damping-requests-log-table tbody {
    display: flex;
    flex-direction: column;
  }

  .damping-requests-table.damping-requests-log-table tbody tr {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    grid-template-areas:
      'time session session session cost'
      'model model model model model'
      'input output cache duration speed';
    gap: 7px 12px;
    align-items: start;
    padding: 11px 2px;
  }

  .damping-requests-table.damping-requests-log-table th,
  .damping-requests-table.damping-requests-log-table td {
    display: block;
    min-width: 0;
    padding: 0;
    overflow: visible;
    text-overflow: clip;
    white-space: normal;
    text-align: left;
  }

  .damping-requests-table.damping-requests-log-table td:first-child {
    padding-left: 0;
  }

  .damping-requests-log-table .damping-requests-primary,
  .damping-requests-log-table .damping-requests-cell-sub {
    max-width: 100%;
  }

  .damping-requests-log-table td.damping-requests-time {
    grid-area: time;
    color: var(--dsw-alias-label-secondary);
    white-space: nowrap;
  }

  .damping-requests-log-table td.damping-requests-session {
    grid-area: session;
  }

  .damping-requests-log-table td.damping-requests-model {
    grid-area: model;
  }

  .damping-requests-log-table td.damping-requests-input {
    grid-area: input;
  }

  .damping-requests-log-table td.damping-requests-output {
    grid-area: output;
  }

  .damping-requests-log-table td.damping-requests-cache {
    grid-area: cache;
  }

  .damping-requests-log-table td.damping-requests-duration {
    grid-area: duration;
  }

  .damping-requests-log-table td.damping-requests-speed {
    grid-area: speed;
  }

  .damping-requests-log-table td.damping-requests-cost {
    grid-area: cost;
    align-self: start;
    color: var(--dsw-alias-label-primary);
    font-weight: 600;
    text-align: right;
  }

  .damping-requests-log-table td[data-label] {
    color: var(--dsw-alias-label-primary);
    font-size: 13px;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
  }

  .damping-requests-log-table td[data-label]::before {
    content: attr(data-label);
    display: block;
    margin-bottom: 1px;
    color: var(--dsw-alias-label-secondary);
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    text-align: left;
  }
}
`
