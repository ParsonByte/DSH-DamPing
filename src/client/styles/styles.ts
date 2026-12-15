import { SLIDER_INSET, SLIDER_KNOB_SIZE, SLIDER_TRACK_HEIGHT } from '../core/model-control'

export const STYLES = `
.damping-root,
.damping-menu {
  --damping-focus-ring: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7));
  --damping-divider: color-mix(in srgb, var(--dsw-alias-label-primary, #15171b) 9%, transparent);
  --damping-soft-fill: color-mix(in srgb, var(--dsw-alias-label-primary, #15171b) 4.5%, transparent);
  --damping-pane-gutter: 12px;
}

.damping-root {
  position: relative;
  min-width: 0;
  font-family: inherit;
}

.damping-root button,
.damping-menu button {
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

.damping-team-section {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--damping-divider, var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16)));
}

.damping-team-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: calc(100% + 8px);
  min-height: 40px;
  margin: 0 -4px;
  padding: 0 4px;
  border: none;
  border-radius: 10px;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #15171b);
  font-size: 13px;
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}

.damping-team-row-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--damping-soft-fill);
  color: var(--dsw-alias-label-secondary, #5f6368);
}

.damping-team-row:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  box-shadow: 0 0 0 2px var(--damping-focus-ring, #3a83f7);
}

@media (hover: hover) {
  .damping-team-row:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-team-row:disabled {
  color: var(--dsw-alias-label-dimmed, #9aa0a6);
  cursor: default;
}

.damping-team-row:disabled .damping-team-row-icon,
.damping-team-row:disabled .damping-team-row-state {
  opacity: 0.65;
}

.damping-team-row-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}

.damping-team-row-state {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 34px;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  corner-shape: round;
  background: var(--damping-soft-fill);
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}

.damping-team-row-state[data-state='on'] {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #3a83f7)) 12%, transparent);
  color: var(--dsw-alias-label-primary, #15171b);
}

.damping-team-row-chevron {
  flex: 0 0 auto;
  width: 12px;
  height: 12px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
  opacity: 0.72;
}

.damping-pane--team {
  padding: 0 0 12px;
}

.damping-team-setting {
  margin: 2px var(--damping-pane-gutter) 0;
  padding: 10px 10px 11px;
  border-radius: 12px;
  background: var(--damping-soft-fill);
  box-shadow: inset 0 0 0 1px var(--damping-divider, var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16)));
}

.damping-team-switch-row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 32px;
  margin: -4px -6px 0;
  padding: 4px 6px;
  border-radius: 8px;
}

.damping-team-label {
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-primary, #15171b);
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
}

.damping-team-description {
  margin: 4px 0 0;
  padding: 0;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 12px;
  line-height: 19px;
  overflow-wrap: anywhere;
}

.damping-team-error {
  margin: 8px 0 0;
  padding: 7px 9px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #c03636) 10%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-error-primary, #c03636) 24%, transparent);
  color: var(--dsw-alias-label-primary, #15171b);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}

.damping-team-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin: 0 var(--damping-pane-gutter);
  padding: 22px 14px 18px;
  border-radius: 12px;
  background: var(--damping-soft-fill);
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary, #6f7378));
  font-size: 12px;
  line-height: 18px;
  text-align: center;
}

.damping-team-empty-icon {
  width: 18px;
  height: 18px;
  opacity: 0.75;
}

.damping-team-confirm {
  margin: 2px var(--damping-pane-gutter) 0;
  padding: 12px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #9a6a00) 8%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-warn-primary, #9a6a00) 18%, transparent);
}

.damping-team-confirm-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 8px;
}

.damping-team-confirm-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  corner-shape: round;
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #9a6a00) 16%, transparent);
  color: var(--dsw-alias-state-warn-primary, #9a6a00);
}

.damping-team-confirm-title {
  margin: 0;
  color: var(--dsw-alias-label-primary, #15171b);
  font-size: 14px;
  line-height: 22px;
  font-weight: 600;
}

.damping-team-confirm .damping-team-description {
  margin: 0;
  padding: 0;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 12px;
  line-height: 20px;
}

.damping-team-confirm .damping-team-description + .damping-team-description {
  margin-top: 8px;
}

.damping-team-confirm .damping-team-error {
  margin: 8px 0 0;
}

.damping-team-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.damping-team-actions .damping-button {
  height: 30px;
  padding: 0 12px;
  font-size: 13px;
  line-height: 20px;
}

.damping-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  width: 38px;
  height: 22px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-border-l3, #c8c9ce);
  cursor: pointer;
}

.damping-team-switch-row .damping-switch {
  position: static;
  flex: none;
}

.damping-switch::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--dsw-radius-md, 8px);
}

.damping-switch[aria-checked='true'] {
  background: var(--damping-focus-ring, #3a83f7);
}

.damping-switch:disabled {
  cursor: default;
  opacity: 0.5;
}

.damping-switch:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: 2px;
}

.damping-switch-thumb {
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-label-primary-foreground, #ffffff);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);
  transition: transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1), background-color 140ms ease;
}

@media (hover: hover) {
  .damping-team-switch-row:has(.damping-switch:not(:disabled)):hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-switch[aria-checked='false'] .damping-switch-thumb {
  background: var(--dsw-alias-switch-thumb, #ffffff);
}

.damping-switch[aria-checked='true'] .damping-switch-thumb {
  transform: translateX(16px);
}

.damping-button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 10px;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #15171b);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3, #c8c9ce));
}

@media (hover: hover) {
  .damping-button:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.damping-button:focus-visible {
  outline: 2px solid var(--damping-focus-ring, #3a83f7);
  outline-offset: 2px;
}

.damping-button:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.damping-button--danger {
  background: var(--dsw-alias-state-error-primary, #c03636);
  color: var(--dsw-alias-label-primary-foreground, #ffffff);
  box-shadow: none;
}

@media (hover: hover) {
  .damping-button--danger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #c03636) 86%, var(--dsw-alias-label-primary, #15171b));
  }
}

.damping-trigger,
.damping-icon-button,
.damping-effort-model,
.damping-model-option,
.damping-search-clear,
.damping-team-row,
.damping-team-row-state,
.damping-button,
.damping-switch {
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
  .damping-menu * {
    transition: none !important;
    animation: none !important;
  }

  .damping-particles {
    display: none !important;
  }
}
`
