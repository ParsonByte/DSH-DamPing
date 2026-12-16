import { useEffect, useRef, useState, type FocusEvent } from 'react'
import type { SnapshotResult } from '../core/overview-control'
import type { OverviewErrorCode } from '../core/overview-control'

export type SnapshotDisplayError = Exclude<OverviewErrorCode, 'cancelled'>

export interface SnapshotViewOptions<T> {
  readonly sequence: number
  readonly refresh: boolean
  readonly active: boolean
  readonly autoRefreshMs: number
  readonly backgroundRefresh?: boolean
  readonly load: (signal: AbortSignal, refresh: boolean) => Promise<SnapshotResult<T>>
}

export interface SnapshotViewContentProps {
  readonly onPointerEnter: () => void
  readonly onPointerLeave: () => void
  readonly onFocusCapture: () => void
  readonly onBlurCapture: (event: FocusEvent<HTMLElement>) => void
}

export interface SnapshotViewState<T> {
  readonly snapshot: T | null
  readonly loading: boolean
  readonly error: SnapshotDisplayError | null
  readonly held: boolean
  readonly contentProps: SnapshotViewContentProps
}

interface ViewState<T> {
  readonly snapshot: T | null
  readonly loading: boolean
  readonly error: SnapshotDisplayError | null
}

function displayError(error: OverviewErrorCode): SnapshotDisplayError | null {
  return error === 'cancelled' ? null : error
}

export function useSnapshotView<T>(options: SnapshotViewOptions<T>): SnapshotViewState<T> {
  const { sequence, refresh, active, autoRefreshMs, backgroundRefresh = false, load } = options
  const [state, setState] = useState<ViewState<T>>({ snapshot: null, loading: true, error: null })
  const [held, setHeld] = useState(false)
  const loadRef = useRef(load)
  const refreshRef = useRef(refresh)
  const backgroundRefreshRef = useRef(backgroundRefresh)
  const heldRef = useRef(false)
  const deferredRef = useRef(false)
  const foregroundBusyRef = useRef(false)
  const backgroundRunnerRef = useRef<() => void>(() => undefined)
  const activeRef = useRef(active)
  activeRef.current = active
  const wasActiveRef = useRef(active)
  loadRef.current = load
  refreshRef.current = refresh
  backgroundRefreshRef.current = backgroundRefresh

  useEffect(() => {
    const controller = new AbortController()
    foregroundBusyRef.current = true
    deferredRef.current = false
    setState(previous => ({ ...previous, loading: true, error: null }))
    void loadRef.current(controller.signal, refreshRef.current).then((result) => {
      if (controller.signal.aborted) return
      foregroundBusyRef.current = false
      if (result.ok) {
        setState({ snapshot: result.snapshot, loading: false, error: null })
      } else {
        const error = displayError(result.error)
        if (error === null) return
        setState(previous => ({ snapshot: previous.snapshot, loading: false, error }))
      }
      if (deferredRef.current && activeRef.current && !heldRef.current) {
        deferredRef.current = false
        backgroundRunnerRef.current()
      }
    })
    return () => {
      controller.abort()
      foregroundBusyRef.current = false
    }
  }, [sequence])

  useEffect(() => {
    const wasActive = wasActiveRef.current
    wasActiveRef.current = active
    if (!active) {
      heldRef.current = false
      deferredRef.current = false
      setHeld(false)
      backgroundRunnerRef.current = () => undefined
      return
    }
    const controller = new AbortController()
    let backgroundBusy = false
    const runBackground = (): void => {
      if (controller.signal.aborted || backgroundBusy || document.visibilityState === 'hidden') return
      if (heldRef.current || foregroundBusyRef.current) {
        deferredRef.current = true
        return
      }
      backgroundBusy = true
      void loadRef.current(controller.signal, backgroundRefreshRef.current).then((result) => {
        backgroundBusy = false
        if (controller.signal.aborted) return
        if (result.ok) {
          setState(previous => ({ snapshot: result.snapshot, loading: previous.loading, error: null }))
          return
        }
        const error = displayError(result.error)
        if (error !== null) {
          setState(previous => ({ ...previous, error }))
        }
      })
    }
    backgroundRunnerRef.current = runBackground
    const timer = window.setInterval(runBackground, autoRefreshMs)
    const onVisibility = (): void => {
      if (document.visibilityState === 'visible') runBackground()
    }
    document.addEventListener('visibilitychange', onVisibility)
    if (!wasActive) runBackground()
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      backgroundRunnerRef.current = () => undefined
    }
  }, [sequence, active, autoRefreshMs])

  const updateHeld = (next: boolean): void => {
    if (heldRef.current === next) return
    heldRef.current = next
    setHeld(next)
    if (!next && deferredRef.current) {
      deferredRef.current = false
      backgroundRunnerRef.current()
    }
  }

  const contentProps: SnapshotViewContentProps = {
    onPointerEnter: () => { updateHeld(true) },
    onPointerLeave: () => { updateHeld(false) },
    onFocusCapture: () => { updateHeld(true) },
    onBlurCapture: (event) => {
      const next = event.relatedTarget
      if (next instanceof Node && event.currentTarget.contains(next)) return
      updateHeld(false)
    },
  }

  return {
    snapshot: state.snapshot,
    loading: state.loading,
    error: state.error,
    held,
    contentProps,
  }
}
