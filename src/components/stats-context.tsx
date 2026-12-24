import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode } from 'react'
import type {
  ContextTimeline, CostPriceFace, CostPriceMiss, SessionCostRead,
  SessionCostUsage, TimelineCounts,
} from '../core/context-types'
import { billedTokensOf, formatCost, formatPriceRate, mergeCostUsage, toCurrency, type CostCurrency } from '../client/context-cost'
import { sessionsFaceOf, subagentCostFoldOf } from '../client/context-agent-tree'
import { readHeads, useSessionsSnapshot, type AgentHeads } from '../client/context-agent-heads'
import { subscribeInvalidations } from '../client/context-invalidation'
import type { Translate } from '../i18n/messages'
import { nameColorOf } from '../client/context-name-color'
import { type ClientCtx } from '../client/context-services'
import { isDeepSeekProvider } from '../core/providers'
import type { ViewKit } from '../client/context-viewkit'
import { IconAgentPreset, IconApi, IconCompareSplit, IconData, IconSparkle } from './primitives'
import { contextTone } from './context-tones'
import { useElementSize } from '../hook/use-element-metrics'

interface PriceRow { key: string; face: CostPriceFace }
interface PriceMissRow { key: string; provider: string; model: string; miss: CostPriceMiss }

const BANDS: readonly (readonly [keyof CostPriceFace['rate'], string])[] = [
  ['hit', 'stats.costHit'],
  ['miss', 'stats.costMiss'],
  ['write', 'stats.costWrite'],
  ['out', 'stats.costOut'],
]

function facesStateOf(reads: readonly (SessionCostRead | null | undefined)[]): { rows: PriceRow[]; misses: PriceMissRow[] } {
  const rows = new Map<string, PriceRow>()
  const misses = new Map<string, PriceMissRow>()
  for (const read of reads) {
    if (read === null || read === undefined) continue
    for (const face of read.faces ?? []) {
      const key = `${face.provider}/${face.model}`
      if (!rows.has(key)) rows.set(key, { key, face })
    }
    for (const miss of read.misses ?? []) {
      const key = `${miss.provider}/${miss.model}`
      if (!misses.has(key)) misses.set(key, { key, provider: miss.provider, model: miss.model, miss })
    }
  }
  return { rows: [...rows.values()], misses: [...misses.values()] }
}

function costUsdOf(reads: readonly (SessionCostRead | null | undefined)[]): number | null {
  let total = 0
  let any = false
  for (const read of reads) {
    if (read === null || read === undefined) continue
    if (!read.ready) return null
    if (read.usd === null) continue
    total += read.usd
    any = true
  }
  return any ? total : null
}

export interface SubagentStats {
  usage: SessionCostUsage | null
  count: number
  costRead: SessionCostRead | null
}

export function makeSubagentCost(
  ctx: ClientCtx,
  heads: AgentHeads,
): (sessionId: string | undefined) => SubagentStats {
  return function useSubagentCost(sessionId: string | undefined): SubagentStats {
    const face = useMemo(() => sessionsFaceOf(ctx), [])
    const snapshot = useSessionsSnapshot(face, 250)
    const [landed, setLanded] = useState<ReadonlyMap<string, ContextTimeline>>(new Map())
    const fold = useMemo(
      () => subagentCostFoldOf(snapshot, sessionId, landed),
      [snapshot, sessionId, landed],
    )
    useEffect(() => subscribeInvalidations((event) => {
      if (event.kind !== 'pricing') return
      setLanded((prev) => {
        for (const head of prev.values()) {
          if (head.costRead?.ready !== true) return new Map()
        }
        return prev
      })
    }), [])
    useEffect(() => {
      const cold = fold.cold
      if (cold.length === 0) return
      const land = (head: ContextTimeline | null | undefined, id: string): void => {
        /* v8 ignore next 1 */
        if (head !== null && head !== undefined) setLanded(prev => prev.get(id) === head ? prev : new Map(prev).set(id, head))
      }
      if (cold.length > 1) {
        void readHeads(heads, cold).then((reads) => {
          for (const id of cold) land(reads.get(id), id)
        }).catch(() => {})
        return
      }
      const [only] = cold
      void heads.headOf(only).then((head) => { land(head, only) }).catch(() => {})
    }, [fold, heads])
    return { usage: fold.usage, count: fold.count, costRead: fold.costRead }
  }
}

