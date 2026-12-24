import {
  useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
  type ComponentType, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode,
} from 'react'
import gsap from 'gsap'
import { AgentTeamDisableDialog, AgentTeamToggle, readAgentTeamView, type TeamHooks } from './agent-team'
import { ChevronDownIcon, ChevronRightIcon, ResetIcon, SlidersIcon } from './icons'
import { ModelBadge, ModelList } from './model-list'
import {
  buildEffortLevels, effortIndexOf, findModelChoice, levelFraction, paletteForPosition,
  selectionErrorText, selectionForEffort, selectionForModel,
} from '../core/model-control'
import { usePresence } from '../hook/use-presence'
import { useReducedMotion } from '../hook/use-reduced-motion'
import { ReasoningSlider } from './reasoning-slider'
import { STYLES } from '../styles/styles'
import type {
  DirectoryStore, ModelSelection, SelectResult, ThemeSnapshotLike, Translate,
} from '../core/types'

type Pane = 'effort' | 'models'
type FocusIntent = 'none' | 'slider' | 'modelButton'
type CSSVariableStyle = CSSProperties & Record<`--${string}`, string | number>

const useUnavailableProjection = (): unknown => undefined
const useRootSessionSnapshot = <T,>(selector: (snapshot: { subagent: unknown }) => T): T =>
  selector({ subagent: null })
const useNoSessionOrigins = <T,>(
  selector: (state: { byId: Record<string, { origin?: string } | undefined> }) => T,
): T => selector({ byId: {} })

export interface ModelSelectorProps extends Partial<TeamHooks> {
  locked: boolean
  available: boolean
  directory: DirectoryStore
  load: () => void
  select: (selection: ModelSelection) => Promise<SelectResult | undefined>
  selectTeamMode?: (enabled: boolean) => Promise<SelectResult | undefined>
  resolveText: (text: string | Record<string, string>) => string
  t: Translate
  useDocumentPortal: () => ComponentType<{ children?: ReactNode }>
  useTheme: <T>(selector: (snapshot: ThemeSnapshotLike) => T) => T
}

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause)
}

export function ModelSelector(props: ModelSelectorProps) {
  if (!props.available) return null
  return <SelectorBody {...props} />
}

