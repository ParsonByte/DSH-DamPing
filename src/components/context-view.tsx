import { createElement as h, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import type { Category, ContextEventRecord, RequestRecord, SurfaceNode, TimelineCounts } from '../core/context-types'
import { TimelineReserved } from './timeline-reserved'
import { briefNodes, briefOf } from '../core/brief'
import { headlineOf } from '../client/context-headline'
import {
  conversationBySeqOf, conversationNodesOf, headersOf, imageLoaderOf, projectionOf,
  seatKeyOf, seatOf, sessionAddressOf, unsupportedOf, canOpenPathsOf, openPathVia,
  openResourceVia, workspaceOf, type ContextViewProps, type ClientCtx, type ConversationNodeLike,
} from '../client/context-services'
import { makeContentFetcher, makeHeaderFetcher, useHistoryFace } from '../client/context-history-page'
import { makeDeltaFetcher } from '../client/context-timeline-source'
import { tokenSequenceCompleteOf } from '../client/context-token-sequence'
import { useContextSession } from '../client/context-session-data'
import { COLD_TIMELINE } from '../client/context-cold-timeline'
import { makeDetailNote } from './detail-note'
import { SkeletonPlot } from './skeleton'
import { makeAttachmentOpener } from '../client/context-attachment-source'
import { activityOf, activityOfOps, locateStepOf, previewAddressOf, surfaceSeqOf, type FileEntry, type FileOp } from '../client/context-file-activity'
import { commandsOf, programsOf, tallyOfCommands, viewsOf, surfaceSeqOf as commandSurfaceSeqOf, type Command } from '../client/context-commands'
import { overviewThresholdOf, type ContextSettings } from '../client/context-settings'
import { TIMELINE_METRICS, METRIC_TEXT, metricOfChoice, type TimelineMetric } from '../client/context-timeline-metric'
import type { ViewKit } from '../client/context-viewkit'
import { IconFlatList } from './primitives'
import { TimelineIcon } from './timeline-icon'
import type { AgentHeads } from '../client/context-agent-heads'
import { agentSelfOf, providerModelLabelOf } from '../client/context-agent-tree'
import { makeContextBrowser, type CatFocus } from './browser'
import { StepPick } from './browser-pick'
import { makeAgentGraph } from './agent-graph'
import { Donut } from './donut'
import { makeCurrentComposition } from './current-composition'
import { EVENT_FILTERS, eventFilterLabelOf, makeEventList, type EventKindFilter } from './events'
import { makeFileCard, type FileFilter } from './file-card'
import { makeCardSkeletons } from './card-skeletons'
import { makeCommandPanel } from './command-panel'
import { makeCommandPager } from '../client/context-command-pages'
import { useCommandLog } from '../hook/use-command-log'
import { tallyEntriesOf } from '../client/context-tally-sort'
import { makeUpgradeGate } from './upgrade-gate'
import { makeRequestDetail } from './request-detail'
import { makeStatsContext, makeSubagentCost, type StatsEventKind, type StatsJump } from './stats-context'
import { makeStatsTiming } from './stats-timing'
import { makeStatsTokens } from './stats-tokens'
import { makeLegend, makeStackedBar } from './stacked-bar'
import { makeTimelineChart } from './timeline-chart'
import { aggregateByTurn, attachMarkers, boundaryIndex, jumpTargetOf, turnStepsOf } from './timeline-model'
import { makeTimelineOverview } from './timeline-overview'
import { stepStampOf } from './browser-helpers'
import { assembleCached, cachedByData } from './derived-cache'
import { useLazyMount } from '../hook/use-lazy-mount'
import { useContextViewRelay } from '../hook/use-context-view-relay'
import { dnaDeltaMaximaOf, timelineBandsOf, type TimelineBand } from '../client/context-dna'

import { openFleetView, subscribeContextFocus, takeContextFocusRequest, useFleetMemberFocus, type ContextFocusRequest } from '../client/context-view-focus'
import { revealInScrollParent } from '../client/context-reveal-scroll'
import { makeErrorBoundary } from './error-boundary'
import { remoteStateOf } from '../hook/use-remote-state'

const HOVER_DELAY_MS = 140
const HOVER_LOCK_MS = 320
const DNA_HOVER_DELAY = 220
const DNA_LAZY_MIN = 512
const NO_COUNTS: TimelineCounts = { turns: 0, steps: 0, injects: 0, compactions: 0, prunes: 0, skills: 0, events: 0, modelSwitches: 0 }
const BOUNDARY_EVENT_KINDS: ReadonlySet<ContextEventRecord['kind']> = new Set([
  'compaction', 'prune', 'agent',
  'goal-create', 'goal-complete', 'todo-add', 'todo-done', 'ask',
  'team-task-create', 'team-task-complete', 'cua',
])
function revealCard(root: HTMLElement | null, selector: string): void {
  /* v8 ignore start */
  const card = root?.querySelector(selector) ?? null
  if (card !== null) revealInScrollParent(card)
  /* v8 ignore stop */
}

function revealBrowserIfOffscreen(root: HTMLElement | null): void {
  /* v8 ignore start */
  if (root === null) return
  const browser = root.querySelector('.damping-context-col-browser')
  if (browser === null) return
  const br = browser.getBoundingClientRect()
  if (br.bottom <= 0 || br.top >= window.innerHeight) revealInScrollParent(browser)
  /* v8 ignore stop */
}

export function browserCapOf(cards: readonly { top: number; bottom: number }[]): number | null {
  const first = cards.at(0)
  const last = cards.at(-1)
  if (first === undefined || last === undefined) return null
  const span = last.bottom - first.top
  return Number.isFinite(span) && span > 0 ? Math.ceil(span) : null
}

type TabInfoSeat = () => { tab?: { visible?: boolean }; sidebar?: { expanded?: boolean } }

const NO_TAB_INFO: TabInfoSeat = () => ({ tab: { visible: true } })

export function makeContextView(
  ctx: ClientCtx,
  kit: ViewKit,
  settings: ContextSettings,
  heads: AgentHeads,
): (props: ContextViewProps) => ReactElement {
  const { t, catLabel } = kit
  const StackedBar = makeStackedBar(kit)
  const Legend = makeLegend(kit)
  const CurrentComposition = makeCurrentComposition(kit, StackedBar, Legend)
  const TimelineChart = makeTimelineChart(kit)
  const TimelineOverview = makeTimelineOverview(kit)
  const RequestDetail = makeRequestDetail(kit, StackedBar, Legend)
  const EventList = makeEventList(kit)
  const FileCard = makeFileCard(kit, settings)
  const CommandPanel = makeCommandPanel(kit)
  const StatsContext = makeStatsContext(kit, makeSubagentCost(ctx, heads))
  const StatsTiming = makeStatsTiming(kit, Donut)
  const StatsTokens = makeStatsTokens(kit, Donut)
  const UpgradeGate = makeUpgradeGate(kit)
  const DetailNote = makeDetailNote(kit)
  const ContextBrowser = makeContextBrowser(kit, StackedBar, settings)
  const Skeletons = makeCardSkeletons(kit)
  const AgentGraph = makeAgentGraph(ctx, kit, heads)
  const ErrorBoundary = makeErrorBoundary(t)

  function ContextViewBody(props: ContextViewProps): ReactElement {
    const sessionId = props.sessionId
    const inSidebar = props.host === 'sidebar'
    const { source, data: sessionData, pressure, breakdown, usage } = useContextSession(props)
    const data = sessionData ?? COLD_TIMELINE
    const tokenCache = useRef<{ sessionId: typeof sessionId; nodes: SurfaceNode[]; requests: RequestRecord[] } | null>(null)
    if (tokenCache.current?.sessionId !== sessionId) tokenCache.current = null
    const ensurePart = source.ensurePart
    const headers = projectionOf(props, 'dampingContextHeaders', headersOf)
    const [selectedSeq, setSelectedSeq] = useState<number | null>(null)
    const [hoveredSeq, setHoveredSeq] = useState<number | null>(null)
    const [hoverTurn, setHoverTurn] = useState<number | null>(null)
    const [granularity, setGranularity] = useState<'step' | 'turn'>(() => settings.defaultGranularity())
    const [timelineMode, setTimelineMode] = useState<'total' | 'delta'>(() => settings.defaultTimelineMode())
    const [dna, setDna] = useState(false)
    const [adaptive, setAdaptive] = useState(timelineMode === 'delta')
    const [overview, setOverview] = useState(false)
    const overviewAutoAt = overviewThresholdOf(settings.overviewAutoSteps())
    const overviewAutoFired = useRef(new Set<string | undefined>())
    useLayoutEffect(() => {
      if (overviewAutoAt === null || overviewAutoFired.current.has(sessionId)) return
      if (data.requests.length < overviewAutoAt) return
      overviewAutoFired.current.add(sessionId)
      setOverview(true)
      setDna(false)
      setAdaptive(false)
    }, [data, sessionId, overviewAutoAt])
    const switchTimelineMode = (mode: 'total' | 'delta'): void => {
      if (mode === timelineMode) return
      setTimelineMode(mode)
      if (mode === 'delta' && !overview) setAdaptive(true)
    }
    const [metric, setMetric] = useState<TimelineMetric | null>(() => metricOfChoice(settings.defaultTimelineMetric()))
    const [focusTurn, setFocusTurn] = useState<number | null>(null)
    const [focusSeq, setFocusSeq] = useState<number | null>(null)
    const [jump, setJump] = useState<ContextFocusRequest | null>(null)
    const [hoverCat, setHoverCat] = useState<string | null>(null)
    const [focusCat, setFocusCat] = useState<string | null>(null)
    const [sidebarVisible, setSidebarVisible] = useState(true)
    const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const hoverPending = useRef<number | null>(null)
    const hoverAt = useRef(0)
    const hoverLock = useRef(0)
    const clearHoverTimer = useCallback((): void => {
      if (hoverTimer.current !== null) {
        clearTimeout(hoverTimer.current)
        hoverTimer.current = null
      }
    }, [])
    useEffect(() => clearHoverTimer, [clearHoverTimer])
    const handleHover = useCallback((seq: number | null): void => {
      hoverPending.current = seq
      if (seq === null) {
        clearHoverTimer()
        hoverAt.current = 0
        setHoveredSeq(null)
        return
      }
      const now = performance.now()
      if (!dna && now - hoverAt.current > HOVER_DELAY_MS) {
        clearHoverTimer()
        hoverAt.current = now
        setHoveredSeq(seq)
        return
      }
      hoverAt.current = now
      clearHoverTimer()
      hoverTimer.current = setTimeout(() => {
        hoverTimer.current = null
        const trailing = seq
        startTransition(() => {
          /* v8 ignore next 2 */
          if (hoverPending.current === trailing) setHoveredSeq(trailing)
        })
      }, dna ? DNA_HOVER_DELAY : HOVER_DELAY_MS)
    }, [clearHoverTimer, dna])
    const handleHoverTurn = useCallback((turn: number | null): void => {
      if (turn !== null && performance.now() < hoverLock.current) return
      startTransition(() => { setHoverTurn(turn) })
    }, [])
    const handleHoverKey = useCallback((key: string | null): void => {
      startTransition(() => { setHoverCat(key) })
    }, [])
    /* v8 ignore start */
    useEffect(() => {
      if (!inSidebar || typeof IntersectionObserver !== 'function') return
      const el = rootRef.current
      if (el === null) return
      const observer = new IntersectionObserver(([entry]) => {
        setSidebarVisible(entry.isIntersecting)
      }, { threshold: 0 })
      observer.observe(el)
      return () => { observer.disconnect() }
    }, [inSidebar, data])
    /* v8 ignore stop */
    const [kindFilter, setKindFilter] = useState<EventKindFilter>('all')
    const [nodeFocus, setNodeFocus] = useState<{ step: number | 'live'; key: string; cat: Category | 'system' | 'tools' } | null>(null)
    const clearNodeFocus = useCallback(() => { setNodeFocus(null) }, [])

    const loadImage = useMemo(
      () => imageLoaderOf(ctx, typeof sessionId === 'string' ? sessionId : undefined),
      [ctx, sessionId],
    )

    const historyFace = useHistoryFace()

    const fetchContent = useMemo(
      () => (typeof sessionId === 'string' && sessionId !== '' && historyFace !== undefined
        ? makeContentFetcher(() => sessionAddressOf(ctx, sessionId))
        : undefined),
      [ctx, sessionId, historyFace],
    )
    const fetchHeader = useMemo(
      () => (typeof sessionId === 'string' && sessionId !== '' && historyFace !== undefined
        ? makeHeaderFetcher(() => sessionAddressOf(ctx, sessionId))
        : undefined),
      [ctx, sessionId, historyFace],
    )
    const fetchDelta = useMemo(
      () => (typeof sessionId === 'string' && sessionId !== '' ? makeDeltaFetcher(sessionId) : undefined),
      [sessionId],
    )
    const fetchOlderCommands = useMemo(
      () => (typeof sessionId === 'string' && sessionId !== '' ? makeCommandPager(sessionId) : undefined),
      [sessionId],
    )

    const rootRef = useRef<HTMLDivElement | null>(null)
    const [catFocus, setCatFocus] = useState<CatFocus | null>(null)
    const clearCatFocus = useCallback(() => { setCatFocus(null) }, [])
    const [filterFocus, setFilterFocus] = useState<FileFilter | null>(null)
    const clearFilterFocus = useCallback(() => { setFilterFocus(null) }, [])
    const [eventsFocus, setEventsFocus] = useState(0)
    const onEventsClick = useCallback((kind: StatsEventKind | null): void => {
      if (kind !== null) setKindFilter(kind)
      setEventsFocus(n => n + 1)
    }, [])
    const [commandFocus, setCommandFocus] = useState<string | null>(null)
    const clearCommandFocus = useCallback(() => { setCommandFocus(null) }, [])
    const [commandReveal, setCommandReveal] = useState(0)

    const [belowFoldRef, belowFoldMounted] = useLazyMount(filterFocus !== null || eventsFocus > 0)
    const [cmdsRef, cmdsMounted] = useLazyMount(commandFocus !== null || commandReveal > 0)
    const [browserRef, browserMounted] = useLazyMount()

    useEffect(() => {
      if (source.detailState !== 'ready') return
      const timer = setTimeout(() => { ensurePart('spans'); ensurePart('nodes') }, 0)
      return () => { clearTimeout(timer) }
    }, [source.detailState, ensurePart])
    useEffect(() => {
      if (!belowFoldMounted || source.detailState !== 'ready') return
      ensurePart('files')
      ensurePart('events')
    }, [belowFoldMounted, source.detailState, ensurePart])
    useEffect(() => {
      if (browserMounted) ensurePart('nodes')
    }, [browserMounted, ensurePart])
    useEffect(() => {
      if (cmdsMounted) ensurePart('commands')
    }, [cmdsMounted, ensurePart])
    useEffect(() => {
      if (dna || timelineMode === 'delta') ensurePart('requests')
    }, [dna, timelineMode, ensurePart])

    const leftColRef = useRef<HTMLDivElement | null>(null)
    const [browserCap, setBrowserCap] = useState<number | null>(null)
    const syncBrowserCap = useCallback((): void => {
      const col = leftColRef.current
      /* v8 ignore next 1 */
      if (col === null) return
      const next = browserCapOf([...col.children].map(el => el.getBoundingClientRect()))
      setBrowserCap(prev => (prev === next ? prev : next))
    }, [])
    useEffect(() => {
      syncBrowserCap()
    }, [syncBrowserCap, data, sidebarVisible])
    /* v8 ignore start */
    useEffect(() => {
      const col = leftColRef.current
      if (col === null || typeof ResizeObserver !== 'function') return
      const observer = new ResizeObserver(syncBrowserCap)
      observer.observe(col)
      for (const el of col.querySelectorAll(':scope > .damping-context-card')) observer.observe(el)
      return () => { observer.disconnect() }
    }, [sidebarVisible, syncBrowserCap])
    /* v8 ignore stop */
    const onJump = useCallback((jump: StatsJump): void => {
      if (jump === 'turns' || jump === 'steps') {
        hoverLock.current = performance.now() + HOVER_LOCK_MS
        handleHover(null)
        handleHoverTurn(null)
        revealCard(rootRef.current, '[data-damping-context-timeline]')
        return
      }
      if (jump === 'read' || jump === 'write' || jump === 'search' || jump === 'image') {
        setFilterFocus(jump)
        return
      }
      setCatFocus(jump === 'skills'
        ? { cat: 'skill' }
        : jump === 'answers' ? { cat: 'assistant', kind: 'answer' } : { cat: 'user' })
      revealCard(rootRef.current, '.damping-context-col-browser')
    }, [handleHover, handleHoverTurn])
    const revealCat = useCallback((cat: Category | 'system' | 'tools', seq: number): void => {
      setCatFocus({ cat, step: seq })
      revealBrowserIfOffscreen(rootRef.current)
    }, [])
    const hasFamilyView = settings.fleetTab() === 'show' || settings.defaultPlacement() !== 'tab'
    const onTeamClick = useCallback((): void => {
      openFleetView(ctx, t('tab.fleet'))
    }, [ctx, t])
    const onToolPick = useCallback((tool: string): void => {
      const inSkill = data.nodes.some(n => n.tool === tool && n.cat === 'skill')
      setCatFocus(inSkill ? { cat: 'skill' } : { cat: 'tool', query: tool })
      revealCard(rootRef.current, '.damping-context-col-browser')
    }, [data])
    const onToolMore = useCallback((): void => {
      setCatFocus({ cat: 'tool' })
      revealCard(rootRef.current, '.damping-context-col-browser')
    }, [])
    const onCommandMore = useCallback((): void => {
      setCommandReveal(n => n + 1)
    }, [])
    const focusMember = useFleetMemberFocus(typeof sessionId === 'string' ? sessionId : undefined)

    const requests = data.requests
    const events = data.events
    const counts = data.counts ?? NO_COUNTS
    const kindCounts: Record<EventKindFilter, number | undefined> = {
      all: counts.events,
      inject: counts.injects,
      compaction: counts.compactions,
      prune: counts.prunes,
      model: counts.modelSwitches,
    }
    const shownEvents = kindFilter === 'all' ? events : events.filter(e => e.kind === kindFilter)
    const displayRequests = useMemo(
      () => (granularity === 'turn' ? aggregateByTurn(requests) : requests),
      [requests, granularity],
    )
    const stepsOf = useMemo(() => turnStepsOf(requests), [requests])
    const remote = remoteStateOf(displayRequests.length, source.detailState, source.retryDetail)
    const opStampOf = useMemo(() => stepStampOf(requests), [requests])
    const markers = useMemo(() => attachMarkers(displayRequests, events), [displayRequests, events])
    /* v8 ignore next 1 */
    const dnaAllowed = dna && (!inSidebar || sidebarVisible)
    const dnaEager = dnaAllowed && displayRequests.length <= DNA_LAZY_MIN
    const dnaCacheOwner = useMemo(() => ({ data, headers }), [data, headers])
    const dnaBands = useMemo(
      () => (dnaEager
        ? cachedByData(dnaCacheOwner, `dna:${granularity}`, () => displayRequests.map(req => timelineBandsOf(assembleCached(data, headers, req.seq))))
        : null),
      [dnaEager, dnaCacheOwner, data, headers, displayRequests, granularity],
    )
    const dnaAt = useMemo(() => {
      if (!dnaAllowed || displayRequests.length <= DNA_LAZY_MIN) return null
      return (seq: number): TimelineBand[] => timelineBandsOf(assembleCached(data, headers, seq))
    }, [dnaAllowed, data, headers, displayRequests.length])
    const deltaMaxima = useMemo(() => {
      if (!dnaAllowed || timelineMode !== 'delta') return null
      return cachedByData(dnaCacheOwner, `dnaDeltaMax:${granularity}`, () => dnaDeltaMaximaOf(data, headers, displayRequests))
    }, [dnaAllowed, timelineMode, dnaCacheOwner, data, headers, displayRequests, granularity])
    const revealBand = useCallback((seq: number, band: { key: string; cat: Category | 'system' | 'tools' }): void => {
      setNodeFocus({ step: seq, key: band.key, cat: band.cat })
    }, [])

    useEffect(() => {
      if (filterFocus === null || !belowFoldMounted) return
      revealCard(rootRef.current, '.damping-context-fa-card')
    }, [filterFocus, belowFoldMounted])

    useEffect(() => {
      if (eventsFocus === 0 || !belowFoldMounted) return
      revealCard(rootRef.current, '.damping-context-events-card')
    }, [eventsFocus, belowFoldMounted])

    useEffect(() => {
      if (commandFocus === null || !cmdsMounted) return
      revealCard(rootRef.current, '.damping-context-cmd-card')
    }, [commandFocus, cmdsMounted])

    useEffect(() => {
      if (commandReveal === 0 || !cmdsMounted) return
      revealCard(rootRef.current, '.damping-context-cmd-card')
    }, [commandReveal, cmdsMounted])

    useEffect(() => {
      if (typeof sessionId !== 'string' || sessionId === '') return
      const take = (): void => {
        const request = takeContextFocusRequest(sessionId)
        if (request !== null) setJump(request)
      }
      take()
      return subscribeContextFocus(take)
    }, [sessionId])

    useContextViewRelay(sessionId, (target) => {
      if (target === 'commands') {
        setCommandReveal(n => n + 1)
        return
      }
      const cat = typeof target === 'object' ? target.cat : target === 'tools' ? 'tool' : target === 'skills' ? 'skill' : null
      if (cat !== null) {
        setCatFocus({ cat })
        revealCard(rootRef.current, '.damping-context-col-browser')
        return
      }
      revealCard(rootRef.current, target === 'current' ? '[data-damping-context-current]' : '[data-damping-context-timeline]')
    })

    const detailReady = source.detailState === 'ready' || source.detailState === 'legacy'
    useEffect(() => {
      if (jump === null || !detailReady) return
      setJump(null)
      const target = jump.mode === 'step'
        ? jumpTargetOf(requests, jump.seq)
        : jumpTargetOf(aggregateByTurn(requests), jump.seq)
      if (target === null) return
      if (jump.overview !== undefined) setOverview(jump.overview)
      if (jump.timelineMode !== undefined) {
        setTimelineMode(jump.timelineMode)
        setAdaptive(jump.timelineMode === 'delta')
        setDna(false)
      }
      setGranularity(jump.mode)
      setSelectedSeq(target.seq)
      if (jump.mode === 'step') {
        setFocusTurn(null)
        setFocusSeq(target.seq)
        revealCard(rootRef.current, '[data-damping-context-timeline]')
      } else {
        setFocusSeq(null)
        setFocusTurn(target.turn ?? 0)
        revealCard(rootRef.current, '[data-damping-context-current]')
      }
    }, [jump, data, requests, detailReady])

    const briefList = useMemo(() => cachedByData(data, 'briefList', () => briefNodes(data)), [data])
    const convNodes = conversationNodesOf(props)
    const bySeq = useMemo(() => conversationBySeqOf(convNodes ?? []), [convNodes])

    let pinnedIdx = -1
    for (let i = 0; i < displayRequests.length; i++) if (displayRequests[i].seq === selectedSeq) pinnedIdx = i
    const pinnedReq = pinnedIdx >= 0 ? displayRequests[pinnedIdx] : null
    let activeIdx = -1
    if (hoveredSeq !== null) {
      for (let i = 0; i < displayRequests.length; i++) if (displayRequests[i].seq === hoveredSeq) { activeIdx = i; break }
    }
    if (activeIdx < 0) activeIdx = pinnedIdx
    if (activeIdx < 0 && displayRequests.length > 0) activeIdx = displayRequests.length - 1
    const activeReq = activeIdx >= 0 ? displayRequests[activeIdx] : null
    let filesBefore: number | null = null
    if (activeReq !== null) {
      const ri = requests.findIndex(r => r.seq === activeReq.seq)
      filesBefore = ri + 1 < requests.length ? requests[ri + 1].seq : null
    }
    const brief = useMemo(
      () => (activeReq !== null ? briefOf(briefList, displayRequests, activeIdx) : null),
      [activeReq, briefList, displayRequests, activeIdx],
    )
    const convOf = useCallback((seq: number): ConversationNodeLike | undefined => bySeq.get(seq), [bySeq])

    const fileCacheOwner = useMemo(() => ({ data, bySeq }), [data, bySeq])
    const fileActivity = useMemo(
      () => cachedByData(fileCacheOwner, `files:${String(filesBefore)}`, () => (
        data.fileOps !== undefined
          ? activityOfOps(data.fileOps, data.archive, filesBefore)
          : activityOf(briefList, convOf, filesBefore)
      )),
      [fileCacheOwner, data, briefList, convOf, filesBefore],
    )
    const ioTotals = useMemo(
      () => {
        const totals = (data.fileOps !== undefined
          ? activityOfOps(data.fileOps, data.archive, null)
          : activityOf(briefList, convOf, null)).totals
        return { reads: totals.read.ops, writes: totals.write.ops, searches: totals.search.ops, images: totals.image.ops }
      },
      [data, briefList, convOf],
    )
    const toolTally = useMemo(() => tallyEntriesOf(data.toolTally), [data.toolTally])
    const commandList = useMemo(() => {
      if (data.commands === undefined) return []
      const records = data.commands
      return cachedByData(data, 'commands', () => commandsOf(records, data.archive))
    }, [data])
    const sessionKey = typeof sessionId === 'string' && sessionId !== '' ? sessionId : undefined
    const commandLog = useCommandLog(
      commandList,
      data.commandsFloor,
      source.detailState === 'legacy' ? undefined : fetchOlderCommands,
      sessionKey,
    )
    const fullCommandList = commandLog.records
    const workspace = typeof ctx.get === 'function' ? workspaceOf(ctx, typeof sessionId === 'string' ? sessionId : undefined) : undefined
    const commandBoard = useMemo(() => {
      const stats = data.commandStats ?? (fullCommandList.length > 0 ? tallyOfCommands(fullCommandList) : null)
      const top = data.programTally !== undefined
        ? tallyEntriesOf(data.programTally)
        : programsOf(viewsOf(fullCommandList, workspace)).map(p => [p.name, p.n] as [string, number])
      if (stats === null && top.length === 0) return { runs: 0, top: [] as [string, number][] }
      return { runs: stats?.runs ?? 0, top }
    }, [fullCommandList, data, workspace])
    const hasCommands = fullCommandList.length > 0 || (data.commandStats?.runs ?? 0) > 0
    const [canOpenPaths, setCanOpenPaths] = useState(false)
    useEffect(() => {
      let live = true
      void canOpenPathsOf(ctx).then((can) => { if (live) setCanOpenPaths(can) })
      return () => { live = false }
    }, [ctx])
    const fileOpener = useMemo(
      () => (canOpenPaths ? openPathVia(ctx) : undefined),
      [canOpenPaths, ctx],
    )
    const previewOpener = useMemo(() => openResourceVia(ctx), [ctx])
    const previewFile = useMemo(
      () => previewOpener === undefined
        ? undefined
        : (entry: FileEntry): boolean => {
          const address = previewAddressOf(entry.path, entry.form, entry.pattern, sessionKey, workspace)
          return address !== undefined && previewOpener(address)
        },
      [previewOpener, sessionKey, workspace],
    )
    const openAttachment = useMemo(
      () => makeAttachmentOpener(ctx, typeof sessionId === 'string' ? sessionId : undefined, workspace),
      [ctx, sessionId, workspace],
    )
    const locateFileOp = useCallback((op: FileOp): void => {
      const seq = surfaceSeqOf(op)
      const step = locateStepOf(requests, seq, op.gone)
      if (step === null) return
      setNodeFocus({ step, key: `n${String(seq)}`, cat: 'tool' })
    }, [requests])
    const locateCommand = useCallback((rec: Command): void => {
      const seq = commandSurfaceSeqOf(rec)
      /* v8 ignore next 1 */
      if (seq === undefined) return
      const step = locateStepOf(requests, seq, rec.gone)
      if (step === null) return
      setNodeFocus({ step, key: `n${String(seq)}`, cat: 'tool' })
      revealBrowserIfOffscreen(rootRef.current)
    }, [requests])
    const locateNode = useCallback((node: SurfaceNode, isResponse: boolean): void => {
      /* v8 ignore next 1 */
      if (activeReq === null) return
      const next = isResponse && activeIdx + 1 < displayRequests.length ? displayRequests[activeIdx + 1] : null
      const step: number | 'live' = isResponse ? (next !== null ? next.seq : 'live') : activeReq.seq
      setNodeFocus({ step, key: `n${String(node.seq)}`, cat: node.cat })
      revealBrowserIfOffscreen(rootRef.current)
    }, [activeReq, activeIdx, displayRequests])

    const nodeOfSeq = useMemo(() =>
      cachedByData(data, 'nodeOfSeq', () => {
        const m = new Map<number, SurfaceNode>()
        for (const n of data.nodes) m.set(n.seq, n)
        for (const n of data.archive) m.set(n.seq, n)
        return m
      })
    , [data])
    const canEventFocus = useCallback((ev: ContextEventRecord): boolean => (
      BOUNDARY_EVENT_KINDS.has(ev.kind) ? boundaryIndex(requests, ev.seq) >= 0 : true
    ), [requests])
    const revealStep = useCallback((seq: number): void => {
      const idx = boundaryIndex(requests, seq)
      /* v8 ignore next 1 */
      if (idx < 0) return
      const target = requests[idx].seq
      setOverview(false)
      setGranularity('step')
      setSelectedSeq(target)
      setFocusSeq(target)
      revealCard(rootRef.current, '[data-damping-context-timeline]')
    }, [requests])
    const pickMilestone = useCallback((seq: number): void => {
      revealStep(seq)
      revealBrowserIfOffscreen(rootRef.current)
    }, [revealStep])
    const focusEvent = useCallback((ev: ContextEventRecord): void => {
      if (BOUNDARY_EVENT_KINDS.has(ev.kind)) {
        revealStep(ev.seq)
        return
      }
      const node = nodeOfSeq.get(ev.seq)
      const step = locateStepOf(requests, ev.seq, node?.gone)
      if (step === null) return
      setNodeFocus({ step, key: `n${String(ev.seq)}`, cat: node?.cat ?? 'inject' })
      revealCard(rootRef.current, '.damping-context-col-browser')
    }, [requests, nodeOfSeq, revealStep])
    const selectStep = useCallback((seq: number | null): void => {
      setSelectedSeq(seq)
      if (seq !== null) revealBrowserIfOffscreen(rootRef.current)
    }, [])

    const markerOf = (req: RequestRecord): ContextEventRecord | undefined => {
      const i = displayRequests.indexOf(req)
      /* v8 ignore next 1 */
      return markers[i]
    }

    const spansReserved = source.pending && data.spans === undefined
    const tokenReserved = source.pending && data.nodes.length === 0 && (data.counts?.steps ?? 0) > 0
    if (tokenSequenceCompleteOf(data)) tokenCache.current = { sessionId, nodes: data.nodes, requests: data.requests }
    const tokenData = tokenCache.current
    const head = headlineOf(data, pressure, breakdown)

    let activeTurn: number | null = hoverTurn
    if (activeTurn === null && hoveredSeq !== null) {
      for (const req of displayRequests) if (req.seq === hoveredSeq) { activeTurn = req.turn ?? null; break }
    }

    const timelineHoverCat = hoverCat !== null && hoverCat !== 'free' ? hoverCat : null

    const localeSvc = typeof ctx.get === 'function' ? ctx.get('locale') : undefined
    const activeLocale = localeSvc !== undefined && typeof localeSvc.getLocale === 'function'
      ? localeSvc.getLocale().active
      : 'en'
    const subtitle = providerModelLabelOf(data.provider, data.model, data.reasoningEffort)
    const gate = unsupportedOf(data.unsupported)

    /* v8 ignore next 2 */
    if (inSidebar && !sidebarVisible) return <div className="damping-context-root" ref={rootRef} />

    const compositionCard = (
      <CurrentComposition
        head={head}
        subtitle={subtitle}
        hoverKey={hoverCat}
        onHoverKey={handleHoverKey}
      />
    )
    const timelineBase = {
      requests: displayRequests,
      selectedSeq: pinnedReq ? pinnedReq.seq : null,
      hoveredSeq,
      activeTurn,
      granularity,
      mode: timelineMode,
      hoverCat: timelineHoverCat,
      focusCat,
      metric,
      hoverLock,
      onSelect: selectStep,
      onHover: handleHover,
      onHoverTurn: handleHoverTurn,
    }
    const timelineCard = (
      <div className="damping-context-card" data-damping-context-timeline>
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <TimelineIcon />
            {t('timeline.title')}
          </span>
          <span className="damping-context-gran damping-context-timeline-mods" role="group">
            <button
              type="button"
              className={`damping-context-gran-btn${dna ? ' damping-context-gran-on' : ''}`}
              aria-pressed={dna}
              title={t('timeline.dnaTip')}
              onClick={() => {
                const on = !dna
                setDna(on)
                if (on) setOverview(false)
              }}
            >{t('timeline.dna')}</button>
            <button
              type="button"
              className={`damping-context-gran-btn${adaptive ? ' damping-context-gran-on' : ''}`}
              aria-pressed={adaptive}
              title={t('timeline.adaptiveHint')}
              onClick={() => {
                const on = !adaptive
                setAdaptive(on)
                if (on) setOverview(false)
              }}
            >{t('timeline.adaptive')}</button>
            <button
              type="button"
              className={`damping-context-gran-btn${overview ? ' damping-context-gran-on' : ''}`}
              aria-pressed={overview}
              title={t('timeline.overviewTip')}
              onClick={() => {
                const on = !overview
                setOverview(on)
                if (on) { setDna(false); setAdaptive(false) }
              }}
            >{t('timeline.overview')}</button>
          </span>
          <span className="damping-context-timeline-metric">
            <StepPick
              value={metric ?? 'none'}
              options={[
                ...TIMELINE_METRICS.map(id => ({ value: id, label: t(METRIC_TEXT[id].label), title: t(METRIC_TEXT[id].tip) })),
                { value: 'none', label: t('timeline.none'), title: t('timeline.noneTip'), ariaLabel: t('timeline.noneAria') },
              ]}
              ariaLabel={t('timeline.metric')}
              onChange={(next) => { setMetric(metricOfChoice(next)) }}
            />
          </span>
          <div className="damping-context-timeline-ctl">
            <div className="damping-context-gran">
              <button
                className={`damping-context-gran-btn${granularity === 'step' ? ' damping-context-gran-on' : ''}`}
                aria-pressed={granularity === 'step'}
                onClick={() => { setGranularity('step') }}
              >{t('gran.step')}</button>
              <button
                className={`damping-context-gran-btn${granularity === 'turn' ? ' damping-context-gran-on' : ''}`}
                aria-pressed={granularity === 'turn'}
                onClick={() => { setGranularity('turn') }}
              >{t('gran.turn')}</button>
            </div>
            <div className="damping-context-gran" title={t('gran.modeHint')}>
              <button
                className={`damping-context-gran-btn${timelineMode === 'total' ? ' damping-context-gran-on' : ''}`}
                aria-pressed={timelineMode === 'total'}
                onClick={() => { switchTimelineMode('total') }}
              >{t('gran.total')}</button>
              <button
                className={`damping-context-gran-btn${timelineMode === 'delta' ? ' damping-context-gran-on' : ''}`}
                aria-pressed={timelineMode === 'delta'}
                onClick={() => { switchTimelineMode('delta') }}
              >{t('gran.delta')}</button>
            </div>
          </div>
        </div>
        {displayRequests.length === 0
          ? (detailReady
            ? <TimelineReserved catLabel={catLabel}><div className="damping-context-empty">{t('timeline.empty')}</div></TimelineReserved>
            : <TimelineReserved catLabel={catLabel}>
              {remote.kind === 'failed'
                ? <DetailNote state="failed" onRetry={remote.retry} />
                : <SkeletonPlot />}
            </TimelineReserved>)
          : (
            <div>
              {overview
                ? (
                  <TimelineOverview
                    key={sessionId}
                    {...timelineBase}
                    events={events}
                    onPickMilestone={pickMilestone}
                    onPickCat={revealCat}
                    onPickTurn={(turn) => {
                      setGranularity('turn')
                      let seq: number | null = null
                      for (const req of displayRequests) if ((req.turn ?? 0) === turn) seq = req.seq
                      /* v8 ignore next 1 */
                      if (seq !== null) selectStep(seq)
                    }}
                  />
                )
                : (
                  <TimelineChart
                    key={sessionId}
                    {...timelineBase}
                    events={events}
                    focusTurn={focusTurn}
                    focusSeq={focusSeq}
                    adaptive={adaptive}
                    dna={dnaBands}
                    dnaAt={dnaAt}
                    deltaMaxima={deltaMaxima}
                    onPickBand={revealBand}
                    onPickTurn={(turn) => { setGranularity('turn'); setFocusTurn(turn) }}
                    onFocusTurnHandled={() => { setFocusTurn(null) }}
                    onFocusSeqHandled={() => { setFocusSeq(null) }}
                  />
                )}
              <RequestDetail
                request={activeReq}
                prev={timelineMode === 'delta' && activeIdx >= 0 ? (activeIdx > 0 ? displayRequests[activeIdx - 1] : null) : undefined}
                /* v8 ignore next 1 */
                marker={activeReq !== null ? markerOf(activeReq) : undefined}
                brief={brief}
                convOf={convOf}
                stepsOf={stepsOf}
                onLocate={locateNode}
                hoverKey={timelineHoverCat}
                onHoverKey={handleHoverKey}
              />
            </div>
          )}
      </div>
    )
    const browserCard = (
      <ContextBrowser
        data={data}
        headers={headers}
        convNodes={convNodes}
        fetchContent={fetchContent}
        fetchHeader={fetchHeader}
        fetchDelta={fetchDelta}
        previewSeq={hoveredSeq}
        pinSeq={pinnedReq !== null ? pinnedReq.seq : null}
        hoverKey={hoverCat}
        onHoverKey={handleHoverKey}
        onOpenCat={setFocusCat}
        nodeFocus={nodeFocus}
        onNodeFocusHandled={clearNodeFocus}
        loadImage={loadImage}
        openAttachment={openAttachment}
        detailState={source.detailState}
        onDetailRetry={source.retryDetail}
        catFocus={catFocus}
        onCatFocusHandled={clearCatFocus}
        dna={dna}
        onDnaChange={setDna}
        delta={timelineMode === 'delta'}
        onDeltaChange={(on) => { switchTimelineMode(on ? 'delta' : 'total') }}
        locale={activeLocale}
        session={sessionKey}
      />
    )

    return (
      <div className="damping-context-root" ref={rootRef}>

        {inSidebar ? null : (
          <div className="damping-context-cols damping-context-head">
            <StatsContext counts={counts} humanInputs={data.humanInputs} answers={data.answers} toolCalls={data.toolCalls}
              files={ioTotals} tools={toolTally} commands={commandBoard}
              cost={data.cost} costRead={data.costRead} locale={activeLocale} sessionId={typeof sessionId === 'string' ? sessionId : undefined}
              onJump={onJump} onTeamClick={hasFamilyView ? onTeamClick : undefined}
              onToolPick={onToolPick}
              onToolMore={onToolMore}
              onCommandPick={hasCommands ? setCommandFocus : undefined}
              onCommandMore={hasCommands ? onCommandMore : undefined}
              onEventsClick={onEventsClick} />
          </div>
        )}
        <div className="damping-context-cols damping-context-head damping-context-stats-row">
          <StatsTokens usage={usage} current={data.current} breakdown={breakdown}
            generatedReasoning={data.generatedReasoning} generatedAnswerTokens={data.generatedAnswerTokens}
            generatedCallTokens={data.generatedCallTokens} locale={activeLocale}
            nodes={tokenData?.nodes} requests={tokenData?.requests} reserve={tokenReserved} />
          <StatsTiming timing={data.timing ?? null} spans={data.spans} locale={activeLocale} reserve={spansReserved} />
        </div>

        <div className="damping-context-cols damping-context-cols-main">
          <div className="damping-context-col damping-context-u-flex-1 damping-context-u-minw-360" ref={leftColRef}>{compositionCard}{timelineCard}</div>
          <div
            ref={browserRef}
            className="damping-context-col damping-context-col-browser damping-context-u-flex-1 damping-context-u-minw-360"
            style={browserCap !== null ? { maxHeight: browserCap } : undefined}
          >{browserMounted ? browserCard : <Skeletons.Browser />}</div>
        </div>

        <div className="damping-context-cols" ref={belowFoldRef}>
          {belowFoldMounted ? (<>
            <div className="damping-context-card damping-context-events-card damping-context-col damping-context-u-flex-1 damping-context-u-minw-360">
              <div className="damping-context-card-title">
                <span className="damping-context-card-title-text">
                  <IconFlatList size={14} />
                  {t('events.title')}
                </span>
                <div className="damping-context-kinds damping-context-u-card380-flex-wrap">
                  {EVENT_FILTERS.map((k) => {
                    const n = kindCounts[k]
                    const active = kindFilter === k
                    return (
                      <button
                        key={k}
                        data-kind={k}
                        className={`damping-context-gran-btn damping-context-kind-${k}${active ? ' damping-context-gran-on' : ''}`}
                        aria-pressed={active}
                        onClick={() => { setKindFilter(k) }}
                      >
                        {eventFilterLabelOf(t, k)}
                        {n !== undefined ? <span className="damping-context-kind-n">{kit.fmt(n)}</span> : null}
                      </button>
                    )
                  })}
                </div>
              </div>
              <EventList
                events={shownEvents}
                state={source.detailState}
                onRetry={source.retryDetail}
                onEventFocus={focusEvent}
                canEventFocus={canEventFocus}
              />
            </div>
            <FileCard activity={fileActivity} workspace={workspace} stampOf={opStampOf}
              onPreview={previewFile} onOpen={fileOpener} onLocate={locateFileOp}
              filterFocus={filterFocus} onFilterFocusHandled={clearFilterFocus}
              state={source.detailState} onRetry={source.retryDetail} />
          </>) : (<>
            <Skeletons.Events />
            <Skeletons.Files />
          </>)}
        </div>

        <div className="damping-context-cols" ref={cmdsRef}>
          {cmdsMounted ? (
            <CommandPanel key={sessionId} commands={fullCommandList} stats={data.commandStats} floor={data.commandsFloor}
              fill={commandLog}
              workspace={workspace} stampOf={opStampOf} onLocate={locateCommand} fetchContent={fetchContent}
              focusProgram={commandFocus} onFocusProgramHandled={clearCommandFocus}
              state={source.detailState} onRetry={source.retryDetail} />
          ) : <Skeletons.Commands />}
        </div>

        {inSidebar ? (
          <AgentGraph
            sessionId={typeof sessionId === 'string' ? sessionId : undefined}
            self={agentSelfOf(data, pressure, breakdown, usage)}
            focusId={focusMember}
          />
        ) : null}

        <div className="damping-context-foot">{t('footer')}</div>

        {gate !== null && (
          <UpgradeGate sessionId={sessionId} current={gate.current} minimum={gate.minimum} />
        )}
      </div>
    )
  }

  function ContextViewGate(props: ContextViewProps): ReactElement {
    const useTabInfo = (props as ContextViewProps & { useTabInfo?: TabInfoSeat }).useTabInfo
    const info = seatOf(useTabInfo, NO_TAB_INFO)()
    if (props.host === 'sidebar' && info.tab?.visible !== true) return h('div', { className: 'damping-context-root' })
    return h(ContextViewBody, props)
  }

  return function ContextView(props: ContextViewProps): ReactElement {
    return h(ErrorBoundary, null, h(ContextViewGate, { ...props, key: seatKeyOf(props) }))
  }
}