export type StatsEventKind = 'inject' | 'compaction' | 'prune'

const EVENT_PILLS: readonly { kind: StatsEventKind; tally: 'injects' | 'compactions' | 'prunes'; cls: string }[] = [
  { kind: 'inject', tally: 'injects', cls: 'damping-context-kind-inject' },
  { kind: 'compaction', tally: 'compactions', cls: 'damping-context-kind-compaction' },
  { kind: 'prune', tally: 'prunes', cls: 'damping-context-kind-prune' },
]

export type StatsJump = 'turns' | 'steps' | 'skills' | 'answers' | 'inputs' | 'read' | 'write' | 'search' | 'image'

type FigureJump = Extract<StatsJump, 'turns' | 'steps' | 'skills' | 'answers'>

const JUMP_TIPS: Record<StatsJump, string> = {
  turns: 'stats.sessionJump',
  steps: 'stats.sessionJump',
  skills: 'stats.skillsJump',
  answers: 'stats.answersJump',
  inputs: 'stats.userJump',
  read: 'stats.filesJump',
  write: 'stats.filesJump',
  search: 'stats.filesJump',
  image: 'stats.filesJump',
}

interface JumpWire {
  role: 'button'
  tabIndex: number
  title?: string
  onClick: () => void
  onKeyDown: (ev: KeyboardEvent) => void
}

function pickWire(title: string | undefined, fire: () => void): JumpWire {
  return {
    role: 'button',
    tabIndex: 0,
    title,
    onClick: fire,
    onKeyDown: (ev: KeyboardEvent) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return
      ev.preventDefault()
      fire()
    },
  }
}

function rowJump(fire: () => void): (ev: MouseEvent) => void {
  return (ev) => {
    if ((ev.target as HTMLElement).closest('a, button, [role="button"]') !== null) return
    fire()
  }
}

interface StatsContextProps {
  counts: TimelineCounts
  humanInputs?: number
  answers?: number
  onJump?: (jump: StatsJump) => void
  onTeamClick?: () => void
  onToolPick?: (tool: string) => void
  onToolMore?: () => void
  onCommandPick?: (program: string) => void
  onCommandMore?: () => void
  onEventsClick?: (kind: StatsEventKind | null) => void
  toolCalls?: number
  files: { reads: number; writes: number; searches: number; images: number }
  tools: readonly (readonly [string, number])[]
  commands?: { runs: number; top: readonly (readonly [string, number])[] }
  cost?: SessionCostUsage
  costRead?: SessionCostRead
  locale: string
  sessionId?: string
}

const IO_COLOR: Record<'inputs' | 'read' | 'write' | 'search' | 'image', string> = {
  inputs: contextTone(74),
  read: contextTone(100),
  write: contextTone(60),
  search: contextTone(50),
  image: contextTone(36),
}

const TOOL_SHADE = (rank: number): string =>
  `color-mix(in srgb, color-mix(in srgb, var(--dsw-alias-chart-messages) 55%, var(--dsw-alias-state-success-primary)) ${Math.max(38, 100 - rank * 21)}%, transparent)`
const TOOL_REST = 'color-mix(in srgb, var(--dsw-alias-label-secondary) 40%, transparent)'

const CHIP_GAP = 3

