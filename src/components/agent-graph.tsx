import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactElement } from 'react'
import { IconAgentPresetOutlineRegular, StateDot } from './ui-kit'
import { CATS } from '../client/context-categories'
import { makeAgentHeads, type AgentHeads } from '../client/context-agent-heads'
import { billedTokensOf, displayCurrencyOf, formatCost, toCurrency, type CostCurrency } from '../client/context-cost'
import { avatarLabelsOf, avatarNameOf, type CommsAgent, type CommsRole } from '../client/context-comms-model'
import { containHorizontalOverscroll } from '../client/context-overscroll'
import { scrollIntoViewIfPossible, scrollToPos } from '../client/context-reveal-scroll'
import { openSessionVia, type ClientCtx } from '../client/context-services'
import type { ViewKit } from '../client/context-viewkit'
import type { FleetDetail } from '../core/context-types'
import { useFleetModel } from '../client/context-fleet-model'
import { teammateNameOf, teamMemberOf, type FleetTeam, type FleetTeamMember } from '../client/context-fleet-team'
import {
  AGENT_CARD_COMPACT_H,
  AGENT_CARD_H,
  LEAD_HUE,
  barSegments,
  familyHue,
  fmtDurationCompact,
  layoutForest,
  neighborhoodOf,
  pressureColorOf,
  runningOnlyForestOf,
  type AgentForest,
  type AgentNode,
  type AgentSelfStats,
} from '../client/context-agent-tree'
import { AgentInspector } from './agent-inspector'
import { AgentAvatar } from './comms-agent'
import { useElementSize, useScrollMetrics } from '../hook/use-element-metrics'
function memberStyle(hue: string): CSSProperties {
  return { '--damping-context-member-hue': hue } as CSSProperties
}

export interface AgentGraphProps {
  sessionId?: string
  compact?: boolean
  self?: AgentSelfStats
  forest?: AgentForest | null
  team?: FleetTeam | null
  pinnedId?: string | null
  hoverId?: string | null
  focusId?: string | null
  onHover?: (id: string | null) => void
  onSelect?: (id: string) => void
  inspector?: boolean
}

const STAGGER_CAP = 8
const STAGE_H = 560
const GRAPH_OVERSCAN = 320
const GRAPH_WINDOW_SEED = 60

function hueOf(node: AgentNode, team: FleetTeam | null, members: readonly FleetTeamMember[]): string {
  const member = teamMemberOf(team, node.id)
  return member?.role === 'lead' ? LEAD_HUE
    : member !== null ? familyHue(members.indexOf(member))
      : node.isCurrent ? LEAD_HUE : familyHue(node.family)
}

function linkPath(x1: number, y1: number, x2: number, y2: number): string {
  const k = Math.min(96, Math.max(24, (y2 - y1) * 0.5))
  return `M ${x1} ${y1} C ${x1} ${y1 + k}, ${x2} ${y2 - k}, ${x2} ${y2}`
}

function avatarIdentityOf(team: FleetTeam | null, node: AgentNode, t: ViewKit['t']): { name: string; role: CommsRole } {
  const member = teamMemberOf(team, node.id)
  const role: CommsRole = member === null ? (node.isCurrent ? 'agent' : 'subagent') : member.role
  return { name: avatarNameOf(member === null ? node.label : member.name, role, t), role }
}