function SelectorBody(props: ModelSelectorProps) {
  const {
    locked, directory, load, select, resolveText, t, useDocumentPortal, useTheme,
    sessionId, selectTeamMode,
  } = props
  const useProjection = props.useProjection ?? useUnavailableProjection
  const useSession = props.useSession ?? useRootSessionSnapshot
  const useSessions = props.useSessions ?? useNoSessionOrigins
  const state = useSyncExternalStore(directory.subscribe, directory.getSnapshot)
  const dark = useTheme(snapshot => snapshot.active.colorScheme === 'dark')
  const teamHooksPresent = sessionId !== undefined
    && props.useProjection !== undefined && props.useSession !== undefined && props.useSessions !== undefined
  const addressedChild = useSession(snapshot => snapshot.subagent !== null)
  const listedChild = useSessions(state => sessionId !== undefined && state.byId[sessionId]?.origin === 'subagent')
  const teamMode = readAgentTeamView(useProjection('agentTeam'))
  const visibleTeamMode = teamHooksPresent && !addressedChild && !listedChild ? teamMode : undefined
  const Portal = useDocumentPortal()
  const id = useId()
  const menuId = `${id}-menu`
  const anchorName = `--damping-model-${id.replace(/[^\w-]/g, '')}`
  const anchorStyle: CSSVariableStyle = { '--damping-anchor': anchorName }
  const rootRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const chevronRef = useRef<SVGSVGElement | null>(null)
  const modelButtonRef = useRef<HTMLButtonElement | null>(null)
  const teamButtonRef = useRef<HTMLButtonElement | null>(null)
  const sliderRef = useRef<HTMLDivElement | null>(null)
  const pendingFocusRef = useRef<FocusIntent>('none')
  const latestRequestRef = useRef(0)
  const menuShownRef = useRef(false)
  const previousPaneRef = useRef<Pane | null>(null)
  const [open, setOpen] = useState(false)
  const [present, setPresent] = useState(false)
  const [pane, setPane] = useState<Pane>('effort')
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const [lastOperation, setLastOperation] = useState<'load' | 'select'>('load')
  const [localError, setLocalError] = useState<string | null>(null)
  const [teamPending, setTeamPending] = useState(false)
  const [teamError, setTeamError] = useState<string | null>(null)
  const [teamConfirming, setTeamConfirming] = useState(false)
  const [teamDialogError, setTeamDialogError] = useState<string | null>(null)
  const mountedRef = useRef(true)
  const teamRequestRef = useRef(0)
  const teamDialogWasOpenRef = useRef(false)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const pending = state.pending
  const busy = pending !== null
  const activeSelection = pending ?? state.current
  const choice = findModelChoice(state.groups, activeSelection)
  const reasoning = choice?.model.reasoning
  const effectiveEffort = activeSelection?.reasoningEffort ?? reasoning?.defaultEffort
  const levels = useMemo(
    () => buildEffortLevels(reasoning, choice?.group.id ?? '', effectiveEffort, state.retainedEffort, t),
    [reasoning, choice?.group.id, effectiveEffort, state.retainedEffort, t],
  )
  const hasLevels = levels.length > 0
  const foundIndex = effortIndexOf(levels, effectiveEffort)
  const snappedIndex = foundIndex >= 0 ? foundIndex : 0
  const displayIndex = previewIndex !== null && previewIndex >= 0 && previewIndex < levels.length
    ? previewIndex
    : snappedIndex
  const displayLevel = hasLevels ? levels[displayIndex] : undefined
  const waiting = choice === undefined && state.status === 'loading'
  const modelLabel = waiting ? t('trigger.loading') : (choice?.model.name ?? t('trigger.fallback'))
  let effortLabel: string | undefined
  if (choice !== undefined) {
    if (reasoning === undefined) effortLabel = state.retainedEffort
    else if (hasLevels) effortLabel = levels[displayIndex]?.name
    else effortLabel = effectiveEffort === undefined ? t('effort.default') : (state.retainedEffort ?? effectiveEffort)
  }
  const triggerAria = waiting
    ? t('trigger.loading')
    : choice === undefined
      ? t('trigger.selectAria')
      : effortLabel === undefined
        ? t('trigger.aria', { model: modelLabel })
        : t('trigger.ariaEffort', { model: modelLabel, effort: effortLabel })
  const triggerTitle = effortLabel === undefined ? modelLabel : `${modelLabel} · ${effortLabel}`
  const displayPalette = paletteForPosition(levelFraction(displayIndex, levels.length), dark)
  const defaultIndex = reasoning === undefined ? -1 : effortIndexOf(levels, reasoning.defaultEffort)
  const canReset = reasoning !== undefined && defaultIndex >= 0 && defaultIndex !== snappedIndex && !locked && !busy
  const totalModels = useMemo(() => state.groups.reduce((sum, group) => sum + group.models.length, 0), [state.groups])
  const showSearch = totalModels > 4
  const teamDialogOpen = teamConfirming && visibleTeamMode !== undefined
  const teamDialogPresent = usePresence(teamDialogOpen, 140, reducedMotion || visibleTeamMode === undefined)
  const errorText = localError !== null
    ? selectionErrorText(localError, t)
    : state.error !== null
      ? (lastOperation === 'load'
          ? t('error.load', { message: state.error })
          : selectionErrorText(state.error, t))
      : null

  const close = useCallback((restoreFocus: boolean) => {
    latestRequestRef.current += 1
    teamRequestRef.current += 1
    setOpen(false)
    setPreviewIndex(null)
    setLocalError(null)
    setTeamError(null)
    setTeamConfirming(false)
    setTeamDialogError(null)
    pendingFocusRef.current = 'none'
    if (restoreFocus) {
      queueMicrotask(() => { triggerRef.current?.focus({ preventScroll: true }) })
    }
  }, [])

  useEffect(() => {
    if (open) {
      setPresent(true)
      return
    }
    if (!present) return
    const timer = window.setTimeout(() => { setPresent(false) }, 80)
    return () => { window.clearTimeout(timer) }
  }, [open, present])

  useLayoutEffect(() => {
    const menu = menuRef.current
    if (menu === null) {
      menuShownRef.current = false
      return
    }
    gsap.killTweensOf(menu)
    if (reducedMotion) {
      gsap.set(menu, { opacity: open ? 1 : 0 })
      menuShownRef.current = open
      return
    }
    if (open) {
      if (menuShownRef.current) {
        gsap.to(menu, { opacity: 1, duration: 0.04, ease: 'none', overwrite: true })
      } else {
        // Menu surfaces fade in place: transforms would turn the blurred
        // material into its own backdrop root and hide the page behind it.
        gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.04, ease: 'none', overwrite: true })
      }
      menuShownRef.current = true
    } else if (menuShownRef.current) {
      gsap.to(menu, { opacity: 0, duration: 0.08, ease: 'none', overwrite: true })
    }
    return () => { gsap.killTweensOf(menu) }
  }, [open, present, reducedMotion])

  useLayoutEffect(() => {
    const paneNode = open && present ? menuRef.current?.querySelector<HTMLElement>('.damping-pane') : null
    const previousPane = previousPaneRef.current
    previousPaneRef.current = open ? pane : null
    if (paneNode === null || paneNode === undefined) return
    if (reducedMotion) {
      gsap.set(paneNode, { clearProps: 'opacity,transform' })
      return
    }
    const horizontal = previousPane !== null && previousPane !== pane ? (pane === 'effort' ? -8 : 8) : 0
    const tween = gsap.fromTo(
      paneNode,
      { opacity: 0, x: horizontal, y: horizontal === 0 ? 6 : 0 },
      { opacity: 1, x: 0, y: 0, duration: 0.18, ease: 'power3.out', overwrite: true },
    )
    return () => {
      tween.kill()
      gsap.set(paneNode, { clearProps: 'opacity,transform' })
    }
  }, [pane, open, present, reducedMotion])

  useLayoutEffect(() => {
    const chevron = chevronRef.current
    if (chevron === null) return
    const tween = gsap.to(chevron, {
      rotation: open ? 180 : 0,
      transformOrigin: '50% 50%',
      duration: reducedMotion ? 0 : 0.18,
      ease: 'power2.out',
      overwrite: true,
    })
    return () => { tween.kill() }
  }, [open, reducedMotion])

  useEffect(() => {
    if (!open || !present) return
    const intent = pendingFocusRef.current
    pendingFocusRef.current = 'none'
    if (intent === 'slider') {
      const target = sliderRef.current ?? modelButtonRef.current
      target?.focus({ preventScroll: true })
    } else if (intent === 'modelButton') {
      modelButtonRef.current?.focus({ preventScroll: true })
    }
  }, [open, present, pane])

  useEffect(() => {
    if (teamConfirming) {
      teamDialogWasOpenRef.current = true
      return
    }
    if (!teamDialogWasOpenRef.current) return
    teamDialogWasOpenRef.current = false
    const teamButton = teamButtonRef.current
    const target = teamButton !== null && teamButton.isConnected && !teamButton.disabled
      ? teamButton
      : triggerRef.current
    target?.focus({ preventScroll: true })
  }, [teamConfirming])

  useEffect(() => {
    if (!open) return
    const handleOutside = (event: Event) => {
      if (teamConfirming) return
      const target = event.target
      if (target instanceof Node && (rootRef.current?.contains(target) === true || menuRef.current?.contains(target) === true)) return
      close(false)
    }
    document.addEventListener('pointerdown', handleOutside, true)
    document.addEventListener('mousedown', handleOutside, true)
    return () => {
      document.removeEventListener('pointerdown', handleOutside, true)
      document.removeEventListener('mousedown', handleOutside, true)
    }
  }, [open, close, teamConfirming])

  useEffect(() => {
    if (!teamConfirming || visibleTeamMode?.enabled === true) return
    setTeamConfirming(false)
    setTeamDialogError(null)
  }, [teamConfirming, visibleTeamMode?.enabled])

  const show = () => {
    setLocalError(null)
    setTeamError(null)
    setTeamDialogError(null)
    setLastOperation('load')
    setPreviewIndex(null)
    const nextPane: Pane = reasoning === undefined ? 'models' : 'effort'
    pendingFocusRef.current = nextPane === 'effort' ? 'slider' : 'none'
    setPane(nextPane)
    setOpen(true)
    load()
  }

  const toggleTrigger = () => {
    if (locked) return
    if (open) close(true)
    else show()
  }

  const openModels = () => {
    pendingFocusRef.current = 'none'
    setPane('models')
  }

  const backToEffort = () => {
    pendingFocusRef.current = 'modelButton'
    setPane('effort')
  }

  const retryLoad = () => {
    setLocalError(null)
    setLastOperation('load')
    load()
  }

  const handleCommitEffort = (index: number) => {
    setPreviewIndex(null)
    if (locked || choice === undefined) return
    const level = levels[index]
    if (level === undefined || level.id === effectiveEffort) return
    setLocalError(null)
    setLastOperation('select')
    const requestId = ++latestRequestRef.current
    let result: Promise<SelectResult | undefined>
    try {
      result = select(selectionForEffort(choice.group.id, choice.model.id, level.id))
    } catch (cause) {
      result = Promise.reject(cause)
    }
    result.then((outcome) => {
      if (requestId !== latestRequestRef.current) return
      if (outcome === undefined || !outcome.ok) return
    }).catch((cause: unknown) => {
      if (requestId !== latestRequestRef.current) return
      setLocalError(errorMessage(cause))
    })
  }

  const handleChooseModel = (group: { id: string }, model: { id: string; reasoning?: unknown }) => {
    if (locked || busy) return
    setLocalError(null)
    setLastOperation('select')
    const requestId = ++latestRequestRef.current
    let result: Promise<SelectResult | undefined>
    try {
      result = select(selectionForModel(group.id, model.id))
    } catch (cause) {
      result = Promise.reject(cause)
    }
    result.then((outcome) => {
      if (requestId !== latestRequestRef.current) return
      if (outcome === undefined || !outcome.ok) return
      pendingFocusRef.current = model.reasoning === undefined ? 'modelButton' : 'slider'
      setPane('effort')
    }).catch((cause: unknown) => {
      if (requestId !== latestRequestRef.current) return
      setLocalError(errorMessage(cause))
    })
  }

  const handleKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open || event.key !== 'Escape' || teamConfirming) return
    event.preventDefault()
    event.stopPropagation()
    if (pane === 'models') {
      pendingFocusRef.current = 'modelButton'
      setPane('effort')
    } else {
      close(true)
    }
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!open || teamConfirming) return
    const next = event.relatedTarget
    if (next === null) return
    if (next instanceof Node && (rootRef.current?.contains(next) === true || menuRef.current?.contains(next) === true)) return
    close(false)
  }

  const reportTeamFailure = (enabled: boolean, message: string) => {
    const text = t('team.failed', { message })
    if (enabled) setTeamError(text)
    else setTeamDialogError(text)
  }

  const applyTeamMode = (enabled: boolean) => {
    if (teamPending) return
    const requestId = ++teamRequestRef.current
    if (enabled) setTeamError(null)
    else setTeamDialogError(null)
    if (selectTeamMode === undefined) {
      reportTeamFailure(enabled, t('team.unavailable'))
      return
    }
    setTeamPending(true)
    let request: Promise<SelectResult | undefined>
    try {
      request = selectTeamMode(enabled)
    } catch (cause) {
      request = Promise.reject(cause)
    }
    void (async () => {
      try {
        const outcome = await request
        if (!mountedRef.current || requestId !== teamRequestRef.current) return
        if (outcome === undefined) {
          reportTeamFailure(enabled, t('team.unavailable'))
          return
        }
        if (!outcome.ok) {
          reportTeamFailure(enabled, outcome.error.message)
          return
        }
        if (!enabled) {
          setTeamConfirming(false)
          setTeamDialogError(null)
        }
      } catch (cause: unknown) {
        if (!mountedRef.current || requestId !== teamRequestRef.current) return
        reportTeamFailure(enabled, errorMessage(cause))
      } finally {
        if (mountedRef.current) setTeamPending(false)
      }
    })()
  }

  const requestDisableTeam = () => {
    if (teamPending) return
    setTeamDialogError(null)
    setTeamConfirming(true)
  }

  const cancelTeamDisable = () => {
    if (teamPending) return
    setTeamConfirming(false)
    setTeamDialogError(null)
  }

  return (
    <>
      <style>{STYLES}</style>
      <div
        ref={rootRef}
        className="damping-root"
        data-damping-theme={dark ? 'dark' : 'light'}
        onKeyDown={handleKeyboard}
        onBlur={handleBlur}
      >
        <button
          ref={triggerRef}
          type="button"
          className="damping-trigger"
          aria-label={triggerAria}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-busy={busy || undefined}
          title={triggerTitle}
          style={anchorStyle}
          disabled={locked}
          onClick={toggleTrigger}
        >
          <SlidersIcon className="damping-trigger-icon" />
          <span className="damping-trigger-label">
            {choice === undefined ? modelLabel : (
              <>
                {choice.model.badge !== undefined && (
                  <ModelBadge model={choice.model} resolveText={resolveText} className="damping-trigger-badge" />
                )}
                <span className="damping-trigger-name">{choice.model.name}</span>
              </>
            )}
          </span>
          {effortLabel !== undefined && (
            <span
              className="damping-trigger-effort"
              style={hasLevels ? { color: displayPalette.ink } : undefined}
            >
              {effortLabel}
            </span>
          )}
          <span className="damping-trigger-tail">
            {busy && <span className="damping-trigger-spinner" aria-hidden="true" />}
            <ChevronDownIcon ref={chevronRef} className="damping-chevron" />
          </span>
        </button>

        {present && (
          <Portal>
            <div
              ref={menuRef}
              id={menuId}
              className="damping-menu"
              role="dialog"
              aria-label={t('popover.aria')}
              aria-busy={busy || state.status === 'loading' || undefined}
              aria-hidden={open ? undefined : true}
              data-state={open ? 'open' : 'closed'}
              data-damping-theme={dark ? 'dark' : 'light'}
              inert={open ? undefined : true}
              style={anchorStyle}
            >
              <div aria-hidden="true" className="damping-menu-material" />
              {errorText !== null && (
                <div className="damping-banner damping-banner--error" role="alert">
                  <span>{errorText}</span>
                  {lastOperation === 'load' && (
                    <button type="button" className="damping-banner-action" onClick={retryLoad}>
                      {t('action.retry')}
                    </button>
                  )}
                </div>
              )}
              {teamError !== null && (
                <div className="damping-banner damping-banner--error" role="alert">
                  <span>{teamError}</span>
                </div>
              )}

              {pane === 'models' ? (
                <ModelList
                  groups={state.groups}
                  failures={state.failures}
                  current={state.current}
                  pending={pending}
                  status={state.status}
                  disabled={locked || busy}
                  showSearch={showSearch}
                  t={t}
                  resolveText={resolveText}
                  onBack={backToEffort}
                  onChoose={handleChooseModel}
                  onRetry={retryLoad}
                />
              ) : (
                <div className="damping-pane damping-pane--effort">
                  <div className="damping-effort-head">
                    <button
                      type="button"
                      className="damping-icon-button"
                      aria-label={t('reset.aria')}
                      title={t('reset.aria')}
                      disabled={!canReset}
                      onClick={() => { handleCommitEffort(defaultIndex) }}
                    >
                      <ResetIcon className="damping-icon" />
                    </button>
                    <button
                      ref={modelButtonRef}
                      type="button"
                      className="damping-effort-model"
                      aria-label={t('model.switchAria', { model: modelLabel })}
                      title={t('model.switchAria', { model: modelLabel })}
                      onClick={openModels}
                    >
                      <span className="damping-effort-title-row">
                        <span
                          className={hasLevels ? 'damping-effort-title' : 'damping-effort-title damping-effort-title--plain'}
                          style={hasLevels ? { color: displayPalette.ink } : undefined}
                        >
                          {hasLevels ? (displayLevel?.name ?? modelLabel) : modelLabel}
                        </span>
                        <ChevronRightIcon className="damping-effort-chevron" />
                      </span>
                      <span className="damping-effort-sub">
                        {hasLevels ? (choice?.model.name ?? modelLabel) : t('effort.empty')}
                      </span>
                    </button>
                    {visibleTeamMode !== undefined ? (
                      <AgentTeamToggle
                        enabled={visibleTeamMode.enabled}
                        locked={locked || busy}
                        pending={teamPending}
                        t={t}
                        buttonRef={teamButtonRef}
                        onEnable={() => { applyTeamMode(true) }}
                        onDisable={requestDisableTeam}
                      />
                    ) : (
                      <span className="damping-head-space" aria-hidden="true" />
                    )}
                  </div>

                  {hasLevels && (
                    <ReasoningSlider
                      levels={levels}
                      value={snappedIndex}
                      preview={previewIndex}
                      dark={dark}
                      disabled={locked}
                      label={t('effort.aria', { model: modelLabel })}
                      onPreview={setPreviewIndex}
                      onCommit={handleCommitEffort}
                      focusRef={sliderRef}
                    />
                  )}
                </div>
              )}
            </div>
          </Portal>
        )}

        {teamDialogPresent && visibleTeamMode !== undefined && (
          <Portal>
            <AgentTeamDisableDialog
              open={teamConfirming}
              t={t}
              pending={teamPending}
              error={teamDialogError}
              returnFocusRef={teamButtonRef}
              fallbackFocusRef={triggerRef}
              onCancel={cancelTeamDisable}
              onConfirm={() => { applyTeamMode(false) }}
            />
          </Portal>
        )}
      </div>
    </>
  )
}