function useFittedChips(items: readonly (readonly [string, number])[]) {
  const rowRef = useRef<HTMLDivElement | null>(null)
  const gaugeRef = useRef<HTMLDivElement | null>(null)
  const chipGaugeRef = useRef<HTMLDivElement | null>(null)
  const widthsRef = useRef<{ items: readonly (readonly [string, number])[]; widths: number[]; moreWidths: number[] } | null>(null)
  const [shown, setShown] = useState(items.length)
  const itemsRef = useRef(items)
  itemsRef.current = items

  const fit = useCallback(() => {
    const items = itemsRef.current
    const count = items.length
    const row = rowRef.current
    const gauge = gaugeRef.current
    const chipGauge = chipGaugeRef.current
    /* v8 ignore next 3 */
    if (row === null || gauge === null || chipGauge === null) return
    const width = row.getBoundingClientRect().width
    if (!(width > 0)) {
      setShown(prev => (prev === count ? prev : count))
      return
    }
    let cached = widthsRef.current
    if (cached?.items === items) {
      const first = gauge.children[0] as HTMLElement | undefined
      if (first === undefined || first.getBoundingClientRect().width !== cached.widths[0]) cached = null
    } else {
      cached = null
    }
    if (cached === null) {
      cached = {
        items,
        widths: Array.from(gauge.children, el => el.getBoundingClientRect().width),
        moreWidths: Array.from(chipGauge.children, el => el.getBoundingClientRect().width),
      }
      widthsRef.current = cached
    }
    const { widths, moreWidths } = cached
    let whole = 0
    for (let i = 0; i < count; i++) whole += widths[i] + (i === 0 ? 0 : CHIP_GAP)
    if (whole <= width) {
      setShown(prev => (prev === count ? prev : count))
      return
    }
    let pills = 0
    for (let n = count - 1; n >= 0; n--) {
      let used = moreWidths[count - n - 1] + n * CHIP_GAP
      for (let i = 0; i < n; i++) used += widths[i]
      if (used <= width) {
        pills = n
        break
      }
    }
    setShown(prev => (prev === pills ? prev : pills))
  }, [])

  const rowSize = useElementSize(rowRef)
  const signature = JSON.stringify(items)
  useLayoutEffect(fit, [fit, rowSize.width, signature])
  return { shown, rowRef, gaugeRef, chipGaugeRef }
}

interface ChipLaneProps {
  items: readonly (readonly [string, number])[]
  rowClass: string
  color: (name: string, rank: number) => string
  jumpTip: string
  onPick?: (name: string) => void
  onMore?: () => void
  moreTip?: string
  zeroWhenEmpty?: boolean
  t: Translate
  fmt: (n: number) => string
}

function ChipLane(props: ChipLaneProps): ReactElement {
  const { items, rowClass, color, jumpTip, onPick, onMore, moreTip, zeroWhenEmpty, t, fmt } = props
  const { shown, rowRef, gaugeRef, chipGaugeRef } = useFittedChips(items)

  const chip = (name: string, n: number, rank: number, hint = false): ReactElement => {
    const wire = hint && onPick !== undefined ? pickWire(t(jumpTip), () => { onPick(name) }) : undefined
    return (
      <span
        key={name}
        className={`damping-context-ledger-chip${wire !== undefined ? ' damping-context-ledger-chip-btn' : ''}`}
        {...(wire ?? { title: name })}
      >
        <i style={{ background: color(name, rank) }} />
        <span className="damping-context-ledger-chip-label">{name}</span>
        <b>{fmt(n)}</b>
      </span>
    )
  }
  const more = (hidden: number, key?: string, live = false): ReactElement => {
    const wire = live && hidden > 0 && onMore !== undefined ? pickWire(moreTip, onMore) : undefined
    return (
      <span
        key={key}
        className={`damping-context-ledger-chip damping-context-ledger-chip-more${wire !== undefined ? ' damping-context-ledger-chip-btn' : ''}`}
        {...(wire ?? {})}
      >
        <i style={{ background: TOOL_REST }} />
        <span className="damping-context-ledger-chip-label">{t('stats.toolsMore', { n: hidden })}</span>
      </span>
    )
  }
  const none = (): ReactElement => (
    <span className="damping-context-ledger-chip damping-context-ledger-chip-dim">
      <span className="damping-context-ledger-chip-label">{t('stats.laneEmpty')}</span>
    </span>
  )
  const empty = items.length === 0
  const folds = items.length - shown
  return (
    <div className={`damping-context-ledger-chips ${rowClass}`} ref={rowRef}>
      {items.slice(0, shown).map(([name, n], i) => chip(name, n, i, onPick !== undefined))}
      {empty && zeroWhenEmpty !== true ? none() : null}
      {folds > 0 || (empty && zeroWhenEmpty === true) ? more(folds, undefined, true) : null}
      <span className="damping-context-ledger-gauge" aria-hidden="true">
        <div className="damping-context-ledger-chips" ref={gaugeRef}>{items.map(([name, n], i) => chip(name, n, i))}</div>
        <div className="damping-context-ledger-chips" ref={chipGaugeRef}>
          {Array.from({ length: items.length }, (_, k) => more(k + 1, String(k + 1)))}
        </div>
      </span>
    </div>
  )
}

