import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { CHART_MOTION } from '../core/chart-motion'
import { readChartPalette, type ChartPalette } from '../core/chart-theme'
import { echarts, type EChartsCoreOption } from '../core/echarts'
import { useReducedMotion } from '../hook/use-reduced-motion'
import { usePanelViewActive } from './panel-view-context'

export interface EChartProps {
  readonly buildOption: (palette: ChartPalette) => EChartsCoreOption
  readonly ariaLabel: string
  readonly className?: string
  readonly style?: CSSProperties
  readonly merge?: boolean
  readonly replaceMerge?: readonly string[]
}

export function EChart({
  buildOption, ariaLabel, className, style, merge = false, replaceMerge,
}: EChartProps): ReactNode {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<ReturnType<typeof echarts.init> | null>(null)
  const lastOptionRef = useRef('')
  const reducedMotion = useReducedMotion()
  const active = usePanelViewActive()
  const activeRef = useRef(active)
  activeRef.current = active
  const [themeVersion, setThemeVersion] = useState(0)

  useEffect(() => {
    const element = containerRef.current
    if (element === null) return
    const initialWidth = element.clientWidth > 0 ? element.clientWidth : 640
    const initialHeight = element.clientHeight > 0 ? element.clientHeight : 220
    const chart = echarts.init(element, undefined, {
      renderer: 'svg',
      width: initialWidth,
      height: initialHeight,
    })
    chartRef.current = chart
    const resize = (): void => {
      if (!activeRef.current) return
      const width = element.clientWidth
      const height = element.clientHeight
      if (width > 0 && height > 0) chart.resize({ width, height })
    }
    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resize)
      observer.observe(element)
    }
    window.addEventListener('resize', resize)
    let themeObserver: MutationObserver | null = null
    if (typeof MutationObserver !== 'undefined') {
      themeObserver = new MutationObserver(() => { setThemeVersion(version => version + 1) })
      if (document.body !== null) {
        themeObserver.observe(document.body, {
          attributes: true,
          attributeFilter: ['class', 'style', 'data-ds-dark-theme'],
        })
      }
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'style', 'data-ds-dark-theme'],
      })
    }
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      themeObserver?.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!active) return
    const element = containerRef.current
    const chart = chartRef.current
    if (element === null || chart === null) return
    const width = element.clientWidth
    const height = element.clientHeight
    if (width > 0 && height > 0) chart.resize({ width, height })
  }, [active])

  useEffect(() => {
    const element = containerRef.current
    const chart = chartRef.current
    if (element === null || chart === null) return
    const palette = readChartPalette(element)
    const option = buildOption(palette)
    const payload = {
      ...option,
      animation: !reducedMotion,
      animationDuration: CHART_MOTION.enterMs,
      animationDurationUpdate: CHART_MOTION.updateMs,
      animationEasing: CHART_MOTION.enterEasing,
      animationEasingUpdate: CHART_MOTION.updateEasing,
    }
    let signature: string
    try {
      signature = JSON.stringify(payload, (_key, value: unknown) => typeof value === 'function' ? undefined : value)
    } catch {
      signature = ''
    }
    if (signature !== '' && signature === lastOptionRef.current) return
    lastOptionRef.current = signature
    chart.setOption(payload, {
      notMerge: !merge,
      ...(replaceMerge === undefined ? {} : { replaceMerge: [...replaceMerge] }),
    })
  }, [buildOption, merge, replaceMerge, reducedMotion, themeVersion])

  return (
    <div
      ref={containerRef}
      className={className === undefined ? 'damping-echart' : `damping-echart ${className}`}
      style={style}
      role="img"
      aria-label={ariaLabel}
    />
  )
}
