import {
  useEffect, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type RefObject,
} from 'react'
import gsap from 'gsap'
import { useReducedMotion } from '../hook/use-reduced-motion'
import {
  buildTrailParticles, fractionFromClientX, KNOB_DARK, KNOB_LIGHT, levelFraction, nearestLevelIndex,
  PARTICLE_PALETTE, PEAK_PALETTE_DARK, PEAK_PALETTE_LIGHT, particleBaseDuration, particleCountFor,
  particleSpeedFactor, paletteForPosition, TICK_ACTIVE, TICK_IDLE_DARK, TICK_IDLE_LIGHT, TRACK_DARK, TRACK_LIGHT,
  type EffortLevel,
} from '../core/model-control'

export interface ReasoningSliderProps {
  levels: readonly EffortLevel[]
  value: number
  preview: number | null
  dark: boolean
  disabled: boolean
  label: string
  onPreview: (index: number | null) => void
  onCommit: (index: number) => void
  focusRef?: RefObject<HTMLDivElement | null>
}

type CSSVariableStyle = CSSProperties & Record<`--${string}`, string | number>

const FALLBACK_RAIL_WIDTH = 274

export function ReasoningSlider({
  levels, value, preview, dark, disabled, label, onPreview, onCommit, focusRef,
}: ReasoningSliderProps) {
  const railRef = useRef<HTMLDivElement | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const knobRef = useRef<HTMLDivElement | null>(null)
  const peakRef = useRef<HTMLDivElement | null>(null)
  const particleRefs = useRef<(HTMLSpanElement | null)[]>([])
  const timelinesRef = useRef<gsap.core.Timeline[]>([])
  const speedRef = useRef(1)
  const positionState = useRef({ value: 0 })
  const positionedRef = useRef(false)
  const [railWidth, setRailWidth] = useState(FALLBACK_RAIL_WIDTH)
  const [dragFraction, setDragFraction] = useState<number | null>(null)
  const reducedMotion = useReducedMotion()
  const count = levels.length
  const hasParticles = count > 1
  const particles = useMemo(() => buildTrailParticles(), [])
  const snappedIndex = count === 0 ? 0 : Math.min(count - 1, Math.max(0, value))
  const previewIndex = preview !== null && preview >= 0 && preview < count ? preview : null
  const dragging = dragFraction !== null
  const shownIndex = dragging ? nearestLevelIndex(dragFraction, count) : (previewIndex ?? snappedIndex)
  const fraction = dragging ? dragFraction : levelFraction(previewIndex ?? snappedIndex, count)
  const levelPosition = levelFraction(shownIndex, count)
  const speedFactor = particleSpeedFactor(levelPosition)
  const palette = paletteForPosition(levelPosition, dark)
  const fillStart = paletteForPosition(0, dark).fill
  const peakPalette = dark ? PEAK_PALETTE_DARK : PEAK_PALETTE_LIGHT
  const isPeak = count > 1 && shownIndex === count - 1
  const visibleParticles = particleCountFor(levelPosition, particles.length)
  const setRailRef = (node: HTMLDivElement | null) => {
    railRef.current = node
    if (focusRef !== undefined) focusRef.current = node
  }
  const railStyle: CSSVariableStyle = {
    '--damping-fill-from': fillStart,
    '--damping-fill': palette.fill,
    '--damping-track': dark ? TRACK_DARK : TRACK_LIGHT,
    '--damping-knob-bg': dark ? KNOB_DARK : KNOB_LIGHT,
    '--damping-tick-idle': dark ? TICK_IDLE_DARK : TICK_IDLE_LIGHT,
    '--damping-tick-active': TICK_ACTIVE,
    '--damping-peak-from': peakPalette.from,
    '--damping-peak-mid': peakPalette.mid,
    '--damping-peak-to': peakPalette.to,
    '--damping-particle-bg': PARTICLE_PALETTE.fill,
    '--damping-particle-ring': PARTICLE_PALETTE.ring,
    '--damping-particle-glow': PARTICLE_PALETTE.glow,
  }

  useEffect(() => () => {
    cleanupRef.current?.()
    cleanupRef.current = null
  }, [])

  useEffect(() => {
    const rail = railRef.current
    if (rail === null) return
    const measure = () => {
      const width = rail.getBoundingClientRect().width
      if (width > 0) setRailWidth(current => Math.abs(current - width) < 0.5 ? current : width)
    }
    measure()
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(measure)
      observer.observe(rail)
      return () => { observer.disconnect() }
    }
    window.addEventListener('resize', measure)
    return () => { window.removeEventListener('resize', measure) }
  }, [])

  useLayoutEffect(() => {
    const rail = railRef.current
    if (rail === null) return
    const state = positionState.current
    const apply = (next: number) => {
      state.value = next
      rail.style.setProperty('--damping-pos', String(next))
    }
    if (!positionedRef.current) {
      positionedRef.current = true
      apply(fraction)
      return
    }
    gsap.killTweensOf(state)
    if (dragging || reducedMotion || count <= 1) {
      apply(fraction)
      return
    }
    const tween = gsap.to(state, {
      value: fraction,
      duration: 0.18,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => { rail.style.setProperty('--damping-pos', String(state.value)) },
    })
    return () => { tween.kill() }
  }, [fraction, dragging, reducedMotion, count])

  useLayoutEffect(() => {
    speedRef.current = speedFactor
    for (const timeline of timelinesRef.current) timeline.timeScale(speedFactor)
  }, [speedFactor, hasParticles, railWidth, reducedMotion])

  useLayoutEffect(() => {
    if (!hasParticles || reducedMotion) return
    const travel = railWidth + 16
    const timelines: gsap.core.Timeline[] = []
    for (const [index, particle] of particles.entries()) {
      const element = particleRefs.current[index]
      if (element === null || element === undefined) continue
      const baseDuration = particleBaseDuration(particle)
      const timeline = gsap.timeline({ repeat: -1 })
        .fromTo(
          element,
          { x: 4, scale: 0.5, opacity: 0 },
          { x: -travel * 0.12, scale: 0.7, opacity: particle.opacity, duration: baseDuration * 0.14, ease: 'power1.out' },
        )
        .to(element, { x: -travel * 0.78, scale: 0.94, opacity: particle.opacity, duration: baseDuration * 0.58, ease: 'none' })
        .to(element, { x: -travel, scale: 1, opacity: 0, duration: baseDuration * 0.28, ease: 'none' })
      timeline.timeScale(speedRef.current)
      timeline.progress(particle.phase).play()
      timelines.push(timeline)
    }
    timelinesRef.current = timelines
    return () => {
      for (const timeline of timelines) timeline.kill()
      timelinesRef.current = []
    }
  }, [hasParticles, particles, railWidth, reducedMotion])

  useLayoutEffect(() => {
    const knob = knobRef.current
    if (knob === null) return
    const tween = gsap.to(knob, {
      scale: dragging ? 1.12 : 1,
      duration: reducedMotion ? 0 : (dragging ? 0.14 : 0.18),
      ease: 'power2.out',
      overwrite: true,
    })
    return () => { tween.kill() }
  }, [dragging, reducedMotion])

  useLayoutEffect(() => {
    const peak = peakRef.current
    if (peak === null) return
    if (reducedMotion) {
      gsap.set(peak, { opacity: isPeak ? 1 : 0 })
      return
    }
    const tween = gsap.to(peak, { opacity: isPeak ? 1 : 0, duration: 0.18, ease: 'power1.out', overwrite: true })
    return () => { tween.kill() }
  }, [isPeak, reducedMotion])

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || count === 0 || event.button !== 0) return
    const rail = railRef.current
    if (rail === null) return
    const rect = rail.getBoundingClientRect()
    event.preventDefault()
    rail.focus({ preventScroll: true })
    cleanupRef.current?.()
    const pointerId = event.pointerId
    const update = (clientX: number) => {
      const nextFraction = fractionFromClientX(clientX, rect.left, rect.width)
      setDragFraction(nextFraction)
      onPreview(nearestLevelIndex(nextFraction, count))
    }
    update(event.clientX)
    const detach = () => {
      document.removeEventListener('pointermove', handleMove, true)
      document.removeEventListener('pointerup', handlePointerUp, true)
      document.removeEventListener('pointercancel', handlePointerCancel, true)
      window.removeEventListener('blur', handleWindowBlur)
      cleanupRef.current = null
    }
    const handleMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return
      update(moveEvent.clientX)
    }
    const handlePointerUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== pointerId) return
      detach()
      const finalFraction = fractionFromClientX(upEvent.clientX, rect.left, rect.width)
      setDragFraction(null)
      onPreview(null)
      onCommit(nearestLevelIndex(finalFraction, count))
    }
    const handlePointerCancel = (cancelEvent: PointerEvent) => {
      if (cancelEvent.pointerId !== pointerId) return
      detach()
      setDragFraction(null)
      onPreview(null)
    }
    const handleWindowBlur = () => {
      detach()
      setDragFraction(null)
      onPreview(null)
    }
    document.addEventListener('pointermove', handleMove, true)
    document.addEventListener('pointerup', handlePointerUp, true)
    document.addEventListener('pointercancel', handlePointerCancel, true)
    window.addEventListener('blur', handleWindowBlur)
    cleanupRef.current = detach
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || count === 0) return
    let next: number | null = null
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = snappedIndex - 1
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = snappedIndex + 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = count - 1
    if (next === null) return
    event.preventDefault()
    const clamped = Math.min(count - 1, Math.max(0, next))
    if (clamped === snappedIndex) return
    onPreview(null)
    onCommit(clamped)
  }

  return (
    <div
      ref={setRailRef}
      className="damping-rail"
      style={railStyle}
      role="slider"
      tabIndex={disabled || count === 0 ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.max(0, count - 1)}
      aria-valuenow={count === 0 ? 0 : shownIndex}
      aria-valuetext={levels[shownIndex]?.name ?? ''}
      aria-disabled={disabled ? true : undefined}
      data-damping-slider=""
      data-dragging={dragging ? '' : undefined}
      data-peak={isPeak ? '' : undefined}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
    >
      <div className="damping-track" aria-hidden="true" />
      <div className="damping-fill" aria-hidden="true">
        <div ref={peakRef} className="damping-peak-fill" />
        {hasParticles && (
          <div className="damping-particles" aria-hidden="true">
            {particles.map((particle, index) => (
              <span
                key={particle.key}
                ref={(node) => { particleRefs.current[index] = node }}
                className="damping-particle"
                data-visible={index < visibleParticles ? '' : undefined}
                style={{
                  '--p-top': `${particle.top}px`,
                  '--p-size': `${particle.size}px`,
                  '--p-length': `${particle.length}px`,
                } as CSSVariableStyle}
              />
            ))}
          </div>
        )}
      </div>
      {hasParticles && levels.map((level, index) => (
        <span
          key={level.id ?? `level-${index}`}
          className="damping-tick"
          aria-hidden="true"
          data-passed={index <= shownIndex ? '' : undefined}
          style={{ '--damping-tick-pos': String(levelFraction(index, count)) } as CSSVariableStyle}
        />
      ))}
      <div ref={knobRef} className="damping-knob" aria-hidden="true" />
    </div>
  )
}