export function makeAgentGraph(
  ctx: ClientCtx,
  kit: ViewKit,
  heads: AgentHeads = makeAgentHeads(),
): (props: AgentGraphProps) => ReactElement | null {
  const { t, fmt, catLabel } = kit

  function AgentGraph(props: AgentGraphProps): ReactElement | null {
    const sessionId = props.sessionId
    const internal = useFleetModel(ctx, heads, sessionId, props.self, props.forest === undefined)
    const forest = props.forest !== undefined ? props.forest : internal.forest
    const team = props.team !== undefined ? props.team : internal.team
    const members = team?.members ?? []

    const [internalHover, setInternalHover] = useState<string | null>(null)
    const [showAll, setShowAll] = useState(false)
    const [runningOnly, setRunningOnly] = useState(false)
    useEffect(() => { setShowAll(false); setRunningOnly(false) }, [sessionId])
    const viewForest = useMemo(
      () => (forest !== null && runningOnly ? runningOnlyForestOf(forest) : forest),
      [forest, runningOnly],
    )
    const hoverId = props.hoverId !== undefined ? props.hoverId : internalHover
    const focusId = hoverId ?? (props.focusId ?? null)
    const pinnedId = props.pinnedId ?? null
    const litId = hoverId ?? pinnedId ?? props.focusId ?? null
    const onHover = props.onHover ?? setInternalHover
    const currency = displayCurrencyOf(ctx.locale)

    const stageRef = useRef<HTMLDivElement | null>(null)
    const heardFocus = props.focusId ?? null
    const stageSize = useElementSize(stageRef, 'content', viewForest !== null)
    const stageScroll = useScrollMetrics(stageRef, viewForest !== null)
    useEffect(() => {
      const el = stageRef.current
      /* v8 ignore next 1 */
      if (el === null) return
      return containHorizontalOverscroll(el)
    }, [])

    const layout = useMemo(
      () => (viewForest !== null ? layoutForest(viewForest, stageSize.width, props.compact === true) : null),
      [viewForest, props.compact, stageSize.width],
    )
    const avatarLabels = useMemo(
      () => viewForest === null
        ? null
        : avatarLabelsOf(viewForest.nodes.map(node => ({ id: node.id, name: avatarIdentityOf(team, node, t).name }))),
      [viewForest, team, t],
    )
    const cardHeight = props.compact === true ? AGENT_CARD_COMPACT_H : AGENT_CARD_H
    const seededHeight = !stageScroll.measured && viewForest !== null && viewForest.nodes.length > GRAPH_WINDOW_SEED ? STAGE_H : 0
    const viewportHeight = stageScroll.height > 0 ? stageScroll.height : seededHeight
    const band = viewportHeight > 0
      ? { from: stageScroll.scrollTop - GRAPH_OVERSCAN, to: stageScroll.scrollTop + viewportHeight + GRAPH_OVERSCAN }
      : null
    const graph = useMemo(() => {
      if (viewForest === null || layout === null) return null
      const points = new Map(layout.points.map(point => [point.id, point]))
      const nodes = new Map(viewForest.nodes.map(node => [node.id, node]))
      const entries = viewForest.nodes.map(node => ({ node, hue: hueOf(node, team, members) }))
      const hues = new Map(entries.map(entry => [entry.node.id, entry.hue]))
      const visible = band === null ? entries : entries.filter(({ node }) => {
        const point = points.get(node.id)
        return point !== undefined && point.y <= band.to && point.y + cardHeight >= band.from
      })
      return {
        points,
        nodes,
        hues,
        visible,
        lit: neighborhoodOf(viewForest, litId),
        links: band === null
          ? layout.links
          : layout.links.filter(link => Math.min(link.y1, link.y2) - cardHeight <= band.to && Math.max(link.y1, link.y2) >= band.from),
      }
    }, [band?.from, band?.to, cardHeight, viewForest, layout, litId, members, team])
    useEffect(() => {
      if (heardFocus === null || graph === null) return
      const point = graph.points.get(heardFocus)
      const el = stageRef.current
      /* v8 ignore next 1 */
      if (point !== undefined && el !== null && (point.y < el.scrollTop || point.y + cardHeight > el.scrollTop + el.clientHeight)) {
        scrollToPos(el, { top: Math.max(0, point.y - 24) })
      }
      /* v8 ignore next 1 */
      const card = stageRef.current?.querySelector<HTMLElement>(`[data-agent="${CSS.escape(heardFocus)}"]`) ?? null
      scrollIntoViewIfPossible(card, { block: 'center', behavior: 'smooth' })
    }, [cardHeight, graph, heardFocus])

    if (forest === null || viewForest === null || layout === null || graph === null) return null
    const tallFamily = layout.height > STAGE_H
    const overflowsStage = showAll || (tallFamily && layout.height > stageSize.height)
    const byId = graph.nodes
    /* v8 ignore next 1 */
    const current = viewForest.nodes.find(n => n.isCurrent) ?? viewForest.nodes[0]
    const pinnedNode = pinnedId !== null ? byId.get(pinnedId) : undefined
    const hoverNode = focusId !== null ? byId.get(focusId) : undefined
    const inspected = pinnedNode ?? hoverNode ?? current
    const runningCount = forest.nodes.filter(n => n.running).length
    let totalTokens = 0
    for (const n of forest.nodes) totalTokens += n.head !== null ? n.head.tokens : 0

    const lit = graph.lit

    const open = (id: string): void => {
      if (id === current.id) return
      openSessionVia(ctx, id)
    }
    const select = props.onSelect
    const keyOpen = (id: string) => (ev: KeyboardEvent) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return
      ev.preventDefault()
      if (select !== undefined) select(id)
      else open(id)
    }

    const inspector = (
      <AgentInspector
        node={inspected}
        pinned={pinnedNode !== undefined}
        team={team ?? null}
        detail={nullDetail}
        roster={[]}
        comms={[]}
        labelOf={fallbackLabel(byId)}
        onOpen={open}
        onPin={noopPin}
        onFocusTask={noopPin}
        t={t}
        fmt={fmt}
        catLabel={catLabel}
      />
    )

    return (
      <div className={`damping-context-card damping-context-agents${props.compact === true ? ' damping-context-agents-compact' : ''}`}>
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <IconAgentPresetOutlineRegular size={14} />
            {t('agents.title')}
          </span>
          <span className="damping-context-agents-tools">
            <span className="damping-context-card-sub">{t(select !== undefined ? 'agents.subSelect' : 'agents.sub')}</span>
            <span className="damping-context-gran" role="group" aria-label={t('agents.filterLabel')}>
              <button
                type="button"
                className={`damping-context-gran-btn${!runningOnly ? ' damping-context-gran-on' : ''}`}
                aria-pressed={!runningOnly}
                onClick={() => { setRunningOnly(false) }}
              >
                {t('agents.filterAll')}<span className="damping-context-kind-n">{forest.nodes.length}</span>
              </button>
              <button
                type="button"
                className={`damping-context-gran-btn${runningOnly ? ' damping-context-gran-on' : ''}`}
                aria-pressed={runningOnly}
                onClick={() => { setRunningOnly(true) }}
              >
                {t('agents.filterRunning')}<span className="damping-context-kind-n">{runningCount}</span>
              </button>
            </span>
          </span>
        </div>

        <div className="damping-context-agents-chips">
          <span className="damping-context-agents-chip">{t('agents.chip.count', { n: forest.nodes.length })}</span>
          <span className={`damping-context-agents-chip${runningCount > 0 ? ' damping-context-agents-chip-on' : ''}`}>
            {t('agents.chip.running', { n: runningCount })}
          </span>
          {totalTokens > 0
            ? <span className="damping-context-agents-chip">{t('agents.chip.tokens', { n: fmt(totalTokens) })}</span>
            : null}
          {team !== null
            ? (
              <span className="damping-context-agents-chip damping-context-agents-chip-team">
                {t('fleet.teamChip', { m: team.members.length, n: team.tasks.length })}
              </span>
            )
            : null}
          {overflowsStage
            ? (
              <button
                type="button"
                className="damping-context-agents-chip damping-context-agents-toggle"
                aria-expanded={showAll}
                onClick={() => { setShowAll(v => !v) }}
              >
                {t(showAll ? 'agents.showLess' : 'agents.showAll')}
              </button>
            )
            : null}
        </div>

        <div className="damping-context-agents-legend">
          {CATS.map(c => (
            <span key={c.key} className="damping-context-agents-legend-item">
              <i style={{ background: c.color }} />
              {catLabel(c.key)}
            </span>
          ))}
          <span className="damping-context-agents-legend-item">
            <i className="damping-context-agents-legend-free" />
            {t('agents.legend.free')}
          </span>
          <span className="damping-context-agents-legend-item">
            <i className="damping-context-agents-legend-edge" />
            {t('agents.running')}
          </span>
        </div>

        <div className="damping-context-agents-split">
          <div className="damping-context-agents-main">
            <div className={`damping-context-agents-stage${tallFamily ? ' damping-context-agents-stage-tall' : ''}${showAll ? ' damping-context-agents-stage-all' : ''}`} ref={stageRef}>
              <div
                className={`damping-context-agents-canvas${lit !== null ? ' damping-context-agents-focus' : ''}`}
                style={{ width: layout.width, height: layout.height }}
              >
                <svg
                  className="damping-context-agents-links"
                  width={layout.width}
                  height={layout.height}
                  viewBox={`0 0 ${layout.width} ${layout.height}`}
                >
                  {graph.links.map((link) => {
                    const d = linkPath(link.x1, link.y1, link.x2, link.y2)
                    const parentId = graph.nodes.get(link.to)?.parentId
                    const on = lit !== null && parentId !== undefined && lit.has(link.to) && lit.has(parentId)
                    const color = graph.hues.get(link.to)
                    return (
                      <g key={link.to} className={on ? 'damping-context-agents-on' : undefined}>
                        <path
                          className={`damping-context-agents-link stroke-[1.5px]${link.running ? ' damping-context-agents-link-live' : ''}`}
                          d={d}
                          stroke={color}
                          fill="none"
                        />
                        {link.running
                          ? <path className="damping-context-agents-flow animate-damping-context-agent-flow damping-context-u-motion-reduce-animate-none damping-context-u-fill-none damping-context-u-stroke-2" d={d} stroke={color} />
                          : null}
                        <circle className="damping-context-agents-joint" cx={link.x1} cy={link.y1} r={2} fill={color} />
                        <circle className="damping-context-agents-joint" cx={link.x2} cy={link.y2} r={3} fill={color} />
                      </g>
                    )
                  })}
                </svg>
                {graph.visible.map(({ node, hue }, index) => {
                  const point = graph.points.get(node.id)
                  /* v8 ignore next 2 */
                  if (point === undefined) return null
                  return (
                    <AgentCard
                      key={node.id}
                      node={node}
                      x={point.x}
                      y={point.y}
                      width={layout.cardW}
                      hue={hue}
                      index={index}
                      hovered={focusId === node.id}
                      on={lit !== null && lit.has(node.id)}
                      dimmed={runningOnly && !node.running && !node.isCurrent}
                      pinned={pinnedId === node.id}
                      onHover={onHover}
                      onOpen={open}
                      onSelect={select}
                      onKeyOpen={keyOpen(node.id)}
                      currency={currency}
                      memberName={teammateNameOf(team, node)}
                      avatar={{
                        id: node.id,
                        ...avatarIdentityOf(team, node, t),
                        self: node.isCurrent,
                        hue,
                        initials: avatarLabels?.get(node.id),
                      }}
                      t={t}
                      fmt={fmt}
                    />
                  )
                })}
              </div>
            </div>

            {forest.solo ? <div className="damping-context-empty damping-context-agents-solo">{t('agents.solo')}</div>
              : runningOnly && runningCount === 0 ? <div className="damping-context-empty damping-context-agents-solo">{t('agents.filterEmpty')}</div> : null}
          </div>

          {props.inspector === false ? null : inspector}
        </div>
      </div>
    )
  }

  return AgentGraph
}