export function makeStatsContext(
  kit: ViewKit,
  useSubagentCost: (sessionId: string | undefined) => SubagentStats,
): (props: StatsContextProps) => ReactElement {
  const { t, fmt } = kit
  return function StatsContext(props: StatsContextProps): ReactElement {
    const currency: CostCurrency = props.locale === 'zh' ? 'cny' : 'usd'
    const sub = useSubagentCost(props.sessionId)
    const subUsage = sub.usage
    const usage = mergeCostUsage(props.cost, subUsage) ?? undefined
    const ownRead = props.costRead
    const subRead = sub.costRead
    const familyUsd = costUsdOf([ownRead, subRead])
    const subUsd = costUsdOf([subRead])
    const ownUsd = costUsdOf([ownRead])
    const cost = familyUsd === null ? null : toCurrency(familyUsd, currency)
    const subCost = subUsd === null ? null : toCurrency(subUsd, currency)
    const fmtRate = (usd: number): string => formatPriceRate(toCurrency(usd, currency), currency)
    const failed = ownRead !== undefined && !ownRead.ready || subRead !== null && !subRead.ready
    const priceState = facesStateOf([ownRead, subRead])
    const subPriceState = facesStateOf([subRead])
    const rows = priceState.rows
    const deepseek = usage !== undefined && Object.keys(usage).some(p => isDeepSeekProvider(p))
    const subDeepseek = subUsage !== null && Object.keys(subUsage).some(p => isDeepSeekProvider(p))
    const pricesBlock = (blocks: PriceRow[]): ReactNode =>
      blocks.length > 0 ? (
        <span key="prices" className="damping-context-stat-tip-prices">
          <span className="damping-context-stat-tip-head">{t('stats.costPriceHead')}</span>
          {blocks.map(r => (
            <span key={r.key} className="damping-context-stat-tip-row">
              {BANDS.filter(([bucket]) => r.face.rate[bucket] > 0).map(([bucket, label]) => (
                <span key={bucket} className="damping-context-stat-tip-band">
                  <i>{t(label)}</i>
                  {' '}
                  <b>{fmtRate(r.face.rate[bucket])}</b>
                </span>
              ))}
              <span className="damping-context-stat-tip-by">{t('stats.costPriceBy', { p: r.face.provider, m: r.face.model })}</span>
            </span>
          ))}
        </span>
      ) : null
    const missesBlock = (misses: PriceMissRow[]): ReactNode =>
      misses.length > 0 ? (
        <span key="misses" className="damping-context-stat-tip-prices">
          {misses.map(m => (
            <span key={m.key} className="damping-context-stat-tip-row">
              {m.miss.reason === 'ambiguous'
                ? t('stats.costAmbiguous', { p: m.provider, m: m.model, n: String(m.miss.candidates) })
                : t('stats.costNotListed', { p: m.provider, m: m.model })}
            </span>
          ))}
        </span>
      ) : null
    const inferredNote = (blocks: PriceRow[]): ReactNode =>
      blocks.some(r => r.face.via === 'canonical-maker' || r.face.via === 'family' || r.face.via === 'index')
        ? <span key="inferred">{t('stats.costInferredNote')}</span>
        : null
    const notes = (deep: boolean): ReactElement[] =>
      [
        currency === 'cny' ? <span key="cny">{t('stats.costTipCny')}</span> : null,
        deep ? <span key="peak">{t('stats.costTipDeepseek')}</span> : null,
      ].filter((el): el is ReactElement => el !== null)
    const tipFor = (state: { rows: PriceRow[]; misses: PriceMissRow[] }, scope: string, deep: boolean): ReactNode => [
      scope,
      <span key="billed" className="damping-context-stat-tip-row">{t('stats.billedTip')}</span>,
      pricesBlock(state.rows),
      missesBlock(state.misses),
      inferredNote(state.rows),
      ...notes(deep),
      failed ? <span key="unavailable">{t('stats.costUnavailable')}</span> : null,
    ]
    const costTip: ReactNode = tipFor(priceState, t('stats.costTip'), deepseek)
    const subTip: ReactNode = tipFor(subPriceState, t('stats.subCostTip'), subDeepseek)
    const ownPriceState = facesStateOf([ownRead])
    const ownDeepseek = props.cost !== undefined && Object.keys(props.cost).some(p => isDeepSeekProvider(p))
    const ownTip: ReactNode = tipFor(ownPriceState, t('stats.ownCostTip'), ownDeepseek)
    const onJump = props.onJump
    const jumpWire = (key: StatsJump, hint = true): JumpWire | undefined => {
      const relay = onJump
      if (relay === undefined) return undefined
      return pickWire(hint ? t(JUMP_TIPS[key]) : undefined, () => { relay(key) })
    }
    const ioTotal = (props.humanInputs ?? 0) + props.files.reads + props.files.writes + props.files.searches + props.files.images
    const toolTotal = props.toolCalls ?? props.tools.reduce((sum, [, n]) => sum + n, 0)
    const commandTop = props.commands?.top ?? []
    const chip = (
      key: string,
      label: string,
      value: number,
      color: string,
      opts: { title?: string; tip?: ReactNode; jump: StatsJump },
    ): ReactElement => {
      const wire = jumpWire(opts.jump, opts.tip === undefined)
      return (
        <span
          key={key}
          className={`damping-context-ledger-chip${
            wire !== undefined ? ' damping-context-ledger-chip-btn' : ''
          }${value === 0 ? ' damping-context-ledger-chip-dim' : ''
          }${opts.tip !== undefined ? ' damping-context-stat-tipped damping-context-group-tip' : ''}`}
          {...(wire ?? {})}
          title={opts.title}
        >
          <i style={{ background: color }} />
          <span className="damping-context-ledger-chip-label">
            {label}
            {opts.tip !== undefined && <i className="damping-context-stat-q damping-context-u-group-tip-text damping-context-u-group-tip-border" aria-hidden="true">?</i>}
          </span>
          <b>{fmt(value)}</b>
          {opts.tip !== undefined && <span className="damping-context-tip damping-context-stat-tip damping-context-u-group-tip-opacity" role="tooltip">{opts.tip}</span>}
        </span>
      )
    }
    const figure = (key: FigureJump, value: number, label: string): ReactElement => {
      const wire = jumpWire(key)
      return (
        <span key={key} className={`damping-context-core-kv damping-context-core-kv-${key}${wire === undefined ? '' : ' damping-context-core-kv-btn'}`} {...(wire ?? {})}>
          <b>{fmt(value)}</b>
          <i>{label}</i>
        </span>
      )
    }
    const costPids = new Set(rows.map(r => r.face.provider).filter(p => p !== ''))
    const costHref = costPids.size === 1 ? `https://models.dev/providers/${[...costPids][0]}/` : undefined
    const ownCost = ownUsd === null ? null : toCurrency(ownUsd, currency)
    const familyTokens = billedTokensOf(usage)
    const ownTokens = billedTokensOf(props.cost)
    const subTokens = billedTokensOf(subUsage)
    const pair = (tokens: number | null, costText: string): ReactElement => (
      tokens === null
        ? <span className="damping-context-strip-pair">{fmt(tokens)}<i>/</i>{costText}</span>
        : <span className="damping-context-strip-pair"><b>{fmt(tokens)}</b><i>/</i><b>{costText}</b></span>
    )
    const costText = cost === null ? '—' : formatCost(cost, currency)
    const ownText = ownCost === null ? '—' : formatCost(ownCost, currency)
    const subText = subCost === null ? '—' : formatCost(subCost, currency)
    const teamPair = pair(familyTokens, costText)
    const openTeam = props.onTeamClick
    const onTeamClick = openTeam === undefined ? undefined : rowJump(openTeam)
    const costRow = (key: string, content: ReactNode): ReactElement => (
      openTeam === undefined
        ? <span key={key} className="damping-context-strip-cell damping-context-ledger-cost-row damping-context-stat-tipped damping-context-group-tip">{content}</span>
        : <button key={key} type="button" className="damping-context-strip-cell damping-context-ledger-cost-row damping-context-ledger-cost-row-btn damping-context-stat-tipped damping-context-group-tip" onClick={openTeam}>{content}</button>
    )
    const openEvents = props.onEventsClick
    const eventsJump = openEvents === undefined ? undefined : (): void => { openEvents(null) }
    const onEventsTile = eventsJump === undefined ? undefined : rowJump(eventsJump)
    const fleetLabel = <><IconAgentPreset size={12} className="damping-context-pi-labelicon" />{t('stats.fleet')}</>
    const commandsWire = props.onCommandMore === undefined
      ? undefined
      : pickWire(t('stats.commandsMoreTip'), props.onCommandMore)
    return (
      <div className="damping-context-card damping-context-u-flex-3 damping-context-u-minw-360">
        <div className="damping-context-card-title damping-context-stats-title">
          <span className="damping-context-card-title-text">
            <IconData size={14} />
            {t('stats.title')}
          </span>
        </div>
        <div className="damping-context-stats">
          <div className="damping-context-ledger">
            <div className="damping-context-ledger-head damping-context-ledger-in-head">
              <span className="damping-context-ledger-label"><IconCompareSplit size={12} className="damping-context-pi-labelicon" />{t('stats.io')}</span>
              <b className="damping-context-ledger-total">{fmt(ioTotal)}</b>
            </div>
            <div className="damping-context-core">
              <span className="damping-context-core-kvs damping-context-core-kvs-main">
                {figure('turns', props.counts.turns, t('stats.turns'))}
                {figure('steps', props.counts.steps, t('stats.steps'))}
              </span>
              <span className="damping-context-core-kvs">
                {figure('skills', props.counts.skills ?? 0, t('stats.skills'))}
                {figure('answers', props.answers ?? 0, t('stats.answers'))}
              </span>
              <span
                className={`damping-context-core-kv damping-context-core-kv-events${eventsJump === undefined ? '' : ' damping-context-core-kv-events-btn'}`}
                onClick={onEventsTile}
              >
                {eventsJump === undefined
                  ? <i>{t('stats.events')}</i>
                  : <i className="damping-context-core-kv-events-open" {...pickWire(t('stats.eventsJump'), eventsJump)}>{t('stats.events')}</i>}
                <span className="damping-context-core-kv-events-list">
                  {EVENT_PILLS.map((p, index) => {
                    const n = props.counts[p.tally]
                    const wire = props.onEventsClick === undefined
                      ? undefined
                      : pickWire(t('stats.eventsKindJump', { kind: t(`kind.${p.kind}`) }), () => { props.onEventsClick?.(p.kind) })
                    return (
                      <Fragment key={p.kind}>
                        {index > 0 ? <span className="damping-context-core-kv-sep" aria-hidden="true">/</span> : null}
                        <span
                          className={`damping-context-kind ${p.cls} damping-context-core-kv-event${
                            wire === undefined ? '' : ' damping-context-core-kv-event-btn'
                          }${n === 0 ? ' damping-context-ledger-chip-dim' : ''}`}
                          data-kind={p.kind}
                          {...(wire ?? {})}
                        >
                          {t(`kind.${p.kind}`)}
                          <b>{fmt(n)}</b>
                        </span>
                      </Fragment>
                    )
                  })}
                </span>
              </span>
            </div>
            <div className="damping-context-ledger-head damping-context-ledger-out-head">
              <span className="damping-context-ledger-label"><IconSparkle size={12} className="damping-context-pi-labelicon" />{t('stats.toolCalls')}</span>
              <b className="damping-context-ledger-total">{fmt(toolTotal)}</b>
            </div>
            <ChipLane
              items={props.tools}
              rowClass="damping-context-ledger-out-chips"
              color={(_, rank) => TOOL_SHADE(rank)}
              jumpTip="stats.toolJump"
              onPick={props.onToolPick}
              onMore={props.onToolMore}
              moreTip={t('stats.toolsMoreTip')}
              zeroWhenEmpty
              t={t}
              fmt={fmt}
            />
            <div
              className={`damping-context-ledger-head damping-context-ledger-in-head2${commandsWire === undefined ? '' : ' damping-context-ledger-cost-row damping-context-ledger-cost-row-btn'}`}
              {...(commandsWire ?? {})}
            >
              <span className="damping-context-ledger-label"><IconApi size={12} className="damping-context-pi-labelicon" />{t('stats.commands')}</span>
              <b className="damping-context-ledger-total">{fmt(props.commands?.runs ?? 0)}</b>
            </div>
            <div className="damping-context-ledger-team">
              <div
                className={`damping-context-ledger-head damping-context-ledger-out-head2 damping-context-ledger-team-head damping-context-ledger-cost-row${onTeamClick === undefined ? '' : ' damping-context-ledger-cost-row-btn'}`}
                onClick={onTeamClick}
              >
                <span className="damping-context-strip-cell damping-context-ledger-team-pair damping-context-stat-tipped damping-context-group-tip">
                  <i>
                    {openTeam === undefined
                      ? <span className="damping-context-ledger-label">{fleetLabel}</span>
                      : <button type="button" className="damping-context-ledger-label damping-context-ledger-team-open" onClick={openTeam}>{fleetLabel}</button>}
                    <i className="damping-context-stat-q damping-context-u-group-tip-text damping-context-u-group-tip-border" aria-hidden="true">?</i>
                  </i>
                  <span className="damping-context-ledger-total">
                    {costHref === undefined ? teamPair : <a className="damping-context-strip-link" href={costHref} target="_blank" rel="noreferrer noopener">{teamPair}</a>}
                  </span>
                </span>
                <span className="damping-context-tip damping-context-stat-tip damping-context-u-group-tip-opacity" role="tooltip" aria-hidden="true">{costTip}</span>
              </div>
              <div className="damping-context-ledger-out-body2">
                {costRow('own', <>
                  <i>
                    {t('stats.currentAgent')}
                    <i className="damping-context-stat-q damping-context-u-group-tip-text damping-context-u-group-tip-border" aria-hidden="true">?</i>
                  </i>
                  {pair(ownTokens, ownText)}
                  <span className="damping-context-tip damping-context-stat-tip damping-context-u-group-tip-opacity" role="tooltip" aria-hidden="true">{ownTip}</span>
                </>)}
                {costRow('subs', <>
                  <i>
                    {t('stats.teamSubs')}
                    {' '}
                    {sub.count > 0
                      ? <b className="damping-context-ledger-team-count">{t('stats.teamSubsCount', { n: sub.count })}</b>
                      : t('stats.teamSubsCount', { n: sub.count })}
                    <i className="damping-context-stat-q damping-context-u-group-tip-text damping-context-u-group-tip-border" aria-hidden="true">?</i>
                  </i>
                  {pair(sub.count === 0 ? null : subTokens, subText)}
                  <span className="damping-context-tip damping-context-stat-tip damping-context-u-group-tip-opacity" role="tooltip" aria-hidden="true">{subTip}</span>
                </>)}
              </div>
            </div>
            <ChipLane
              items={commandTop}
              rowClass="damping-context-ledger-in-body2"
              color={nameColorOf}
              jumpTip="stats.commandJump"
              onPick={props.onCommandPick}
              onMore={props.onCommandMore}
              moreTip={t('stats.commandsMoreTip')}
              t={t}
              fmt={fmt}
            />
            <div className="damping-context-ledger-chips damping-context-ledger-in-chips">
              {chip('inputs', t('stats.user'), props.humanInputs ?? 0, IO_COLOR.inputs, { jump: 'inputs', tip: t('stats.userTip') })}
              {chip('read', t('stats.fileRead'), props.files.reads, IO_COLOR.read, { jump: 'read', title: t('stats.filesJump') })}
              {chip('write', t('stats.fileWrite'), props.files.writes, IO_COLOR.write, { jump: 'write', title: t('stats.filesJump') })}
              {props.files.searches > 0 ? chip('search', t('stats.fileSearch'), props.files.searches, IO_COLOR.search, { jump: 'search', title: t('stats.filesJump') }) : null}
              {props.files.images > 0 ? chip('image', t('stats.fileImage'), props.files.images, IO_COLOR.image, { jump: 'image', title: t('stats.filesJump') }) : null}
            </div>
          </div>
        </div>
      </div>
    )
  }
}
