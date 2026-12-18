import { SLIDER_INSET, SLIDER_KNOB_SIZE, SLIDER_TRACK_HEIGHT } from '../core/model-control'
import { BACKGROUND_SCRIM_PERCENT } from '../core/background-control'

const BASE_STYLES = `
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

.damping-background-layer,
.damping-background-layer * {
  pointer-events: none !important;
}
html[data-platform='darwin'] .damping-background-layer,
html[data-platform='darwin'] .damping-background-layer * {
  -webkit-app-region: initial !important;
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

.damping-nav-menu[data-state='open'] > *,
.damping-nav-menu-backing[data-state='open'] {
  animation: damping-nav-menu-in 140ms ease-out;
}

.damping-nav-menu[data-state='closed'] > *,
.damping-nav-menu-backing[data-state='closed'] {
  animation: damping-nav-menu-out 140ms ease-in both;
}

@keyframes damping-nav-menu-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes damping-nav-menu-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .damping-nav-menu[data-state] > *,
  .damping-nav-menu-backing[data-state] {
    animation-duration: 0ms;
  }
  .damping-nav-menu-item {
    transition: none;
  }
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
  gap: 8px;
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
  transition: background-color 120ms ease;
}

.damping-nav-menu-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  color: var(--dsw-alias-menu-icon, currentColor);
}

.damping-nav-menu-icon svg {
  width: 16px;
  height: 16px;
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

const CONTEXT_STYLES = `
.animate-damping-context-donut-in { animation: damping-context-donut-in 0.45s cubic-bezier(0.4, 0, 0.2, 1) calc(var(--damping-context-i, 0) * 50ms) backwards; }
.animate-damping-context-stacked-in { animation: damping-context-stacked-in 0.4s cubic-bezier(0.4, 0, 0.2, 1) calc(var(--damping-context-i, 0) * 40ms) backwards; }
.animate-damping-context-bar-in { animation: damping-context-bar-in 0.35s cubic-bezier(0.4, 0, 0.2, 1) calc(var(--damping-context-i, 0) * 15ms) backwards; }
.animate-damping-context-agent-flow { animation: damping-context-agent-flow 0.9s linear infinite; }
.animate-damping-context-agent-in { animation: damping-context-agent-in 0.35s cubic-bezier(0.4, 0, 0.2, 1) calc(var(--damping-context-i, 0) * 35ms) backwards; }
@keyframes damping-context-donut-in { from { stroke-dasharray: 0 100; } }
@keyframes damping-context-stacked-in { from { transform: scaleX(0); } }
@keyframes damping-context-bar-in { from { transform: scaleY(0); } }
@keyframes damping-context-agent-flow { to { stroke-dashoffset: -9; } }
@keyframes damping-context-agent-in { from { opacity: 0; transform: translateY(6px); } }
@media (prefers-reduced-motion: reduce) { .animate-damping-context-donut-in, .animate-damping-context-stacked-in, .animate-damping-context-bar-in, .animate-damping-context-agent-flow, .animate-damping-context-agent-in { animation: none !important; } }
body { --damping-context-gap: 7px; --damping-context-subpanel-bg: var(--dsw-alias-bg-layer-2); --damping-context-control-track: var(--dsw-alias-bg-layer-2); --damping-context-list-stripe: color-mix(in srgb, var(--dsw-alias-interactive-bg-hover) 60%, transparent); }
body:not([data-ds-dark-theme]) { --damping-context-gap: 9px; --damping-context-canvas: var(--dsw-static-neutral-bluish-75); --damping-context-subpanel-bg: var(--dsw-alias-bg-layer-1); --damping-context-control-track: var(--dsw-static-neutral-bluish-75); --damping-context-line-fine: 0.5px solid var(--dsw-alias-border-l3); --damping-context-line-strong: 0.5px solid var(--dsw-alias-border-l4); --damping-context-line-dashed: 0.5px dashed var(--dsw-alias-border-l3); --damping-context-shadow-card: var(--dsw-shadow-lv1), var(--dsw-shadow-lv1-blur); --damping-context-shadow-tile: var(--dsw-shadow-lv1); --damping-context-shadow-hover: var(--dsw-shadow-lv2); }
.damping-context-root { padding: var(--damping-context-gap); overflow-y: auto; height: 100%; box-sizing: border-box; background: var(--damping-context-canvas, transparent); color: var(--dsw-alias-label-primary); font-size: 13px; }
.damping-context-title-icon { flex: none; }
.damping-context-title-label { padding-right: 30px; }
.damping-context-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 14px 16px; margin-bottom: 14px; --damping-context-card-px: 16px; --damping-context-card-pb: 14px; }
body:not([data-ds-dark-theme]) .damping-context-card { border-radius: 12px; box-shadow: var(--damping-context-shadow-card); }
.damping-context-root .damping-context-card { box-sizing: border-box; padding: 7px 8px; margin-bottom: var(--damping-context-gap); container: damping-context-card / inline-size; --damping-context-card-px: 8px; --damping-context-card-pb: 7px; }
.damping-context-modal-card .damping-context-card, .damping-context-ov-page .damping-context-card { container: damping-context-card / inline-size; }
.damping-context-root .damping-context-cols { gap: var(--damping-context-gap); margin-bottom: var(--damping-context-gap); }
body:not([data-ds-dark-theme]) .damping-context-root .damping-context-card { padding: 8px 9px; --damping-context-card-px: 9px; --damping-context-card-pb: 8px; }
.damping-context-card-title { font-weight: 600; margin-bottom: 10px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
body:not([data-ds-dark-theme]) .damping-context-card-title { padding-bottom: 7px; margin-bottom: 9px; border-bottom: var(--damping-context-line-strong); }
body:not([data-ds-dark-theme]) .damping-context-stat { box-shadow: var(--damping-context-shadow-tile); }
.damping-context-card-title:not(:has(.damping-context-gran, .damping-context-kinds)) { flex-wrap: nowrap; }
.damping-context-card-title-text { flex: none; white-space: nowrap; }
.damping-context-card-sub, .damping-context-card-rate { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-gran, .damping-context-kinds { margin-left: auto; display: flex; gap: 2px; background: var(--damping-context-control-track); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 6px; padding: 1px; }
.damping-context-timeline-ctl, .damping-context-heat-ctl { margin-left: auto; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.damping-context-timeline-ctl .damping-context-gran, .damping-context-heat-ctl .damping-context-gran { margin-left: 0; }
.damping-context-heat-ctl .damping-context-card-sub { margin-left: 0; }
.damping-context-card.damping-context-deferred-skeleton { background: var(--dsw-alias-bg-layer-2); }
.damping-context-timeline-mods { margin-left: 0; flex: none; }
.damping-context-timeline-metric { margin-left: 8px; flex: none; }
.damping-context-timeline-metric .damping-context-br-pick { max-width: 220px; }
.damping-context-gran-btn { border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1; padding: 3px 8px; border-radius: 5px; cursor: pointer; font-family: inherit; white-space: nowrap; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-timeline-ctl .damping-context-gran-btn { transition: none; }
.damping-context-gran-btn:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.damping-context-gran-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.damping-context-gran-btn:disabled:hover { color: var(--dsw-alias-label-secondary); }
@media (pointer: coarse) { .damping-context-gran-btn { box-sizing: border-box; min-height: 24px; } }
.damping-context-gran-on, .damping-context-gran-on:hover { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }
.damping-context-kind-n { margin-left: 4px; font-variant-numeric: tabular-nums; opacity: 0.65; }
.damping-context-gran-on .damping-context-kind-n { opacity: 0.85; }
.damping-context-searchbox { position: relative; display: flex; flex: 1; min-width: 80px; }
.damping-context-searchbox > input { flex: 1 1 0; min-width: 0; border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); background: var(--dsw-alias-bg-layer-2); border-radius: 6px; outline: none; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-searchbox > input:focus { border-color: var(--dsw-alias-state-business-primary); }
.damping-context-searchbox > input::placeholder { color: var(--dsw-alias-label-dimmed); }
.damping-context-searchbox:has(> .damping-context-fleet-search) { flex: 1 1 140px; min-width: 120px; max-width: 240px; }
.damping-context-searchbox:has(> .damping-context-ov-search) { flex: 1 1 150px; min-width: 110px; }
.damping-context-searchbox:has(> .damping-context-cmd-prog-search) { flex: 0 1 110px; min-width: 60px; }
.damping-context-searchbox-on > input { padding-right: 20px; }
.damping-context-searchbox > input::-webkit-search-cancel-button, .damping-context-searchbox > input::-webkit-search-decoration { -webkit-appearance: none; display: none; }
.damping-context-searchbox-x { position: absolute; top: 50%; right: 3px; transform: translateY(-50%); display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.damping-context-searchbox-x::after { content: ''; position: absolute; inset: -4.5px; border-radius: 50%; }
.damping-context-searchbox-x:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.damping-context-tip { position: absolute; z-index: 6; width: max-content; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 6px 10px; font-size: 12px; color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-shadow-lv3, 0 2px 8px rgba(0, 0, 0, 0.18)); pointer-events: none; opacity: 0; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-tip.damping-context-tip-fixed { position: fixed; z-index: 300; bottom: auto; width: min(240px, calc(100vw - 16px)); max-width: min(240px, calc(100vw - 16px)); padding: 8px 10px; border-radius: 8px; transform: none; }
.damping-context-events { display: flex; flex-direction: column; gap: 2px; height: 320px; overflow-y: auto; }
.damping-context-fa-list { display: flex; flex-direction: column; height: 320px; overflow-y: auto; }
.damping-context-window-slot { flex: none; }
.damping-context-lane { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 320px; box-sizing: border-box; }
.damping-context-skel-bar { display: block; height: 10px; border-radius: 4px; background: var(--dsw-alias-bg-layer-2); }
.damping-context-skel-rows { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.damping-context-skel-rows > .damping-context-skel-bar { height: 12px; }
.damping-context-skel-rows > .damping-context-skel-bar:nth-child(3n+1) { width: 92%; }
.damping-context-skel-rows > .damping-context-skel-bar:nth-child(3n+2) { width: 72%; }
.damping-context-skel-rows > .damping-context-skel-bar:nth-child(3n) { width: 84%; }
.damping-context-skel-plot { display: flex; align-items: flex-end; justify-content: space-between; gap: 5px; width: 100%; height: 128px; box-sizing: border-box; }
.damping-context-skel-plot > .damping-context-skel-bar { flex: 1 1 0; min-width: 0; border-radius: 3px 3px 1px 1px; }
.damping-context-skel-plot > .damping-context-skel-bar:nth-child(3n+1) { height: 58%; }
.damping-context-skel-plot > .damping-context-skel-bar:nth-child(3n+2) { height: 34%; }
.damping-context-skel-plot > .damping-context-skel-bar:nth-child(3n) { height: 76%; }
.damping-context-lane.damping-context-loading-lane { align-items: stretch; justify-content: center; padding: 10px 2px; }
.damping-context-loading-lane > .damping-context-skel-rows { gap: 6px; }
.damping-context-loading-lane > .damping-context-skel-rows > .damping-context-skel-bar { flex: none; height: 22px; }
.damping-context-lane.damping-context-cmd-lane { height: 516px; }
.damping-context-skel-note { height: 8px; }
.damping-context-skel-donut { flex: none; width: 96px; height: 96px; border-radius: 50%; background: var(--dsw-alias-bg-layer-2); }
.damping-context-searchbox > .damping-context-skel-search { flex: 1 1 0; height: 19px; margin: 2px 6px 2px 8px; }
.damping-context-cols { display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 14px; }
.damping-context-cols > .damping-context-card { margin-bottom: 0; }
.damping-context-col > .damping-context-card:last-child { margin-bottom: 0; }
.damping-context-col-browser { display: flex; flex-direction: column; }
.damping-context-col-browser > .damping-context-card { flex: 1; }
.damping-context-head > .damping-context-card:has(.damping-context-stats) { display: flex; flex-direction: column; }
.damping-context-head .damping-context-stats { flex: 1; }
.damping-context-head { container: damping-context-head / inline-size; }
.damping-context-head > .damping-context-col { flex: 1 1 auto; min-width: min(240px, 100%); display: flex; flex-direction: column; }
.damping-context-head > .damping-context-col > .damping-context-card:last-child { flex: 1 1 auto; }
@container damping-context-head (min-width: 640px) { .damping-context-head > .damping-context-col { flex: 0 1 25%; min-width: 0; } }
.damping-context-empty { color: var(--dsw-alias-label-secondary); padding: 18px 0; text-align: center; }
.damping-context-error { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }
.damping-context-error-msg { font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 4px 8px; max-width: 100%; overflow-wrap: anywhere; }
.damping-context-error-retry { border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; padding: 4px 14px; border-radius: 6px; cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-error-retry:hover { border-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); }
:is(.damping-context-ov-session, .damping-context-ov-tally, .damping-context-ov-chip, .damping-context-ov-pager-btn, .damping-context-fa-toggle, .damping-context-fa-file, .damping-context-fa-op, .damping-context-br-elem-row, .damping-context-cmd-toggle, .damping-context-cmd-time-link, .damping-context-cmd-attn-row, .damping-context-cmd-prog, .damping-context-brief-row-link, .damping-context-sl-row):focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-br-pick:focus { outline: none; border-color: var(--dsw-alias-state-business-primary); }
.damping-context-foot { color: var(--dsw-alias-label-secondary); font-size: 12px; margin-top: 4px; }
.damping-context-stat { background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; padding: 6px 6px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.damping-context-stat-label { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-stat-value { color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }
.damping-context-stat-sub { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-stat-tipped { position: relative; }
.damping-context-stat-q { display: inline-block; margin-left: 2px; width: 11px; height: 11px; line-height: 11px; border-radius: 50%; text-align: center; font-size: 12px; font-weight: 700; font-style: normal; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); cursor: help; transition: color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-stat-tip { top: calc(100% + 6px); left: 0; max-width: 280px; line-height: 1.5; font-weight: 400; }
.damping-context-stat-tip-prices { display: block; margin-top: 5px; border-top: 1px dashed var(--dsw-alias-border-l1); padding-top: 5px; }
.damping-context-stat-tip-head { display: block; font-weight: 600; }
.damping-context-card-rate { flex: none; margin-left: auto; font-weight: 400; font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; cursor: default; }
.damping-context-stat-tip-row { display: block; margin-top: 2px; }
.damping-context-stat-tip-band { display: flex; justify-content: space-between; gap: 2rem; }
.damping-context-stat-tip-band i { font-style: normal; }
.damping-context-stat-tip-by { display: block; margin-top: 3px; color: var(--dsw-alias-label-secondary); }
.damping-context-card-sub { font-weight: 400; color: var(--dsw-alias-label-secondary); font-size: 12px; margin-left: auto; }
.damping-context-head .damping-context-card-title.damping-context-stats-title { flex-wrap: wrap; }
.damping-context-stats-slogan { white-space: normal; text-align: right; }
.damping-context-overview-num { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.damping-context-overview-num > b { font-size: 20px; }
.damping-context-overview-num span { color: var(--dsw-alias-label-secondary); }
.damping-context-overview-pct { margin-left: auto; font-size: 12px; }
.damping-context-overview-pct b { font-size: 20px; color: var(--dsw-alias-label-primary); margin-right: 4px; }
.damping-context-stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr)); grid-auto-rows: 1fr; }
.damping-context-col-donut { display: flex; flex-direction: column; }
.damping-context-col-donut .damping-context-donut-row { flex: 1; }
.damping-context-donut { position: relative; flex: none; }
.damping-context-donut svg { display: block; }
.damping-context-donut-track { stroke: color-mix(in srgb, var(--color-neutral-500) 18%, transparent); }
.damping-context-donut-seg { transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-donut-dim .damping-context-donut-seg { opacity: 0.35; }
.damping-context-donut-dim .damping-context-donut-seg-on { opacity: 1; }
.damping-context-donut-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; pointer-events: none; text-align: center; padding: 0 7px; box-sizing: border-box; }
.damping-context-donut-center b { line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.damping-context-donut-center span { color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-context-sl { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(150px, 100%), 1fr)); gap: 4px 8px; min-width: 0; overflow: hidden; }
.damping-context-sl-row { display: flex; flex-direction: column; gap: 1px; font-size: 12px; min-width: 0; border-radius: 6px; padding: 1px 6px; margin: 0 -6px; cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-sl-row-on { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-sl-row-dim { opacity: 0.55; }
.damping-context-sl-main { display: flex; align-items: center; gap: 6px; min-width: 0; }
.damping-context-sl-dot { flex: none; width: 8px; height: 8px; border-radius: 2px; }
.damping-context-sl-label { flex: 1 1 auto; min-width: 0; line-height: 1.25; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-sl-pct { flex: none; min-width: 30px; text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
.damping-context-sl-sub { margin-left: 14px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.3; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-pi-grid { display: grid; grid-template-columns: 1fr; gap: 8px; }
.damping-context-pi-row-btn { appearance: none; border: 0; background: none; font: inherit; color: inherit; text-align: left; padding: 0; cursor: pointer; width: 100%; }
.damping-context-pi-row { display: flex; flex-direction: row; justify-content: space-between; align-items: baseline; gap: 12px; min-width: 0; text-decoration: none; color: inherit; }
.damping-context-pi-hint { text-decoration: none; }
.damping-context-pi-update { display: block; color: var(--dsw-alias-state-warn-primary); font-size: 12px; margin-top: 1px; white-space: nowrap; }
.damping-context-pi-label { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-pi-labelicon { display: inline-block; vertical-align: -2px; margin-right: 4px; }
.damping-context-pi-value { min-width: 0; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: right; }
.damping-context-stats { display: flex; flex-direction: column; justify-content: center; gap: 10px; min-width: 0; }
.damping-context-ledger { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 28px; align-items: start; min-width: 0; }
.damping-context-core { grid-area: 1 / 1 / 2 / 3; }
.damping-context-ledger-in-head { grid-area: 2 / 1 / 3 / 2; }
.damping-context-ledger-out-head { grid-area: 2 / 2 / 3 / 3; }
.damping-context-ledger-in-chips { grid-area: 3 / 1 / 4 / 2; }
.damping-context-ledger-out-chips { grid-area: 3 / 2 / 4 / 3; }
.damping-context-ledger-in-head2 { grid-area: 4 / 1 / 5 / 2; }
.damping-context-ledger-in-body2 { grid-area: 5 / 1 / 6 / 2; }
.damping-context-ledger-team { grid-area: 4 / 2 / 6 / 3; display: flex; flex-direction: column; gap: 6px; margin-top: 8px; min-width: 0; }
.damping-context-ledger-team-head { border-radius: 4px; }
.damping-context-ledger-team-open { appearance: none; border: 0; padding: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
.damping-context-ledger-team-open:hover { text-decoration: underline; text-underline-offset: 2px; }
.damping-context-ledger-team-open:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 3px; }
.damping-context-ledger-cost-row { width: 100%; }
button.damping-context-ledger-cost-row { appearance: none; border: 0; padding: 0; background: none; font-family: inherit; font-weight: inherit; font-style: inherit; color: inherit; text-align: left; }
.damping-context-ledger-cost-row-btn { cursor: pointer; }
.damping-context-ledger-cost-row-btn:hover, .damping-context-ledger-cost-row-btn:hover * { text-decoration: underline; text-underline-offset: 2px; }
.damping-context-ledger-cost-row-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
.damping-context-ledger-team-pair { flex: 1; justify-content: space-between; }
.damping-context-ledger-out-body2 { display: grid; gap: 4px; min-width: 0; }
.damping-context-ledger-out-body2 > .damping-context-strip-cell { display: flex; justify-content: space-between; gap: 8px; }
.damping-context-ledger-team .damping-context-stat-tip { left: auto; right: 0; }
.damping-context-ledger-team-head:hover .damping-context-stat-tip { opacity: 1; }
.damping-context-ledger-head { display: flex; align-items: baseline; gap: 6px; padding-bottom: 5px; border-bottom: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); }
.damping-context-ledger-in-head2 { margin-top: 8px; }
.damping-context-ledger-label { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-ledger-label .damping-context-pi-labelicon { color: var(--dsw-alias-label-secondary); }
.damping-context-ledger-total { flex: none; margin-left: auto; color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.damping-context-ledger-chips { display: flex; flex-wrap: wrap; gap: 3px; min-width: 0; align-self: start; position: relative; align-content: start; }
.damping-context-ledger-in-body2 { min-height: 21px; flex-wrap: nowrap; }
.damping-context-ledger-out-chips { flex-wrap: nowrap; }
.damping-context-ledger-chip { display: inline-flex; align-items: center; gap: 4px; min-width: 0; max-width: 100%; padding: 1px 5px; border-radius: 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-ledger-chip i { flex: none; width: 8px; height: 8px; border-radius: 2px; }
.damping-context-ledger-chip b { flex: none; font-weight: 700; color: var(--dsw-alias-label-primary); }
.damping-context-ledger-chip-label { min-width: 0; max-width: 220px; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
.damping-context-ledger-chip-btn { cursor: pointer; }
.damping-context-ledger-chip-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-ledger-chip-btn:hover .damping-context-ledger-chip-label { color: var(--dsw-alias-label-primary); }
.damping-context-ledger-chip-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-ledger-chip-dim { opacity: 0.45; }
.damping-context-ledger-chip-more { opacity: 0.7; }
.damping-context-ledger-gauge { display: block; position: absolute; height: 0; overflow: hidden; visibility: hidden; pointer-events: none; }
.damping-context-core { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; padding-bottom: 12px; }
.damping-context-core-kvs { display: contents; }
.damping-context-core-kv { min-width: 0; min-height: 54px; box-sizing: border-box; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding: 6px 9px; border-radius: 7px; background: var(--damping-context-control-track); line-height: 1.2; }
.damping-context-core-kv b { font-size: 18px; line-height: 1.15; font-weight: 700; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.damping-context-core-kv-steps b { color: color-mix(in srgb, var(--color-blue-500) 60%, var(--dsw-alias-label-primary)); }
.damping-context-core-kv-turns b { color: color-mix(in srgb, var(--color-teal-500) 60%, var(--dsw-alias-label-primary)); }
.damping-context-core-kv-skills b { color: color-mix(in srgb, var(--color-purple-500) 60%, var(--dsw-alias-label-primary)); }
.damping-context-core-kv-answers b { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 60%, var(--dsw-alias-label-primary)); }
.damping-context-core-kv i { font-style: normal; font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-context-core-kv-events { grid-column: span 2; gap: 1px; }
.damping-context-core-kv-events-btn { cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-core-kv-events-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-core-kv-events-open:hover { color: var(--dsw-alias-label-primary); }
.damping-context-core-kv-events-open:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; border-radius: 3px; }
.damping-context-core-kv-events-list { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 16px; min-width: 0; font-size: 12px; font-weight: 600; line-height: 1.2; }
.damping-context-core-kv-events .damping-context-kind { font-size: inherit; font-weight: inherit; }
.damping-context-core-kv-events .damping-context-core-kv-event { padding: 1px 4px; margin: -1px -4px; border-radius: 4px; background: transparent; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-core-kv-events .damping-context-core-kv-event-btn { cursor: pointer; }
.damping-context-core-kv-events .damping-context-core-kv-event-btn:hover { background: var(--dsw-alias-interactive-bg-active); }
.damping-context-core-kv-events .damping-context-core-kv-event-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-core-kv-events .damping-context-kind b { margin-left: 3px; font-size: inherit; color: inherit; }
.damping-context-core-kv-sep { color: var(--dsw-alias-label-secondary); font-weight: 400; opacity: 0.55; }
.damping-context-core-kv-btn { cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-core-kv-btn:hover { background: var(--dsw-alias-interactive-bg-active); }
.damping-context-core-kv-btn:hover i { color: var(--dsw-alias-label-primary); }
.damping-context-core-kv-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-strip-cell { display: inline-flex; align-items: baseline; gap: 6px; min-width: 0; font-size: 12px; }
.damping-context-strip-cell > i { flex: none; font-style: normal; font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-ledger-team-count, .damping-context-strip-pair b { font-weight: 700; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.damping-context-strip-pair { flex: none; display: inline-flex; align-items: baseline; gap: 5px; font-variant-numeric: tabular-nums; }
.damping-context-strip-pair i { font-style: normal; opacity: 0.55; }
a.damping-context-strip-link { color: inherit; text-decoration: none; }
a.damping-context-strip-link:hover .damping-context-strip-pair b { text-decoration: underline; }
@container damping-context-card (max-width: 559px) { .damping-context-ledger { grid-template-columns: minmax(0, 1fr); } .damping-context-ledger > * { grid-area: auto; } .damping-context-core { order: 0; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .damping-context-core-kv-events { grid-column: 1 / -1; } .damping-context-ledger-in-head { order: 1; } .damping-context-ledger-in-chips { order: 2; } .damping-context-ledger-out-head { order: 3; margin-top: 8px; } .damping-context-ledger-out-chips { order: 4; } .damping-context-ledger-in-head2 { order: 5; } .damping-context-ledger-in-body2 { order: 6; } .damping-context-ledger-team { order: 7; } }
.damping-context-dune { position: relative; margin: 6px calc(-1 * var(--damping-context-card-px, 8px)) calc(-1 * var(--damping-context-card-pb, 7px)); }
.damping-context-dune-plot { position: relative; cursor: crosshair; touch-action: pan-y; }
.damping-context-dune-field { position: relative; width: 100%; height: 22px; overflow: hidden; pointer-events: none; }
.damping-context-dune-col { position: absolute; bottom: 0; display: block; background-repeat: repeat; pointer-events: none; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-dune-col-dim { opacity: 0.14; }
.damping-context-dune-col-on { opacity: 1; }
.damping-context-dune-base { position: relative; width: 100%; height: 10px; overflow: hidden; border-radius: 0 0 9px 9px; background: color-mix(in srgb, var(--color-neutral-500) 18%, transparent); }
body:not([data-ds-dark-theme]) .damping-context-dune-base { border-radius: 0 0 11px 11px; }
.damping-context-dune-base-base, .damping-context-dune-base-hot { position: absolute; inset: 0; background-size: 100% 100%; background-repeat: no-repeat; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-dune-base-hot { opacity: 0; }
.damping-context-dune-hover .damping-context-dune-base-base { opacity: 0.35; }
.damping-context-dune-hover .damping-context-dune-base-hot { opacity: 1; }
.damping-context-dune-sheen { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-static-neutral-00, #fff) 16%, transparent), transparent 50%, color-mix(in srgb, var(--dsw-static-neutral-1000, #000) 14%, transparent)); }
.damping-context-dune .damping-context-bar-tip { max-width: min(240px, 80%); }
.damping-context-stacked-wrap { position: relative; width: 100%; }
.damping-context-stacked { display: flex; width: 100%; border-radius: 5px; overflow: hidden; background: color-mix(in srgb, var(--color-neutral-500) 18%, transparent); position: relative; }
body[data-ds-dark-theme] .damping-context-stacked { background: color-mix(in srgb, var(--color-neutral-500) 32%, transparent); }
.damping-context-occupied-box { position: absolute; top: 0; bottom: 0; left: 0; border: 2px solid var(--dsw-alias-label-secondary); border-radius: 5px; box-sizing: border-box; pointer-events: none; opacity: 0; box-shadow: 0 0 0 1px var(--dsw-alias-bg-layer-2); transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-occupied-box-on { opacity: 1; }
.damping-context-bar-tip { --damping-context-tip-row-gap: 4px; --damping-context-tip-row: 18px; bottom: calc(100% + 6px); transform: translateX(-50%); z-index: 5; box-sizing: border-box; max-width: min(220px, 70%); padding: 5px 8px; line-height: 1.45; display: flex; flex-direction: column; }
.damping-context-bar-tip-on { opacity: 1; }
.damping-context-bar-tip-head { font-weight: 600; }
.damping-context-bar-tip .damping-context-bar-tip-head { display: flex; align-items: center; gap: 7px; }
.damping-context-bar-tip-fig { font-variant-numeric: tabular-nums; }
.damping-context-bar-tip-note { color: var(--dsw-alias-label-secondary); }
.damping-context-bar-tip .damping-context-bar-tip-note { font-size: 12px; }
.damping-context-bar-tip-dot { display: inline-block; flex: none; width: 7px; height: 7px; border-radius: 2px; }
.damping-context-bar-tip-delta-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.damping-context-bar-tip-delta-head .damping-context-bar-tip-fig { font-weight: 600; }
.damping-context-bar-tip-fig-up { color: var(--dsw-alias-state-success-primary); }
.damping-context-bar-tip-fig-down { color: var(--dsw-alias-state-error-primary); }
.damping-context-bar-tip-divider { height: 1px; margin: 6px 0; background: var(--dsw-alias-border-l1); }
.damping-context-bar-tip-rows { display: grid; grid-template-columns: 7px minmax(0, 1fr) auto; column-gap: 7px; row-gap: var(--damping-context-tip-row-gap); align-items: center; grid-auto-rows: minmax(var(--damping-context-tip-row), auto); font-size: 12px; }
.damping-context-bar-tip-row { display: contents; }
.damping-context-bar-tip-row-label { min-width: 0; overflow: hidden; color: var(--dsw-alias-label-secondary); text-overflow: ellipsis; white-space: nowrap; }
.damping-context-bar-tip-row-value { color: var(--dsw-alias-label-primary); font-weight: 500; font-variant-numeric: tabular-nums; text-align: end; white-space: nowrap; }
.damping-context-bar-tip-stat { display: flex; flex-direction: column; gap: 2px; }
.damping-context-bar-tip-stat-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.damping-context-bar-tip-stat .damping-context-bar-tip-head { min-width: 0; overflow-wrap: anywhere; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-bar-tip-stat-fig { flex: none; font-size: 17px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-bar-tip-stat-sub { color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: right; }
.damping-context-bar-tip-brief { display: flex; flex-direction: column; gap: var(--damping-context-tip-row-gap); }
.damping-context-bar-tip-brief-line { display: flex; align-items: center; gap: 6px; min-width: 0; min-height: var(--damping-context-tip-row); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.damping-context-bar-tip-brief-line-wrap { align-items: flex-start; }
.damping-context-bar-tip-brief-line-wrap .damping-context-bar-tip-dot { margin-top: 4px; }
.damping-context-bar-tip-brief-tag { flex: none; min-width: 44px; max-width: 84px; overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-bar-tip-brief-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-bar-tip-brief-line-wrap .damping-context-bar-tip-brief-text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; white-space: normal; word-break: break-all; }
.damping-context-bar-tip-brief-more { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-bar-tip-brief-skeleton { display: block; width: 60%; height: 8px; border-radius: 3px; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent); }
.damping-context-stacked > div { height: 100%; }
.damping-context-stacked-seg-pick { cursor: pointer; }
.damping-context-stacked-seg { transition: filter var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-stacked-free { box-sizing: border-box; transition: box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-stacked-seg, .damping-context-stacked-free { transform-origin: 0 50%; }
.damping-context-stacked-seg-on { filter: brightness(1.18); }
.damping-context-reserve { position: absolute; top: 0; bottom: 0; z-index: 1; pointer-events: auto; cursor: help; }
.damping-context-reserve-headroom { background: repeating-linear-gradient(45deg, color-mix(in srgb, var(--dsw-alias-state-warn-primary) 24%, transparent) 0 5px, transparent 5px 10px); }
.damping-context-reserve-output { background: repeating-linear-gradient(45deg, color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, transparent) 0 5px, transparent 5px 10px); }
.damping-context-trigger { position: absolute; top: 0; bottom: 0; width: 9px; transform: translateX(-50%); z-index: 1; pointer-events: auto; cursor: help; }
.damping-context-trigger::after { content: ''; position: absolute; top: 0; bottom: 0; left: 50%; width: 2px; margin-left: -1px; background: var(--dsw-alias-state-warn-primary); }
.damping-context-stacked-free.damping-context-stacked-rest-pick, .damping-context-reserve.damping-context-stacked-rest-pick, .damping-context-trigger.damping-context-stacked-rest-pick { cursor: pointer; }
.damping-context-stacked-free-on { border: 2px dashed var(--dsw-alias-label-secondary); border-radius: 3px; }
.damping-context-stacked-dim .damping-context-stacked-seg { opacity: 0.35; }
.damping-context-stacked-dim .damping-context-stacked-seg-on { opacity: 1; }
.damping-context-stacked-dim .damping-context-stacked-free { opacity: 0.35; }
.damping-context-stacked-dim .damping-context-stacked-free-on { opacity: 1; }
.damping-context-legend { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 6px 14px; margin-top: 10px; }
.damping-context-chip { display: flex; align-items: center; gap: 5px; min-width: 0; color: var(--dsw-alias-label-primary); padding: 1px 6px; border-radius: 6px; cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-chip-label { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.damping-context-chip-nums { margin-left: auto; flex: none; display: inline-flex; align-items: baseline; gap: 6px; white-space: nowrap; }
.damping-context-chip i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; }
.damping-context-chip i { transition: box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-chip em { font-style: normal; color: var(--dsw-alias-label-secondary); }
.damping-context-chip-nums-up { color: var(--dsw-alias-state-success-primary); }
.damping-context-chip-nums-down { color: var(--dsw-alias-state-error-primary); }
.damping-context-chip-on { font-weight: 600; background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-chip-on i { box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary); }
.damping-context-stacked-seg:focus-visible, .damping-context-stacked-rest-pick:focus-visible, .damping-context-chip:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-chartrow { position: relative; display: flex; gap: 6px; align-items: stretch; }
.damping-context-timeline-lane { display: flex; flex-direction: column; }
.damping-context-timeline-lane > .damping-context-timeline-plot { display: flex; align-items: center; justify-content: center; height: 156px; box-sizing: border-box; }
.damping-context-timeline-lane .damping-context-stacked { height: 10px; margin: 3px 0; }
.damping-context-axis { position: relative; width: 40px; height: 150px; padding-top: 18px; box-sizing: border-box; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-axis span { position: absolute; right: 0; line-height: 1; }
.damping-context-axis-r { width: auto; flex: none; }
.damping-context-axis-r span { left: 0; right: auto; white-space: nowrap; }
.damping-context-axis .damping-context-axis-sizer { display: grid; width: max-content; position: static; visibility: hidden; }
.damping-context-axis .damping-context-axis-sizer span { position: static; }
.damping-context-axis-top { top: 13px; }
.damping-context-axis-q3 { top: 41px; }
.damping-context-axis-mid { top: 69px; }
.damping-context-axis-q1 { top: 97px; }
.damping-context-axis-bot { top: 125px; }
.damping-context-chart-wrap { position: relative; flex: 1; min-width: 0; }
.damping-context-chart-scroll { position: relative; overflow-x: scroll; overflow-y: hidden; overscroll-behavior-x: contain; padding-bottom: var(--dsh-scrollbar-width, 8px); --dsh-scrollbar-thumb: color-mix(in srgb, var(--dsw-alias-label-secondary) 42%, transparent); --dsh-scrollbar-thumb-hover: color-mix(in srgb, var(--dsw-alias-label-secondary) 68%, transparent); }
.damping-context-chart-scroll::after { content: ''; position: absolute; top: 0; left: 100%; width: 1px; height: 1px; pointer-events: none; }
.damping-context-chart { position: relative; display: flex; align-items: flex-end; gap: 2px; height: 130px; padding: 18px 2px 0; box-sizing: border-box; width: max-content; min-width: 100%; }
.damping-context-grid { position: absolute; left: 0; right: 0; border-top: var(--damping-context-line-dashed, 1px dashed var(--dsw-alias-border-l2)); pointer-events: none; }
.damping-context-grid-top { top: 18px; }
.damping-context-grid-q3 { top: 46px; }
.damping-context-grid-mid { top: 74px; }
.damping-context-grid-q1 { top: 102px; }
.damping-context-grid-zero { top: 130px; border-top-style: solid; border-top-color: color-mix(in srgb, var(--color-neutral-500) 50%, transparent); }
.damping-context-bar { position: relative; width: 14px; flex: none; height: 100%; display: flex; align-items: flex-end; cursor: pointer; border-radius: 2px; outline: 1px dashed transparent; outline-offset: 1px; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), outline-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-chart-dim .damping-context-bar { opacity: 0.35; }
.damping-context-chart-dim .damping-context-bar-in-turn { opacity: 1; }
.damping-context-chart-dim .damping-context-turn { opacity: 0.35; }
.damping-context-chart-dim .damping-context-turn-on { opacity: 1; }
.damping-context-chart-tip { position: absolute; bottom: calc(100% + 4px); left: 0; z-index: 5; display: flex; flex-direction: column; gap: 2px; max-width: min(360px, 100%); box-sizing: border-box; overflow-wrap: break-word; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 3px 8px; font-size: 12px; color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-shadow-lv3, 0 2px 8px rgba(0,0,0,0.18)); pointer-events: none; }
.damping-context-chart-tip span + span { color: var(--dsw-alias-label-secondary); }
.damping-context-bar-hovered { outline-color: var(--dsw-alias-brand-primary); }
.damping-context-bar-selected { outline: 2px solid var(--dsw-alias-label-primary); outline-offset: 1px; }
.damping-context-bar-in-turn { background: color-mix(in srgb, var(--color-neutral-500) 14%, transparent); }
.damping-context-bar-stack { display: flex; flex-direction: column-reverse; width: 100%; }
.damping-context-bar-stack > div { width: 100%; }
.damping-context-bar-dna { width: 100%; border-radius: 2px; }
.damping-context-bar-stack, .damping-context-bar-up, .damping-context-bar-dna { transform-origin: 50% 100%; }
.damping-context-bar-stack > div:first-child { border-radius: 0 0 2px 2px; }
.damping-context-bar-stack > div:last-child { border-radius: 2px 2px 0 0; }
.damping-context-bar-stack > div:only-child { border-radius: 2px; }
.damping-context-bar-up { position: absolute; left: 0; width: 100%; display: flex; flex-direction: column-reverse; }
.damping-context-bar-up > div { width: 100%; }
.damping-context-bar-up > div:last-child { border-radius: 2px 2px 0 0; }
.damping-context-cat-seg { transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-chart[data-catdim] .damping-context-cat-seg { opacity: 0.35; }
.damping-context-chart[data-catdim='system'] .damping-context-cat-seg[data-cat='system'], .damping-context-chart[data-catdim='tools'] .damping-context-cat-seg[data-cat='tools'], .damping-context-chart[data-catdim='user'] .damping-context-cat-seg[data-cat='user'], .damping-context-chart[data-catdim='inject'] .damping-context-cat-seg[data-cat='inject'], .damping-context-chart[data-catdim='skill'] .damping-context-cat-seg[data-cat='skill'], .damping-context-chart[data-catdim='assistant'] .damping-context-cat-seg[data-cat='assistant'], .damping-context-chart[data-catdim='tool'] .damping-context-cat-seg[data-cat='tool'] { opacity: 1; }
.damping-context-dna-hl { position: absolute; top: 18px; right: 2px; bottom: 0; left: 2px; z-index: 1; display: flex; gap: 2px; align-items: stretch; pointer-events: none; }
.damping-context-dna-cell { position: relative; width: 14px; flex: none; }
.damping-context-dna-slice { position: absolute; left: 0; width: 100%; box-sizing: border-box; border: 1px solid var(--dsw-alias-brand-primary); border-radius: 1px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 26%, transparent); }
.damping-context-duration { position: absolute; top: 18px; left: 2px; z-index: 1; overflow: visible; pointer-events: none; }
.damping-context-duration polyline, .damping-context-duration circle { fill: none; stroke: var(--dsw-alias-label-secondary); stroke-width: 1.25; stroke-linejoin: round; stroke-linecap: round; }
.damping-context-duration circle { fill: var(--dsw-alias-label-secondary); }
.damping-context-duration .damping-context-dur-halo { stroke: var(--dsw-alias-bg-layer-1); stroke-width: 3; opacity: 0.85; }
.damping-context-duration circle.damping-context-dur-halo { stroke: none; fill: var(--dsw-alias-bg-layer-1); }
.damping-context-chart-dim .damping-context-duration polyline, .damping-context-chart-dim .damping-context-duration circle { opacity: 0.35; }
.damping-context-timeline-flag { position: absolute; right: -1px; top: -17px; bottom: 0; z-index: 2; width: 1px; background: color-mix(in srgb, var(--color-neutral-500) 45%, transparent); pointer-events: none; }
.damping-context-timeline-flag-label { position: absolute; top: 0; right: 0; box-sizing: border-box; padding: 1px 3px; border: 1px solid color-mix(in srgb, var(--color-neutral-500) 45%, transparent); border-radius: 3px; background: var(--dsw-alias-bg-layer-1); font-size: 12px; line-height: 1; font-weight: 600; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-context-turns { display: flex; gap: 2px; overflow: hidden; margin-top: 4px; padding: 0 2px; box-sizing: border-box; width: max-content; min-width: 100%; }
.damping-context-turn { flex: none; box-sizing: border-box; text-align: center; font-size: 12px; line-height: 14px; font-weight: 600; color: var(--dsw-alias-label-secondary); border-radius: 3px; height: 14px; white-space: nowrap; cursor: pointer; transition: filter var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-turn-on { filter: brightness(1.35); color: var(--dsw-alias-label-primary); }
.damping-context-turn-label { display: inline-block; }
.damping-context-band { position: absolute; top: 0; left: 0; width: 100%; height: 148px; z-index: 1; pointer-events: none; }
.damping-context-zoom-chip { position: absolute; top: 0; left: 0; z-index: 6; height: 18px; padding: 0 5px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 4px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1; font-variant-numeric: tabular-nums; cursor: pointer; }
.damping-context-zoom-chip:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); }
.damping-context-zoom-chip:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-chart-fit .damping-context-chart { width: 100%; min-width: 0; padding-left: 0; padding-right: 0; cursor: pointer; }
.damping-context-fit-svg { top: 18px; left: 0; width: 100%; height: 112px; transform-origin: 50% 100%; }
.damping-context-fit-svg polygon { stroke-width: 1; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.damping-context-fit-svg polyline, .damping-context-fit-svg circle { vector-effect: non-scaling-stroke; }
.damping-context-fit-layer { position: absolute; top: 18px; left: 0; right: 0; height: 112px; pointer-events: none; }
.damping-context-fit-cursor { position: absolute; top: 0; bottom: 0; z-index: 2; width: 0; border-left: 1px solid var(--dsw-alias-brand-primary); pointer-events: none; }
.damping-context-fit-pin { border-left-color: var(--dsw-alias-label-primary); }
.damping-context-fit-wash { position: absolute; top: 0; bottom: 0; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 65%, transparent); pointer-events: none; }
.damping-context-chart-fit .damping-context-turns { width: 100%; min-width: 0; gap: 0; padding: 0; }
.damping-context-chart-fit .damping-context-turn { flex: none; border-radius: 0; }
.damping-context-bar:focus-visible, .damping-context-turn:focus-visible, .damping-context-chart:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-chart-milestones { height: 148px; padding-top: 36px; }
.damping-context-chart-milestones .damping-context-grid-top { top: 36px; }
.damping-context-chart-milestones .damping-context-grid-q3 { top: 64px; }
.damping-context-chart-milestones .damping-context-grid-mid { top: 92px; }
.damping-context-chart-milestones .damping-context-grid-q1 { top: 120px; }
.damping-context-chart-milestones .damping-context-grid-zero { top: 148px; }
.damping-context-chart-milestones .damping-context-dna-hl, .damping-context-chart-milestones .damping-context-duration { top: 36px; }
.damping-context-chart-milestones .damping-context-fit-layer { top: 36px; }
.damping-context-axis-milestones { height: 168px; padding-top: 36px; }
.damping-context-axis-milestones .damping-context-axis-top { top: 31px; }
.damping-context-axis-milestones .damping-context-axis-q3 { top: 59px; }
.damping-context-axis-milestones .damping-context-axis-mid { top: 87px; }
.damping-context-axis-milestones .damping-context-axis-q1 { top: 115px; }
.damping-context-axis-milestones .damping-context-axis-bot { top: 143px; }
.damping-context-milestones { position: absolute; top: 0; right: 2px; bottom: 0; left: 2px; z-index: 1; pointer-events: none; }
.damping-context-chart-fit .damping-context-milestones { bottom: auto; height: 148px; }
.damping-context-ms { position: absolute; top: 0; bottom: 0; z-index: 1; width: 0; pointer-events: none; }
.damping-context-ms-active { z-index: 2; }
.damping-context-ms-head { position: absolute; top: 2px; left: 0; transform: translateX(-50%); display: flex; align-items: flex-start; gap: 1px; padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer; pointer-events: auto; }
.damping-context-ms[data-align='start'] .damping-context-ms-head { transform: none; }
.damping-context-ms[data-align='end'] .damping-context-ms-head { transform: translateX(-100%); }
.damping-context-ms-head:focus-visible { outline: none; }
.damping-context-ms-flags { display: flex; gap: 1px; }
.damping-context-ms-flag { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 12px; height: 12px; box-sizing: border-box; border: 1px solid color-mix(in srgb, var(--damping-context-ms-c) 55%, transparent); border-radius: 2px 4px 4px 2px; background: color-mix(in srgb, var(--damping-context-ms-c) 15%, var(--dsw-alias-bg-layer-1)); color: var(--damping-context-ms-c); transition: transform var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-ms[data-anchor='bar'] .damping-context-ms-flag { border-radius: 50%; }
.damping-context-ms-head:hover .damping-context-ms-flag, .damping-context-psec-flag:hover .damping-context-ms-flag, .damping-context-psec-flag-on .damping-context-ms-flag, .damping-context-ms-active .damping-context-ms-flag, .damping-context-ms-head:focus-visible .damping-context-ms-flag, .damping-context-psec-flag:focus-visible .damping-context-ms-flag { border-color: var(--damping-context-ms-c); background: color-mix(in srgb, var(--damping-context-ms-c) 28%, var(--dsw-alias-bg-layer-1)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--damping-context-ms-c) 35%, transparent); }
.damping-context-ms-selected .damping-context-ms-flag { outline: 1px solid var(--dsw-alias-label-primary); outline-offset: 1px; }
.damping-context-ms-count { position: absolute; right: -4px; bottom: -4px; z-index: 1; min-width: 8px; height: 8px; box-sizing: border-box; padding: 0 1px; border: 1px solid color-mix(in srgb, var(--damping-context-ms-c) 55%, transparent); border-radius: 5px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 6px; font-weight: 700; text-align: center; pointer-events: none; }
.damping-context-ms-pole { position: absolute; top: 16px; bottom: 2px; left: 0; width: 1px; transform: translateX(-0.5px); background: repeating-linear-gradient(to bottom, var(--damping-context-ms-c) 0 3px, transparent 3px 5px); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 88%, transparent); pointer-events: none; }
.damping-context-ms-foot { position: absolute; bottom: 0; left: 0; width: 3px; height: 3px; transform: translate(-1.5px, 1px) rotate(45deg); border-radius: 1px; background: var(--damping-context-ms-c); opacity: 0.75; pointer-events: none; }
.damping-context-ms-active .damping-context-ms-pole { background: repeating-linear-gradient(to bottom, var(--damping-context-ms-c) 0 4px, color-mix(in srgb, var(--damping-context-ms-c) 35%, transparent) 4px 5px); opacity: 1; }
.damping-context-ms-active .damping-context-ms-foot { opacity: 1; }
.damping-context-chart-dim .damping-context-ms { opacity: 0.35; }
.damping-context-chart-dim .damping-context-ms-in-turn { opacity: 1; }
.damping-context-detail { margin-top: 12px; border-top: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); padding-top: 12px; }
.damping-context-detail-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; margin-bottom: 10px; color: var(--dsw-alias-label-secondary); }
.damping-context-timeline-lane .damping-context-detail-head { min-height: 45px; }
.damping-context-detail-head b { font-size: 13px; color: var(--dsw-alias-label-primary); }
.damping-context-detail-time { margin-left: auto; font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-detail-metrics { flex: 1 0 100%; display: flex; flex-wrap: wrap; gap: 4px 6px; min-width: 0; }
.damping-context-detail-marker { color: var(--dsw-alias-state-warn-primary); font-size: 12px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); border-radius: 6px; padding: 1px 7px; }
.damping-context-detail-tag { background: var(--dsw-alias-bg-layer-2); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); border-radius: 4px; padding: 0 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-detail-metric { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; padding: 2px 8px; border-radius: 6px; color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent); }
.damping-context-detail-metric-up { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 15%, transparent); }
.damping-context-detail-metric-down { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 15%, transparent); }
.damping-context-brief { display: flex; flex-direction: column; gap: 2px; margin: -4px 0 10px; min-height: 85px; }
.damping-context-brief-row { box-sizing: border-box; min-height: 27px; display: flex; align-items: center; gap: 8px; min-width: 0; padding: 3px 6px; margin-left: -6px; margin-right: -6px; border-radius: 6px; border: 0; background: transparent; font-family: inherit; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-primary); text-align: left; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
button.damping-context-brief-row-link { cursor: pointer; }
.damping-context-brief-tag { flex: none; box-sizing: border-box; min-width: 56px; text-align: center; font-size: 12px; padding: 0 6px; border-radius: 4px; background: var(--dsw-alias-bg-layer-2); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); position: relative; }
.damping-context-brief-tip { bottom: calc(100% + 6px); left: 0; max-width: 240px; white-space: normal; text-align: left; line-height: 1.5; font-weight: 400; }
.damping-context-brief-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-brief-empty { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
.damping-context-brief-fact { flex: none; box-sizing: border-box; max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; padding: 0 6px; border-radius: 4px; background: var(--dsw-alias-bg-layer-2); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); }
.damping-context-brief-chip { display: inline-flex; align-items: center; gap: 5px; max-width: 260px; min-width: 0; overflow: hidden; font-size: 12px; padding: 0 7px; border-radius: 5px; background: var(--dsw-alias-bg-layer-2); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); color: var(--dsw-alias-label-primary); transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-brief-chip-grow { flex: 1; max-width: none; }
.damping-context-brief-chip-tag { flex: none; max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; padding: 0 6px; border-radius: 4px; background: var(--dsw-alias-bg-layer-1); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); }
.damping-context-brief-chip-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-brief-chip-link { cursor: pointer; }
.damping-context-brief-more { flex: none; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-event { display: flex; align-items: center; gap: 8px; padding: 3px 6px; border-radius: 6px; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-event:nth-child(odd of .damping-context-event) { background: var(--damping-context-list-stripe); }
.damping-context-event:has(.damping-context-event-jump):hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-event-icon { width: 18px; text-align: center; color: var(--dsw-alias-state-warn-primary); }
.damping-context-event-icon.damping-context-event-inject { color: var(--color-purple-500); }
.damping-context-event-icon.damping-context-event-model { color: var(--dsw-alias-brand-primary); }
.damping-context-event-icon.damping-context-event-mode { color: var(--dsw-alias-label-secondary); }
.damping-context-event-icon.damping-context-event-agent { color: var(--dsw-alias-state-success-primary); }
.damping-context-event-icon.damping-context-event-compaction { color: var(--dsw-alias-state-error-primary); }
.damping-context-event-icon.damping-context-event-prune { color: var(--color-violet-500); }
.damping-context-event-icon.damping-context-event-goal-create { color: var(--color-blue-500); }
.damping-context-event-icon.damping-context-event-goal-complete { color: var(--dsw-alias-state-success-primary); }
.damping-context-event-icon.damping-context-event-todo-add { color: var(--color-indigo-500); }
.damping-context-event-icon.damping-context-event-todo-done { color: var(--color-teal-500); }
.damping-context-event-icon.damping-context-event-ask { color: var(--dsw-alias-state-warn-primary); }
.damping-context-event-icon.damping-context-event-team-task-create { color: var(--color-pink-500); }
.damping-context-event-icon.damping-context-event-team-task-complete { color: var(--color-violet-500); }
.damping-context-event-icon.damping-context-event-cua { color: var(--color-blue-500); }
.damping-context-kind { flex: none; font-size: 12px; font-weight: 600; padding: 1px 6px; border-radius: 4px; white-space: nowrap; }
.damping-context-kind-inject { --damping-context-kind-fg: var(--dsw-alias-state-success-primary); }
.damping-context-kind-compaction { --damping-context-kind-fg: var(--dsw-alias-state-error-primary); }
.damping-context-kind-prune { --damping-context-kind-fg: var(--color-violet-500); }
.damping-context-kind-model { --damping-context-kind-fg: var(--dsw-alias-brand-primary); }
.damping-context-kind-mode { --damping-context-kind-fg: var(--dsw-alias-label-secondary); }
.damping-context-kind-agent { --damping-context-kind-fg: var(--dsw-alias-state-success-primary); }
.damping-context-kind-goal-create { --damping-context-kind-fg: var(--color-blue-500); }
.damping-context-kind-goal-complete { --damping-context-kind-fg: var(--dsw-alias-state-success-primary); }
.damping-context-kind-todo-add { --damping-context-kind-fg: var(--color-indigo-500); }
.damping-context-kind-todo-done { --damping-context-kind-fg: var(--color-teal-500); }
.damping-context-kind-ask { --damping-context-kind-fg: var(--dsw-alias-state-warn-primary); }
.damping-context-kind-team-task-create { --damping-context-kind-fg: var(--color-pink-500); }
.damping-context-kind-team-task-complete { --damping-context-kind-fg: var(--color-violet-500); }
.damping-context-kind-cua { --damping-context-kind-fg: var(--color-blue-500); }
.damping-context-kind-all { --damping-context-kind-fg: var(--dsw-alias-state-business-primary); }
.damping-context-kind { background: color-mix(in srgb, var(--damping-context-kind-fg) 15%, transparent); color: var(--damping-context-kind-fg); }
.damping-context-kinds .damping-context-gran-btn, .damping-context-kinds .damping-context-gran-btn:hover { color: var(--damping-context-kind-fg); }
.damping-context-kinds .damping-context-gran-on, .damping-context-kinds .damping-context-gran-on:hover { background: color-mix(in srgb, var(--damping-context-kind-fg) 15%, transparent); color: var(--damping-context-kind-fg); }
.damping-context-kinds .damping-context-kind-all.damping-context-gran-on, .damping-context-kinds .damping-context-kind-all.damping-context-gran-on:hover { background: var(--dsw-alias-button-info-fill); color: var(--dsw-alias-label-primary-foreground); }
.damping-context-event-label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-event-jump { border: 0; background: transparent; color: inherit; font: inherit; text-align: left; padding: 0; cursor: pointer; }
.damping-context-event-jump:hover { text-decoration: underline; }
.damping-context-event-at { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
.damping-context-event-tokens { color: var(--dsw-alias-state-warn-primary); font-weight: 600; white-space: nowrap; }
.damping-context-event-tokens.damping-context-up { color: var(--dsw-alias-state-success-primary); }
.damping-context-event-time { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-fa-card .damping-context-card-title { align-content: center; }
@container damping-context-card (max-width: 380px) { .damping-context-fa-card .damping-context-card-title { min-height: 69px; position: relative; } }
.damping-context-fa-ctl, .damping-context-br-toolctl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 8px; }
.damping-context-fa-n { margin-left: 4px; font-weight: 700; opacity: 0.75; }
.damping-context-fa-search, .damping-context-br-tool-search, .damping-context-find-input { font: inherit; font-size: 12px; color: var(--dsw-alias-label-primary); padding: 3px 8px; }
.damping-context-fa-sort { flex: 0 1 auto; min-width: 0; flex-wrap: wrap; }
.damping-context-fa-meta { display: flex; align-items: center; gap: 10px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 400; }
.damping-context-fa-meta-delta { position: relative; }
.damping-context-fa-meta-tip { top: calc(100% + 6px); left: 0; max-width: 260px; white-space: normal; line-height: 1.5; }
@container damping-context-card (max-width: 380px) { .damping-context-fa-meta-delta { position: static; } .damping-context-fa-meta-tip { box-sizing: border-box; right: auto; left: 0; max-width: 100%; } }
.damping-context-fa-item { border: 1px solid transparent; border-radius: 8px; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-fa-item-on { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }
.damping-context-fa-item-alt:not(.damping-context-fa-item-on) > .damping-context-fa-row { background: var(--damping-context-list-stripe); }
.damping-context-fa-item-alt:not(.damping-context-fa-item-on) > .damping-context-fa-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
body:not([data-ds-dark-theme]) .damping-context-fa-item { border-width: 0.5px; }
body:not([data-ds-dark-theme]) .damping-context-fa-item-on { background: transparent; border-color: var(--dsw-alias-border-l4); }
body:not([data-ds-dark-theme]) .damping-context-fa-item-on > .damping-context-fa-row { background: var(--dsw-alias-interactive-bg-active); }
body:not([data-ds-dark-theme]) .damping-context-fa-item-on > .damping-context-fa-row:hover { background: var(--dsw-alias-interactive-bg-active); }
.damping-context-row-pad { flex: none; }
.damping-context-fa-row { display: flex; align-items: center; gap: 7px; width: 100%; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; padding: 6px 8px; border-radius: 7px; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-fa-slot { flex: none; padding-bottom: 2px; }
.damping-context-fa-toggle { display: flex; align-items: center; gap: 4px; flex: none; border: 0; background: transparent; color: inherit; font: inherit; padding: 0; border-radius: 5px; cursor: pointer; }
.damping-context-fa-form { flex: none; width: 20px; height: 14px; display: flex; align-items: center; justify-content: center; font-size: 12px; opacity: 0.85; }
.damping-context-fa-lang { display: inline-flex; align-items: center; justify-content: center; min-width: 16px; height: 13px; padding: 0 2px; border-radius: 4px; font-size: 12px; font-weight: 700; line-height: 1; }
.damping-context-fa-row .damping-context-br-chev { margin-right: -2px; }
.damping-context-fa-path { min-width: 0; word-break: break-all; }
.damping-context-fa-file { border: 0; background: transparent; color: inherit; font: inherit; font-size: inherit; padding: 0; text-align: left; cursor: pointer; }
.damping-context-fa-toggle:focus-visible, .damping-context-fa-file:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.damping-context-fa-path em { font-style: normal; color: var(--dsw-alias-label-secondary); }
.damping-context-fa-badge { flex: none; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; padding: 1px 7px; border-radius: 999px; white-space: nowrap; }
.damping-context-fa-badge i { display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.damping-context-fa-b-read { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); }
.damping-context-fa-b-write { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent); }
.damping-context-fa-b-search { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent); }
.damping-context-fa-chip-read, .damping-context-fa-chip-read:hover { color: var(--dsw-alias-brand-primary); }
.damping-context-fa-chip-write, .damping-context-fa-chip-write:hover { color: var(--dsw-alias-state-success-primary); }
.damping-context-fa-chip-search, .damping-context-fa-chip-search:hover { color: var(--dsw-alias-state-warn-primary); }
.damping-context-fa-chip-read.damping-context-gran-on, .damping-context-fa-chip-read.damping-context-gran-on:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); color: var(--dsw-alias-brand-primary); }
.damping-context-fa-chip-write.damping-context-gran-on, .damping-context-fa-chip-write.damping-context-gran-on:hover { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent); color: var(--dsw-alias-state-success-primary); }
.damping-context-fa-chip-search.damping-context-gran-on, .damping-context-fa-chip-search.damping-context-gran-on:hover { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent); color: var(--dsw-alias-state-warn-primary); }
.damping-context-fa-chip-all, .damping-context-fa-chip-all:hover { color: var(--dsw-alias-state-business-primary); }
.damping-context-fa-chip-all.damping-context-gran-on, .damping-context-fa-chip-all.damping-context-gran-on:hover { background: var(--dsw-alias-button-info-fill); color: var(--dsw-alias-label-primary-foreground); }
.damping-context-fa-delta { flex: none; display: inline-flex; gap: 5px; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-fa-up { color: var(--dsw-alias-state-success-primary); }
.damping-context-fa-down { color: var(--dsw-alias-state-error-primary); }
.damping-context-fa-time { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; }
.damping-context-fa-ops { margin: 0 8px 8px 15px; padding: 2px 0 2px 10px; border-left: 2px solid var(--dsw-alias-border-l1); display: flex; flex-direction: column; gap: 1px; }
.damping-context-fa-op { display: flex; align-items: center; gap: 8px; min-width: 0; border: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; padding: 3px 6px; text-align: left; border-radius: 5px; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-fa-op-link { cursor: pointer; }
.damping-context-fa-op-meta { flex: none; margin-left: auto; display: flex; align-items: center; gap: 8px; }
.damping-context-fa-op-time { flex: none; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.damping-context-fa-op-tool { flex: none; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-1); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); }
.damping-context-fa-op-detail { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
.damping-context-fa-read { flex: none; color: var(--dsw-alias-brand-primary); font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
@container damping-context-card (max-width: 380px) { .damping-context-fa-op { flex-wrap: wrap; } }
.damping-context-cmd-card { max-height: 560px; display: flex; flex-direction: column; }
.damping-context-cmd-card .damping-context-card-title { align-content: center; flex: none; }
.damping-context-cmd-ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 8px; }
.damping-context-cmd-chip-all, .damping-context-cmd-chip-all:hover { color: var(--dsw-alias-state-business-primary); }
.damping-context-cmd-chip-all.damping-context-gran-on, .damping-context-cmd-chip-all.damping-context-gran-on:hover { background: var(--dsw-alias-button-info-fill); color: var(--dsw-alias-label-primary-foreground); }
.damping-context-cmd-chip-failed, .damping-context-cmd-chip-failed:hover { color: var(--dsw-alias-state-error-primary); }
.damping-context-cmd-chip-failed.damping-context-gran-on, .damping-context-cmd-chip-failed.damping-context-gran-on:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent); color: var(--dsw-alias-state-error-primary); }
.damping-context-cmd-chip-slow, .damping-context-cmd-chip-slow:hover { color: var(--dsw-alias-state-warn-primary); }
.damping-context-cmd-chip-slow.damping-context-gran-on, .damping-context-cmd-chip-slow.damping-context-gran-on:hover { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent); color: var(--dsw-alias-state-warn-primary); }
.damping-context-cmd-chip-background, .damping-context-cmd-chip-background:hover { color: var(--color-teal-500); }
.damping-context-cmd-chip-background.damping-context-gran-on, .damping-context-cmd-chip-background.damping-context-gran-on:hover { background: color-mix(in srgb, var(--color-teal-500) 14%, transparent); color: var(--color-teal-500); }
.damping-context-cmd-floor { margin: 0 0 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-cmd-floor-btn { border: 0; background: transparent; padding: 0 0 0 6px; font: inherit; font-size: 12px; color: var(--dsw-alias-state-business-primary); text-decoration: underline; cursor: pointer; }
.damping-context-cmd-body { display: grid; grid-template-columns: minmax(200px, 1fr) minmax(0, 2fr); gap: 16px; flex: 1; min-height: 0; }
.damping-context-cmd-main { min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.damping-context-cmd-main:only-child { grid-column: 1 / -1; }
.damping-context-cmd-list { flex: 1; min-height: 120px; overflow-y: auto; }
.damping-context-cmd-rail { min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 16px; }
.damping-context-cmd-rail-sec { min-width: 0; flex: none; }
.damping-context-cmd-rail-h { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); margin-bottom: 8px; padding-bottom: 5px; border-bottom: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); }
.damping-context-cmd-kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 10px; }
.damping-context-cmd-kpi { min-width: 0; padding: 5px 8px; border-radius: 7px; background: var(--damping-context-control-track); appearance: none; border: 0; font: inherit; color: inherit; text-align: left; cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-cmd-kpi:hover { background: var(--dsw-alias-interactive-bg-active); }
.damping-context-cmd-kpi:hover span { color: var(--dsw-alias-label-primary); }
.damping-context-cmd-kpi:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-cmd-kpi b { display: block; font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-cmd-kpi span { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-cmd-kpi-fail b { color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 80%, var(--dsw-alias-label-primary)); }
.damping-context-cmd-kpi-time b { color: color-mix(in srgb, var(--color-blue-500) 60%, var(--dsw-alias-label-primary)); }
.damping-context-cmd-kpi-bg b { color: color-mix(in srgb, var(--color-teal-500) 60%, var(--dsw-alias-label-primary)); }
.damping-context-cmd-attn-rows { display: flex; flex-direction: column; gap: 3px; }
.damping-context-cmd-attn-row { display: flex; align-items: center; gap: 6px; width: 100%; border: 0; background: var(--damping-context-control-track); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; padding: 4px 6px; border-radius: 6px; cursor: pointer; text-align: left; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-cmd-attn-row:hover { background: var(--dsw-alias-interactive-bg-active); }
.damping-context-cmd-attn-slowest { --damping-context-attn-tone: var(--dsw-alias-state-warn-primary); }
.damping-context-cmd-attn-failing { --damping-context-attn-tone: var(--dsw-alias-state-error-primary); }
.damping-context-cmd-attn-repeats { --damping-context-attn-tone: var(--color-purple-500); }
.damping-context-cmd-attn-background { --damping-context-attn-tone: var(--color-teal-500); }
.damping-context-cmd-attn-row.damping-context-cmd-attn-on, .damping-context-cmd-attn-row.damping-context-cmd-attn-on:hover { background: color-mix(in srgb, var(--damping-context-attn-tone) 12%, var(--damping-context-control-track)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--damping-context-attn-tone) 45%, transparent); }
.damping-context-cmd-attn-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--damping-context-attn-tone); }
.damping-context-cmd-attn-k { flex: none; width: 70px; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-cmd-attn-v { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.damping-context-cmd-attn-n { flex: none; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; color: color-mix(in srgb, var(--damping-context-attn-tone) 60%, var(--dsw-alias-label-primary)); }
.damping-context-cmd-progs { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.damping-context-cmd-progs-h { justify-content: space-between; flex: none; }
.damping-context-cmd-prog-search { font: inherit; font-size: 12px; color: var(--dsw-alias-label-primary); padding: 2px 6px; font-weight: 400; }
.damping-context-cmd-progs-list { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 1px; overflow-y: auto; }
.damping-context-cmd-prog { position: relative; display: flex; align-items: baseline; gap: 7px; min-width: 0; width: 100%; border: 0; border-radius: 6px; padding: 2px 6px 4px; background: transparent; font: inherit; font-size: 12px; line-height: 1.7; color: inherit; text-align: left; cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-cmd-prog:nth-child(odd of .damping-context-cmd-prog) { background: var(--damping-context-list-stripe); }
.damping-context-cmd-progs-list .damping-context-cmd-prog:hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-cmd-progs-list .damping-context-cmd-prog.damping-context-cmd-prog-on, .damping-context-cmd-progs-list .damping-context-cmd-prog.damping-context-cmd-prog-on:hover { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, transparent); }
.damping-context-cmd-prog-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; align-self: center; }
.damping-context-cmd-prog-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--dsw-alias-label-primary); }
.damping-context-cmd-prog-n { flex: none; font-variant-numeric: tabular-nums; font-size: 12px; color: var(--dsw-alias-label-primary); }
.damping-context-cmd-prog-runs { flex: none; min-width: 30px; text-align: right; white-space: nowrap; font-size: 12px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.damping-context-cmd-prog-bar { position: absolute; left: 6px; bottom: 1px; height: 2px; border-radius: 1px; opacity: 0.45; pointer-events: none; }
.damping-context-cmd-prog-none { font-size: 12px; color: var(--dsw-alias-label-secondary); padding: 4px 6px; }
.damping-context-cmd-item { border: 1px solid transparent; border-radius: 8px; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-cmd-item-alt:not(.damping-context-cmd-item-on) { background: var(--damping-context-list-stripe); }
.damping-context-cmd-item.damping-context-cmd-item-on { background: var(--dsw-alias-interactive-bg-active); border-color: var(--dsw-alias-border-l2); }
body:not([data-ds-dark-theme]) .damping-context-cmd-item.damping-context-cmd-item-on { background: transparent; }
body:not([data-ds-dark-theme]) .damping-context-cmd-item-on > .damping-context-cmd-row { background: var(--dsw-alias-interactive-bg-active); }
body:not([data-ds-dark-theme]) .damping-context-cmd-item-on > .damping-context-cmd-row:hover { background: var(--dsw-alias-interactive-bg-active); }
.damping-context-cmd-row { min-height: 28px; box-sizing: border-box; display: flex; align-items: flex-start; gap: 7px; width: 100%; border: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; padding: 6px 8px; cursor: pointer; text-align: left; border-radius: 7px; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-cmd-row .damping-context-br-chev { margin-right: -2px; }
.damping-context-cmd-toggle { flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px; margin: 0; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; font-size: 12px; cursor: pointer; text-align: left; }
.damping-context-cmd-st { flex: none; width: 14px; text-align: center; font-size: 12px; line-height: 1; }
.damping-context-cmd-st-ok { color: var(--dsw-alias-state-success-primary); }
.damping-context-cmd-st-fail { color: var(--dsw-alias-state-error-primary); }
.damping-context-cmd-st-kill { color: var(--dsw-alias-state-warn-primary); }
.damping-context-cmd-st-run { color: var(--dsw-alias-brand-primary); animation: damping-context-cmd-pulse 1.6s ease-in-out infinite; }
@keyframes damping-context-cmd-pulse { 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) { .damping-context-cmd-st-run { animation: none; } }
.damping-context-cmd-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.damping-context-cmd-cmd { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 500; line-height: 16px; }
.damping-context-cmd-desc { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 500; line-height: 16px; }
.damping-context-cmd-toggle.damping-context-cmd-toggle-desc { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto auto; grid-template-rows: 16px 14px; column-gap: 7px; row-gap: 2px; }
.damping-context-cmd-toggle-desc .damping-context-br-chev { grid-column: 1; grid-row: 1 / span 2; align-self: center; }
.damping-context-cmd-toggle-desc .damping-context-cmd-st { grid-column: 2; grid-row: 1 / span 2; align-self: center; }
.damping-context-cmd-toggle-desc .damping-context-cmd-copy { display: contents; }
.damping-context-cmd-toggle-desc .damping-context-cmd-desc { grid-column: 3 / 5; grid-row: 1; }
.damping-context-cmd-toggle-desc .damping-context-cmd-cmd { grid-column: 3; grid-row: 2; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 400; line-height: 14px; }
.damping-context-cmd-toggle-desc .damping-context-cmd-badges { grid-column: 4; grid-row: 2; align-self: center; gap: 6px; }
.damping-context-cmd-toggle-desc .damping-context-cmd-badge { padding: 0; border: 0; background: transparent; line-height: 14px; }
.damping-context-cmd-toggle-desc .damping-context-cmd-dur { grid-column: 5; grid-row: 1; line-height: 16px; }
.damping-context-cmd-tool { font-size: 12px; font-weight: 600; padding: 0 5px; margin-right: 5px; border-radius: 4px; background: var(--dsw-alias-bg-layer-1); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); font-family: inherit; }
.damping-context-cmd-badges { flex: none; display: inline-flex; gap: 4px; }
.damping-context-cmd-badge { font-size: 12px; padding: 1px 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-1); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-context-cmd-badge-bg { color: var(--dsw-alias-brand-primary); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, transparent); }
@container damping-context-card (max-width: 520px) { .damping-context-cmd-badges { display: none; } }
.damping-context-cmd-dur { flex: none; min-width: 52px; text-align: right; font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
.damping-context-cmd-dur-1 { color: var(--dsw-alias-label-primary); }
.damping-context-cmd-dur-2 { color: var(--dsw-alias-state-warn-primary); }
.damping-context-cmd-dur-3 { color: var(--dsw-alias-state-warn-primary); font-weight: 700; }
.damping-context-cmd-dur-run { color: var(--dsw-alias-brand-primary); }
.damping-context-cmd-time { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-cmd-time-link { flex: none; cursor: pointer; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; border-radius: 4px; padding: 0 3px; margin-right: -3px; }
.damping-context-cmd-time-link:hover { color: var(--dsw-alias-brand-primary); text-decoration: underline; text-underline-offset: 2px; }
.damping-context-cmd-detail { margin: 8px 8px 8px 15px; display: flex; flex-direction: column; gap: 8px; }
.damping-context-cmd-full { margin: 0; padding: 8px 10px; max-height: 220px; overflow-y: auto; font-family: inherit; font-size: 12px; line-height: 1.5; white-space: pre-wrap; word-break: break-all; color: var(--dsw-alias-label-primary); }
.damping-context-cmd-result-note { padding: 6px 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-cmd-detail-facts { display: flex; flex-wrap: wrap; gap: 4px 12px; padding: 6px 10px; border-top: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); font-size: 12px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.damping-context-cmd-detail-facts em { font-style: normal; color: var(--dsw-alias-state-warn-primary); margin-left: 4px; }
.damping-context-cmd-fact-cwd { max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@container damping-context-card (max-width: 719px) { .damping-context-cmd-body { display: flex; flex-direction: column; } .damping-context-cmd-rail { flex: none; flex-direction: row; flex-wrap: wrap; gap: 8px 18px; } .damping-context-cmd-rail-sec { flex: 1 1 200px; } .damping-context-cmd-progs-list { max-height: 238px; } .damping-context-cmd-attn { display: none; } }
@container damping-context-card (max-width: 460px) { .damping-context-cmd-rail { display: none; } }
.damping-context-br-dna-ctl, .damping-context-br-base-ctl, .damping-context-br-mode-ctl { margin-left: 0; flex: none; }
.damping-context-br-mode-ctl .damping-context-gran-btn { transition: none; }
.damping-context-br-ctl { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
.damping-context-br { display: flex; flex-direction: column; min-height: 0; }
.damping-context-br-head { flex: none; }
.damping-context-br-scroll { flex: 1 1 auto; min-height: 28px; overflow-y: auto; overscroll-behavior-x: contain; }
.damping-context-br-head .damping-context-br-toolctl { margin-top: 10px; }
.damping-context-br-toolctl .damping-context-gran + .damping-context-gran { margin-left: 0; }
.damping-context-br-bar-dna .damping-context-stacked-seg { background-image: linear-gradient(to right, transparent calc(100% - min(0.5px, 12.5%)), var(--dsw-alias-bg-layer-1) 0); }
.damping-context-br-bar { display: flex; align-items: stretch; gap: 10px; }
.damping-context-br-bar-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.damping-context-br-map-btn { flex: none; display: flex; align-items: center; justify-content: center; width: 34px; height: auto; padding: 0; border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); cursor: pointer; transition: color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-br-map-btn svg { display: block; fill: none; stroke: currentColor; stroke-width: 1.2; }
.damping-context-br-map-btn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l4); background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-br-map-btn-on, .damping-context-br-map-btn-on:hover { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
.damping-context-br > .damping-context-viewmap { flex: none; min-height: 40px; max-height: calc(100% - 140px); }
.damping-context-viewmap { position: relative; height: 240px; margin-top: 8px; }
@container damping-context-card (max-width: 560px) { .damping-context-viewmap { height: 320px; } }
.damping-context-map-empty { margin-top: 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-map-cat { position: absolute; box-sizing: border-box; border: 1px solid color-mix(in srgb, var(--damping-context-map-c) 55%, transparent); border-radius: 6px; background: color-mix(in srgb, var(--damping-context-map-c) 6%, transparent); overflow: hidden; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-map-cat-open, .damping-context-map-cat-on { border-color: var(--damping-context-map-c); box-shadow: 0 0 0 1px var(--damping-context-map-c); }
.damping-context-map-cat-head { display: flex; align-items: center; gap: 6px; width: 100%; height: 16px; padding: 0 5px; border: 0; background: color-mix(in srgb, var(--damping-context-map-c) 16%, transparent); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; cursor: pointer; text-align: left; }
.damping-context-map-cat-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.damping-context-map-cat-head b { flex: none; font-weight: 400; color: var(--dsw-alias-label-secondary); }
.damping-context-map-block { position: absolute; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 1px; border: 1px solid color-mix(in srgb, var(--damping-context-map-c) 45%, transparent); border-radius: 4px; background: color-mix(in srgb, var(--damping-context-map-c) var(--damping-context-map-a, 20%), transparent); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; padding: 0 5px; cursor: pointer; overflow: hidden; text-align: left; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-map-block:hover, .damping-context-map-block:focus-visible, .damping-context-map-block-on { background: color-mix(in srgb, var(--damping-context-map-c) 55%, transparent); }
.damping-context-map-dim .damping-context-map-block:not(.damping-context-map-block-on):not(:hover) { opacity: 0.4; }
.damping-context-map-block:focus-visible, .damping-context-map-cat-head:focus-visible { outline: 1px solid var(--dsw-alias-brand-primary); outline-offset: -1px; z-index: 1; }
.damping-context-map-label { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.2; }
.damping-context-map-label em { font-style: normal; font-size: 12px; color: var(--dsw-alias-label-secondary); margin-left: 3px; }
.damping-context-map-num { font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.2; font-variant-numeric: tabular-nums; }
.damping-context-map-tip { display: flex; flex-direction: column; max-width: 240px; padding: 5px 8px; line-height: 1.45; white-space: nowrap; }
.damping-context-map-tip-on { opacity: 1; }
.damping-context-br-pick-wrap { flex: none; display: inline-flex; }
.damping-context-br-pick { display: inline-flex; align-items: center; justify-content: space-between; gap: 6px; box-sizing: border-box; min-width: 96px; max-width: 150px; height: 21px; font: inherit; font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); border-radius: 6px; padding: 0 6px; cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-br-pick:hover { border-color: var(--dsw-alias-label-secondary); }
.damping-context-br-pick-on { border-color: var(--dsw-alias-brand-primary); }
.damping-context-br-pick-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-br-pick > svg { flex: none; color: var(--dsw-alias-label-secondary); }
.damping-context-br-pick-pop { position: fixed; z-index: 300; display: flex; flex-direction: column; gap: 6px; box-sizing: border-box; width: max-content; min-width: min(96px, calc(100vw - 16px)); max-width: calc(100vw - 16px); padding: 6px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; box-shadow: var(--dsw-shadow-lv3, 0 2px 8px rgba(0, 0, 0, 0.18)); }
.damping-context-br-pick-pop > .damping-context-searchbox { flex: none; }
.damping-context-br-pick-search { padding: 4px 6px 4px 8px; font: inherit; font-size: 12px; color: var(--dsw-alias-label-primary); }
.damping-context-br-pick-list { display: flex; flex-direction: column; gap: 1px; max-height: 240px; overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; }
.damping-context-br-pick-list:focus { outline: none; }
.damping-context-br-pick-opt { flex: none; display: flex; align-items: center; gap: 4px; border: 0; border-radius: 5px; padding: 5px 7px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 16px; text-align: left; cursor: pointer; }
.damping-context-br-pick-opt:hover, .damping-context-br-pick-opt-on { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-br-pick-tick { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 12px; height: 12px; color: var(--dsw-alias-brand-primary); }
.damping-context-br-pick-opt-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-br-pick-empty { flex: 1; display: flex; align-items: center; justify-content: center; padding: 12px 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-br-meta { display: flex; flex-wrap: wrap; gap: 6px 16px; color: var(--dsw-alias-label-secondary); }
.damping-context-br-meta b { color: var(--dsw-alias-label-primary); }
.damping-context-br-meta .damping-context-est { margin-left: auto; }
.damping-context-br-note { margin-top: 8px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-br-pending { flex: none; width: 14px; height: 12px; line-height: 12px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-br-retry { border: 0; background: transparent; padding: 0; color: var(--dsw-alias-brand-primary); font: inherit; font-size: 12px; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; transition: filter var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-br-cats { margin-top: 10px; display: flex; flex-direction: column; gap: 4px; }
.damping-context-br-flat { margin-top: 10px; display: flex; flex-direction: column; }
.damping-context-br-rows { display: flex; flex-direction: column; flex: none; }
.damping-context-br-pos { flex: none; font-size: 12px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.damping-context-br-cat { border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 8px; background: var(--damping-context-subpanel-bg); overflow: clip; }
.damping-context-br-cat-empty { opacity: 0.55; }
.damping-context-br-cat-row { --damping-context-cat-tint: linear-gradient(118deg, color-mix(in srgb, var(--damping-context-cat-hue, transparent) 9%, transparent), transparent 52%, color-mix(in srgb, var(--damping-context-cat-hue, transparent) 10%, transparent)); display: flex; flex-wrap: nowrap; align-items: center; gap: 8px; width: 100%; border: 0; background: var(--damping-context-cat-tint), transparent; color: var(--dsw-alias-label-primary); font: inherit; padding: 7px 10px; cursor: pointer; text-align: left; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-br-cat-on { background: var(--damping-context-cat-tint), var(--dsw-alias-interactive-bg-hover); }
.damping-context-br-cat-on i { box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary); }
.damping-context-br-cat-open { background: var(--damping-context-cat-tint), var(--dsw-alias-interactive-bg-hover); }
.damping-context-br-cat-row i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; flex: none; transition: box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-br-cat-label { font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-br-cat-count { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
.damping-context-br-count-grp { flex: 1; min-width: 0; display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px; row-gap: 2px; }
.damping-context-br-chev { flex: none; width: 12px; height: 14px; display: flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary); }
.damping-context-br-chev::before { content: ''; width: 5px; height: 5px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(-45deg); transition: transform var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-br-chev-on::before { transform: rotate(45deg); }
.damping-context-br-tokens, .damping-context-br-filter-stat { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-br-filter-stat { font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-br-delta, .damping-context-br-tdelta { flex: none; font-size: 12px; font-weight: 600; padding: 0 5px; border-radius: 4px; white-space: nowrap; }
.damping-context-br-delta-up, .damping-context-br-tdelta-up { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 15%, transparent); }
.damping-context-br-delta-down, .damping-context-br-tdelta-down { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 15%, transparent); }
.damping-context-br-tokens-grp { flex: none; min-width: 0; display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px; row-gap: 2px; }
.damping-context-br-pct { flex: none; width: 36px; text-align: right; color: var(--dsw-alias-label-secondary); font-size: 12px; }
@container damping-context-card (max-width: 430px) { .damping-context-br-cat-row.damping-context-br-cat-diff { display: grid; grid-template-columns: 12px 8px minmax(0, 1fr) auto auto auto auto auto auto; grid-template-areas: "chev color label label label label label label label" ". . count cup cdown tup tdown tokens pct"; column-gap: 4px; row-gap: 4px; align-items: center; } .damping-context-br-cat-row.damping-context-br-cat-diff > .damping-context-br-chev { grid-area: chev; } .damping-context-br-cat-row.damping-context-br-cat-diff > i { grid-area: color; } .damping-context-br-cat-row.damping-context-br-cat-diff > .damping-context-br-cat-label { grid-area: label; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-count-grp, .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-tokens-grp { display: contents; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-cat-count { grid-area: count; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-delta-up { grid-area: cup; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-delta-down { grid-area: cdown; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-tdelta-up { grid-area: tup; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-tdelta-down { grid-area: tdown; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-tokens { grid-area: tokens; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-pct { grid-area: pct; } }
@container damping-context-card (max-width: 340px) { .damping-context-br-cat-row.damping-context-br-cat-diff { grid-template-columns: 12px 8px minmax(0, 1fr) auto auto auto; grid-template-areas: "chev color label label label label" ". . count cup cdown pct" ". . tup tdown tokens pct"; column-gap: 2px; } .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-delta, .damping-context-br-cat-row.damping-context-br-cat-diff .damping-context-br-tdelta { padding: 0 3px; } }
.damping-context-br-body { border-top: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); padding: 4px 6px; display: flex; flex-direction: column; gap: 2px; }
.damping-context-br-elem { border-radius: 6px; padding-bottom: 2px; }
.damping-context-br-elem:nth-child(odd of .damping-context-br-elem):not(.damping-context-br-elem-on) { background: var(--damping-context-list-stripe); }
.damping-context-br-elem-on { background: var(--dsw-alias-interactive-bg-active); }
.damping-context-br-elem-row { display: flex; align-items: center; gap: 8px; width: 100%; border: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; padding: 5px 6px; cursor: pointer; text-align: left; border-radius: 6px; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-br-err-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-error-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
.damping-context-br-tag { min-width: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 4px; padding: 0 6px; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-br-tags { min-width: 0; display: inline-flex; align-items: center; gap: 4px; }
.damping-context-br-tool-plugin { font-size: 12px; border-radius: 6px; color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); border-color: transparent; }
.damping-context-br-preview { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-br-time { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
.damping-context-br-time-pending { text-decoration: underline dotted; text-underline-offset: 2px; }
.damping-context-br-elem-echo > .damping-context-br-elem-row { background-color: var(--dsw-alias-interactive-bg-hover); }
.damping-context-br-hits { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-br-content { padding: 2px 6px 8px 26px; display: flex; flex-direction: column; gap: 6px; }
.damping-context-br-dim { color: var(--dsw-alias-label-secondary); }
.damping-context-sys-document { display: flex; flex-direction: column; gap: 2px; }
.damping-context-sys-document-body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.damping-context-sys-document-head { position: sticky; top: 0; z-index: 4; display: flex; flex-direction: column; gap: 4px; margin-bottom: 0; padding: 3px 0 5px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: var(--damping-context-subpanel-bg); }
.damping-context-sys-document-head > div:first-child { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
.damping-context-sys-document-head strong { color: var(--dsw-alias-label-primary); font-size: 12px; }
.damping-context-sys-document-count { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-sys-find-nav { display: inline-flex; align-items: center; gap: 2px; }
.damping-context-sys-find-nav .damping-context-find-count { white-space: nowrap; }
.damping-context-sys-document .damping-context-searchbox-with-tools { display: flex; align-items: center; flex: 1 1 190px; min-width: min(190px, 100%); border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: var(--dsw-alias-bg-layer-2); }
.damping-context-sys-document .damping-context-searchbox-with-tools:focus-within { border-color: var(--dsw-alias-state-business-primary); }
.damping-context-sys-document .damping-context-searchbox-with-tools > input { flex: 1 1 auto; min-width: 0; box-sizing: border-box; border: 0; background: transparent; padding: 3px 8px; }
.damping-context-sys-document .damping-context-searchbox-tools { position: static; display: inline-flex; align-items: center; gap: 3px; flex: none; padding-right: 5px; }
.damping-context-sys-document .damping-context-searchbox-tools .damping-context-searchbox-x { position: static; transform: none; flex: none; }
.damping-context-sys-document .damping-context-searchbox-tools .damping-context-searchbox-x::after { display: none; }
.damping-context-sys-block { position: relative; min-width: 0; padding: 2px 2px 2px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); border-left: 1px solid var(--dsw-alias-border-l2); }
.damping-context-sys-block:last-child { border-bottom: 0; }
.damping-context-sys-changed { border-left: 2px solid var(--damping-context-sys-accent); background: linear-gradient(100deg, color-mix(in srgb, var(--damping-context-sys-accent) 5%, transparent), transparent 58%); }
.damping-context-sys-flat { padding: 2px 0 0; border-bottom: 0; border-left: 0; }
.damping-context-sys-block-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: flex-end; gap: 2px 6px; min-height: 14px; margin-top: 1px; text-align: right; }
.damping-context-sys-block-name { flex: 0 1 auto; min-width: 0; overflow-wrap: anywhere; color: color-mix(in srgb, var(--damping-context-sys-accent) 72%, var(--dsw-alias-label-primary)); font: 12px/1.45 ui-monospace, monospace; }
.damping-context-sys-block-seq { min-width: 0; overflow-wrap: anywhere; color: var(--dsw-alias-label-secondary); font: 12px/1.45 ui-monospace, monospace; }
.damping-context-sys-block-stats { color: var(--dsw-alias-label-secondary); font: 12px/1.45 ui-monospace, monospace; white-space: nowrap; font-variant-numeric: tabular-nums; }
.damping-context-sys-block-change { flex: none; padding: 1px 5px; border-radius: 4px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.4; white-space: nowrap; }
.damping-context-sys-changed .damping-context-sys-block-change { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 85%, var(--dsw-alias-label-primary)); }
.damping-context-sys-removed .damping-context-sys-block-change { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 85%, var(--dsw-alias-label-primary)); }
.damping-context-sys-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.damping-context-sys-markdown { padding: 0; max-height: none; overflow: visible; color: var(--dsw-alias-label-primary); }
.damping-context-sys-markdown > div { color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.58; }
.damping-context-sys-markdown div p { margin: 0 0 2px; color: var(--dsw-alias-label-primary); }
.damping-context-sys-markdown div p:last-child { margin-bottom: 0; }
.damping-context-sys-markdown div :is(li, blockquote) { color: var(--dsw-alias-label-primary); }
.damping-context-sys-markdown div :is(h1, h2, h3, h4, h5, h6) { margin: 4px 0 2px; color: var(--dsw-alias-label-primary); line-height: 1.4; }
.damping-context-sys-markdown div h1 { font-size: 20px; }
.damping-context-sys-markdown div h2 { font-size: 17px; }
.damping-context-sys-markdown div h3 { font-size: 15px; }
.damping-context-sys-markdown div h4 { font-size: 14px; }
.damping-context-sys-markdown div :is(h5, h6) { font-size: 13px; }
.damping-context-sys-markdown div :is(ul, ol) { margin: 3px 0 5px; }
pre.damping-context-sys-text { margin: 0; padding: 0; max-height: none; overflow: visible; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--dsw-alias-label-primary); font: 12px/1.55 ui-monospace, monospace; }
.damping-context-sys-diff { min-width: 0; }
.damping-context-sys-line { display: grid; grid-template-columns: 12px minmax(0, 1fr); gap: 4px; padding: 1px 5px 1px 0; border-radius: 4px; white-space: pre-wrap; overflow-wrap: anywhere; font: 12px/1.55 ui-monospace, monospace; }
.damping-context-sys-md .damping-context-sys-line { font-family: inherit; font-size: 13px; line-height: 1.58; }
.damping-context-sys-line-sign { font: inherit; user-select: none; }
.damping-context-sys-line-text { min-width: 0; overflow-wrap: anywhere; }
.damping-context-sys-line-text > div { font: inherit; }
.damping-context-sys-line-text div p { margin: 0; }
.damping-context-sys-line-text :is(h1, h2, h3, h4, h5, h6) { margin: 2px 0; line-height: 1.4; }
.damping-context-sys-line-text div h1 { font-size: 20px; }
.damping-context-sys-line-text div h2 { font-size: 17px; }
.damping-context-sys-line-text div h3 { font-size: 15px; }
.damping-context-sys-line-text div h4 { font-size: 14px; }
.damping-context-sys-line-text div :is(h5, h6) { font-size: 13px; }
.damping-context-sys-blank { display: block; height: 8px; }
.damping-context-sys-del { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 5%, transparent); color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 85%, var(--dsw-alias-label-primary)); }
.damping-context-sys-del del { padding: 0 2px; border-radius: 3px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent); text-decoration: line-through; }
.damping-context-sys-ins { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 5%, transparent); color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 85%, var(--dsw-alias-label-primary)); }
.damping-context-sys-ins ins { padding: 0 2px; border-radius: 3px; background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 15%, transparent); text-decoration: none; }
.damping-context-sys-same { color: var(--dsw-alias-label-primary); }
.damping-context-sys-notice { margin: 1px 0 0 16px; padding-left: 6px; border-left: 2px solid var(--dsw-alias-border-l3); color: var(--dsw-alias-label-secondary); font: 12px/1.45 ui-monospace, monospace; }
.damping-context-sys-reset { padding: 4px 6px; border-left: 2px solid var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, transparent); color: var(--dsw-alias-label-secondary); font: 12px/1.45 ui-monospace, monospace; }
.damping-context-sys-removed { opacity: .82; }
.damping-context-rich-copy-failed, .damping-context-rich-copy-failed:hover { color: var(--dsw-alias-state-error-primary); }
.damping-context-sys-badge { float: right; margin: 0 0 2px 6px; padding: 0 3px; border-radius: 3px; background: color-mix(in srgb, var(--damping-context-sys-accent) 9%, transparent); color: color-mix(in srgb, var(--damping-context-sys-accent) 70%, var(--dsw-alias-label-secondary)); font: 12px/1.4 ui-monospace, monospace; font-variant-numeric: tabular-nums; user-select: none; }
@container damping-context-card (max-width: 560px) { .damping-context-sys-document-head { gap: 4px; } .damping-context-sys-block { padding: 2px 1px 2px 7px; } .damping-context-sys-block-head { gap: 2px 5px; } }
@media (pointer: coarse) { .damping-context-sys-document .damping-context-find-btn, .damping-context-sys-document .damping-context-rich-copy, .damping-context-sys-document .damping-context-searchbox-x { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; min-width: 24px; min-height: 24px; } }
.damping-context-ts-card { background: var(--damping-context-subpanel-bg); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 6px; overflow: hidden; min-width: 0; }
.damping-context-ts-card-head { display: flex; align-items: center; gap: 8px; padding: 6px 10px; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); border-bottom: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); }
.damping-context-ts-card-head-wrap { flex-wrap: wrap; }
.damping-context-ts-card-head b { color: var(--dsw-alias-label-primary); }
.damping-context-ts-call-name { font-size: 13px; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-ts-card-head-note { flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 400; color: var(--dsw-alias-label-primary); }
.damping-context-ts-card-count { margin-left: auto; }
.damping-context-ts-card-right { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; }
.damping-context-ts-card-meta { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 400; white-space: nowrap; font-variant-numeric: tabular-nums; }
.damping-context-ts-call-state { flex: none; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; line-height: 1; padding: 2px 7px; border-radius: 999px; white-space: nowrap; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); }
.damping-context-ts-call-state i { flex: none; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.damping-context-ts-call-ok { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.damping-context-ts-call-err { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.damping-context-ts-desc-body { margin: 0; padding: 8px 10px; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; max-height: 320px; overflow-y: auto; scrollbar-width: thin; }
.damping-context-ts-lines { counter-reset: damping-context-line; }
.damping-context-ts-line { display: block; position: relative; padding-left: 26px; }
.damping-context-ts-line::before { content: counter(damping-context-line); counter-increment: damping-context-line; position: absolute; left: 0; width: 20px; padding-right: 6px; text-align: right; color: var(--dsw-alias-label-secondary); font-size: 12px; user-select: none; }
.damping-context-ts-line:empty::after { content: '\\200B'; }
.damping-context-ts-param-row { display: grid; grid-template-columns: minmax(0, 140px) minmax(0, 90px) 56px minmax(0, 1fr); column-gap: 10px; row-gap: 2px; padding: 6px 10px; border-top: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); font-size: 12px; align-items: baseline; }
.damping-context-ts-param-row:first-of-type { border-top: 0; }
.damping-context-ts-param-name { font-weight: 600; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-ts-param-type { color: var(--dsw-alias-label-secondary); font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-ts-param-req { color: var(--dsw-alias-state-warn-primary); font-size: 12px; font-weight: 600; }
.damping-context-ts-param-req-off { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-ts-param-desc { grid-column: 1 / -1; color: var(--dsw-alias-label-secondary); line-height: 1.5; overflow-wrap: anywhere; }
.damping-context-ts-params-empty { padding: 8px 10px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-ts-arg-row { display: grid; grid-template-columns: minmax(0, 96px) 1fr; column-gap: 12px; padding: 6px 10px; border-top: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); font-size: 12px; align-items: start; }
.damping-context-ts-arg-row:first-of-type { border-top: 0; }
.damping-context-ts-arg-row .damping-context-ts-param-name { overflow: visible; text-overflow: unset; white-space: normal; overflow-wrap: anywhere; }
.damping-context-ts-arg-val { color: var(--dsw-alias-label-primary); font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; max-height: 200px; overflow-y: auto; scrollbar-width: thin; }
.damping-context-ts-json { display: flex; flex-direction: column; gap: 4px; }
.damping-context-ts-json-toggle { align-self: flex-start; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; padding: 0; cursor: pointer; transition: color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-rich-copy, .damping-context-find-btn { display: inline-flex; align-items: center; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); padding: 2px; border-radius: 5px; cursor: pointer; transition: color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-rich-copy:hover, .damping-context-find-btn:hover { color: var(--dsw-alias-label-primary); }
.damping-context-rich-copy-on, .damping-context-rich-copy-on:hover { color: var(--dsw-alias-state-success-primary); }
.damping-context-find-btn:disabled { opacity: 0.4; cursor: default; }
.damping-context-find-btn:disabled:hover { color: var(--dsw-alias-label-secondary); }
.damping-context-find-btn-on, .damping-context-find-btn-on:hover { color: var(--dsw-alias-label-primary); }
.damping-context-find { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border-bottom: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); }
.damping-context-find-count { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.damping-context-find-mark { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #eab308) 55%, transparent); color: var(--dsw-alias-label-primary); border-radius: 2px; }
.damping-context-find-mark-on { background: var(--dsw-alias-state-warn-primary, #eab308); color: var(--dsw-alias-label-primary-foreground, #fff); }
.damping-context-ts-desc-md { padding: 4px 10px; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 1.55; word-break: break-word; overflow-wrap: anywhere; min-width: 0; max-height: 320px; overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; }
.damping-context-ts-desc-json { max-height: 320px; overflow-y: auto; scrollbar-width: thin; }
.damping-context-ts-desc-json [role=treeitem][aria-expanded="true"] > [class*="_summary"] > :is([class*="_preview"], [class*="_punctuation"]) { display: none; }
.damping-context-ts-desc-md > div { font-size: 13px; line-height: 1.55; }
.damping-context-ts-desc-md div :is(h1, h2, h3, h4, h5, h6) { font-size: 13px; font-weight: 600; margin: 10px 0 4px; }
.damping-context-ts-desc-md div p { margin: 6px 0; white-space: pre-line; }
.damping-context-ts-desc-md div p br { display: none; }
.damping-context-ts-desc-md div pre { margin: 6px 0; white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; }
.damping-context-ts-desc-md div :not(pre) > code { font-size: 1em !important; line-height: 1.3; padding: 1px 5px; box-decoration-break: clone; }
.damping-context-ts-desc-md div table code { font-size: inherit; }
.damping-context-att-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 8px 10px; }
.damping-context-att-item { position: relative; display: flex; gap: 8px; align-items: center; min-width: 0; width: 100%; box-sizing: border-box; padding: 6px; border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); border-radius: 8px; background: transparent; font: inherit; text-align: left; cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-att-item:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.damping-context-att-item-failed { border-color: var(--dsw-alias-state-error-primary, var(--dsw-alias-border-l2)); }
.damping-context-att-thumb { position: relative; width: 64px; height: 64px; flex: none; padding: 0; display: flex; align-items: center; justify-content: center; border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); border-radius: 6px; overflow: hidden; background: var(--dsw-alias-bg-layer-1); }
.damping-context-att-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.damping-context-att-ph, .damping-context-att-err { font-size: 12px; color: var(--dsw-alias-label-secondary); text-align: center; padding: 2px; }
.damping-context-att-err { color: var(--dsw-alias-state-error-primary, var(--dsw-alias-label-secondary)); }
.damping-context-att-thumb-file { color: var(--dsw-alias-label-primary); }
.damping-context-att-ext { position: absolute; right: 2px; bottom: 2px; max-width: 46px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 3px; border-radius: 4px; background: var(--dsw-alias-bg-layer-1); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.damping-context-att-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.damping-context-att-name { font-size: 12px; color: var(--dsw-alias-label-primary); line-height: 1.3; overflow-wrap: anywhere; word-break: break-word; }
.damping-context-att-row { font-size: 12px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.damping-context-att-row-label { display: inline-block; min-width: 3.2em; font-weight: 400; }
.damping-context-att-fail { font-size: 12px; color: var(--dsw-alias-state-error-primary, var(--dsw-alias-label-secondary)); }
.damping-context-att-hint { position: absolute; inset: 0; z-index: 1; border-radius: inherit; display: grid; place-items: center; padding: 2px; box-sizing: border-box; opacity: 0; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); pointer-events: none; }
.damping-context-att-hint-label { max-width: 100%; padding: 2px 5px; border-radius: 999px; background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.62)); color: var(--dsw-alias-label-primary-foreground, #fff); font-size: 12px; line-height: 1.2; text-align: center; overflow-wrap: anywhere; box-shadow: var(--dsw-shadow-lv1, 0 1px 3px rgba(0, 0, 0, 0.35)); }
.damping-context-att-item:hover .damping-context-att-hint, .damping-context-att-item:focus-visible .damping-context-att-hint, .damping-context-att-hint-on { opacity: 1; }
@container damping-context-card (max-width: 480px) { .damping-context-att-grid { grid-template-columns: minmax(0, 1fr); } }
.damping-context-agents-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.damping-context-agents-chip { font-size: 12px; padding: 2px 8px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-agents-chip-on { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
.damping-context-agents-tools { display: flex; flex: 1 1 0; align-items: center; justify-content: flex-end; gap: 5px 9px; min-width: 0; }
.damping-context-agents-tools .damping-context-card-sub { margin-left: 0; }
.damping-context-agents-tools .damping-context-gran { flex: none; }
.damping-context-agents-stage { max-height: 560px; overflow: auto; overscroll-behavior-x: contain; margin: 0 -4px; padding: 0 4px; }
.damping-context-agents-stage-all { max-height: none; }
.damping-context-agents-toggle { font-family: inherit; cursor: pointer; color: var(--dsw-alias-brand-primary, var(--color-blue-500)); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, var(--color-blue-500)) 40%, transparent); background: color-mix(in srgb, var(--dsw-alias-brand-primary, var(--color-blue-500)) 8%, transparent); }
.damping-context-agents-toggle:hover { border-color: var(--dsw-alias-brand-primary, var(--color-blue-500)); }
.damping-context-agents-toggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, var(--color-blue-500)); outline-offset: 1px; }
.damping-context-agents-canvas { position: relative; margin: 0 auto; }
.damping-context-agents-links { position: absolute; inset: 0; pointer-events: none; }
.damping-context-agents-link { stroke-opacity: 0.45; transition: stroke-opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-agents-link-live { stroke-opacity: 0.85; }
.damping-context-agents-flow { stroke-linecap: round; stroke-dasharray: 2 7; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-agents-joint { opacity: 0.75; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-agents-focus .damping-context-agents-link { stroke-opacity: 0.1; }
.damping-context-agents-focus .damping-context-agents-flow { opacity: 0.1; }
.damping-context-agents-focus .damping-context-agents-joint { opacity: 0.12; }
.damping-context-agents-focus .damping-context-agents-on .damping-context-agents-link { stroke-opacity: 1; }
.damping-context-agents-focus .damping-context-agents-on .damping-context-agents-flow { opacity: 1; }
.damping-context-agents-focus .damping-context-agents-on .damping-context-agents-joint { opacity: 1; }
.damping-context-agent-card { position: absolute; height: 116px; padding: 7px 9px; box-sizing: border-box; display: flex; flex-direction: column; overflow: hidden; background: var(--damping-context-subpanel-bg); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 10px; outline: none; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), transform var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-agent-clickable { cursor: pointer; }
.damping-context-agent-card:hover, .damping-context-agent-card:focus-visible, .damping-context-agent-hover { border-color: var(--dsw-alias-label-secondary, var(--dsw-alias-border-l2)); box-shadow: 0 2px 10px color-mix(in srgb, var(--color-neutral-500) 22%, transparent); transform: translateY(-2px); }
.damping-context-agents-focus .damping-context-agent-card:not(.damping-context-agent-on) { opacity: 0.45; }
.damping-context-agent-card.damping-context-agent-dimmed { opacity: 0.55; }
.damping-context-agent-card.damping-context-agent-dimmed.damping-context-agent-hover { opacity: 1; }
.damping-context-agent-card:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, var(--color-blue-500)); outline-offset: 1px; }
.damping-context-agent-self { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, var(--color-blue-500)) 55%, var(--dsw-alias-border-l2)); }
.damping-context-agent-card-head { display: flex; align-items: flex-start; gap: 6px; }
.damping-context-agent-state { margin-top: 2px; }
.damping-context-agent-label { flex: 1; min-width: 0; font-size: 12px; font-weight: 650; line-height: 1.3; color: var(--dsw-alias-label-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-agent-duty { margin-top: 2px; font-size: 12px; line-height: 1.25; font-weight: 400; color: var(--dsw-alias-label-secondary); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.damping-context-agent-metric { display: flex; align-items: baseline; gap: 6px; margin-top: 4px; }
.damping-context-agent-tokens { font-size: 13px; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
.damping-context-agent-pct { flex: none; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.damping-context-agent-bar { display: flex; height: 7px; margin-top: 7px; border-radius: 4px; overflow: hidden; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 16%, transparent); }
.damping-context-agent-bar-seg { display: block; height: 100%; transform-origin: 0 50%; }
.damping-context-agent-meta { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; margin-top: auto; padding-top: 5px; font-size: 12px; line-height: 1.3; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.damping-context-agent-meta-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-agents-compact .damping-context-agent-card { height: 92px; padding: 5px 7px; border-radius: 8px; }
.damping-context-agents-compact .damping-context-agent-card-head { align-items: center; gap: 4px; }
.damping-context-agents-compact .damping-context-agent-state { margin-top: 0; }
.damping-context-agents-compact .damping-context-agent-label { font-size: 12px; }
.damping-context-agents-compact .damping-context-agent-duty { margin-top: 1px; font-size: 12px; line-height: 1.2; -webkit-line-clamp: 1; }
.damping-context-agents-compact .damping-context-agent-metric { margin-top: 3px; }
.damping-context-agents-compact .damping-context-agent-tokens { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.damping-context-agents-compact .damping-context-agent-bar { height: 4px; margin-top: 5px; }
.damping-context-agents-compact .damping-context-agent-meta { padding-top: 3px; font-size: 12px; }
.damping-context-agents-compact .damping-context-agents-badge { padding: 0 4px; font-size: 12px; }
.damping-context-agents-solo { padding: 4px 0 10px; }
.damping-context-agents-split { display: flex; gap: 10px; align-items: flex-start; }
.damping-context-agents-main { flex: 1 1 0; min-width: 0; }
.damping-context-agents-inspector.damping-context-inspector { flex: 0 0 300px; width: 300px; margin-top: 0; position: sticky; top: 8px; max-height: min(560px, 80vh); overflow-y: auto; }
@container damping-context-card (max-width: 720px) { .damping-context-agents-split { flex-direction: column; align-items: stretch; } .damping-context-agents-inspector.damping-context-inspector { flex: none; width: 100%; box-sizing: border-box; position: static; max-height: none; } }
.damping-context-col-graph { display: flex; flex-direction: column; }
.damping-context-col-graph > .damping-context-card { flex: 1 1 auto; }
.damping-context-col-graph .damping-context-agents { display: flex; flex-direction: column; }
.damping-context-col-graph .damping-context-agents-split { flex: 1 1 auto; align-items: stretch; min-height: 0; }
.damping-context-col-graph .damping-context-agents-main { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
.damping-context-col-graph .damping-context-agents-stage { flex: 1 1 auto; max-height: none; min-height: 0; }
.damping-context-col-graph .damping-context-agents-stage-tall { flex-basis: 560px; }
.damping-context-col-graph .damping-context-agents-stage-all { flex-basis: auto; }
.damping-context-agent-pinned { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, var(--color-blue-500)) 70%, var(--dsw-alias-border-l2)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary, var(--color-blue-500)) 35%, transparent); }
.damping-context-agents-chip-team { color: var(--dsw-alias-brand-primary, var(--color-blue-500)); border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, var(--color-blue-500)) 40%, transparent); }
.damping-context-inspector[data-pinned] { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, var(--color-blue-500)) 45%, var(--dsw-alias-border-l2)); }
.damping-context-inspector-head { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.damping-context-inspector-actions { margin-left: auto; display: inline-flex; gap: 6px; }
.damping-context-inspector-btn { border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l1)); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary, var(--color-blue-500)); font-size: 12px; line-height: 1.4; padding: 1px 8px; border-radius: 999px; cursor: pointer; font-family: inherit; }
.damping-context-inspector-btn:hover { border-color: var(--dsw-alias-brand-primary, var(--color-blue-500)); }
.damping-context-inspector-section { margin-top: 8px; padding-top: 7px; border-top: var(--damping-context-line-dashed, 1px dashed var(--dsw-alias-border-l2)); }
.damping-context-inspector-caption { font-size: 12px; font-weight: 600; letter-spacing: 0.02em; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); margin-bottom: 5px; }
.damping-context-inspector-member { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.damping-context-inspector-member-name { color: var(--dsw-alias-brand-primary, var(--color-blue-500)); }
.damping-context-agents-badge-err { color: var(--dsw-alias-state-error-primary, var(--color-red-500)); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, var(--color-red-500)) 40%, transparent); }
.damping-context-inspector-error { flex-basis: 100%; font-size: 12px; color: var(--dsw-alias-state-error-primary, var(--color-red-500)); overflow-wrap: anywhere; }
.damping-context-inspector-config { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.damping-context-inspector-prompt { font-size: 12px; line-height: 1.45; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
.damping-context-inspector-prompt-open { display: block; overflow: visible; }
.damping-context-inspector-section .damping-context-inspector-btn { margin-top: 4px; }
.damping-context-inspector-loading { margin-top: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-inspector-tasks, .damping-context-inspector-comms { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.damping-context-inspector-task { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--dsw-alias-label-primary); }
.damping-context-inspector-task-subject { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-inspector-comm { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 6px; font-size: 12px; }
.damping-context-inspector-comm-peer { border: 0; background: transparent; padding: 0; font: inherit; color: var(--dsw-alias-brand-primary, var(--color-blue-500)); cursor: pointer; }
.damping-context-inspector-comm-text { flex-basis: 100%; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; white-space: pre-wrap; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
.damping-context-agents-inspector { margin-top: 10px; padding: 7px 10px; border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 8px; background: var(--damping-context-subpanel-bg); font-size: 12px; }
.damping-context-agents-inspector-name { color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.damping-context-agents-badge { flex: none; font-size: 12px; padding: 1px 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-1); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l1)); color: var(--dsw-alias-label-secondary); }
.damping-context-agents-badge-on { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
.damping-context-agents-inspector-stats { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-agents-inspector-parts { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 6px; padding-top: 6px; border-top: var(--damping-context-line-dashed, 1px dashed var(--dsw-alias-border-l2)); font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-agents-part { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.damping-context-agents-part i { width: 7px; height: 7px; border-radius: 2px; }
.damping-context-agents-part em { font-style: normal; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); font-variant-numeric: tabular-nums; }
.damping-context-agents-legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0 0 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-agents-legend-item { display: inline-flex; align-items: center; gap: 5px; }
.damping-context-agents-legend-item i { width: 8px; height: 8px; border-radius: 2px; }
.damping-context-agents-legend-free { background: color-mix(in srgb, var(--dsw-alias-label-secondary) 18%, transparent); }
.damping-context-agents-legend-edge { width: 14px !important; height: 0 !important; border-radius: 0 !important; border-top: 2px dashed var(--dsw-alias-label-secondary); }
.damping-context-card-title-text { display: inline-flex; align-items: center; gap: 6px; }
.damping-context-card-title-text svg { flex: none; color: var(--dsw-alias-label-secondary); }
.damping-context-col-graph .damping-context-agents { --damping-context-fleet-tile-bg: color-mix(in srgb, var(--damping-context-control-track) 65%, var(--dsw-alias-bg-layer-1)); --damping-context-fleet-tile-hover: color-mix(in srgb, var(--dsw-alias-state-business-primary) 4%, var(--damping-context-fleet-tile-bg)); --damping-context-fleet-tile-selected: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); --damping-context-fleet-hover-border: color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, var(--dsw-alias-border-l2)); --damping-context-fleet-selected-border: color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, var(--dsw-alias-border-l2)); }
.damping-context-col-graph .damping-context-agents .damping-context-card-title { flex-wrap: wrap; }
.damping-context-col-graph .damping-context-agents .damping-context-card-sub { white-space: normal; overflow-wrap: anywhere; }
.damping-context-col-graph .damping-context-agent-card { --damping-context-fleet-tint: linear-gradient(118deg, color-mix(in srgb, var(--damping-context-member-hue, var(--dsw-alias-border-l2)) 9%, transparent), transparent 52%, color-mix(in srgb, var(--damping-context-member-hue, var(--dsw-alias-border-l2)) 10%, transparent)); background: var(--damping-context-fleet-tint), var(--damping-context-fleet-tile-bg); border-top: 2px solid var(--damping-context-member-hue, var(--dsw-alias-border-l2)); transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), transform var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-col-graph .damping-context-agent-card:hover { background: var(--damping-context-fleet-tint), var(--damping-context-fleet-tile-hover); border-color: var(--damping-context-fleet-hover-border); border-top-color: var(--damping-context-member-hue, var(--damping-context-fleet-hover-border)); box-shadow: var(--damping-context-shadow-hover, 0 2px 10px color-mix(in srgb, var(--color-neutral-500) 18%, transparent)); transform: translateY(-1px); }
.damping-context-col-graph .damping-context-agent-card:focus-visible, .damping-context-col-graph .damping-context-agent-hover { background: var(--damping-context-fleet-tint), var(--damping-context-fleet-tile-hover); border-color: var(--damping-context-fleet-hover-border); border-top-color: var(--damping-context-member-hue, var(--damping-context-fleet-hover-border)); box-shadow: none; transform: none; }
.damping-context-col-graph .damping-context-agent-card:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.damping-context-col-graph .damping-context-agent-card:is(.damping-context-agent-pinned, .damping-context-member-pinned) { background: var(--damping-context-fleet-tint), var(--damping-context-fleet-tile-selected); border-color: var(--damping-context-fleet-selected-border); border-top-color: var(--damping-context-member-hue, var(--damping-context-fleet-selected-border)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, transparent); }
.damping-context-col-graph .damping-context-agents-focus .damping-context-agent-card:not(.damping-context-agent-on) { opacity: 0.7; }
.damping-context-col-graph .damping-context-agents-focus .damping-context-agent-card.damping-context-agent-pinned { opacity: 1; }
.damping-context-fleet-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-bottom: 8px; }
.damping-context-fleet-filters { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 2px; border-radius: 7px; background: var(--damping-context-control-track); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); }
.damping-context-fleet-search { font: inherit; font-size: 12px; font-weight: 400; padding: 4px 9px; color: var(--dsw-alias-label-primary); }
.damping-context-comms { display: flex; flex-direction: column; gap: 7px; }
.damping-context-comms-avatar { display: inline-flex; align-items: center; justify-content: center; flex: none; border-radius: 50%; background: color-mix(in srgb, var(--damping-context-comms-hue) 15%, transparent); border: 1px solid color-mix(in srgb, var(--damping-context-comms-hue) 42%, transparent); color: color-mix(in srgb, var(--damping-context-comms-hue) 78%, var(--dsw-alias-label-primary)); overflow: hidden; font-weight: 700; line-height: 1; letter-spacing: 0.02em; white-space: nowrap; }
.damping-context-comms-avatar-sm { width: 22px; height: 22px; font-size: 12px; }
.damping-context-comms-avatar-md { width: 26px; height: 26px; font-size: 12px; }
.damping-context-comms-avatar-lg { width: 30px; height: 30px; font-size: 12px; }
.damping-context-comms-avatar-stack { flex-direction: column; gap: 1px; }
.damping-context-comms-avatar-condensed .damping-context-comms-avatar-text { font-size: 0.92em; }
.damping-context-comms-avatar-num { font-variant-numeric: tabular-nums; letter-spacing: 0; }
.damping-context-comms-avatar-self { box-shadow: 0 0 0 1.5px var(--dsw-alias-bg-layer-1), 0 0 0 2.5px color-mix(in srgb, var(--damping-context-comms-hue) 55%, transparent); }
.damping-context-comms-list { list-style: none; margin: 0; padding: 2px 2px 0; display: flex; flex-direction: column; gap: 6px; max-height: 560px; overflow-y: auto; scrollbar-width: thin; }
.damping-context-comms-event { --damping-context-kind: var(--dsw-alias-brand-primary, var(--color-blue-500)); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-left: 2px solid var(--damping-context-ch-a); border-right: 2px solid var(--damping-context-ch-b); border-radius: 9px; background: linear-gradient(100deg, color-mix(in srgb, var(--damping-context-ch-a) 4%, transparent), transparent 45%, color-mix(in srgb, var(--damping-context-ch-b) 5%, transparent)), var(--dsw-alias-bg-layer-1); transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-comms-kind-mailbox { --damping-context-kind: var(--color-purple-500, #a855f7); }
.damping-context-comms-kind-settled { --damping-context-kind: var(--dsw-alias-state-success-primary, var(--color-green-500)); }
.damping-context-comms-kind-delegation { --damping-context-kind: var(--color-teal-500, var(--dsw-alias-brand-primary)); }
.damping-context-comms-tone-warning { --damping-context-kind: var(--color-amber-500); }
.damping-context-comms-tone-error { --damping-context-kind: var(--dsw-alias-state-error-primary, var(--color-red-500)); }
.damping-context-comms-tone-done { --damping-context-kind: var(--dsw-alias-state-success-primary, var(--color-green-500)); }
.damping-context-comms-tone-idle { --damping-context-kind: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-comms-event:hover { border-top-color: color-mix(in srgb, var(--damping-context-kind) 32%, var(--dsw-alias-border-l2)); border-bottom-color: color-mix(in srgb, var(--damping-context-kind) 32%, var(--dsw-alias-border-l2)); background-color: var(--dsw-alias-interactive-bg-hover); }
.damping-context-comms-event-open { border-top-color: color-mix(in srgb, var(--damping-context-kind) 70%, var(--dsw-alias-border-l2)); border-bottom-color: color-mix(in srgb, var(--damping-context-kind) 70%, var(--dsw-alias-border-l2)); border-left-width: 3px; border-right-width: 3px; background-color: color-mix(in srgb, var(--damping-context-kind) 10%, var(--dsw-alias-bg-layer-1)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--damping-context-kind) 30%, transparent); }
.damping-context-comms-hit { display: block; width: 100%; padding: 8px 10px 7px; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.damping-context-comms-hit:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, var(--color-blue-500)); outline-offset: -2px; border-radius: 8px; }
.damping-context-comms-event-head { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 8px; }
.damping-context-comms-time { flex: none; font-size: 12px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); font-variant-numeric: tabular-nums; }
.damping-context-comms-flow { flex: 1 1 280px; min-width: 0; display: inline-flex; flex-wrap: wrap; align-items: center; gap: 3px 5px; }
.damping-context-comms-party { display: inline-flex; align-items: center; gap: 4px; min-width: 0; max-width: 100%; }
.damping-context-comms-party-name { min-width: 0; max-width: min(30ch, 46cqi); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 650; color: var(--dsw-alias-label-primary); }
.damping-context-comms-role { flex: none; font-size: 12px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-comms-arrow { flex: none; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); font-size: 12px; }
.damping-context-comms-kind { flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 1px 7px; border-radius: 999px; font-size: 12px; color: var(--damping-context-kind); background: color-mix(in srgb, var(--damping-context-kind) 9%, transparent); border: 1px solid color-mix(in srgb, var(--damping-context-kind) 32%, transparent); }
.damping-context-comms-chev { flex: none; display: inline-flex; align-items: center; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-comms-preview { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; margin-top: 3px; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; white-space: pre-wrap; }
.damping-context-comms-preview-text { white-space: normal; }
.damping-context-comms-outcome { display: inline-flex; align-items: center; gap: 5px; color: var(--damping-context-kind); font-weight: 650; font-size: 12px; }
.damping-context-comms-outcome + .damping-context-comms-preview-text { margin-left: 6px; }
.damping-context-comms-detail { margin: 0 8px 8px; padding: 9px 10px 10px; border-top: var(--damping-context-line-dashed, 1px dashed var(--dsw-alias-border-l2)); border-radius: 0 0 8px 8px; }
.damping-context-comms-detail-close { display: inline-flex; align-items: center; padding: 2px 7px; }
.damping-context-comms-detail-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 9px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-comms-detail-time, .damping-context-comms-detail-seq { font-variant-numeric: tabular-nums; }
.damping-context-comms-detail-log { min-width: 0; overflow-wrap: anywhere; }
.damping-context-comms-detail-actions { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; }
.damping-context-comms-detail-note { margin-top: 7px; padding: 6px 9px; border-radius: 0 6px 6px 0; border-left: 2px solid var(--color-amber-500); background: color-mix(in srgb, var(--color-amber-500) 8%, transparent); font-size: 12px; line-height: 1.45; color: var(--dsw-alias-label-secondary); }
.damping-context-comms-detail > .damping-context-comms-outcome { margin-top: 8px; font-size: 12px; }
.damping-context-comms-detail-loading { margin-top: 6px; font-size: 12px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-comms-detail-body { margin-top: 8px; padding: 8px 10px; max-height: 420px; overflow-y: auto; scrollbar-width: thin; border-radius: 8px; background: var(--dsw-alias-bg-layer-2); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); font-size: 12px; line-height: 1.55; }
.damping-context-comms-detail-body .damping-context-ts-desc-md { padding: 0; max-height: none; overflow: visible; }
.damping-context-comms-detail-tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 4px; margin-bottom: 6px; }
.damping-context-comms-detail-body > .damping-context-find { margin: 0 -10px 8px; }
.damping-context-comms-detail-empty { font-size: 12px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-comms-detail-section { margin-top: 9px; padding-top: 8px; border-top: var(--damping-context-line-dashed, 1px dashed var(--dsw-alias-border-l2)); }
.damping-context-comms-detail-caption { margin-bottom: 5px; font-size: 12px; font-weight: 650; letter-spacing: 0.02em; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-comms-detail-diagnostic { margin: 0; padding: 8px 9px; max-height: 220px; overflow: auto; border-radius: 0 6px 6px 0; border-left: 2px solid var(--dsw-alias-state-error-primary, var(--color-red-500)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary, var(--color-red-500)) 6%, transparent); font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; }
.damping-context-comms-participants { container: damping-context-comms-participants / inline-size; }
.damping-context-comms-people { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 26px; }
.damping-context-comms-people-self { grid-template-columns: minmax(0, 1fr); }
.damping-context-comms-person { position: relative; display: flex; flex-wrap: wrap; align-content: flex-start; align-items: center; gap: 6px 8px; min-width: 0; padding: 7px 8px; border-radius: 8px; border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); background: var(--dsw-alias-bg-layer-1); }
.damping-context-comms-party-from { border-top: 2px solid var(--damping-context-ch-a); }
.damping-context-comms-party-to { border-top: 2px solid var(--damping-context-ch-b); }
.damping-context-comms-party-to::before { content: '→'; position: absolute; left: -24px; top: 50%; transform: translateY(-50%); color: var(--damping-context-ch-a); font-size: 19px; font-weight: 650; line-height: 1; }
.damping-context-comms-person-direction { margin-bottom: 2px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); font-size: 12px; font-weight: 750; letter-spacing: .08em; text-transform: uppercase; }
.damping-context-comms-person-main { flex: 1 1 120px; min-width: 0; }
.damping-context-comms-person-name { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 12px; color: var(--dsw-alias-label-primary); }
.damping-context-comms-person-desc { margin-top: 2px; font-size: 12px; line-height: 1.4; color: var(--dsw-alias-label-secondary); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.damping-context-comms-person-actions { display: inline-flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px; margin-left: auto; }
.damping-context-comms-person-actions .damping-context-inspector-btn { display: inline-flex; align-items: center; padding: 2px 7px; }
.damping-context-comms-person-pin-on { border-color: var(--dsw-alias-brand-primary, var(--color-blue-500)); background: color-mix(in srgb, var(--dsw-alias-brand-primary, var(--color-blue-500)) 12%, transparent); }
.damping-context-comms-notes { display: flex; flex-wrap: wrap; gap: 3px 12px; font-size: 12px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
@container damping-context-comms-participants (width > 400px) { .damping-context-comms-people:not(.damping-context-comms-people-self) .damping-context-comms-person-actions { width: auto; justify-content: flex-end; margin-left: auto; } }
@container damping-context-comms-participants (width <= 400px) { .damping-context-comms-people { grid-template-columns: minmax(0, 1fr); gap: 16px; } .damping-context-comms-party-to::before { content: '↓'; left: 50%; top: -15px; transform: translateX(-50%); } }
@container damping-context-card (max-width: 620px) { .damping-context-comms-time { order: 1; } .damping-context-comms-kind { order: 1; margin-left: auto; } .damping-context-comms-chev { order: 1; } .damping-context-comms-flow { order: 2; flex-basis: 100%; } .damping-context-comms-party-name { max-width: min(22ch, 52cqi); } .damping-context-comms-list { max-height: 460px; } .damping-context-comms-detail-body { max-height: 330px; } .damping-context-comms-person-actions { width: 100%; justify-content: flex-start; margin-left: 36px; } }
@media (prefers-reduced-motion: reduce) { .damping-context-col-graph .damping-context-agent-card { transition: none; } .damping-context-col-graph .damping-context-agent-card:hover { transform: none; } }
.damping-context-inspector-member-desc { margin-top: 4px; font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.damping-context-inspector-task-link { border: 0; background: transparent; padding: 0; font: inherit; text-align: left; color: var(--dsw-alias-label-primary); cursor: pointer; }
.damping-context-inspector-task-link:hover { color: var(--dsw-alias-brand-primary, var(--color-blue-500)); }
.damping-context-inspector-reply { font-size: 12px; line-height: 1.45; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
.damping-context-inspector-reply-time { margin-left: 6px; font-weight: 400; font-variant-numeric: tabular-nums; }
.damping-context-root:has(> .damping-context-pulse) { padding: 10px; }
.damping-context-pulse { --damping-context-pulse-violet: var(--color-violet-500, var(--dsw-alias-state-business-primary)); --damping-context-pulse-cyan: var(--color-teal-500, var(--dsw-alias-brand-primary)); --damping-context-pulse-line: color-mix(in srgb, var(--damping-context-pulse-violet) 22%, var(--dsw-alias-border-l2)); container: pulse / inline-size; display: flex; flex-direction: column; gap: 10px; min-width: 0; color: var(--dsw-alias-label-primary); }
.damping-context-pulse *, .damping-context-pulse *::before, .damping-context-pulse *::after { box-sizing: border-box; }
.damping-context-pulse button { min-width: 0; }
.damping-context-pulse button:focus-visible { outline: 2px solid var(--damping-context-pulse-cyan); outline-offset: 2px; }
.damping-context-pulse-header { position: relative; display: grid; grid-template-columns: minmax(210px, 1fr) auto; gap: 10px 20px; min-width: 0; padding: 15px 16px 13px; overflow: hidden; border: 1px solid var(--damping-context-pulse-line); border-radius: 14px; background: radial-gradient(circle at 8% 0%, color-mix(in srgb, var(--damping-context-pulse-violet) 14%, transparent), transparent 42%), linear-gradient(115deg, color-mix(in srgb, var(--damping-context-pulse-cyan) 5%, transparent), transparent 55%), var(--dsw-alias-bg-layer-1); box-shadow: 0 8px 28px color-mix(in srgb, var(--damping-context-pulse-violet) 7%, transparent); }
.damping-context-pulse-header::after { content: ''; position: absolute; inset: auto 0 0; height: 2px; background: linear-gradient(90deg, var(--damping-context-pulse-violet), var(--damping-context-pulse-cyan), transparent 88%); opacity: 0.72; }
.damping-context-pulse-heading { min-width: 0; }
.damping-context-pulse-eyebrow { color: var(--damping-context-pulse-violet); font-size: 12px; font-weight: 750; letter-spacing: 0.18em; }
.damping-context-pulse-title-row { display: flex; align-items: center; gap: 9px; min-width: 0; margin-top: 3px; }
.damping-context-pulse-title-row h2 { flex: none; margin: 0; font-size: 21px; line-height: 1.2; letter-spacing: -0.025em; }
.damping-context-pulse-heading p { margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
.damping-context-pulse-beacon { display: inline-flex; align-items: center; gap: 2px; height: 20px; }
.damping-context-pulse-beacon i { display: block; width: 3px; border-radius: 3px; background: linear-gradient(var(--damping-context-pulse-cyan), var(--damping-context-pulse-violet)); animation: damping-context-pulse-beacon 1.8s ease-in-out infinite; }
.damping-context-pulse-beacon i:nth-child(1) { height: 8px; }
.damping-context-pulse-beacon i:nth-child(2) { height: 18px; animation-delay: 0.18s; }
.damping-context-pulse-beacon i:nth-child(3) { height: 12px; animation-delay: 0.36s; }
@keyframes damping-context-pulse-beacon { 0%, 100% { transform: scaleY(0.65); opacity: 0.55; } 50% { transform: scaleY(1); opacity: 1; } }
.damping-context-pulse-stats { display: grid; grid-template-columns: repeat(4, minmax(62px, 1fr)); gap: 6px; margin: 0; align-self: start; }
.damping-context-pulse-stat { min-width: 0; padding: 7px 9px 6px; border: 1px solid color-mix(in srgb, var(--damping-context-pulse-violet) 13%, var(--dsw-alias-border-l2)); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent); }
.damping-context-pulse-stat dt { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
.damping-context-pulse-stat dd { margin: 1px 0 0; font-size: 20px; line-height: 1.1; font-weight: 720; font-variant-numeric: tabular-nums; }
.damping-context-pulse-stat-running dd { color: var(--damping-context-pulse-cyan); }
.damping-context-pulse-stat-messages dd { color: var(--damping-context-pulse-violet); }
.damping-context-pulse-selection { display: inline-flex; flex: 0 1 auto; align-items: center; gap: 5px; min-width: 0; height: 24px; padding: 0 8px 0 2px; border: 1px solid color-mix(in srgb, var(--damping-context-pulse-violet) 38%, var(--dsw-alias-border-l2)); border-radius: 999px; background: color-mix(in srgb, var(--damping-context-pulse-violet) 8%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; cursor: pointer; }
.damping-context-pulse-selection .damping-context-comms-avatar { flex: none; }
.damping-context-pulse-selection-label { flex: 0 1 auto; display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; }
.damping-context-pulse-selection-prefix { flex: none; color: var(--dsw-alias-label-secondary); }
.damping-context-pulse-selection-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-pulse-selection b { flex: none; color: var(--damping-context-pulse-violet); font-size: 14px; }
.damping-context-pulse-main { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; min-width: 0; }
.damping-context-pulse-boards { container: pulse / inline-size; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.damping-context-pulse-main .damping-context-col-graph, .damping-context-pulse-boards > .damping-context-card { min-width: 0; }
.damping-context-pulse-main .damping-context-col-graph > .damping-context-card, .damping-context-pulse-boards > .damping-context-card { margin-bottom: 0; }
.damping-context-pulse-timeline, .damping-context-pulse-tasks, .damping-context-pulse-events { min-width: 0; border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
.damping-context-pulse-events { max-height: 620px; }
.damping-context-pulse-graph-skel { height: 100%; min-height: 413px; }
.damping-context-pulse-board-skel { height: 413px; }
.damping-context-pulse-events-skel { height: 620px; }
.damping-context-pulse-timeline, .damping-context-pulse-tasks { display: flex; flex-direction: column; max-height: 413px; }
.damping-context-pulse-timeline > .damping-context-card-title, .damping-context-pulse-tasks > .damping-context-card-title, .damping-context-pulse-tasks > .damping-context-pulse-work-warning { flex: none; }
.damping-context-pulse-timeline.damping-context-card > .damping-context-card-title { margin-bottom: 0; padding-bottom: 10px; border-bottom: 0; }
.damping-context-pulse-timeline .damping-context-card-title, .damping-context-pulse-tasks .damping-context-card-title, .damping-context-pulse-events .damping-context-card-title { flex-wrap: wrap; gap: 5px 9px; }
.damping-context-pulse-card-tools { display: flex; flex: 1 1 auto; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 5px 9px; min-width: 0; }
.damping-context-pulse-card-tools .damping-context-card-sub { margin-left: 0; }
.damping-context-pulse-timeline .damping-context-card-title-text svg { color: var(--damping-context-pulse-violet); }
.damping-context-pulse-tasks .damping-context-card-title-text svg, .damping-context-pulse-events .damping-context-card-title-text svg { color: var(--damping-context-pulse-cyan); }
.damping-context-pulse-quiet { padding: 3px 8px; border: 1px dashed var(--damping-context-pulse-line); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.damping-context-pulse-quiet:hover, .damping-context-pulse-quiet[aria-pressed='true'] { color: var(--damping-context-pulse-violet); border-style: solid; background: color-mix(in srgb, var(--damping-context-pulse-violet) 7%, transparent); }
.damping-context-pulse-task-filter { --damping-context-task-hue: var(--damping-context-pulse-violet); display: inline-flex; align-items: center; flex: none; min-height: 24px; padding: 3px 7px; border: 1px solid color-mix(in srgb, var(--damping-context-task-hue) 32%, var(--dsw-alias-border-l2)); border-radius: 6px; background: color-mix(in srgb, var(--damping-context-task-hue) 8%, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-variant-numeric: tabular-nums; cursor: pointer; }
.damping-context-pulse-task-filter:hover { border-color: color-mix(in srgb, var(--damping-context-task-hue) 55%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--damping-context-task-hue) 14%, var(--dsw-alias-bg-layer-2)); }
.damping-context-pulse-waterfall { display: grid; grid-template-columns: minmax(152px, 204px) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); flex: 1; min-height: 0; min-width: 0; overflow: hidden; }
.damping-context-pulse-lane-labels, .damping-context-pulse-sequence-column { min-width: 0; }
.damping-context-pulse-lane-labels { overflow: clip; border-right: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); }
.damping-context-pulse-sequence-column { display: flex; flex-direction: column; min-height: 0; }
.damping-context-pulse-task-lane-label { display: flex; align-items: center; gap: 5px; height: 40px; padding: 0 9px; border-bottom: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 650; letter-spacing: 0.04em; }
.damping-context-pulse-task-lane-label svg { color: var(--damping-context-pulse-violet); }
.damping-context-pulse-task-track { position: relative; border-bottom: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); }
.damping-context-pulse-task-chip { --damping-context-task-hue: var(--damping-context-pulse-violet); position: absolute; top: 50%; display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 28px; max-width: 30px; height: 22px; padding: 0 4px; transform: translate(-50%, -50%); border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 650; line-height: 1; font-variant-numeric: tabular-nums; cursor: pointer; transition: color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-pulse-task-chip::before { content: ''; flex: none; width: 4px; height: 4px; border-radius: 50%; background: var(--damping-context-task-hue); opacity: 0.68; }
.damping-context-pulse-task-chip > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-pulse-task-chip-hover { background: color-mix(in srgb, var(--damping-context-task-hue) 8%, var(--dsw-alias-bg-layer-2)); color: color-mix(in srgb, var(--damping-context-task-hue) 48%, var(--dsw-alias-label-primary)); }
.damping-context-pulse-task-chip-hover::before, .damping-context-pulse-task-chip-current::before, .damping-context-pulse-task-chip-selected::before, .damping-context-pulse-task-chip:hover::before { opacity: 1; }
.damping-context-pulse-task-chip:hover, .damping-context-pulse-task-chip-current, .damping-context-pulse-task-chip-selected { z-index: 2; border-color: color-mix(in srgb, var(--damping-context-task-hue) 38%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--damping-context-task-hue) 14%, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); }
.damping-context-pulse-lane-tracks { position: relative; min-width: 0; }
.damping-context-pulse-title-actions { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; }
.damping-context-pulse-sequence-actions { flex: none; margin-left: 0; }
.damping-context-pulse-sequence-scroller { flex: 1; min-height: 0; overflow: auto; overscroll-behavior-x: contain; scrollbar-gutter: stable; }
.damping-context-pulse-sequence-scroller:focus-visible { outline: 2px solid var(--damping-context-pulse-cyan); outline-offset: -2px; }
.damping-context-pulse-lane-label { position: relative; display: flex; min-width: 0; border-bottom: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); }
.damping-context-pulse-lane-label:last-child, .damping-context-pulse-lane-track:last-child { border-bottom: 0; }
.damping-context-pulse-lane-match { background: linear-gradient(90deg, color-mix(in srgb, var(--damping-context-pulse-cyan) 15%, transparent), transparent 82%); box-shadow: inset 2px 0 var(--damping-context-pulse-cyan); }
.damping-context-pulse-lane-track-match { background: color-mix(in srgb, var(--damping-context-pulse-cyan) 5%, transparent); }
.damping-context-pulse-lane-hover { background: color-mix(in srgb, var(--damping-context-lane-hue, var(--damping-context-pulse-violet)) 6%, transparent); }
.damping-context-pulse-lane-hover .damping-context-pulse-lane-name { color: var(--damping-context-lane-hue, var(--damping-context-pulse-violet)); }
.damping-context-pulse-lane-match .damping-context-pulse-lane-name { color: var(--damping-context-pulse-cyan); }
.damping-context-pulse-lane-selected { background: linear-gradient(90deg, color-mix(in srgb, var(--damping-context-pulse-violet) 13%, transparent), transparent); box-shadow: inset 2px 0 var(--damping-context-pulse-violet); }
.damping-context-pulse-lane-agent { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 6px; width: 100%; min-width: 0; padding: 4px 7px; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.damping-context-pulse-lane-copy { display: flex; flex-direction: column; justify-content: center; gap: 1px; min-width: 0; }
.damping-context-pulse-lane-head { display: flex; align-items: baseline; gap: 4px; min-width: 0; }
.damping-context-pulse-lane-name { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; flex: 1 1 auto; min-width: 0; overflow: hidden; overflow-wrap: anywhere; font-size: 12px; font-weight: 650; line-height: 1.1; }
.damping-context-pulse-lane-linked { flex: none; color: var(--damping-context-pulse-violet); font-size: 12px; font-weight: 650; line-height: 1.15; }
.damping-context-pulse-lane-model, .damping-context-pulse-lane-usage, .damping-context-pulse-lane-counts { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 1.2; color: var(--dsw-alias-label-secondary); }
.damping-context-pulse-lane-usage, .damping-context-pulse-lane-counts { font-variant-numeric: tabular-nums; }
.damping-context-pulse-lane-counts { padding-right: 17px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-pulse-lane-open { position: absolute; right: 3px; bottom: 3px; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.damping-context-pulse-lane-open:hover { background: var(--dsw-alias-bg-layer-2); color: var(--damping-context-pulse-violet); }
.damping-context-pulse-track-stack { position: relative; min-width: 0; overflow: hidden; }
.damping-context-pulse-lane-track { position: relative; min-width: 0; border-bottom: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); cursor: pointer; }
.damping-context-pulse-arrows { position: absolute; inset: 0; z-index: 1; height: 100%; pointer-events: none; }
.damping-context-pulse-slot { fill: color-mix(in srgb, var(--dsw-alias-border-l2) 68%, transparent); }
.damping-context-pulse-lane-baseline { stroke: color-mix(in srgb, var(--dsw-alias-border-l2) 72%, transparent); stroke-width: 1; }
.damping-context-pulse-arrow { pointer-events: stroke; cursor: pointer; outline: none; }
.damping-context-pulse-edge-line { stroke-width: 2.4; opacity: 0.86; }
.damping-context-pulse-arrow path { opacity: 0.96; }
.damping-context-pulse-arrow:focus-visible .damping-context-pulse-edge-line { stroke-width: 3.6; opacity: 1; }
.damping-context-pulse-edge-hit { stroke-width: 20; pointer-events: stroke; cursor: pointer; }
.damping-context-pulse-source { position: absolute; z-index: 2; width: 14px; height: 14px; margin: -7px 0 0 -7px; border: 2px solid var(--dsw-alias-bg-layer-1); border-radius: 4px; box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent); pointer-events: none; }
.damping-context-pulse-event { position: absolute; z-index: 3; display: flex; align-items: center; justify-content: center; width: 22px; height: 22px; margin: 0; padding: 0; transform: translate(-50%, -50%); border: 2px solid var(--damping-context-ch-a); border-radius: 6px; background: var(--dsw-alias-bg-layer-1); color: var(--damping-context-ch-b); box-shadow: 0 2px 5px color-mix(in srgb, var(--color-neutral-500) 12%, transparent); cursor: pointer; }
.damping-context-pulse-event-dot { display: flex; align-items: center; justify-content: center; width: 14px; height: 14px; border-radius: 4px; background: var(--damping-context-ch-b); color: var(--dsw-alias-bg-layer-1); font-size: 12px; font-weight: 800; line-height: 1; transition: transform var(--ds-transition-duration, 0.2s) ease; }
.damping-context-pulse-event-selected .damping-context-pulse-event-dot { transform: scale(1.12); }
.damping-context-pulse-event-selected { box-shadow: 0 0 0 3px color-mix(in srgb, var(--damping-context-ch-a) 20%, transparent), 0 3px 8px color-mix(in srgb, var(--color-neutral-500) 16%, transparent); }
.damping-context-pulse-event:focus-visible, .damping-context-pulse-event-selected { z-index: 6; }
.damping-context-pulse-event-label { position: absolute; left: 20px; top: 50%; width: max-content; max-width: 210px; padding: 4px 7px; transform: translateY(-50%); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border: 1px solid var(--damping-context-pulse-line); border-radius: 5px; background: var(--dsw-alias-bg-layer-2); box-shadow: var(--damping-context-shadow-hover, 0 2px 8px transparent); color: var(--dsw-alias-label-primary); font-size: 12px; opacity: 0; pointer-events: none; transition: opacity var(--ds-transition-duration, 0.2s) ease; }
.damping-context-pulse-event-late .damping-context-pulse-event-label { left: auto; right: 20px; }
.damping-context-pulse-event:focus-visible .damping-context-pulse-event-label, .damping-context-pulse-event-selected .damping-context-pulse-event-label { z-index: 5; opacity: 1; }
.damping-context-pulse-delegation-route { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 10px 14px; padding: 16px 10px 8px; }
.damping-context-pulse-delegation-route > span { display: inline-flex; align-items: center; gap: 7px; min-width: 0; }
.damping-context-pulse-delegation-route b { overflow-wrap: anywhere; font-size: 12px; }
.damping-context-pulse-delegation-route i { color: var(--damping-context-ch-a); font-size: 18px; font-style: normal; }
.damping-context-pulse-delegation-label { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 650; line-height: 1.5; overflow-wrap: anywhere; }
.damping-context-pulse-delegation-actions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 5px; padding-top: 12px; }
.damping-context-pulse-delegation-actions .damping-context-inspector-btn { display: inline-flex; align-items: center; justify-content: center; }
.damping-context-pulse-timeline-empty { flex: none; margin-top: 7px; }
.damping-context-pulse-timeline-loading { flex: none; margin-top: 7px; min-height: 300px; }
.damping-context-pulse-tasks-skel { padding: 2px 0; }
.damping-context-pulse-tasks-skel > .damping-context-skel-bar { height: 18px; }
.damping-context-pulse-work-filters { display: flex; flex-wrap: wrap; align-self: flex-start; gap: 2px; max-width: 100%; margin: 0 0 8px; padding: 2px; border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 7px; background: var(--damping-context-control-track); }
.damping-context-pulse-work-filters .damping-context-gran-btn { font-size: 12px; padding: 3px 7px; }
.damping-context-pulse-work-body { position: relative; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scroll-padding-top: 36px; }
.damping-context-pulse-work-body::after { content: ''; position: sticky; bottom: 0; display: block; height: 30px; margin-top: -30px; pointer-events: none; background: linear-gradient(transparent, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, transparent)); }
.damping-context-pulse-work-group { min-width: 0; padding-top: 10px; }
.damping-context-pulse-work-group:first-child { padding-top: 2px; }
.damping-context-pulse-work-group-agent { padding-top: 4px; }
.damping-context-pulse-work-group-head { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 7px; min-width: 0; margin-bottom: 5px; padding: 2px 1px 7px; border-bottom: 2px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); }
.damping-context-pulse-work-group-owner { display: inline-flex; align-items: center; gap: 5px; min-width: 0; max-width: 100%; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 650; cursor: pointer; }
.damping-context-pulse-work-group-owner span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-pulse-work-group-owner:hover span, .damping-context-pulse-work-group-owner[aria-pressed='true'] span { color: var(--damping-context-owner-hue, var(--dsw-alias-state-business-primary)); }
.damping-context-pulse-work-group-name { min-width: 0; font-size: 12px; font-weight: 650; overflow-wrap: anywhere; }
.damping-context-pulse-work-group-count { margin-left: auto; flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; }
.damping-context-pulse-work-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.damping-context-pulse-work-list > li { flex: none; }
.damping-context-pulse-work-item { --damping-context-task-hue: var(--damping-context-owner-hue, var(--dsw-alias-border-l2)); min-width: 0; padding: 7px 9px; border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-top: 2px solid var(--damping-context-task-hue); border-radius: 9px; background: linear-gradient(118deg, color-mix(in srgb, var(--damping-context-task-hue) 8%, transparent), transparent 54%, color-mix(in srgb, var(--damping-context-task-hue) 9%, transparent)), color-mix(in srgb, var(--damping-context-control-track) 65%, var(--dsw-alias-bg-layer-1)); cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), transform var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-pulse-work-item:hover { border-color: color-mix(in srgb, var(--damping-context-task-hue) 42%, var(--dsw-alias-border-l2)); box-shadow: var(--damping-context-shadow-hover, 0 2px 10px color-mix(in srgb, var(--color-neutral-500) 18%, transparent)); transform: translateY(-1px); }
.damping-context-pulse-work-related { border-color: color-mix(in srgb, var(--damping-context-task-hue) 55%, var(--dsw-alias-border-l2)); background-color: color-mix(in srgb, var(--damping-context-task-hue) 5%, var(--dsw-alias-bg-layer-1)); }
.damping-context-pulse-work-focused { border-color: var(--dsw-alias-border-l4); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, transparent); }
.damping-context-pulse-work-chain { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 40%, var(--dsw-alias-border-l2)); background-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 5%, var(--dsw-alias-bg-layer-1)); }
.damping-context-pulse-work-task-hover { border-color: color-mix(in srgb, var(--damping-context-task-hue) 45%, var(--dsw-alias-border-l2)); background-color: color-mix(in srgb, var(--damping-context-task-hue) 4%, var(--dsw-alias-bg-layer-1)); }
.damping-context-pulse-work-linked { border-color: color-mix(in srgb, var(--damping-context-task-hue) 60%, var(--dsw-alias-border-l2)); background-color: color-mix(in srgb, var(--damping-context-task-hue) 6%, var(--dsw-alias-bg-layer-1)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--damping-context-task-hue) 24%, transparent); }
.damping-context-pulse-work-identity { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 7px; min-width: 0; }
.damping-context-pulse-work-owner { display: inline-flex; align-items: center; gap: 5px; min-width: 0; max-width: 100%; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.damping-context-pulse-work-owner > span:not(.damping-context-comms-avatar) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 650; color: var(--dsw-alias-label-primary); }
.damping-context-pulse-work-owner em { flex: none; padding: 0 5px; border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-style: normal; line-height: 1.5; }
.damping-context-pulse-work-owner:hover > span:not(.damping-context-comms-avatar), .damping-context-pulse-work-owner[aria-pressed='true'] > span:not(.damping-context-comms-avatar) { color: var(--damping-context-owner-hue, var(--dsw-alias-state-business-primary)); }
.damping-context-pulse-work-owner-name { min-width: 0; font-size: 12px; font-weight: 650; overflow-wrap: anywhere; }
.damping-context-pulse-work-unowned { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-pulse-work-agent-state { display: inline-flex; align-items: center; gap: 4px; width: max-content; padding: 0 5px; border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.65; }
.damping-context-pulse-work-agent-state-running { color: var(--dsw-alias-state-success-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 36%, var(--dsw-alias-border-l2)); }
.damping-context-pulse-work-agent-state-latest_complete { color: var(--dsw-alias-label-secondary); }
.damping-context-pulse-work-agent-state-idle { color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-pulse-work-agent-state-unknown { color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); border-style: dashed; }
.damping-context-pulse-work-titleline { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 5px; margin-top: 5px; min-width: 0; }
.damping-context-pulse-work-tail { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
.damping-context-pulse-work-focus { display: flex; flex: 1; align-items: center; gap: 5px; min-width: 0; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.damping-context-pulse-work-id, .damping-context-pulse-work-kind-badge { flex: none; display: inline-flex; align-items: center; height: 16px; padding: 0 5px; border: 1px solid color-mix(in srgb, var(--damping-context-task-hue) 28%, var(--dsw-alias-border-l2)); border-radius: 5px; background: color-mix(in srgb, var(--damping-context-task-hue) 7%, transparent); color: color-mix(in srgb, var(--damping-context-task-hue) 68%, var(--dsw-alias-label-primary)); font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums; }
.damping-context-pulse-work-kind-badge { color: var(--dsw-alias-label-secondary); border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); font-weight: 600; }
.damping-context-pulse-work-subject { flex: 1; min-width: 0; font-size: 12px; font-weight: 650; line-height: 1.35; overflow-wrap: anywhere; }
.damping-context-pulse-work-subject-agent { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-pulse-work-status { display: inline-flex; align-items: center; gap: 4px; flex: none; min-width: 5.2em; justify-content: flex-end; white-space: nowrap; color: var(--dsw-alias-label-secondary); font-size: 12px; text-align: right; }
.damping-context-pulse-work-chev { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; color: var(--dsw-alias-label-secondary); }
.damping-context-pulse-work-desc { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; }
.damping-context-pulse-work-deps { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 5px; margin-top: 5px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-pulse-work-deps button { display: inline-flex; align-items: center; gap: 4px; padding: 0 6px; border: var(--damping-context-line-dashed, 1px dashed var(--damping-context-pulse-line)); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; cursor: pointer; overflow-wrap: anywhere; }
.damping-context-pulse-work-deps button:hover { border-style: solid; color: var(--dsw-alias-label-primary); }
.damping-context-pulse-work-meta { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 9px; margin-top: 5px; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); font-size: 12px; overflow-wrap: anywhere; }
.damping-context-pulse-work-raw-id { flex: none; font-variant-numeric: tabular-nums; }
.damping-context-pulse-work-readiness { margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-pulse-work-warning { margin-top: 4px; color: var(--color-amber-500); font-size: 12px; overflow-wrap: anywhere; }
.damping-context-pulse-work-detail { display: flex; flex-direction: column; gap: 6px; min-width: 0; margin-top: 7px; padding-top: 7px; border-top: var(--damping-context-line-dashed, 1px dashed var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); font-size: 12px; overflow-wrap: anywhere; cursor: auto; }
.damping-context-pulse-work-detail-kind { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; }
.damping-context-pulse-work-kind { color: var(--damping-context-pulse-violet); font-weight: 650; }
.damping-context-pulse-work-loading { color: var(--damping-context-pulse-cyan); font-size: 12px; }
.damping-context-pulse-work-detail .damping-context-ts-card { min-width: 0; }
.damping-context-pulse-work-reply { min-width: 0; }
.damping-context-pulse-work-detail .damping-context-ts-desc-md { max-height: 220px; }
.damping-context-pulse-work-agentbox { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 7px; padding: 7px 9px; }
.damping-context-pulse-work-agent-copy { flex: 1 1 150px; min-width: 0; }
.damping-context-pulse-work-agent-copy b { display: block; font-size: 12px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.damping-context-pulse-work-agent-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 7px; margin-top: 2px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-pulse-work-agent-model { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-secondary)); }
.damping-context-pulse-work-actions { display: inline-flex; flex-wrap: wrap; gap: 4px; }
.damping-context-pulse-work-actions button { display: inline-flex; align-items: center; gap: 3px; padding: 2px 6px; border: 1px solid var(--damping-context-pulse-line); border-radius: 5px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; cursor: pointer; }
.damping-context-pulse-event-tools { margin: 6px 0; }
.damping-context-pulse-event-tools .damping-context-searchbox { flex: 1 1 180px; min-width: 0; }
.damping-context-pulse-search { width: 100%; min-width: 0; }
.damping-context-pulse-events { display: flex; flex-direction: column; }
.damping-context-pulse-events > .damping-context-card-title, .damping-context-pulse-event-tools, .damping-context-pulse-events > .damping-context-comms-notes { flex: none; }
.damping-context-pulse-event-layout { display: grid; grid-template-columns: minmax(250px, 0.85fr) minmax(300px, 1.15fr); align-items: stretch; flex: 1; gap: 8px; min-height: 240px; min-width: 0; }
.damping-context-pulse-event-stream, .damping-context-pulse-inspector { min-width: 0; min-height: 0; height: 100%; }
.damping-context-pulse-event-stream { display: flex; flex-direction: column; }
.damping-context-pulse-event-stream > .damping-context-empty { flex: 1; display: flex; align-items: center; justify-content: center; }
.damping-context-pulse-event-list { flex: 1; min-height: 0; max-height: none; padding: 0; gap: 4px; }
.damping-context-pulse-event-list > li { flex: none; }
.damping-context-pulse-event-list[hidden] { display: none; }
.damping-context-pulse-event-stream .damping-context-comms-event { border-radius: 7px; }
.damping-context-pulse-event-stream .damping-context-comms-event-open { border-top-color: color-mix(in srgb, var(--damping-context-pulse-cyan) 65%, var(--dsw-alias-border-l2)); border-bottom-color: color-mix(in srgb, var(--damping-context-pulse-cyan) 65%, var(--dsw-alias-border-l2)); background-color: color-mix(in srgb, var(--damping-context-pulse-cyan) 12%, var(--dsw-alias-bg-layer-1)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--damping-context-pulse-cyan) 34%, transparent); }
.damping-context-pulse-event-stream .damping-context-comms-hit { padding: 6px 7px; }
.damping-context-pulse-event-stream .damping-context-comms-preview { font-size: 12px; }
.damping-context-pulse-inspector { border: 1px solid color-mix(in srgb, var(--damping-context-pulse-violet) 15%, var(--dsw-alias-border-l2)); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); overflow-y: auto; scrollbar-width: thin; }
.damping-context-pulse-inspector-empty { display: flex; align-items: center; justify-content: center; height: 100%; min-height: 0; padding: 18px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; text-align: center; }
.damping-context-pulse-inspector .damping-context-comms-detail { border: 0; }
.damping-context-pulse-inspector .damping-context-comms-detail-meta { flex-wrap: wrap; }
.damping-context-pulse-inspector .damping-context-comms-detail-body, .damping-context-pulse-inspector .damping-context-comms-detail-section { overflow-wrap: anywhere; }
.damping-context-pulse-inspector .damping-context-comms-detail-body, .damping-context-pulse-inspector .damping-context-comms-detail-diagnostic { max-height: none; overflow: visible; }
.damping-context-pulse-inspector .damping-context-ts-desc-md, .damping-context-pulse-inspector .damping-context-ts-desc-json { max-height: none; overflow: visible; }
.damping-context-pulse-events .damping-context-comms-notes { flex-wrap: wrap; }
.damping-context-pulse-quiet-lane { display: flex; align-items: center; justify-content: center; padding: 0; border-style: dashed; }
.damping-context-pulse-quiet-lane > button { display: flex; align-items: center; justify-content: center; gap: 5px; width: 100%; height: 100%; padding: 0 5px; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
.damping-context-pulse-quiet-lane > button:hover { color: var(--damping-context-pulse-violet); }
.damping-context-pulse-quiet-track { border-bottom-style: dashed; cursor: default; }
@container pulse (min-width: 900px) { .damping-context-pulse-main-graph { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container pulse (max-width: 850px) { .damping-context-pulse-events { max-height: 720px; } .damping-context-pulse-event-layout { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(180px, 0.85fr) minmax(260px, 1.15fr); } }
@container pulse (max-width: 700px) { .damping-context-pulse-header { grid-template-columns: minmax(0, 1fr); gap: 10px; } .damping-context-pulse-stats { width: 100%; } .damping-context-pulse-waterfall { grid-template-columns: minmax(148px, 182px) minmax(0, 1fr); } .damping-context-pulse-work-filters { width: 100%; } .damping-context-pulse-work-filters .damping-context-gran-btn { flex: 1 1 auto; justify-content: center; } .damping-context-pulse-work-group-head { flex-wrap: wrap; } .damping-context-pulse-work-owner { max-width: 100%; } }
@container pulse (max-width: 470px) { .damping-context-pulse-header { padding: 12px 11px; } .damping-context-pulse-title-row { min-height: 24px; } .damping-context-pulse-title-row h2 { font-size: 19px; } .damping-context-pulse-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } .damping-context-pulse-waterfall { grid-template-columns: minmax(132px, 152px) minmax(0, 1fr); } .damping-context-pulse-task-lane-label { padding-inline: 6px; } .damping-context-pulse-lane-agent { gap: 5px; padding: 3px 5px; } .damping-context-pulse-lane-name { font-size: 12px; } .damping-context-pulse-event-label { display: none; } .damping-context-pulse-work-status { min-width: 0; white-space: normal; text-align: right; } .damping-context-pulse-work-focus { min-width: 0; } .damping-context-pulse-work-agentbox { flex-wrap: wrap; } .damping-context-pulse-event-tools { align-items: stretch; } .damping-context-pulse-event-tools .damping-context-fleet-filters { flex: 1 1 100%; } .damping-context-pulse-event-tools .damping-context-gran-btn { flex: 1; justify-content: center; } .damping-context-pulse-inspector .damping-context-comms-person { flex-wrap: wrap; } .damping-context-pulse-inspector .damping-context-comms-person-actions { margin-left: 36px; } }
@container pulse (max-width: 430px) { .damping-context-pulse-selection-prefix { display: none; } }
@container pulse (max-width: 240px) { .damping-context-pulse-header { padding: 9px; } .damping-context-pulse-title-row { flex-wrap: wrap; } .damping-context-pulse-stats { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-reduced-motion: reduce) { .damping-context-pulse *, .damping-context-pulse *::before, .damping-context-pulse *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; } }
.damping-context-ov-page { display: flex; flex-direction: column; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden; box-sizing: border-box; background: var(--damping-context-canvas, var(--dsw-alias-bg-base)); color: var(--dsw-alias-label-primary); font-size: 13px; container: damping-context-ov / inline-size; }
.damping-context-ov-pagescroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-gutter: stable; }
.damping-context-ov-pagecontent { padding: 0 10px 10px; }
.damping-context-ov-page .damping-context-card { padding: 10px 12px; }
.damping-context-ov-pagehead { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-top: 28px; margin-bottom: 24px; }
[data-platform='darwin'] .damping-context-ov-pagehead { padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px)); }
.damping-context-ov-pagetitle { flex: 0 1 auto; min-width: 0; margin: 0 8px 0 0; font-size: 20px; line-height: 28px; font-weight: 500; }
.damping-context-ov-settings { flex: none; display: inline-flex; align-items: center; gap: 6px; box-sizing: border-box; border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); background: var(--dsw-alias-bg-layer-2); border-radius: 999px; padding: 3px 12px; font: inherit; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: nowrap; cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-ov-headctl { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.damping-context-ov-settings:hover { border-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.damping-context-ov-balance, .damping-context-ov-update, .damping-context-ov-folding { flex: none; display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 2px 10px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); font-size: 12px; line-height: 18px; text-decoration: none; color: inherit; white-space: nowrap; }
.damping-context-bal { flex: none; display: inline-flex; max-width: 100%; }
.damping-context-ov-balance { font-family: inherit; cursor: pointer; }
.damping-context-ov-balance:hover { border-color: var(--dsw-alias-label-secondary); }
.damping-context-ov-balance-caret { flex: none; color: var(--dsw-alias-label-secondary); transition: transform var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-ov-balance-caret-open { transform: rotate(180deg); }
.damping-context-bal-panel { position: fixed; z-index: 300; width: max-content; min-width: 232px; max-width: calc(100vw - 16px); padding: 6px; pointer-events: auto; opacity: 1; }
.damping-context-bal-option { display: flex; flex-direction: column; gap: 4px; width: 100%; box-sizing: border-box; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; padding: 6px 8px; text-align: left; cursor: pointer; }
.damping-context-bal-option + .damping-context-bal-option { margin-top: 6px; }
.damping-context-bal-option:hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-bal-option-on, .damping-context-bal-option-on:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent); }
.damping-context-bal-option-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; line-height: 18px; font-weight: 600; }
.damping-context-bal-option-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-bal-option-check { flex: none; color: var(--dsw-alias-brand-primary); }
.damping-context-bal-rows { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 14px; font-size: 12px; line-height: 16px; }
.damping-context-bal-row { display: contents; }
.damping-context-bal-row-label { color: var(--dsw-alias-label-secondary); }
.damping-context-bal-row-value { text-align: right; font-variant-numeric: tabular-nums; }
.damping-context-bal-usage { display: block; margin-top: 5px; padding: 5px 8px 3px; border-top: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 16px; text-decoration: none; }
.damping-context-bal-usage:hover { color: var(--dsw-alias-label-primary); text-decoration: underline; }
.damping-context-ov-folding { color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; }
.damping-context-ov-folding-action { font-family: inherit; text-align: center; cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-ov-folding-action:hover:not(:disabled) { border-color: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-label-primary); }
.damping-context-ov-folding-action:disabled { cursor: progress; }
.damping-context-ov-balance-label, .damping-context-ov-update-label { color: var(--dsw-alias-label-secondary); }
.damping-context-ov-balance-value, .damping-context-ov-update-version { font-variant-numeric: tabular-nums; font-weight: 600; }
.damping-context-ov-balance-label { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.damping-context-ov-balance-value { flex: none; }
.damping-context-ov-update:hover { border-color: var(--dsw-alias-state-warn-primary); }
.damping-context-ov-update-version { color: var(--dsw-alias-state-warn-primary); }
.damping-context-hovertip { position: fixed; z-index: 300; max-width: min(320px, 50vw); white-space: pre-line; }
.damping-context-ov-first { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 10px; }
.damping-context-ov-kpis, .damping-context-ov-stats { transition: opacity 120ms ease-out; }
.damping-context-ov-busy .damping-context-ov-kpis, .damping-context-ov-busy .damping-context-ov-stats { opacity: 0.55; }
.damping-context-ov-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.damping-context-ov-kpi { align-items: center; padding: 8px; }
.damping-context-ov-kpi .damping-context-stat-value { font-size: 20px; }
.damping-context-ov-kpi .damping-context-stat-label, .damping-context-ov-kpi .damping-context-stat-sub { white-space: normal; overflow: visible; }
@container damping-context-ov (min-width: 933px) and (max-width: 1199px) { .damping-context-ov-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container damping-context-ov (max-width: 932px) { .damping-context-ov-first { grid-template-columns: minmax(0, 1fr); } }
@container damping-context-ov (max-width: 640px) { .damping-context-ov-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.damping-context-ov-usage { flex: 1 1 auto; display: flex; flex-direction: column; margin-bottom: 0; min-width: 0; box-sizing: border-box; }
.damping-context-ov-page .damping-context-ov-first > .damping-context-ov-usage { container: damping-context-usage / inline-size; }
.damping-context-ov-page .damping-context-ov-first > .damping-context-card { margin-bottom: 0; }
.damping-context-ov-usage-plot { --damping-context-ov-usage-axis-top-inset: 13px; flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 42px minmax(0, 1fr) 42px; grid-template-rows: minmax(56px, 1fr) auto; gap: 6px; }
.damping-context-ov-usage-rail-l { grid-area: 1 / 1; }
.damping-context-ov-usage-grid { grid-area: 1 / 2; position: relative; min-width: 0; display: flex; padding-top: var(--damping-context-ov-usage-axis-top-inset); }
.damping-context-ov-usage-rail-r { grid-area: 1 / 3; }
.damping-context-ov-usage-rail { position: relative; width: 42px; margin-top: var(--damping-context-ov-usage-axis-top-inset); font-size: 12px; line-height: 1.2; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.damping-context-ov-usage-rail-l .damping-context-ov-usage-tick { right: 0; }
.damping-context-ov-usage-rail-r .damping-context-ov-usage-tick { left: 0; }
.damping-context-ov-usage-tick { position: absolute; transform: translateY(-50%); white-space: nowrap; }
.damping-context-ov-usage-line { position: absolute; left: 0; right: 0; height: 1px; background: color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent); }
.damping-context-ov-usage-line-0 { background: var(--dsw-alias-border-l2); }
 .damping-context-ov-usage-cols { position: relative; flex: 1 1 auto; min-width: 0; display: flex; align-items: stretch; gap: 3px; }
.damping-context-ov-usage-col { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; }
 .damping-context-ov-usage-bars { flex: 1 1 auto; width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 2px; }
 .damping-context-ov-usage-bar { position: relative; flex: 1 1 0; width: auto; max-width: 10px; min-width: 2px; border-radius: 3px 3px 0 0; }
.damping-context-ov-usage-value { position: absolute; left: 50%; bottom: 100%; transform: translateX(-50%); font-size: 12px; line-height: 1.2; color: var(--dsw-alias-label-secondary); white-space: nowrap; font-variant-numeric: tabular-nums; }
.damping-context-ov-usage-tokens { background: color-mix(in srgb, var(--color-blue-500) 72%, transparent); }
.damping-context-ov-usage-cost { background: color-mix(in srgb, var(--color-green-500) 72%, transparent); }
 .damping-context-ov-usage-days { grid-area: 2 / 2; display: flex; gap: 3px; }
.damping-context-ov-usage-day { flex: 1 1 0; min-width: 0; text-align: center; font-size: 12px; line-height: 1.2; color: var(--dsw-alias-label-secondary); white-space: nowrap; font-variant-numeric: tabular-nums; }
@container damping-context-usage (max-width: 360px) { .damping-context-ov-usage-value { visibility: hidden; } }
@container damping-context-usage (max-width: 320px) { .damping-context-ov-usage-day:nth-child(even) { visibility: hidden; } }
.damping-context-ov-usage-key { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 5px; padding-top: 5px; }
.damping-context-ov-usage-swatch { flex: none; width: 10px; height: 8px; border-radius: 2px; }
.damping-context-ov-usage-key-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-ov-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 10px; }
.damping-context-ov-stats > .damping-context-card { margin-bottom: 0; min-width: 0; box-sizing: border-box; }
@container damping-context-ov (max-width: 700px) { .damping-context-ov-stats { grid-template-columns: minmax(0, 1fr); } }
.damping-context-ov-body { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.damping-context-ov-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; align-items: stretch; }
.damping-context-ov-tile { display: flex; flex-direction: column; height: 280px; min-width: 0; min-height: 0; margin-bottom: 0; box-sizing: border-box; overflow: hidden; }
.damping-context-ov-tile-body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow-y: auto; overscroll-behavior: contain; }
.damping-context-ov-tile-body > .damping-context-empty { margin: auto 0; }
.damping-context-ov-list { min-width: 0; }
@container damping-context-ov (max-width: 640px) { .damping-context-ov-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container damping-context-ov (max-width: 560px) { .damping-context-ov-tiles { grid-template-columns: minmax(0, 1fr); } }
.damping-context-ov-heat-card { display: flex; flex-direction: column; min-width: 0; }
.damping-context-heat-wrap { display: flex; flex-direction: column; flex: 1; }
.damping-context-heat { display: flex; gap: 8px; flex: 1; align-items: center; justify-content: center; }
.damping-context-heat-wds, .damping-context-heat-col { padding-top: 18px; }
.damping-context-heat-wds { display: flex; flex-direction: column; gap: 3px; }
.damping-context-heat-wd { flex: none; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--dsw-alias-label-secondary); text-align: center; white-space: nowrap; }
.damping-context-heat-cols { display: flex; gap: 3px; }
.damping-context-heat-col { position: relative; display: flex; flex-direction: column; gap: 3px; }
.damping-context-heat-mon { position: absolute; top: 0; left: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-context-heat-cell { width: 20px; height: 20px; box-sizing: border-box; border: 0; border-radius: 20%; padding: 0; background: var(--dsw-alias-bg-layer-2); cursor: default; }
button.damping-context-heat-cell { cursor: pointer; }
button.damping-context-heat-cell:hover { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--color-blue-500) 70%, transparent); }
.damping-context-heat-future { background: transparent; }
.damping-context-heat-0 { background: color-mix(in srgb, var(--dsw-alias-label-secondary) 16%, transparent); }
.damping-context-heat-1 { background: color-mix(in srgb, var(--color-blue-500) 28%, transparent); }
.damping-context-heat-2 { background: color-mix(in srgb, var(--color-blue-500) 50%, transparent); }
.damping-context-heat-3 { background: color-mix(in srgb, var(--color-blue-500) 72%, transparent); }
.damping-context-heat-4 { background: color-mix(in srgb, var(--color-blue-500) 92%, transparent); }
.damping-context-heat-on { box-shadow: 0 0 0 1.5px var(--color-blue-500); }
.damping-context-heat-legend { display: flex; align-items: center; justify-content: flex-end; gap: 2px; padding-top: 6px; }
.damping-context-heat-legend .damping-context-heat-cell { width: 10px; height: 10px; }
.damping-context-heat-key { font-size: 12px; color: var(--dsw-alias-label-secondary); margin: 0 2px; }
@container damping-context-ov (width > 640px) and (width <= 1020px) { .damping-context-heat-wds { display: none; } .damping-context-heat-cols { flex: 1 1 auto; min-width: 0; justify-content: center; } .damping-context-heat-col { flex: 0 1 20px; min-width: 0; } .damping-context-heat-cell { width: 100%; height: auto; aspect-ratio: 1; } }
.damping-context-ov-tallies { display: flex; flex-direction: column; gap: 2px; }
.damping-context-ov-tally-note { color: var(--dsw-alias-label-primary); }
.damping-context-card-sub + .damping-context-ov-tally-note { margin-left: 0; }
.damping-context-ov-tally { position: relative; display: flex; align-items: baseline; gap: 7px; min-width: 0; width: 100%; border: 0; border-radius: 6px; padding: 2px 6px 4px; background: transparent; font: inherit; font-size: 12px; line-height: 1.7; color: inherit; text-align: left; cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-ov-tally:nth-child(odd of .damping-context-ov-tally) { background: var(--damping-context-list-stripe); }
.damping-context-ov-tally:hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-ov-skill-unit { background: var(--damping-context-subpanel-bg); border-radius: 8px; box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--color-blue-500) 45%, transparent); }
.damping-context-ov-skill-unit .damping-context-ov-skill-detail { margin-top: 0; padding: 4px 6px 8px; background: transparent; }
.damping-context-ov-tally-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; align-self: center; }
.damping-context-ov-tally-name { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; color: var(--dsw-alias-label-primary); }
.damping-context-ov-tally-count { flex: none; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); }
.damping-context-ov-tally-bar { position: absolute; left: 6px; bottom: 1px; height: 2px; border-radius: 1px; opacity: 0.45; pointer-events: none; }
.damping-context-ov-tally-more { padding-top: 4px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-skilltip { position: fixed; z-index: 300; max-width: min(300px, 60vw); padding: 10px 12px; border-radius: 10px; white-space: normal; line-height: 1.5; }
.damping-context-skilld-head { display: flex; align-items: center; gap: 7px; }
.damping-context-skilld-name { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.damping-context-skilld-chip { flex: none; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 4px; padding: 0 5px; white-space: nowrap; }
.damping-context-skilld-desc { margin: 6px 0 0; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.damping-context-skilld-path { margin-top: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-skilld-foot { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; margin-top: 8px; padding-top: 7px; border-top: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-skilld-foot > span:first-child { white-space: nowrap; }
.damping-context-skilld-hint { margin-left: auto; flex: none; color: var(--color-blue-500); white-space: nowrap; }
.damping-context-ov-skill-detail { margin: 4px 0 2px; padding: 8px 10px 9px; background: var(--damping-context-subpanel-bg); border-radius: 8px; }
body:not([data-ds-dark-theme]) .damping-context-ov-skill-detail { border: var(--damping-context-line-fine); }
body:not([data-ds-dark-theme]) .damping-context-ov-skill-unit .damping-context-ov-skill-detail { border: 0; }
.damping-context-ov-skill-detail > :first-child { margin-top: 0; }
.damping-context-skilld-grid { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 12px; margin-top: 7px; font-size: 12px; line-height: 1.6; }
.damping-context-skilld-k { color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-context-skilld-v { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
.damping-context-skilld-pathv { display: flex; align-items: center; gap: 5px; border: 0; padding: 0; background: transparent; font: inherit; cursor: copy; text-align: left; }
.damping-context-skilld-pathv-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); }
.damping-context-skilld-pathv svg { flex: none; color: var(--dsw-alias-label-secondary); transition: color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-skilld-pathv:hover .damping-context-skilld-pathv-text, .damping-context-skilld-pathv:hover svg { color: var(--dsw-alias-label-primary); }
.damping-context-ov-list-head { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
.damping-context-ov-list-title { font-weight: 600; white-space: nowrap; }
.damping-context-ov-list-count { color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; background: var(--damping-context-subpanel-bg); border-radius: 8px; padding: 1px 7px; }
.damping-context-ov-day-chip { border: 1px solid color-mix(in srgb, var(--color-blue-500) 45%, transparent); color: var(--color-blue-500); background: color-mix(in srgb, var(--color-blue-500) 10%, transparent); border-radius: 999px; font-size: 12px; line-height: 1.4; padding: 1px 10px; cursor: pointer; font-family: inherit; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.damping-context-ov-search { padding: 4px 10px; font: inherit; font-size: 12px; color: var(--dsw-alias-label-primary); }
.damping-context-ov-list-head .damping-context-br-pick { max-width: 100%; }
.damping-context-ov-groups { display: flex; gap: 6px; flex-wrap: wrap; margin: -2px 0 10px; }
.damping-context-ov-chip { display: inline-flex; align-items: baseline; gap: 5px; border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); background: transparent; color: var(--dsw-alias-label-secondary); border-radius: 999px; font: inherit; font-size: 12px; line-height: 1.5; padding: 2px 10px; cursor: pointer; max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-ov-chip:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-label-secondary); }
.damping-context-ov-chip-on, .damping-context-ov-chip-on:hover { background: var(--dsw-alias-button-primary-fill); border-color: transparent; color: var(--dsw-alias-label-primary-foreground); }
.damping-context-ov-chip-n { font-variant-numeric: tabular-nums; opacity: 0.65; font-size: 12px; }
.damping-context-ov-chip-on .damping-context-ov-chip-n { opacity: 0.85; }
.damping-context-ov-grid { --damping-context-ov-card-height: 174px; display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
.damping-context-ov-grid > .damping-context-ov-skel-card { height: var(--damping-context-ov-card-height); min-height: 0; margin-bottom: 0; box-sizing: border-box; background: var(--dsw-alias-bg-layer-2); }
.damping-context-ov-usage-plot-skel > .damping-context-ov-usage-grid > .damping-context-skel-plot { height: 100%; }
.damping-context-ov-tallies-skel { padding: 2px 6px; }
.damping-context-ov-tallies-skel > .damping-context-skel-bar { height: 18px; }
.damping-context-ov-session { display: flex; flex-direction: column; gap: 6px; box-sizing: border-box; min-height: var(--damping-context-ov-card-height, 174px); text-align: left; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 10px 12px; cursor: pointer; font: inherit; color: inherit; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), box-shadow var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
body:not([data-ds-dark-theme]) .damping-context-ov-session { border-radius: 12px; box-shadow: var(--damping-context-shadow-tile); }
.damping-context-ov-session:hover { border-color: var(--dsw-alias-border-l4); background: var(--dsw-alias-interactive-bg-hover); box-shadow: var(--damping-context-shadow-hover, none); }
.damping-context-ov-session-current { border-color: color-mix(in srgb, var(--color-blue-500) 65%, transparent); }
.damping-context-ov-session-head { display: flex; align-items: flex-start; gap: 6px; min-width: 0; }
.damping-context-ov-running { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--color-green-500); }
.damping-context-ov-session-title { flex: 1 1 auto; min-width: 0; font-weight: 600; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
.damping-context-ov-current { flex: none; font-size: 12px; line-height: 1.5; color: var(--color-blue-500); border: 1px solid color-mix(in srgb, var(--color-blue-500) 45%, transparent); border-radius: 4px; padding: 0 4px; }
.damping-context-ov-archived { flex: none; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); border: var(--damping-context-line-fine, 1px solid var(--dsw-alias-border-l2)); border-radius: 4px; padding: 0 4px; }
.damping-context-ov-session-times { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 1px; }
.damping-context-ov-session-time { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
.damping-context-ov-session-created { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.4; white-space: nowrap; font-variant-numeric: tabular-nums; }
.damping-context-ov-session-crumb { display: flex; align-items: center; gap: 5px; min-width: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; }
.damping-context-ov-crumb-group { flex: none; max-width: 55%; overflow: hidden; text-overflow: ellipsis; }
.damping-context-ov-crumb-sep { flex: none; opacity: 0.55; }
.damping-context-ov-crumb-project { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 16%, transparent); border-radius: 999px; padding: 0 8px; }
.damping-context-ov-session-body { display: flex; gap: 14px; align-items: center; min-width: 0; }
.damping-context-ov-mini-stats { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.damping-context-ov-mini-stat { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 12px; }
.damping-context-ov-mini-label { flex: none; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-context-ov-mini-value { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-ov-session-empty { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; padding: 6px 0; }
.damping-context-ov-session-preview { display: flex; align-items: baseline; gap: 6px; margin-top: auto; padding-top: 6px; border-top: var(--damping-context-line-strong, 1px solid color-mix(in srgb, var(--dsw-alias-border-l2) 60%, transparent)); min-width: 0; }
.damping-context-ov-session-preview-label { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-ov-session-preview-text { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 1.5; }
.damping-context-ov-pager { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 12px; }
.damping-context-ov-pager-btn { flex: none; width: 26px; height: 22px; display: flex; align-items: center; justify-content: center; border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); background: transparent; color: var(--dsw-alias-label-primary); border-radius: 6px; font: inherit; line-height: 1; cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-ov-pager-btn:hover:enabled { border-color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-ov-pager-btn:disabled { opacity: 0.4; cursor: default; }
@media (pointer: coarse) { .damping-context-ov-pager-btn { height: 24px; } }
.damping-context-ov-pager-n { color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-dp { position: relative; flex: none; }
.damping-context-dp-trigger { display: inline-flex; align-items: center; gap: 6px; box-sizing: border-box; border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); background: var(--dsw-alias-bg-layer-2); border-radius: 999px; padding: 3px 12px; font: inherit; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: nowrap; cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-dp-trigger:hover { border-color: var(--dsw-alias-label-secondary); color: var(--dsw-alias-label-primary); }
.damping-context-dp-trigger-on { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); color: var(--dsw-alias-brand-primary); }
.damping-context-dp-half { flex: none; text-align: center; font-variant-numeric: tabular-nums; }
.damping-context-dp-half-empty { color: var(--dsw-alias-label-secondary); font-variant-numeric: normal; }
.damping-context-dp-sep { flex: none; color: var(--dsw-alias-label-secondary); }
.damping-context-dp-panel { position: fixed; z-index: 300; left: 0; top: 0; width: max-content; max-width: calc(100vw - 16px); padding: 8px; pointer-events: auto; opacity: 1; }
.damping-context-dp-nav { display: flex; align-items: center; gap: 4px; margin-bottom: 4px; }
.damping-context-dp-month { flex: 1 1 auto; text-align: center; font-size: 12px; line-height: 20px; font-weight: 500; white-space: nowrap; }
.damping-context-dp-navbtn { flex: none; width: 22px; height: 22px; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 14px; line-height: 1; cursor: pointer; }
.damping-context-dp-navbtn:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.damping-context-dp-navbtn:disabled { opacity: 0.35; cursor: not-allowed; }
.damping-context-dp-navbtn:disabled:hover { background: transparent; color: var(--dsw-alias-label-secondary); }
.damping-context-dp-wds, .damping-context-dp-week { display: flex; }
.damping-context-dp-wd { flex: none; width: 28px; text-align: center; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.damping-context-dp-grid { display: flex; flex-direction: column; outline: none; }
.damping-context-dp-grid:focus-visible { outline: 1px solid var(--dsw-alias-brand-primary); border-radius: 6px; }
.damping-context-dp-cell { flex: none; width: 28px; height: 26px; display: flex; align-items: center; justify-content: center; box-sizing: border-box; border-radius: 5px; font-size: 12px; line-height: 1; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; user-select: none; cursor: pointer; }
.damping-context-dp-cell:hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-dp-in { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); border-radius: 0; }
.damping-context-dp-in:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); }
.damping-context-dp-edge { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); border-radius: 5px; font-weight: 500; }
.damping-context-dp-edge:hover { background: var(--dsw-alias-button-primary-fill); }
.damping-context-dp-cursor { box-shadow: inset 0 0 0 1px var(--dsw-alias-label-secondary); }
.damping-context-dp-today { font-weight: 600; }
.damping-context-dp-future { color: var(--dsw-alias-label-secondary); opacity: 0.4; cursor: not-allowed; }
.damping-context-dp-future:hover { background: transparent; }
.damping-context-dp-blank { cursor: default; }
.damping-context-dp-blank:hover { background: transparent; }
.damping-context-dp-foot { display: flex; align-items: center; gap: 8px; margin-top: 6px; padding-top: 6px; border-top: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); }
.damping-context-dp-hint { flex: 1 1 auto; min-width: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-dp-clear { flex: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; }
.damping-context-dp-clear:hover { color: var(--dsw-alias-label-primary); text-decoration: underline; }
.damping-context-u-flex { display: flex; }
.damping-context-u-flex-1 { flex: 1 1 0%; }
.damping-context-u-flex-auto { flex: 1 1 auto; }
.damping-context-u-flex-3 { flex: 3; }
.damping-context-u-grid { display: grid; }
.damping-context-u-hidden { display: none; }
.damping-context-u-items-center { align-items: center; }
.damping-context-u-justify-start { justify-content: flex-start; }
.damping-context-u-gap-2 { gap: 8px; }
.damping-context-u-gap-3 { gap: 12px; }
.damping-context-u-minw-0 { min-width: 0; }
.damping-context-u-minw-360 { min-width: min(360px, 100%); }
.damping-context-u-absolute { position: absolute; }
.damping-context-u-fill-none { fill: none; }
.damping-context-u-fill-current { fill: currentColor; }
.damping-context-u-stroke-2 { stroke-width: 2px; }
.damping-context-u-stroke-4 { stroke-width: 4px; }
.damping-context-u-hover-underline:hover { text-decoration: underline; }
.damping-context-u-hover-bg-hover:hover { background-color: var(--dsw-alias-interactive-bg-hover); }
.damping-context-u-hover-text-primary:hover { color: var(--dsw-alias-label-primary); }
.damping-context-u-hover-border-primary:hover { border-color: var(--dsw-alias-label-primary); }
.damping-context-u-hover-border-dimmed:hover { border-color: var(--dsw-alias-label-dimmed); }
.damping-context-u-hover-brightness-115:hover { filter: brightness(1.15); }
.damping-context-u-hover-brightness-110:hover { filter: brightness(1.1); }
.damping-context-u-motion-reduce-animate-none { animation: none; }
.damping-context-group-tip:hover .damping-context-u-group-tip-opacity { opacity: 1; }
.damping-context-group-tip:hover .damping-context-u-group-tip-text { color: var(--dsw-alias-label-primary); }
.damping-context-group-tip:hover .damping-context-u-group-tip-border { border-color: var(--dsw-alias-label-primary); }
.damping-context-group-pi:hover .damping-context-u-group-pi-underline { text-decoration: underline; }
@container damping-context-card (max-width: 380px) { .damping-context-u-card380-flex-wrap { flex-wrap: wrap; } .damping-context-u-card380-basis-92 { flex-basis: calc(100% - 92px); } .damping-context-u-card380-basis-46 { flex-basis: calc(100% - 46px); } }
@container damping-context-card (max-width: 320px) { .damping-context-u-card320-gap-2 { gap: 8px; } }
@container damping-context-card (max-width: 240px) { .damping-context-u-card240-flex-wrap { flex-wrap: wrap; } .damping-context-u-card240-mx-auto { margin-left: auto; margin-right: auto; } .damping-context-u-card240-basis-full { flex-basis: 100%; } }
@media (prefers-reduced-motion: reduce) { .damping-context-u-motion-reduce-animate-none { animation: none !important; } }
.damping-context-u-hover-bg-hover-fallback:hover { background-color: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); }

.damping-context-u-hover-text-secondary:hover { color: var(--dsw-alias-label-secondary); }
.damping-context-u-hover-enabled-bg-hover:enabled:hover { background-color: var(--dsw-alias-interactive-bg-hover); }
.damping-context-u-disabled-opacity:disabled { opacity: 0.5; }
.damping-context-u-disabled-cursor:disabled { cursor: default; }
.damping-context-root, .damping-insights-section, .damping-context-modal-root, .damping-overview-card, .damping-context-card { --color-red-500: oklch(63.7% 0.237 25.331); --color-orange-500: oklch(70.5% 0.213 47.604); --color-amber-500: oklch(76.9% 0.188 70.08); --color-green-500: oklch(72.3% 0.219 149.579); --color-teal-500: oklch(70.4% 0.14 182.503); --color-blue-500: oklch(62.3% 0.214 259.815); --color-indigo-500: oklch(58.5% 0.233 277.117); --color-violet-500: oklch(60.6% 0.25 292.717); --color-purple-500: oklch(62.7% 0.265 303.9); --color-pink-500: oklch(65.6% 0.241 354.308); --color-slate-400: oklch(70.4% 0.04 256.788); --color-neutral-500: oklch(55.6% 0 0); --color-gray-400: oklch(70.4% 0.02 256); }
.damping-insights-section { display: flex; flex-direction: column; gap: 10px; min-width: 0; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); font-size: 13px; container: damping-context-ov / inline-size; }
.damping-insights-section .damping-context-card { box-sizing: border-box; container: damping-context-card / inline-size; margin-bottom: 0; }
.damping-insights-section .damping-context-ov-first > .damping-context-card { margin-bottom: 0; }
.damping-insights-section .damping-context-ov-first > .damping-context-ov-usage { container: damping-context-usage / inline-size; }
.damping-insights-section .damping-context-ov-first > .damping-context-ov-kpis { align-content: start; }
.damping-insights-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.damping-insights-title { margin: 0; font-size: 15px; line-height: 22px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.damping-insights-head .damping-context-ov-folding { margin-left: 0; }
.damping-insights-range { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.damping-insights-range .damping-context-gran { margin-left: 0; }
.damping-insights-picks { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.damping-insights-composition { margin-top: 18px; }
.damping-insights-composition .damping-context-ov-stats { display: block; }
@media (prefers-reduced-motion: reduce) { .damping-insights-section * { transition: none !important; } }
.damping-context-modal-backdrop { position: fixed; inset: 0; z-index: 200; background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.45)); display: flex; align-items: center; justify-content: center; }
.damping-context-modal-card { width: min(calc(33.333% + 480px), calc(100% - 32px)); --damping-context-modal-h: min(82vh, 760px); max-height: var(--damping-context-modal-h); overflow-y: auto; box-sizing: border-box; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.4)); padding: 14px; color: var(--dsw-alias-label-primary); font-size: 13px; }
.damping-context-modal-head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 12px; }
.damping-context-modal-title { font-weight: 600; font-size: 14px; }
.damping-context-modal-close { margin-left: auto; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 18px; line-height: 1; padding: 2px 6px; border-radius: 6px; cursor: pointer; font-family: inherit; transition: color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
@media (pointer: coarse) { .damping-context-modal-close { box-sizing: border-box; min-height: 24px; } }
.damping-context-modal-fill { display: flex; flex-direction: column; height: var(--damping-context-modal-h); }
.damping-context-modal-fill > .damping-context-modal-head { flex: none; }
.damping-context-modal-body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.damping-context-modal-body > * { flex: none; }
.damping-context-modal-body > :last-child { margin-bottom: 0; }
.damping-context-modal-body > .damping-context-br { flex: 1 1 0; min-height: 0; }
.damping-context-modal-fill .damping-context-br-scroll { flex: 1 1 0; }
.damping-context-modal-fill .damping-context-viewmap { flex: 0 1 auto; max-height: none; }
.damping-context-modal-card .damping-context-br-scroll { overscroll-behavior: contain; }
.damping-context-gate-card { width: min(440px, calc(100vw - 48px)); }
.damping-context-gate-body { color: var(--dsw-alias-label-secondary); line-height: 1.7; }
.damping-context-gate-versions { display: flex; gap: 24px; margin-top: 14px; }
.damping-context-gate-version { display: flex; flex-direction: column; gap: 2px; }
.damping-context-gate-version-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-gate-version-value { font-weight: 600; font-family: var(--dsw-font-family-mono, monospace); color: var(--dsw-alias-label-primary); }
.damping-context-gate-or-newer { margin-left: 6px; font-family: inherit; font-weight: 400; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.damping-context-gate-actions { display: flex; justify-content: flex-end; margin-top: 16px; }
.damping-context-gate-ok { border: 0; border-radius: 6px; padding: 6px 16px; font-size: 12px; font-family: inherit; cursor: pointer; background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); transition: filter var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec { --damping-context-psec-fold: 24px; --damping-context-psec-rail: 4px; display: flex; flex-direction: column; gap: 5px; min-width: 0; padding: 0 6px 2px; color: var(--dsw-alias-label-primary); container-name: damping-context-psec; container-type: inline-size; }
.damping-context-psec-current { display: flex; align-items: center; gap: 5px; min-width: 0; min-height: var(--damping-context-psec-fold); margin: 0 -4px; padding: 2px 4px; border: 0; border-radius: 5px; background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), margin-right var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), padding-right var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-current:hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-psec-figure { flex: 1 1 auto; min-width: 0; overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-psec-figure b { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; }
.damping-context-psec-pct { flex: none; font-variant-numeric: tabular-nums; white-space: nowrap; }
.damping-context-psec-arrow { flex: none; align-self: center; min-width: 0; width: var(--damping-context-psec-fold); height: 14px; transform: translateX(var(--damping-context-psec-rail)); color: var(--dsw-alias-label-secondary); }
.damping-context-psec-current .damping-context-psec-arrow { transition: width var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), margin-left var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-current:hover .damping-context-psec-arrow, .damping-context-psec-steps:hover .damping-context-psec-arrow { color: var(--dsw-alias-brand-primary); }
.damping-context-psec-collapsible { display: grid; grid-template-rows: 1fr; min-width: 0; transition: grid-template-rows var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), margin-top var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-collapsible-body { display: flex; flex-direction: column; gap: 5px; min-width: 0; min-height: 0; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), visibility var(--ds-transition-duration, 0.2s); }
.damping-context-psec-collapsible-body > * { flex: none; }
.damping-context-psec-collapsible-clip > .damping-context-psec-collapsible-body { overflow: hidden; }
.damping-context-psec-folded .damping-context-psec-collapsible { grid-template-rows: 0fr; margin-top: -5px; }
.damping-context-psec-folded .damping-context-psec-collapsible-body { opacity: 0; visibility: hidden; }
.damping-context-psec-folded .damping-context-psec-current { margin-right: calc(var(--damping-context-psec-fold) - var(--damping-context-psec-rail)); padding-right: calc(5px + var(--damping-context-psec-rail)); }
.damping-context-psec-folded .damping-context-psec-current .damping-context-psec-arrow { width: 0; margin-left: -5px; opacity: 0; }
.damping-context-psec-folded .damping-context-psec-foot { margin-top: -5px; }
.damping-context-psec-folded .damping-context-psec-foot-fold { grid-template-rows: 0fr; }
.damping-context-psec-folded .damping-context-psec-foot-body { opacity: 0; visibility: hidden; }
.damping-context-psec-steps { display: flex; align-items: center; gap: 6px; min-width: 0; margin: 0 -4px; padding: 2px 4px; border: 0; border-radius: 5px; background: transparent; color: inherit; font: inherit; font-size: 12px; text-align: start; cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-steps:hover { background: var(--dsw-alias-interactive-bg-hover); }
.damping-context-psec-steps-label { flex: 1 1 auto; min-width: 0; overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-psec-chart { position: relative; min-width: 0; }
.damping-context-psec-plot { display: grid; align-items: stretch; gap: 1px; height: 52px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
.damping-context-psec-flags { position: relative; height: 14px; margin-bottom: 2px; }
.damping-context-psec-flag { position: absolute; top: 0; left: clamp(6px, var(--damping-context-flag-x, 50%), calc(100% - 6px)); transform: translateX(-50%); display: inline-flex; padding: 0; border: 0; border-radius: 3px; background: transparent; color: inherit; line-height: 0; cursor: pointer; }
.damping-context-psec-flag-on { z-index: 2; }
.damping-context-psec-flag:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.damping-context-psec-col { position: relative; display: flex; align-items: flex-end; min-width: 0; height: 100%; padding: 0; border: 0; border-radius: 3px 3px 1px 1px; background: transparent; cursor: pointer; outline: 1px dashed transparent; outline-offset: 1px; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), outline-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-col:hover, .damping-context-psec-col-on { background: var(--dsw-alias-interactive-bg-hover); outline-color: var(--dsw-alias-brand-primary); }
.damping-context-psec-col:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -1px; }
.damping-context-psec-stack { display: flex; flex-direction: column-reverse; width: 100%; min-height: 1px; overflow: hidden; border-radius: 2px 2px 0 0; transform-origin: 50% 100%; }
.damping-context-psec-seg { flex: 1 1 0; min-height: 0; }
.damping-context-psec-down { position: absolute; right: 0; bottom: 0; left: 0; height: 2px; border-radius: 1px; background: var(--dsw-alias-state-error-primary); }
.damping-context-psec-skel { height: 52px; gap: 2px; }
.damping-context-psec-tip .damping-context-bar-tip-note { white-space: pre-line; }
.damping-context-tip.damping-context-psec-tip.damping-context-tip-fixed { width: min(280px, calc(100vw - 16px)); max-width: min(280px, calc(100vw - 16px)); }
.damping-context-tip.damping-context-psec-stat-tip.damping-context-tip-fixed { width: min(280px, calc(100vw - 16px)); max-width: min(280px, calc(100vw - 16px)); padding: 6px 10px; pointer-events: auto; }
.damping-context-psec-stat-tip-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; }
.damping-context-psec-stat-tip-head b { color: var(--dsw-alias-label-primary); font-size: 16px; font-weight: 600; line-height: 1; font-variant-numeric: tabular-nums; }
.damping-context-psec-stat-tip-summary { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 400; line-height: 1.5; text-align: right; }
.damping-context-psec-stat-tip-summary i { font-style: normal; }
.damping-context-psec-stat-tip-empty { padding: 12px 0 6px; color: var(--dsw-alias-label-secondary); text-align: center; }
.damping-context-psec-rank-rows { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
.damping-context-psec-rank-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-width: 0; line-height: 16px; }
.damping-context-psec-rank-meta > b { flex: none; color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.damping-context-psec-rank-name { display: inline-flex; align-items: center; gap: 7px; min-width: 0; overflow: hidden; color: var(--dsw-alias-label-primary); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-psec-rank-name i { flex: none; width: 6px; height: 6px; border-radius: 2px; }
.damping-context-psec-rank-track { display: block; height: 3px; margin-top: 4px; overflow: hidden; border-radius: 2px; background: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent); }
.damping-context-psec-rank-track i { display: block; height: 100%; min-width: 2px; border-radius: inherit; }
.damping-context-psec-skill-rows, .damping-context-psec-agent-rows { display: flex; flex-direction: column; gap: 2px; margin-top: 8px; }
.damping-context-psec-skill-row { display: flex; align-items: center; gap: 8px; min-width: 0; min-height: 22px; color: var(--dsw-alias-label-primary); }
.damping-context-psec-skill-row svg { flex: none; color: var(--color-orange-500); }
.damping-context-psec-skill-row span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-psec-agent-row { display: flex; align-items: center; gap: 7px; min-width: 0; min-height: 24px; }
.damping-context-psec-agent-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-secondary); }
.damping-context-psec-agent-dot-on { background: var(--dsw-alias-state-success-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.damping-context-psec-agent-name { flex: 1; min-width: 0; overflow: hidden; color: var(--dsw-alias-label-primary); text-overflow: ellipsis; white-space: nowrap; }
.damping-context-psec-agent-state { flex: none; max-width: 52%; overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.damping-context-psec-agent-state-on { color: var(--dsw-alias-state-success-primary); }
.damping-context-psec-stat-tip-foot { display: flex; justify-content: space-between; gap: 8px; margin-top: 8px; padding-top: 6px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 12px; }
.damping-context-psec-stat-tip-foot span:last-child { margin-left: auto; color: var(--dsw-alias-label-secondary); }
.damping-context-psec-foot { position: relative; min-width: 0; padding: 0 calc(var(--damping-context-psec-fold) + 2px) 0 4px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; transition: margin-top var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-foot-fold { display: grid; grid-template-rows: 1fr; min-width: 0; transition: grid-template-rows var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-foot-body { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 0; min-width: 0; min-height: 0; transition: opacity var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), visibility var(--ds-transition-duration, 0.2s); }
.damping-context-psec-foot-fold-clip { overflow: hidden; }
.damping-context-psec-stat { display: inline-block; white-space: nowrap; }
.damping-context-psec-link { appearance: none; padding: 0; border: 0; border-radius: 3px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; cursor: pointer; }
.damping-context-psec-link:hover { text-decoration: underline; text-underline-offset: 2px; }
.damping-context-psec-unit { display: inline-flex; align-items: baseline; }
.damping-context-psec-sep { padding: 0 4px; }
.damping-context-psec-fold { position: absolute; top: 50%; right: calc(-1 * var(--damping-context-psec-rail)); transform: translateY(-50%); display: inline-flex; align-items: center; justify-content: center; width: var(--damping-context-psec-fold); height: var(--damping-context-psec-fold); padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), top var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), transform var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-fold:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.damping-context-psec-fold svg { transition: transform var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-psec-folded .damping-context-psec-fold svg { transform: rotate(180deg); }
.damping-context-psec-folded .damping-context-psec-fold { top: calc(-1 * var(--damping-context-psec-fold)); transform: none; }
@media (prefers-reduced-motion: reduce) { .damping-context-psec-collapsible, .damping-context-psec-collapsible-body, .damping-context-psec-current, .damping-context-psec-current .damping-context-psec-arrow, .damping-context-psec-foot, .damping-context-psec-foot-fold, .damping-context-psec-foot-body, .damping-context-psec-fold, .damping-context-psec-fold svg { transition: none; } }
@container damping-context-psec (max-width: 300px) { .damping-context-psec-foot { font-size: 12px; } }
.damping-context-psec-stat b { color: var(--dsw-alias-label-primary); font-weight: 600; font-variant-numeric: tabular-nums; }
.damping-context-psec-view { display: inline-flex; align-items: center; gap: 2px; margin-left: auto; color: var(--dsw-alias-label-secondary); font: inherit; white-space: nowrap; }
.damping-context-psec-steps:hover .damping-context-psec-view { color: var(--dsw-alias-label-primary); }
.damping-context-psec-current:focus-visible, .damping-context-psec-steps:focus-visible, .damping-context-psec-link:focus-visible, .damping-context-psec-fold:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.damping-context-jump { display: inline-flex; align-items: center; justify-content: center; width: calc(28px + var(--dsh-content-font-delta, 0px)); height: calc(28px + var(--dsh-content-font-delta, 0px)); padding: 6px; border: 0; border-radius: 28px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-jump svg { width: calc(16px + var(--dsh-content-font-delta, 0px)); height: calc(16px + var(--dsh-content-font-delta, 0px)); }
.damping-context-settings-prefs { padding: 4px 0; }
.damping-context-settings-row { display: flex; align-items: center; gap: 8px; padding: 8px 0; }
.damping-context-settings-label { flex: 1; min-width: 0; font-size: 14px; font-weight: 400; color: var(--dsw-alias-label-primary); }
.damping-context-settings-select { display: inline-flex; align-items: center; gap: 12px; height: 36px; padding: 0 14px; border: none; border-radius: 18px; background: var(--dsw-alias-bg-module-platform); font: inherit; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); cursor: pointer; transition: background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-settings-select:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.damping-context-settings-note { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; margin: 12px 0 4px; }
.damping-context-settings-group .damping-context-settings-note { margin: 4px 0 0; }
.damping-context-settings-group + .damping-context-settings-group { margin-top: 18px; padding-top: 18px; border-top: var(--damping-context-line-strong, 0.5px solid var(--dsw-alias-border-l2)); }
.damping-context-settings-group-title { font-size: 16px; font-weight: 600; line-height: 24px; letter-spacing: 0.01em; color: var(--dsw-alias-label-primary); }
.damping-context-settings-textrow { flex-direction: column; align-items: stretch; }
.damping-context-settings-textwrap { position: relative; display: flex; }
.damping-context-settings-textwrap > .damping-context-settings-textarea { flex: 1; min-width: 0; padding-right: 30px; }
.damping-context-settings-textx { top: 8px; right: 8px; transform: none; }
.damping-context-settings-textarea { width: 100%; box-sizing: border-box; padding: 6px 12px; border: var(--damping-context-line-strong, 1px solid var(--dsw-alias-border-l2)); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1.5; outline: none; resize: vertical; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
.damping-context-settings-textarea:focus { border-color: var(--dsw-alias-state-business-primary); }
.damping-context-settings-textarea:disabled { opacity: 0.5; cursor: default; }
.damping-context-settings-textarea::placeholder { color: var(--dsw-alias-label-dimmed); }
.damping-context-root, .damping-context-modal-card, .damping-context-ov-page, .damping-insights-section, .damping-context-settings-prefs { --damping-context-gap: 14px; }
.damping-context-root { padding: clamp(16px, 2.6cqi, 28px) clamp(18px, 3.4cqi, 40px) 28px; gap: var(--damping-context-gap); background: transparent; font-size: 13px; line-height: 20px; }
.damping-context-root .damping-context-cols { gap: var(--damping-context-gap); margin-bottom: var(--damping-context-gap); }
.damping-context-card, .damping-context-root .damping-context-card, body:not([data-ds-dark-theme]) .damping-context-card, body:not([data-ds-dark-theme]) .damping-context-root .damping-context-card { background: var(--dsw-alias-bg-layer-1, transparent); border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-lg, 14px); box-shadow: none; padding: 16px 18px; margin-bottom: var(--damping-context-gap); --damping-context-card-px: 18px; --damping-context-card-pb: 16px; }
.damping-context-card-title, body:not([data-ds-dark-theme]) .damping-context-card-title { margin-bottom: 10px; padding-bottom: 0; border-bottom: 0; font-size: 14px; line-height: 22px; font-weight: 600; gap: 8px; }
.damping-context-card-sub, .damping-context-card-rate { font-size: 12px; line-height: 18px; }
.damping-context-stat, body:not([data-ds-dark-theme]) .damping-context-stat { background: var(--dsw-alias-bg-layer-1, transparent); border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-lg, 14px); padding: 12px 14px; gap: 4px; box-shadow: none; }
.damping-context-stat-label { font-size: 12px; line-height: 18px; font-weight: 400; }
.damping-context-stat-value { font-size: 20px; line-height: 28px; text-align: left; }
.damping-context-stat-sub { font-size: 12px; line-height: 18px; }
.damping-context-ov-kpi { align-items: flex-start; padding: 14px 16px; }
.damping-context-ov-kpi .damping-context-stat-value { font-size: 24px; line-height: 32px; }
.damping-context-gran, .damping-context-kinds { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); border: 0; border-radius: 8px; padding: 2px; gap: 2px; }
.damping-context-gran-btn { font-size: 12px; line-height: 18px; padding: 3px 9px; border-radius: 6px; }
.damping-context-gran-on, .damping-context-gran-on:hover { background: var(--dsw-alias-bg-layer-1, #ffffff); color: var(--dsw-alias-label-primary); font-weight: 500; }
.damping-context-searchbox > input { border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 8px; background: var(--dsw-alias-bg-layer-1, transparent); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 18px; padding: 5px 10px; }
.damping-context-ov-chip { border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 8px; padding: 3px 10px; font-size: 12px; line-height: 18px; }
.damping-context-ov-chip-on, .damping-context-ov-chip-on:hover { background: var(--dsw-alias-bg-layer-1, #ffffff); border-color: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); color: var(--dsw-alias-label-primary); font-weight: 500; }
.damping-context-ov-session, body:not([data-ds-dark-theme]) .damping-context-ov-session { background: var(--dsw-alias-bg-layer-1, transparent); border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-lg, 14px); box-shadow: none; padding: 16px 18px; gap: 10px; }
.damping-context-ov-list-head { gap: 8px; margin-bottom: 10px; }
.damping-context-ov-list-title { font-size: 14px; line-height: 22px; }
.damping-context-ov-list-count { font-size: 12px; }
.damping-context-ov-tiles { gap: 12px; }
.damping-context-ov-grid { gap: 12px; }
.damping-context-ov-pager-btn, .damping-context-ov-pager-n, .damping-context-ov-day-chip { font-size: 12px; line-height: 18px; }
.damping-context-ov-tally, .damping-context-ov-skill-row, .damping-context-ov-proj { border-radius: 8px; }
.damping-context-empty { font-size: 13px; line-height: 20px; }
.damping-context-error-retry, .damping-context-ov-pager-btn { border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 8px; }
.damping-insights-section { gap: 12px; margin-top: 20px; padding-top: 16px; border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); }
.damping-insights-title { font-size: 14px; line-height: 22px; font-weight: 600; }
.damping-insights-section .damping-context-ov-first { gap: 12px; margin-bottom: 12px; }
.damping-insights-section .damping-context-ov-stats { gap: 12px; margin-bottom: 12px; }
.damping-context-modal-card { background: var(--dsw-alias-bg-layer-1, transparent); border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-lg, 14px); box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.4)); }
.damping-context-settings-prefs { font-size: 13px; line-height: 20px; }
.damping-context-settings-row { gap: 8px; }
.damping-context-settings-select { border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 8px; background: var(--dsw-alias-bg-layer-1, transparent); font-size: 12px; line-height: 18px; }
.damping-context-settings-textarea { border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 8px; background: var(--dsw-alias-bg-layer-1, transparent); font-size: 12px; line-height: 18px; }
.damping-ui-menu { position: absolute; z-index: 70; display: flex; flex-direction: column; gap: 2px; min-width: 140px; margin: 0; padding: 4px; box-sizing: border-box; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 10px; background: var(--dsw-alias-bg-layer-2, #ffffff); box-shadow: var(--dsw-elevation-prominent, 0 6px 20px rgba(0, 0, 0, 0.18)); }
.damping-ui-menu-root { position: relative; display: inline-flex; }
.damping-ui-menu-bottom { top: calc(100% + 4px); }
.damping-ui-menu-top { bottom: calc(100% + 4px); }
.damping-ui-menu-end { right: 0; }
.damping-ui-menu-start { left: 0; }
.damping-ui-menu-item { display: block; width: 100%; box-sizing: border-box; padding: 6px 10px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; text-align: left; cursor: pointer; white-space: nowrap; }
.damping-ui-menu-item:hover, .damping-ui-menu-item:focus-visible { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); outline: none; }
.damping-ui-menu-item[aria-checked='true'] { background: var(--dsw-alias-bg-layer-1, #fff); font-weight: 600; }
.damping-ui-markdown { font-size: 13px; line-height: 1.6; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.damping-ui-markdown p { margin: 0 0 8px; }
.damping-ui-markdown h1, .damping-ui-markdown h2, .damping-ui-markdown h3, .damping-ui-markdown h4, .damping-ui-markdown h5, .damping-ui-markdown h6 { margin: 12px 0 6px; font-weight: 600; line-height: 1.4; }
.damping-ui-markdown h1 { font-size: 18px; }
.damping-ui-markdown h2 { font-size: 16px; }
.damping-ui-markdown h3, .damping-ui-markdown h4, .damping-ui-markdown h5, .damping-ui-markdown h6 { font-size: 14px; }
.damping-ui-markdown ul, .damping-ui-markdown ol { margin: 0 0 8px; padding-left: 20px; }
.damping-ui-markdown pre { margin: 0 0 8px; padding: 8px 10px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08)); overflow-x: auto; }
.damping-ui-markdown code { font-family: var(--dsw-font-family-mono, ui-monospace, monospace); font-size: 12px; }
.damping-ui-markdown a { color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7)); text-decoration: underline; }
.damping-ui-markdown blockquote { margin: 0 0 8px; padding-left: 10px; border-left: 2px solid var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)); color: var(--dsw-alias-label-secondary); }
.damping-ui-json { margin: 0; padding: 8px 10px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08)); font-family: var(--dsw-font-family-mono, ui-monospace, monospace); font-size: 12px; line-height: 1.5; overflow: auto; color: var(--dsw-alias-label-primary); }
.damping-ui-state-dot { display: inline-block; flex: none; border-radius: 50%; corner-shape: round; background: var(--dsw-alias-label-secondary); }
.damping-ui-state-dot[data-state='done'] { background: var(--dsw-alias-state-success-primary, #1a9f60); }
.damping-ui-state-dot[data-state='ongoing'] { background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7)); }
.damping-ui-state-dot[data-state='warning'] { background: var(--dsw-alias-state-warn-primary, #eab308); }
.damping-ui-state-dot[data-state='error'] { background: var(--dsw-alias-state-error-primary, #d74242); }
.damping-ui-state-dot[data-state='idle'] { background: var(--dsw-alias-label-secondary); }
.damping-ui-file-glyph { display: inline-flex; align-items: center; justify-content: center; flex: none; border-radius: 6px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08)); color: var(--dsw-alias-label-secondary); font-weight: 600; letter-spacing: 0.02em; }
`

export const STYLES = BASE_STYLES + CONTEXT_STYLES + `
.damping-insight-card-aside { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 10px; min-width: 0; }
.damping-insight-busy { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-insight-busy .damping-spinner { width: 12px; height: 12px; }
.damping-overview-activity-card .damping-context-heat-scroll { margin-top: 2px; }
.damping-context-composition-card .damping-context-donut-row { padding-top: 2px; }
.damping-sessions-insights { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.damping-sessions-insight-tallies { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); align-items: start; gap: 14px; min-width: 0; }
.damping-sessions-insight-tallies > .damping-context-card { height: auto; margin-bottom: 0; }
.damping-sessions-insight-tallies .damping-context-ov-tally-card { height: auto; overflow: visible; }
.damping-sessions-insight-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.damping-sessions-insight-search { flex: 1 1 220px; min-width: 0; }
.damping-sessions-insight-toolbar .damping-requests-chart-tabs { flex: 0 0 auto; }
.damping-sessions-insight-toolbar .damping-requests-chart-tab { cursor: pointer; }
.damping-sessions-insight-pager { display: flex; align-items: center; justify-content: center; gap: 10px; }
.damping-sessions-insight-pager .damping-requests-more { min-width: 30px; padding: 4px 10px; }
.damping-sessions-insight-pager .damping-requests-more:disabled { opacity: 0.45; cursor: default; }
.damping-sessions-insight-list .damping-context-ov-grid { margin-top: 2px; }
@media (max-width: 640px) {
  .damping-sessions-insight-tallies { grid-template-columns: minmax(0, 1fr); }
}

.damping-overview-activity-card { container-type: inline-size; container-name: damping-activity; }
.damping-overview-activity-card .damping-context-heat-wrap { gap: 10px; }
.damping-overview-activity-card .damping-context-heat { display: grid; grid-template-rows: 18px auto; column-gap: 4px; row-gap: 4px; align-items: stretch; justify-content: stretch; flex: initial; gap: 4px; width: 100%; }
.damping-overview-activity-card .damping-context-heat-months { grid-column: 1 / -1; grid-row: 1; display: grid; grid-template-columns: subgrid; min-width: 0; }
.damping-overview-activity-card .damping-context-heat-mon { position: static; top: auto; left: auto; grid-row: 1; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-overview-activity-card .damping-context-heat-wds { grid-column: 1; grid-row: 2; display: grid; grid-template-rows: repeat(7, minmax(0, 1fr)); row-gap: 4px; padding-top: 0; align-self: stretch; min-width: 44px; }
.damping-overview-activity-card .damping-context-heat-wd { height: auto; min-height: 0; display: flex; align-items: center; justify-content: flex-end; padding-right: 2px; font-size: 12px; line-height: 1; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.damping-overview-activity-card .damping-context-heat-col { grid-row: 2; display: grid; grid-template-rows: repeat(7, auto); row-gap: 4px; padding-top: 0; min-width: 0; }
.damping-overview-activity-card .damping-context-heat-col > .damping-context-heat-cell { width: 100%; height: auto; aspect-ratio: 1 / 1; min-width: 0; border-radius: 22%; display: block; }
.damping-overview-activity-card .damping-context-heat-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 14px; }
.damping-overview-activity-card .damping-context-heat-summary { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.damping-overview-activity-card .damping-context-heat-legend { padding-top: 0; justify-content: flex-end; gap: 2px; margin-left: auto; }
.damping-overview-activity-card .damping-context-heat-legend .damping-context-heat-cell { width: 10px; height: 10px; aspect-ratio: auto; border-radius: 3px; display: inline-block; }
@container damping-activity (max-width: 560px) {
  .damping-overview-activity-card .damping-context-heat { column-gap: 2px; row-gap: 2px; }
  .damping-overview-activity-card .damping-context-heat-wds { display: none; }
  .damping-overview-activity-card .damping-context-heat-col { row-gap: 2px; }
}

.damping-overview-card .damping-context-ov-session-head { align-items: flex-start; }
.damping-overview-card .damping-context-ov-session-title { font-size: 14px; line-height: 22px; }
.damping-overview-card .damping-context-ov-running { align-self: flex-start; margin-top: 7px; width: 7px; height: 7px; background: var(--dsw-alias-state-success-primary, var(--color-green-500)); }

.damping-requests-select { appearance: none; -webkit-appearance: none; padding: 0 28px 0 10px; background-repeat: no-repeat; background-position: right 9px center; background-size: 12px 12px; cursor: pointer; transition: border-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out), background-color var(--ds-transition-duration, 0.2s) var(--ds-ease-in-out, ease-in-out); }
body:not([data-ds-dark-theme]) .damping-requests-select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6' fill='none' stroke='%235f6672' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
body[data-ds-dark-theme] .damping-requests-select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6' fill='none' stroke='%23a7adb8' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
.damping-requests-select:hover { border-color: var(--dsw-alias-border-l4, rgba(127, 127, 127, 0.36)); }
.damping-requests-select:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7)); outline-offset: 2px; }
.damping-context-root {
  --color-red-500: hsl(0 64% 56%);
  --color-orange-500: hsl(24 78% 55%);
  --color-amber-500: hsl(39 76% 49%);
  --color-green-500: hsl(145 46% 43%);
  --color-teal-500: hsl(174 52% 40%);
  --color-indigo-500: hsl(232 64% 58%);
  --color-violet-500: hsl(258 56% 61%);
  --color-purple-500: hsl(284 48% 57%);
  --color-pink-500: hsl(335 56% 58%);
  --color-slate-400: hsl(215 16% 57%);
  --color-blue-500: hsl(217 78% 57%);
}
.damping-context-root .damping-context-card-title-text > svg,
.damping-context-root .damping-context-ledger-label > svg,
.damping-context-root .damping-context-pi-labelicon { display: none; }
.damping-context-root .damping-context-stat-q { display: none; }
.damping-context-root .damping-context-event-icon { display: none; }

.damping-context-root { font-family: inherit; line-height: 21px; font-variant-numeric: tabular-nums; -webkit-font-smoothing: antialiased; }
.damping-context-root .damping-context-card-title { font-size: 14px; line-height: 22px; font-weight: 600; letter-spacing: 0; }
.damping-context-root .damping-context-core-kv { line-height: 1.3; }
.damping-context-root .damping-context-core-kv b { font-size: 20px; line-height: 1.2; font-weight: 600; letter-spacing: -0.01em; color: var(--dsw-alias-label-primary); }
.damping-context-root .damping-context-core-kv i { font-size: 12px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.damping-context-root .damping-context-core-kv-steps b,
.damping-context-root .damping-context-core-kv-turns b,
.damping-context-root .damping-context-core-kv-skills b,
.damping-context-root .damping-context-core-kv-answers b { color: var(--dsw-alias-label-primary); }
.damping-context-root .damping-context-ledger-label { font-size: 13px; line-height: 18px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.damping-context-root .damping-context-ledger-total { font-size: 13px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.damping-context-root .damping-context-ledger-chip { font-size: 12px; line-height: 18px; }
.damping-context-root .damping-context-ledger-chip-label { font-weight: 500; }
.damping-context-root .damping-context-ledger-chip b { font-weight: 600; }
.damping-context-root .damping-context-sl-row { font-size: 12px; line-height: 17px; }
.damping-context-root .damping-context-sl-pct { font-weight: 600; }
.damping-context-root .damping-context-ledger-team-count,
.damping-context-root .damping-context-strip-pair b { font-weight: 600; }
.damping-context-root .damping-context-cmd-kpi b { font-weight: 600; }
.damping-context-root .damping-context-fa-n { font-weight: 600; }
.damping-context-root .damping-context-card-sub { font-weight: 400; }

.damping-context-pulse { --damping-context-pulse-violet: hsl(258 56% 61%); --damping-context-pulse-cyan: hsl(174 52% 40%); --damping-context-pulse-line: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); gap: 14px; }
.damping-context-pulse .damping-context-pulse-header { grid-template-columns: minmax(210px, 1fr) auto; align-items: center; gap: 12px 20px; padding: 16px 18px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-lg, 14px); background: var(--dsw-alias-bg-layer-1, transparent); box-shadow: none; overflow: visible; }
.damping-context-pulse .damping-context-pulse-header::after { display: none; }
.damping-context-pulse .damping-context-pulse-eyebrow, .damping-context-pulse .damping-context-pulse-beacon, .damping-context-pulse .damping-context-pulse-heading p { display: none; }
.damping-context-pulse .damping-context-pulse-title-row { margin-top: 0; gap: 8px; }
.damping-context-pulse .damping-context-pulse-title-row h2 { font-size: 18px; line-height: 26px; font-weight: 600; letter-spacing: 0; }
.damping-context-pulse .damping-context-pulse-stats { gap: 0; align-self: center; }
.damping-context-pulse .damping-context-pulse-stat { padding: 0 16px; border: 0; border-left: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 0; background: transparent; box-shadow: none; }
.damping-context-pulse .damping-context-pulse-stat:first-child { border-left: 0; padding-left: 0; }
.damping-context-pulse .damping-context-pulse-stat:last-child { padding-right: 0; }
.damping-context-pulse .damping-context-pulse-stat dt { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.damping-context-pulse .damping-context-pulse-stat dd, .damping-context-pulse .damping-context-pulse-stat-running dd, .damping-context-pulse .damping-context-pulse-stat-messages dd { margin-top: 2px; color: var(--dsw-alias-label-primary); font-size: 24px; line-height: 30px; font-weight: 600; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; }
.damping-context-pulse .damping-context-pulse-main, .damping-context-pulse .damping-context-pulse-boards { gap: 14px; }
.damping-context-root .damping-context-pulse .damping-context-card { padding: 16px 18px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-lg, 14px); background: var(--dsw-alias-bg-layer-1, transparent); box-shadow: none; --damping-context-card-px: 18px; --damping-context-card-pb: 16px; }
.damping-context-pulse .damping-context-pulse-timeline, .damping-context-pulse .damping-context-pulse-tasks, .damping-context-pulse .damping-context-pulse-events { background: var(--dsw-alias-bg-layer-1, transparent); }
.damping-context-pulse .damping-context-card-title { font-size: 14px; line-height: 22px; font-weight: 600; }
.damping-context-pulse .damping-context-agents-legend { display: none; }
.damping-context-pulse .damping-context-agents-chips { gap: 6px; margin-bottom: 0; }
.damping-context-pulse .damping-context-agents-chips > .damping-context-agents-chip:not(.damping-context-agents-toggle) { display: none; }
.damping-context-pulse .damping-context-agents-chips:not(:has(.damping-context-agents-toggle)) { display: none; }
.damping-context-pulse .damping-context-agents-tools > .damping-context-card-sub { display: none; }
.damping-context-pulse .damping-context-pulse-selection b { color: var(--dsw-alias-label-primary); }
.damping-context-pulse .damping-context-pulse-stat-running, .damping-context-pulse .damping-context-pulse-stat-messages { color: inherit; }

.damping-context-root:has(> .damping-context-pulse) { padding: 16px 20px 16px; }
.damping-context-pulse .damping-context-col-graph .damping-context-agent-card { background: var(--dsw-alias-bg-layer-1, transparent); border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 10px; box-shadow: none; }
.damping-context-pulse .damping-context-col-graph .damping-context-agent-card:hover,
.damping-context-pulse .damping-context-col-graph .damping-context-agent-card:focus-visible,
.damping-context-pulse .damping-context-col-graph .damping-context-agent-card.damping-context-agent-hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); border-color: var(--dsw-alias-border-l4, rgba(127, 127, 127, 0.36)); box-shadow: none; transform: none; }
.damping-context-pulse .damping-context-col-graph .damping-context-agent-card:is(.damping-context-agent-pinned, .damping-context-member-pinned) { background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7)) 8%, var(--dsw-alias-bg-layer-1, #ffffff)); border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7)); box-shadow: none; }
.damping-context-pulse .damping-context-agents-toggle { display: inline-flex; align-items: center; }

.damping-context-pulse { gap: 16px; }
.damping-context-pulse .damping-context-pulse-main, .damping-context-pulse .damping-context-pulse-boards { gap: 16px; }
.damping-context-pulse .damping-context-agents-chips { margin-bottom: 10px; }
.damping-context-pulse .damping-context-card-title { margin-bottom: 12px; }

.damping-context-pulse .damping-context-comms-list { gap: 8px; padding: 0; }
.damping-context-pulse .damping-context-comms-event,
.damping-context-pulse .damping-context-comms-event:hover,
.damping-context-pulse .damping-context-comms-event-open {
  border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1, transparent);
  box-shadow: none;
}
.damping-context-pulse .damping-context-comms-event:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); border-color: var(--dsw-alias-border-l4, rgba(127, 127, 127, 0.36)); }
.damping-context-pulse .damping-context-comms-event-open { border-color: var(--dsw-alias-brand-primary, #3a83f7); background: color-mix(in srgb, var(--dsw-alias-brand-primary, #3a83f7) 5%, var(--dsw-alias-bg-layer-1, #ffffff)); }
.damping-context-pulse .damping-context-comms-hit { padding: 12px 14px; }
.damping-context-pulse .damping-context-comms-event:not(.damping-context-comms-event-open) .damping-context-comms-preview { -webkit-line-clamp: 1; display: -webkit-box; margin-top: 5px; white-space: normal; overflow-wrap: anywhere; }
.damping-context-pulse .damping-context-comms-event-open .damping-context-comms-preview { display: none; }
.damping-context-pulse .damping-context-comms-event-head { gap: 4px 10px; }
.damping-context-pulse .damping-context-comms-flow { gap: 4px 8px; }
.damping-context-pulse .damping-context-comms-party-name { font-weight: 600; }
.damping-context-pulse .damping-context-comms-role { color: var(--dsw-alias-label-secondary); }
.damping-context-pulse .damping-context-comms-kind { color: var(--damping-context-kind); background: color-mix(in srgb, var(--damping-context-kind) 9%, transparent); border: 1px solid color-mix(in srgb, var(--damping-context-kind) 28%, transparent); font-weight: 500; }
.damping-context-pulse .damping-context-comms-outcome { color: var(--damping-context-kind); font-weight: 600; }
.damping-context-pulse .damping-context-comms-arrow { color: var(--dsw-alias-label-secondary); opacity: 0.7; }
.damping-context-pulse .damping-context-pulse-event-stream .damping-context-comms-list { max-height: 560px; }

.damping-context-pulse .damping-context-comms-event { border-left: 2px solid var(--damping-context-kind, var(--dsw-alias-brand-primary)); }
.damping-context-pulse .damping-context-comms-event:hover { border-left-color: var(--damping-context-kind, var(--dsw-alias-brand-primary)); }
.damping-context-pulse .damping-context-comms-event-open { border-color: color-mix(in srgb, var(--damping-context-kind) 42%, var(--dsw-alias-border-l2)); border-left: 2px solid var(--damping-context-kind); background: color-mix(in srgb, var(--damping-context-kind) 5%, var(--dsw-alias-bg-layer-1, #ffffff)); }
.damping-context-pulse .damping-context-comms-avatar { font-weight: 600; }

.damping-context-psec {
  --color-red-500: hsl(0 64% 56%);
  --color-orange-500: hsl(24 78% 55%);
  --color-amber-500: hsl(39 76% 49%);
  --color-green-500: hsl(145 46% 43%);
  --color-teal-500: hsl(174 52% 40%);
  --color-indigo-500: hsl(232 64% 58%);
  --color-violet-500: hsl(258 56% 61%);
  --color-purple-500: hsl(284 48% 57%);
  --color-pink-500: hsl(335 56% 58%);
  --color-slate-400: hsl(215 16% 57%);
  --color-blue-500: hsl(217 78% 57%);
  padding: 2px 6px 4px;
  gap: 8px;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}
.damping-context-psec .damping-context-psec-current { min-height: 30px; gap: 8px; }
.damping-context-psec .damping-context-psec-figure { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px; font-size: 12px; }
.damping-context-psec .damping-context-psec-figure b { font-size: 16px; line-height: 20px; font-weight: 600; }
.damping-context-psec .damping-context-psec-pct { flex: none; padding: 1px 7px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-brand-primary, #3a83f7) 10%, transparent); color: var(--dsw-alias-brand-primary, #3a83f7); font-size: 12px; font-weight: 600; line-height: 18px; font-variant-numeric: tabular-nums; }
.damping-context-psec .damping-context-psec-steps { margin: 0 -4px; padding: 3px 4px; border-radius: 6px; }
.damping-context-psec .damping-context-psec-steps-label { font-weight: 500; }
.damping-context-psec .damping-context-psec-view { color: var(--dsw-alias-brand-primary, #3a83f7); font-weight: 500; }
.damping-context-psec .damping-context-psec-view .damping-context-psec-arrow { color: var(--dsw-alias-brand-primary, #3a83f7); }
.damping-context-psec .damping-context-psec-plot { height: 44px; gap: 2px; border-bottom: 0; }
.damping-context-psec .damping-context-psec-foot-body { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; align-items: stretch; width: 100%; }
.damping-context-psec .damping-context-psec-unit { display: flex; min-width: 0; align-items: stretch; padding: 4px 6px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)); }
.damping-context-psec .damping-context-psec-stat { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; width: 100%; min-width: 0; padding: 0; border-radius: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 16px; text-align: left; white-space: normal; }
.damping-context-psec .damping-context-psec-stat b { font-size: 14px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.damping-context-psec .damping-context-psec-sep { display: none; }

.damping-context-psec .damping-context-psec-foot { padding-left: 0; }

.damping-context-psec { position: relative; }
.damping-context-psec.damping-context-psec-folded .damping-context-psec-fold { position: absolute; top: 5px; right: calc(-1 * var(--damping-context-psec-rail)); transform: none; }

.damping-context-psec.damping-context-psec-folded .damping-context-psec-foot { position: static; }

.damping-context-modal-card {
  --color-red-500: hsl(0 64% 56%);
  --color-orange-500: hsl(24 78% 55%);
  --color-amber-500: hsl(39 76% 49%);
  --color-green-500: hsl(145 46% 43%);
  --color-teal-500: hsl(174 52% 40%);
  --color-indigo-500: hsl(232 64% 58%);
  --color-violet-500: hsl(258 56% 61%);
  --color-purple-500: hsl(284 48% 57%);
  --color-pink-500: hsl(335 56% 58%);
  --color-slate-400: hsl(215 16% 57%);
  --color-blue-500: hsl(217 78% 57%);
  padding: 18px 20px;
  font-size: 13px;
  line-height: 21px;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}
.damping-context-modal-card .damping-context-modal-head { align-items: center; gap: 8px; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); }
.damping-context-modal-card .damping-context-modal-title { font-size: 16px; line-height: 24px; font-weight: 600; }
.damping-context-modal-card .damping-context-modal-close { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border-radius: 8px; font-size: 17px; }
.damping-context-modal-card .damping-context-card { padding: 14px 16px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: var(--dsw-radius-lg, 14px); box-shadow: none; }
.damping-context-modal-card .damping-context-card-title { font-size: 14px; line-height: 22px; font-weight: 600; }
.damping-context-modal-card .damping-context-card-title-text > svg { display: none; }
.damping-context-modal-card .damping-context-overview-num > b { font-size: 24px; line-height: 30px; font-weight: 600; letter-spacing: -0.01em; }
.damping-context-modal-card .damping-context-card-sub { font-size: 12px; line-height: 18px; }

.damping-context-modal-backdrop { padding: 24px; background: color-mix(in srgb, var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.45)) 82%, transparent); }
.damping-context-modal-card { padding: 0; border-radius: 18px; overflow: hidden; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); --damping-context-modal-h: min(86vh, 820px); }
.damping-context-modal-card .damping-context-modal-head { margin: 0; padding: 18px 24px; border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); background: var(--dsw-alias-bg-layer-1, transparent); flex: none; }
.damping-context-modal-card .damping-context-modal-title { font-size: 18px; line-height: 26px; font-weight: 600; letter-spacing: -0.01em; }
.damping-context-modal-card .damping-context-modal-close { width: 30px; height: 30px; border-radius: 10px; }
.damping-context-modal-card .damping-context-modal-body { padding: 20px 24px 24px; gap: 16px; }
.damping-context-modal-card .damping-context-modal-body > .damping-context-card { padding: 18px 20px; margin-bottom: 0; border-radius: 16px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); background: var(--dsw-alias-bg-layer-1, transparent); box-shadow: none; }
.damping-context-modal-card [data-damping-context-current] { background: linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-brand-primary, #3a83f7) 6%, var(--dsw-alias-bg-layer-1, #ffffff)), var(--dsw-alias-bg-layer-1, #ffffff) 58%); }
.damping-context-modal-card [data-damping-context-current] .damping-context-card-title { margin-bottom: 10px; }
.damping-context-modal-card [data-damping-context-current] .damping-context-card-sub { padding: 2px 9px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08)); font-size: 12px; line-height: 18px; }
.damping-context-modal-card .damping-context-overview-num { align-items: baseline; flex-wrap: nowrap; gap: 8px; margin-bottom: 14px; }
.damping-context-modal-card .damping-context-overview-num > b { flex: none; font-size: 32px; line-height: 38px; font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.damping-context-modal-card .damping-context-overview-num > span:not(.damping-context-overview-pct) { min-width: 0; font-size: 13px; line-height: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.damping-context-modal-card .damping-context-overview-pct { margin-left: auto; flex: none; display: inline-flex; align-items: baseline; gap: 5px; padding: 3px 11px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-brand-primary, #3a83f7) 10%, transparent); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.damping-context-modal-card .damping-context-overview-pct b { font-size: 15px; line-height: 20px; font-weight: 600; color: var(--dsw-alias-brand-primary, #3a83f7); }
.damping-context-modal-card [data-damping-context-current] .damping-context-stacked { border-radius: 999px; height: 12px !important; }
.damping-context-modal-card [data-damping-context-current] .damping-context-stacked-seg { border-radius: 0; }
.damping-context-modal-card .damping-context-legend { grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 6px 8px; margin-top: 14px; }
.damping-context-modal-card .damping-context-chip { padding: 5px 8px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)); gap: 6px; }
.damping-context-modal-card .damping-context-chip:hover, .damping-context-modal-card .damping-context-chip-on { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); }
.damping-context-modal-card .damping-context-chip-label { font-weight: 500; }
.damping-context-modal-card .damping-context-chip-nums { font-variant-numeric: tabular-nums; }
.damping-context-modal-card .damping-context-br-head { padding-bottom: 14px; margin-bottom: 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); }
.damping-context-modal-card .damping-context-br > .damping-context-br-head > .damping-context-card-title { margin-bottom: 10px; align-items: center; }
.damping-context-modal-card .damping-context-br-ctl { gap: 8px; }
.damping-context-modal-card .damping-context-br-ctl .damping-context-gran { border-radius: 8px; padding: 2px; }
.damping-context-modal-card .damping-context-br-ctl .damping-context-gran-btn { padding: 4px 10px; line-height: 16px; border-radius: 6px; }
.damping-context-modal-card .damping-context-br-ctl .damping-context-br-pick { height: 28px; padding: 0 9px; border-radius: 8px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); background: var(--dsw-alias-bg-layer-1, transparent); }
.damping-context-modal-card .damping-context-br-bar { padding: 12px 14px; border-radius: 12px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)); gap: 12px; }
.damping-context-modal-card .damping-context-br-meta { gap: 4px 14px; font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; }
.damping-context-modal-card .damping-context-br-bar .damping-context-stacked { border-radius: 999px; }
.damping-context-modal-card .damping-context-br-map-btn { border-radius: 10px; background: var(--dsw-alias-bg-layer-1, transparent); border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); }
.damping-context-modal-card .damping-context-br-scroll { padding-right: 2px; }
.damping-context-modal-card .damping-context-br-cats { gap: 8px; margin-top: 14px; }
.damping-context-modal-card .damping-context-br-cat { border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 12px; background: var(--dsw-alias-bg-layer-1, transparent); overflow: clip; }
.damping-context-modal-card .damping-context-br-cat-row { min-height: 44px; padding: 10px 12px; gap: 8px; border-radius: 12px; background: transparent; font-size: 13px; line-height: 20px; }
.damping-context-modal-card .damping-context-br-cat-row:hover, .damping-context-modal-card .damping-context-br-cat-row.damping-context-br-cat-open { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); }
.damping-context-modal-card .damping-context-br-cat-row.damping-context-br-cat-on { background: color-mix(in srgb, var(--damping-context-cat-hue, var(--dsw-alias-brand-primary)) 8%, transparent); }
.damping-context-modal-card .damping-context-br-cat-label { font-weight: 600; font-size: 13px; }
.damping-context-modal-card .damping-context-br-cat-count, .damping-context-modal-card .damping-context-br-tokens, .damping-context-modal-card .damping-context-br-pct, .damping-context-modal-card .damping-context-br-pos { font-variant-numeric: tabular-nums; }
.damping-context-modal-card .damping-context-br-cat-row i { width: 8px; height: 8px; border-radius: 3px; }
.damping-context-modal-card .damping-context-br-body { border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); padding: 10px 12px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.04)); }
.damping-context-modal-card .damping-context-br-chev { color: var(--dsw-alias-label-secondary); opacity: 0.7; }

.damping-prompt-optimize { display: flex; align-items: center; gap: 6px; min-width: 0; }
.damping-prompt-optimize-button { box-sizing: border-box; display: grid; place-items: center; flex: none; width: 32px; height: 32px; padding: 0; border: none; border-radius: 999px; corner-shape: round; background: var(--dsw-alias-button-info-fill); color: var(--dsw-alias-label-on-color); cursor: pointer; transition: background-color 100ms ease; }
.damping-prompt-optimize-button > svg { display: block; width: 17px; height: 17px; }
@media (hover: hover) { .damping-prompt-optimize-button:hover:not(:disabled) { background: var(--dsw-alias-button-info-hover); } }
.damping-prompt-optimize-button:disabled { opacity: 0.4; cursor: default; }
.damping-prompt-optimize[data-status='optimizing'] .damping-prompt-optimize-button { opacity: 1; cursor: pointer; border: 2px solid var(--dsw-alias-label-on-color); animation: damping-prompt-border-breathe 1.8s ease-in-out infinite; }
.damping-prompt-optimize[data-status='optimizing'][data-paused='true'] .damping-prompt-optimize-button { animation: none; border-color: var(--dsw-alias-label-on-color); }
@keyframes damping-prompt-border-breathe { 0%, 100% { border-color: color-mix(in srgb, var(--dsw-alias-label-on-color, #ffffff) 30%, transparent); } 50% { border-color: var(--dsw-alias-label-on-color, #ffffff); } }
.damping-prompt-optimize .damping-prompt-progress { position: relative; display: grid; place-items: center; width: 20px; height: 20px; }
.damping-prompt-optimize .damping-prompt-progress-ring { position: absolute; inset: 0; display: block; width: 100%; height: 100%; animation: damping-prompt-progress-spin 850ms linear infinite; }
.damping-prompt-optimize .damping-prompt-progress[data-paused='true'] .damping-prompt-progress-ring { animation-play-state: paused; }
.damping-prompt-optimize .damping-prompt-progress-glyph { position: relative; display: block; width: 9px; height: 9px; }
@keyframes damping-prompt-progress-spin { to { transform: rotate(360deg); } }
.damping-prompt-optimize-error { max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 16px; color: var(--dsw-alias-state-error-primary, #c03636); }
.damping-prompt-optimize-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: reduce) {
  .damping-prompt-optimize-button { transition: none; }
  .damping-prompt-progress-ring { animation: none; }
  .damping-prompt-optimize[data-status='optimizing'] .damping-prompt-optimize-button { animation: none; }
}

.damping-btw-window { position: fixed; z-index: 210; display: flex; flex-direction: column; min-width: 320px; min-height: 260px; max-width: calc(100vw - 16px); max-height: calc(100vh - 16px); box-sizing: border-box; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 14px; background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-layer-2, #ffffff)); color: var(--dsw-alias-label-primary, #15171b); box-shadow: var(--dsw-elevation-prominent, 0 12px 40px rgba(0, 0, 0, 0.22)); overflow: hidden; }
.damping-btw-window-head { flex: none; display: flex; align-items: center; gap: 4px; height: 42px; padding: 0 8px 0 14px; border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); cursor: grab; user-select: none; touch-action: none; }
.damping-btw-window-head:active { cursor: grabbing; }
.damping-btw-window-title { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-primary, #15171b); }
.damping-btw-window-title > svg { flex: none; display: block; width: 16px; height: 16px; }
.damping-btw-window-icon { flex: none; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; }
.damping-btw-window-icon > svg { display: block; width: 14px; height: 14px; }
.damping-btw-window-icon:hover:not([aria-disabled='true']) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); color: var(--dsw-alias-label-primary, #15171b); }
.damping-btw-window-icon:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3a83f7); outline-offset: 1px; }
.damping-btw-window-icon[aria-disabled='true'] { opacity: 0.45; cursor: default; }
.damping-btw-window-body { flex: 1 1 auto; min-height: 0; min-width: 0; display: flex; flex-direction: column; }

.damping-btw-window[data-state='minimize'],
.damping-btw-window[data-state='close'] {
  pointer-events: none;
}
.damping-btw-window-body > * { flex: 1 1 auto; min-height: 0; min-width: 0; }
.damping-btw-window [data-goal-bar] { display: none; }
.damping-btw-window-resize { position: absolute; right: 0; bottom: 0; width: 20px; height: 20px; cursor: nwse-resize; touch-action: none; }
.damping-btw-window-resize::after { content: ''; position: absolute; right: 5px; bottom: 5px; width: 9px; height: 9px; border-right: 1.5px solid var(--dsw-alias-label-dimmed, rgba(127, 127, 127, 0.55)); border-bottom: 1.5px solid var(--dsw-alias-label-dimmed, rgba(127, 127, 127, 0.55)); border-radius: 0 0 2px 0; }
.damping-btw-tab-error { flex: none; margin: 0; padding: 6px 12px; border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)); color: var(--dsw-alias-state-error-primary, #c03636); font-size: 12px; line-height: 18px; }
.damping-btw-tab-notice { margin: 0; padding: 12px 16px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.damping-btw-tab-recovery { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 12px 16px; }
.damping-btw-tab-recovery .damping-btw-tab-notice { padding: 0; }
.damping-btw-retry { height: 24px; padding: 0 9px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary, #15171b); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; }
.damping-btw-retry:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); }
.damping-btw-retry:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3a83f7); outline-offset: 1px; }
.damping-btw-minimized { position: fixed; right: 64px; bottom: 16px; z-index: 200; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px 0 10px; box-sizing: border-box; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 999px; corner-shape: round; background: var(--dsw-alias-bg-layer-1, #ffffff); color: var(--dsw-alias-label-primary, #15171b); box-shadow: var(--dsw-elevation-prominent, 0 4px 16px rgba(0, 0, 0, 0.16)); font: inherit; font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer; }
.damping-btw-minimized > svg { flex: none; display: block; width: 16px; height: 16px; }
.damping-btw-minimized:hover, .damping-btw-minimized:focus, .damping-btw-minimized:focus-visible { background: color-mix(in srgb, var(--dsw-alias-bg-layer-1, #ffffff) 94%, var(--dsw-alias-label-primary, #15171b) 6%); border-color: var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.36)); }
.damping-btw-minimized:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3a83f7); outline-offset: 2px; }

.damping-modal-dialog.damping-workspace-folders-dialog { width: min(560px, 100%); }
.damping-workspace-folders-body { gap: 6px; }
.damping-workspace-folders-hint { margin: 0 0 6px; color: var(--dsw-alias-label-secondary, #5f6368); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.damping-workspace-folders-label { margin-top: 4px; color: var(--dsw-alias-label-secondary, #5f6368); font-size: 13px; line-height: 18px; font-weight: 500; }
.damping-workspace-folders-name { box-sizing: border-box; width: 100%; height: 36px; margin: 0; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l4, rgba(127, 127, 127, 0.35)); border-radius: var(--dsw-radius-md, 10px); outline: none; background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-layer-2, #ffffff)); color: var(--dsw-alias-label-primary, #15171b); font: inherit; font-size: 14px; line-height: 22px; }
.damping-workspace-folders-name:focus-visible { border-color: var(--dsw-alias-state-business-primary, #3a83f7); outline: 2px solid var(--dsw-alias-state-business-primary, #3a83f7); outline-offset: 1px; }
.damping-workspace-folders-name:disabled { opacity: 0.55; cursor: not-allowed; }
.damping-workspace-folders-list { display: flex; flex-direction: column; gap: 8px; max-height: 310px; margin: 2px 0; padding: 0 2px 0 0; overflow-y: auto; overscroll-behavior: contain; list-style: none; }
.damping-workspace-folders-row { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; align-items: center; gap: 10px; min-width: 0; padding: 10px 10px 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 12px; background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, #ffffff)); }
.damping-workspace-folders-row--primary { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 45%, var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22))); background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 5%, var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, #ffffff))); }
.damping-workspace-folders-folder-icon { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; color: var(--dsw-alias-label-secondary, #5f6368); }
.damping-workspace-folders-folder-icon > svg { display: block; width: 16px; height: 16px; }
.damping-workspace-folders-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.damping-workspace-folders-folder-name { display: block; overflow: hidden; color: var(--dsw-alias-label-primary, #15171b); font-size: 13px; line-height: 18px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
.damping-workspace-folders-path { overflow: hidden; color: var(--dsw-alias-label-secondary, #5f6368); font-size: 12px; line-height: 16px; text-overflow: ellipsis; white-space: nowrap; }
.damping-workspace-folders-controls { display: flex; align-items: center; justify-content: flex-end; gap: 5px; min-width: 0; }
.damping-workspace-folders-primary { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 3px; flex: none; height: 28px; padding: 0 6px; border: 0.5px solid transparent; border-radius: var(--dsw-radius-sm, 8px); color: var(--dsw-alias-label-secondary, #5f6368); font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer; }
.damping-workspace-folders-primary input { position: absolute; width: 1px; height: 1px; margin: 0; opacity: 0; }
.damping-workspace-folders-primary:has(input:checked) { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 32%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 10%, transparent); color: var(--dsw-alias-label-primary, #15171b); }
.damping-workspace-folders-primary:has(input:focus-visible) { outline: 2px solid var(--dsw-alias-state-business-primary, #3a83f7); outline-offset: 1px; }
.damping-workspace-folders-primary:has(input:disabled) { cursor: not-allowed; opacity: 0.55; }
.damping-workspace-folders-star { display: block; width: 14px; height: 14px; flex: none; }
.damping-workspace-folders-primary input:checked ~ .damping-workspace-folders-star { fill: currentColor; }
.damping-workspace-folders-primary:has(input:checked) .damping-workspace-folders-star { color: var(--dsw-alias-state-business-primary, #3a83f7); }
.damping-workspace-folders-access-wrap { position: relative; display: inline-flex; align-items: center; flex: none; }
.damping-workspace-folders-access { appearance: none; -webkit-appearance: none; flex: none; height: 28px; max-width: 92px; margin: 0; padding: 0 22px 0 8px; border: 0; border-radius: var(--dsw-radius-sm, 8px); outline: none; background: transparent; color: var(--dsw-alias-label-primary, #15171b); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; }
.damping-workspace-folders-access-chevron { position: absolute; top: 50%; right: 6px; width: 12px; height: 12px; margin-top: -6px; pointer-events: none; color: var(--dsw-alias-label-secondary, #5f6368); opacity: 0.8; }
@media (hover: hover) { .damping-workspace-folders-access:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); } .damping-workspace-folders-access-wrap:hover .damping-workspace-folders-access-chevron { color: var(--dsw-alias-label-primary, #15171b); opacity: 1; } }
.damping-workspace-folders-access:focus-visible { background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-layer-2, #ffffff)); outline: 2px solid var(--dsw-alias-state-business-primary, #3a83f7); outline-offset: 1px; }
.damping-workspace-folders-access:disabled { opacity: 0.55; cursor: not-allowed; }
.damping-workspace-folders-access--primary { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: 3px; min-width: 54px; padding: 0 8px; border: 0.5px solid transparent; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3a83f7) 8%, transparent); color: var(--dsw-alias-label-primary, #15171b); font-weight: 500; cursor: default; }
.damping-workspace-folders-access-lock { display: block; flex: none; width: 12px; height: 12px; color: var(--dsw-alias-label-secondary, #5f6368); }
.damping-workspace-folders-remove { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 26px; height: 26px; padding: 0; border: none; border-radius: var(--dsw-radius-sm, 8px); outline: none; background: transparent; color: var(--dsw-alias-label-secondary, #5f6368); cursor: pointer; }
.damping-workspace-folders-remove > svg { display: block; width: 12px; height: 12px; }
@media (hover: hover) { .damping-workspace-folders-remove:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); color: var(--dsw-alias-label-primary, #15171b); } }
.damping-workspace-folders-remove:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #3a83f7); outline-offset: 1px; }
.damping-workspace-folders-remove:disabled { opacity: 0.35; cursor: not-allowed; }
.damping-workspace-folders-add { display: flex; align-items: center; justify-content: center; gap: 6px; box-sizing: border-box; width: 100%; height: 38px; margin-top: 2px; padding: 0 12px; border: 0.5px dashed var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.3)); border-radius: var(--dsw-radius-md, 10px); outline: none; background: transparent; color: var(--dsw-alias-label-primary, #15171b); font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }
.damping-workspace-folders-add > svg { display: block; width: 16px; height: 16px; flex: none; }
@media (hover: hover) { .damping-workspace-folders-add:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); } }
.damping-workspace-folders-add:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #3a83f7); outline-offset: 1px; }
.damping-workspace-folders-add:disabled { opacity: 0.5; cursor: not-allowed; }
.damping-workspace-folders-add--empty { flex-direction: column; justify-content: center; gap: 10px; height: auto; min-height: 128px; padding: 20px 16px; border-radius: 12px; text-align: center; }
.damping-workspace-folders-add-icon { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; corner-shape: round; background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); color: var(--dsw-alias-label-secondary, #5f6368); }
.damping-workspace-folders-add-icon > svg { display: block; width: 20px; height: 20px; }
.damping-workspace-folders-add-copy { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.damping-workspace-folders-add-title { color: var(--dsw-alias-label-primary, #15171b); font-size: 14px; line-height: 22px; font-weight: 500; }
.damping-workspace-folders-add-subtitle { color: var(--dsw-alias-label-secondary, #5f6368); font-size: 12px; line-height: 18px; }
.damping-workspace-folders-state { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 44px; padding: 12px 0; color: var(--dsw-alias-label-secondary, #5f6368); font-size: 13px; line-height: 20px; }
.damping-workspace-folders-spinner { flex: none; width: 14px; height: 14px; box-sizing: border-box; border: 2px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.3)); border-top-color: var(--dsw-alias-state-business-primary, #3a83f7); border-radius: 50%; corner-shape: round; animation: damping-spin 800ms linear infinite; }
.damping-workspace-folders-error { margin-top: 4px; }
.damping-workspace-folders-footer { flex-wrap: wrap; padding-top: 2px; }
.damping-workspace-folders-footer .damping-modal-button--primary { min-width: 72px; }
.damping-workspace-folders-remove-workspace { margin-right: auto; padding: 0 10px; color: var(--dsw-alias-state-error-primary, #d93025); }
.damping-workspace-folders-confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-right: auto; }
.damping-workspace-folders-confirm .damping-workspace-folders-remove-workspace { margin-right: 0; }
.damping-workspace-folders-remove-workspace--confirm { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d93025) 10%, transparent); font-weight: 500; }
@media (hover: hover) { .damping-workspace-folders-remove-workspace:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d93025) 9%, transparent); } }
.damping-workspace-folders-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 560px) {
  .damping-workspace-folders-row { grid-template-columns: 20px minmax(0, 1fr); align-items: start; }
  .damping-workspace-folders-controls { grid-column: 1 / -1; justify-content: flex-start; flex-wrap: wrap; }
  .damping-workspace-folders-access, .damping-workspace-folders-primary { height: 34px; }
  .damping-workspace-folders-remove { width: 34px; height: 34px; }
  .damping-workspace-folders-add { height: 42px; }
  .damping-workspace-folders-add--empty { height: auto; min-height: 140px; }
}
body[data-ds-dark-theme] .dsh-timeline .timeline-tree-picker select {
  color-scheme: dark;
  color: var(--dsw-alias-label-primary, #f2f3f5);
}
body[data-ds-dark-theme] .dsh-timeline .timeline-tree-picker select option {
  background-color: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, #1f1f23));
  color: var(--dsw-alias-label-primary, #f2f3f5);
}
body[data-ds-dark-theme] .dsh-timeline .timeline-tree-picker select option:checked {
  background-color: var(--dsw-alias-state-business-primary, #3a83f7);
  color: var(--dsw-alias-label-primary-foreground, #0f1115);
}

.damping-recap-backdrop { position: fixed; inset: 0; z-index: 1300; display: flex; align-items: center; justify-content: center; padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px 24px; background: color-mix(in srgb, var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.45)) 88%, transparent); -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); }
.damping-recap-card { box-sizing: border-box; display: flex; flex-direction: column; width: min(840px, calc(100vw - 32px)); max-height: min(88vh, 860px, 100%); overflow: hidden; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, #ffffff)); border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 18px; box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.4)); font-size: 13px; line-height: 1.6; outline: none; }
.damping-recap-head { flex: none; display: flex; align-items: center; gap: 10px; padding: 18px 24px; border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); background: var(--dsw-alias-bg-layer-1, transparent); }
.damping-recap-mark { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; color: var(--dsw-alias-brand-primary, #3a83f7); background: color-mix(in srgb, var(--dsw-alias-brand-primary, #3a83f7) 10%, transparent); }
.damping-recap-mark > svg { display: block; width: 17px; height: 17px; }
.damping-recap-heading { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.damping-recap-title { margin: 0; font-size: 18px; line-height: 26px; font-weight: 600; letter-spacing: -0.01em; }
.damping-recap-scope { display: inline-flex; align-items: center; width: fit-content; min-height: 20px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 999px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.damping-recap-icon { flex: none; margin-left: auto; display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 10px; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer; transition: background-color 120ms ease, color 120ms ease; }
.damping-recap-icon:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); color: var(--dsw-alias-label-primary); }
.damping-recap-icon > svg { display: block; width: 15px; height: 15px; }
.damping-recap-body-wrap { position: relative; display: flex; flex: 1 1 auto; min-width: 0; min-height: 0; }
.damping-recap-body { flex: 1 1 auto; min-width: 0; min-height: 0; overflow-y: auto; padding: 20px 24px 52px; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-primary, #15171b) 24%, transparent) transparent; }
.damping-recap-body:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3a83f7); outline-offset: -3px; border-radius: 10px; }
.damping-recap-markdown { min-height: 80px; }
.damping-recap-markdown .damping-ui-markdown { font-size: 13.5px; line-height: 1.72; }
.damping-recap-markdown .damping-ui-markdown p { margin: 0 0 12px; }
.damping-recap-markdown .damping-ui-markdown h1, .damping-recap-markdown .damping-ui-markdown h2, .damping-recap-markdown .damping-ui-markdown h3, .damping-recap-markdown .damping-ui-markdown h4 { margin: 20px 0 9px; padding-bottom: 6px; border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); font-size: 15px; line-height: 1.4; }
.damping-recap-markdown .damping-ui-markdown h1:first-child, .damping-recap-markdown .damping-ui-markdown h2:first-child, .damping-recap-markdown .damping-ui-markdown h3:first-child { margin-top: 0; }
.damping-recap-markdown .damping-ui-markdown ul, .damping-recap-markdown .damping-ui-markdown ol { margin: 0 0 12px; padding-left: 22px; }
.damping-recap-markdown .damping-ui-markdown li { margin: 5px 0; }
.damping-recap-markdown .damping-ui-markdown li::marker { color: var(--dsw-alias-brand-primary, #3a83f7); }
.damping-recap-markdown .damping-ui-markdown code { padding: 1px 5px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 5px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08)); font-size: 12px; }
.damping-recap-markdown .damping-ui-markdown pre code { padding: 0; border: 0; border-radius: 0; background: transparent; }
.damping-recap-markdown .damping-ui-markdown pre { margin: 0 0 12px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 9px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08)); }
.damping-recap-note { margin: 0 0 14px; padding: 8px 11px; border-left: 2px solid var(--dsw-alias-state-warning-primary, #d97706); border-radius: 9px; background: color-mix(in srgb, var(--dsw-alias-state-warning-primary, #d97706) 10%, transparent); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }
.damping-recap-loading { display: flex; flex-direction: column; gap: 18px; }
.damping-recap-skeleton { display: flex; flex-direction: column; gap: 9px; }
.damping-recap-skeleton span { display: block; height: 12px; width: 100%; border-radius: 6px; background: color-mix(in srgb, var(--dsw-alias-label-primary, #15171b) 10%, transparent); animation: damping-recap-pulse 1.4s ease-in-out infinite; }
.damping-recap-skeleton span:nth-child(2) { width: 82%; }
.damping-recap-skeleton span:nth-child(3) { width: 91%; }
.damping-recap-skeleton span:nth-child(4) { width: 64%; }
@keyframes damping-recap-pulse { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
.damping-recap-state { display: flex; align-items: center; gap: 10px; color: var(--dsw-alias-label-secondary); }
.damping-recap-empty { padding: 28px 0; color: var(--dsw-alias-label-secondary); }
.damping-recap-empty p { margin: 0; font-size: 13px; line-height: 1.7; }
.damping-recap-error { flex-wrap: wrap; color: var(--dsw-alias-state-error-primary, #c03636); }
.damping-recap-spinner { flex: none; width: 18px; height: 18px; border: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary, #3a83f7) 22%, transparent); border-top-color: var(--dsw-alias-brand-primary, #3a83f7); border-radius: 999px; corner-shape: round; animation: damping-recap-spin 800ms linear infinite; }
@keyframes damping-recap-spin { to { transform: rotate(360deg); } }
.damping-recap-scroll-hint { position: absolute; left: 50%; bottom: 12px; transform: translateX(-50%); display: inline-flex; align-items: center; min-height: 26px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 999px; background: var(--dsw-alias-bg-layer-1, #ffffff); box-shadow: var(--dsw-shadow-lv2, 0 4px 12px rgba(0, 0, 0, 0.18)); color: var(--dsw-alias-label-secondary); font-family: inherit; font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer; }
.damping-recap-scroll-hint:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08)); color: var(--dsw-alias-label-primary); }
.damping-recap-foot { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 14px 24px; border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); background: var(--dsw-alias-bg-layer-1, transparent); }
.damping-recap-copy-state { margin-right: auto; min-height: 18px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.damping-recap-copy-state.is-copied { color: var(--dsw-alias-state-success-primary, #1f8f55); }
.damping-recap-copy-state.is-failed { color: var(--dsw-alias-state-error-primary, #c03636); }
.damping-recap-hint { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-dimmed, var(--dsw-alias-label-secondary)); }
.damping-recap-action { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 30px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 8px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)); color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12px; line-height: 18px; cursor: pointer; transition: background-color 120ms ease; }
.damping-recap-action:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); }
.damping-recap-action:disabled { opacity: 0.45; cursor: default; }
.damping-recap-action.is-primary { border-color: transparent; background: var(--dsw-alias-button-info-fill, #3a83f7); color: var(--dsw-alias-label-on-color, #ffffff); }
.damping-recap-action.is-primary:hover:not(:disabled) { background: var(--dsw-alias-button-info-hover, #2f70dc); }
.damping-recap-action > svg { display: block; width: 14px; height: 14px; }
.damping-recap-icon:focus-visible, .damping-recap-action:focus-visible, .damping-recap-scroll-hint:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3a83f7); outline-offset: 1px; }
@media (max-width: 640px) {
  .damping-recap-backdrop { align-items: flex-end; padding: max(8px, var(--dsh-frame-overlay-top, 8px)) 8px 8px; }
  .damping-recap-card { width: 100%; max-height: min(90vh, 100%); border-radius: 16px; }
  .damping-recap-head { padding: 15px 16px; }
  .damping-recap-body { padding: 16px 16px 48px; }
  .damping-recap-foot { padding: 12px 16px; }
  .damping-recap-hint { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .damping-recap-spinner, .damping-recap-skeleton span { animation: none; }
  .damping-recap-icon, .damping-recap-action { transition: none; }
}

.damping-handoff-result { display: flex; flex-direction: column; gap: 10px; min-width: min(420px, 100%); }
.damping-data-dialog.damping-handoff-dialog { width: min(520px, 100%); }
.damping-handoff-result-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 14px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 10px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)); }
.damping-handoff-result-label { flex: none; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.damping-handoff-result-value { min-width: 0; overflow: hidden; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 18px; text-overflow: ellipsis; white-space: nowrap; }
.damping-handoff-result-note { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }
.damping-handoff-result-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
.damping-handoff-action { display: inline-flex; align-items: center; justify-content: center; min-height: 30px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22)); border-radius: 8px; background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)); color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12px; line-height: 18px; cursor: pointer; transition: background-color 120ms ease; }
.damping-handoff-action:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); }
.damping-handoff-action.is-primary { border-color: transparent; background: var(--dsw-alias-button-info-fill, #3a83f7); color: var(--dsw-alias-label-on-color, #ffffff); }
.damping-handoff-action.is-primary:hover:not(:disabled) { background: var(--dsw-alias-button-info-hover, #2f70dc); }
.damping-handoff-action:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3a83f7); outline-offset: 1px; }
.damping-handoff-pending-row { display: flex; align-items: center; gap: 10px; min-height: 32px; }
.damping-handoff-pending-copy { display: flex; flex: 1 1 auto; flex-direction: column; gap: 2px; min-width: 0; }
.damping-handoff-pending-text { color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }
.damping-handoff-spinner { flex: none; width: 18px; height: 18px; border: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary, #3a83f7) 22%, transparent); border-top-color: var(--dsw-alias-brand-primary, #3a83f7); border-radius: 999px; corner-shape: round; animation: damping-recap-spin 800ms linear infinite; }
@media (max-width: 640px) {
  .damping-handoff-result { min-width: 0; }
  .damping-handoff-result-row { align-items: flex-start; flex-direction: column; gap: 4px; }
}
@media (prefers-reduced-motion: reduce) {
  .damping-handoff-action { transition: none; }
  .damping-handoff-spinner { animation: none; }
}
`