const nullDetail: { detail: FleetDetail | null } = { detail: null }
/* v8 ignore next */
const noopPin = (): void => {}

/* v8 ignore next 2 */
function fallbackLabel(byId: ReadonlyMap<string, AgentNode>): (id: string) => string {
  return id => byId.get(id)?.label ?? id
}

interface CardProps {
  node: AgentNode
  x: number
  y: number
  width: number
  hue: string
  index: number
  hovered: boolean
  on: boolean
  dimmed: boolean
  pinned: boolean
  onHover: (id: string | null) => void
  onOpen: (id: string) => void
  onSelect?: (id: string) => void
  onKeyOpen: (ev: KeyboardEvent) => void
  currency: CostCurrency
  memberName?: string
  avatar: CommsAgent
  t: ViewKit['t']
  fmt: ViewKit['fmt']
}

function AgentCard(props: CardProps): ReactElement {
  const { node, x, y, width } = props
  const pct = node.head !== null ? node.head.pct : null
  const segs = node.head !== null ? barSegments(node.head.parts, pct, pressureColorOf(pct)) : []
  const consumed = node.billed !== null && node.billed > 0 ? node.billed
    : node.costUsage !== null ? billedTokensOf(node.costUsage) : null
  const costRead = node.costRead ?? null
  const usd = costRead !== null && costRead.ready && costRead.usd !== null ? costRead.usd : null
  const cost = usd === null ? null : formatCost(toCurrency(usd, props.currency), props.currency)
  const metricBits: string[] = []
  if (consumed !== null && consumed > 0) metricBits.push(props.fmt(consumed))
  if (cost !== null) metricBits.push(cost)
  const meta: string[] = []
  if (node.durationMs !== null) meta.push(fmtDurationCompact(node.durationMs))
  if (node.requests > 0) meta.push(props.t('agents.steps', { n: node.requests }))
  const selectable = props.onSelect !== undefined
  const cls = `damping-context-agent-card animate-damping-context-agent-in damping-context-u-motion-reduce-animate-none${
    node.isCurrent ? ' damping-context-agent-self' : ''
  }${props.hovered ? ' damping-context-agent-hover' : ''
  }${props.on ? ' damping-context-agent-on' : ''
  }${props.dimmed ? ' damping-context-agent-dimmed' : ''
  }${props.pinned ? ' damping-context-agent-pinned' : ''
  }${selectable || !node.isCurrent ? ' damping-context-agent-clickable' : ''}`
  return (
    <div
      className={cls}
      style={{ left: x - width / 2, top: y, width, ...memberStyle(props.hue), '--damping-context-i': Math.min(props.index, STAGGER_CAP) } as CSSProperties}
      data-agent={node.id}
      role={selectable || !node.isCurrent ? 'button' : undefined}
      tabIndex={selectable || !node.isCurrent ? 0 : undefined}
      aria-pressed={selectable ? props.pinned : undefined}
      onClick={() => {
        if (props.onSelect !== undefined) props.onSelect(node.id)
        else props.onOpen(node.id)
      }}
      onKeyDown={props.onKeyOpen}
      onMouseEnter={() => { props.onHover(node.id) }}
      onMouseLeave={() => { props.onHover(null) }}
      onFocus={() => { props.onHover(node.id) }}
      onBlur={() => { props.onHover(null) }}
    >
      <div className="damping-context-agent-card-head">
        <AgentAvatar agent={props.avatar} size="sm" t={props.t} />
        {node.running || node.completed
          ? <StateDot state={node.running ? 'ongoing' : 'done'} size={11} className="damping-context-agent-state" />
          : null}
        <div className="damping-context-agent-label" title={props.memberName ?? node.label}>{props.memberName ?? node.label}</div>
        {node.isCurrent ? <span className="damping-context-agents-badge damping-context-agent-self-badge">{props.t('agents.self')}</span> : null}
      </div>
      {props.memberName !== undefined ? <div className="damping-context-agent-duty" title={node.label}>{node.label}</div> : null}
      <div className="damping-context-agent-metric">
        <span className="damping-context-agent-tokens">{metricBits.length > 0 ? metricBits.join(' · ') : '—'}</span>
      </div>
      <div className="damping-context-agent-bar">
        {segs.filter(seg => !seg.free).map((seg, i) => (
          <i
            key={seg.key}
            className="damping-context-agent-bar-seg animate-damping-context-stacked-in damping-context-u-motion-reduce-animate-none"
            style={{ width: `${seg.share * 100}%`, background: seg.color, '--damping-context-i': Math.min(i, STAGGER_CAP) } as CSSProperties}
          />
        ))}
      </div>
      {meta.length > 0 || pct !== null ? (
        <div className="damping-context-agent-meta">
          <span className="damping-context-agent-meta-text">{meta.join(' · ')}</span>
          {pct !== null ? <span className="damping-context-agent-pct" style={{ color: pressureColorOf(pct) }}>{pct}%</span> : null}
        </div>
      ) : null}
    </div>
  )
}
