import { useMemo, useState, type ReactElement } from 'react'
import type { ViewKit } from '../client/context-viewkit'
import type { ContextSettings } from '../client/context-settings'
import { openSessionVia, type ClientCtx } from '../client/context-services'
import type { OverviewScope } from '../core/context-types'
import {
  UNGROUPED_KEY, type DayTotals, type OverviewCoverage, type OverviewRange, type OverviewSort,
  type TallyStat,
} from '../client/context-overview'
import {
  useOverviewDays, useOverviewPage, useOverviewSummary, useOverviewTally,
} from '../client/context-overview-source'
import { formatCost, toCurrency, type CostCurrency } from '../client/context-cost'
import { makeHeatmap, todayKey, type HeatMetric } from './heatmap'
import { makeOverviewSkills } from './overview-skills'
import { makeOverviewTally } from './overview-tally'
import { makeOverviewCard, type OverviewCardRow } from './overview-card'
import { Donut } from './donut'
import { SliceList } from './slice-list'
import { tokenRowsOf } from './token-rows'
import { contextTone, TOKEN_PART_WEIGHT } from './context-tones'
import { useHoverTip } from './hover-tip'

const SORTS: readonly OverviewSort[] = ['recent', 'tokens', 'context']

const COVERAGES: readonly OverviewCoverage[] = ['all', 'active', 'archived']

const METRICS: readonly HeatMetric[] = ['sessions', 'tokens']

const SESSION_SKELETON = Array.from({ length: 6 }, (_, index) => index)

const ALL_SESSIONS_RANGE = { start: 1, end: Date.now() + 86_400_000 } as const

export interface InsightsDeps {
  ctx: ClientCtx
  kit: ViewKit
  settings: ContextSettings
}

function activeLocaleOf(ctx: ClientCtx): string {
  const locale = ctx.locale
  return typeof locale.getLocale === 'function' ? locale.getLocale().active : 'en'
}

function currencyOf(ctx: ClientCtx): CostCurrency {
  return activeLocaleOf(ctx) === 'zh' ? 'cny' : 'usd'
}

function awaitingValueOf<T>(state: { data: T | null; error: unknown }): boolean {
  return state.data === null && !state.error
}

function tokenPartsOf(summary: { tokenParts: { key: string; value: number }[] | null } | null): { parts: { key: string; color: string; value: number }[]; total: number } | null {
  const parts = summary?.tokenParts ?? null
  if (parts === null) return null
  let total = 0
  const shown: { key: string; color: string; value: number }[] = []
  for (const part of parts) {
    if (!(part.value > 0)) continue
    total += part.value
    shown.push({ key: part.key, color: contextTone(TOKEN_PART_WEIGHT[part.key] ?? 24), value: part.value })
  }
  return { parts: shown, total }
}

function daysOf(days: readonly { key: string; tokens: number; sessions: number; costUsd: number | null }[], currency: CostCurrency): Record<string, DayTotals> {
  const out: Record<string, DayTotals> = {}
  for (const entry of days) {
    out[entry.key] = {
      tokens: entry.tokens,
      sessions: entry.sessions,
      cost: entry.costUsd === null ? null : toCurrency(entry.costUsd, currency),
    }
  }
  return out
}

export function makeInsightsOverview({ ctx, kit }: InsightsDeps): (props: { busy?: boolean }) => ReactElement | null {
  const { t } = kit
  const Heatmap = makeHeatmap(kit)
  const currency = currencyOf(ctx)

  function InsightsOverview({ busy }: { busy?: boolean }): ReactElement | null {
    const [metric, setMetric] = useState<HeatMetric>('tokens')
    const [day, setDay] = useState<string | null>(null)
    const { zoneProps, bubble } = useHoverTip()
    const daysState = useOverviewDays({}, true)
    const hostToday = daysState.data?.today ?? todayKey()
    const days = useMemo(() => daysOf(daysState.data?.days ?? [], currency), [daysState.data])
    const daysLoading = awaitingValueOf(daysState)
    const refreshing = busy === true || daysState.pending
    return (
      <section
        className="damping-overview-card damping-overview-activity-card"
        aria-label={t('ov.heat.title')}
        aria-busy={refreshing || undefined}
        {...zoneProps}
      >
        {bubble}
        <div className="damping-overview-card-head">
          <h3 className="damping-overview-card-title">{t('ov.heat.title')}</h3>
          <div className="damping-insight-card-aside">
            {refreshing && (
              <span className="damping-insight-busy" role="status">
                <span className="damping-spinner" aria-hidden="true" />
                {t('overview.refreshing')}
              </span>
            )}
            <div className="damping-requests-chart-tabs" role="group" aria-label={t('ov.heat.metric')}>
              {METRICS.map(entry => (
                <button
                  key={entry}
                  type="button"
                  className="damping-requests-chart-tab"
                  aria-pressed={metric === entry}
                  onClick={() => { setMetric(entry) }}
                >{t(`ov.heat.metric.${entry}`)}</button>
              ))}
            </div>
          </div>
        </div>
        <Heatmap days={days} weeks={26} metric={metric} selected={day} onSelect={setDay} today={hostToday} pending={daysLoading || busy === true} />
      </section>
    )
  }
  return InsightsOverview
}

export function makeInsightsComposition({ kit }: InsightsDeps): (props: { sessionId?: string; busy?: boolean }) => ReactElement | null {
  const { t, fmt } = kit

  function InsightsComposition({ sessionId, busy }: { sessionId?: string; busy?: boolean }): ReactElement | null {
    const [hoverKey, setHoverKey] = useState<string | null>(null)
    const { zoneProps, bubble } = useHoverTip()
    const scope = useMemo<OverviewScope>(() => (sessionId === undefined ? {} : { sessionId }), [sessionId])
    const summaryState = useOverviewSummary(scope, true)
    const summary = summaryState.data?.summary ?? null
    const tokens = useMemo(() => tokenPartsOf(summary), [summary])
    const pending = awaitingValueOf(summaryState)
    const shown = tokens?.parts ?? []
    const total = tokens?.total ?? 0
    const rows = useMemo(() => tokenRowsOf(kit, shown, total), [kit, shown, total])
    const refreshing = busy === true || summaryState.pending
    return (
      <section
        className="damping-overview-card damping-context-composition-card"
        aria-label={t('tokens.title')}
        aria-busy={refreshing || undefined}
        {...zoneProps}
      >
        {bubble}
        <div className="damping-overview-card-head">
          <h3 className="damping-overview-card-title">{t('tokens.title')}</h3>
          {refreshing && (
            <span className="damping-insight-busy" role="status">
              <span className="damping-spinner" aria-hidden="true" />
              {t('overview.refreshing')}
            </span>
          )}
        </div>
        {shown.length === 0
          ? <p className="damping-overview-card-empty">{pending ? t('overview.loading') : t('ov.stats.empty')}</p>
          : (
            <div className="damping-context-donut-row damping-context-u-flex damping-context-u-items-center damping-context-u-justify-start damping-context-u-gap-3 damping-context-u-minw-0 damping-context-u-card320-gap-2 damping-context-u-card240-flex-wrap">
              <Donut
                segments={shown.map(part => ({ key: part.key, color: part.color, value: part.value }))}
                size={96}
                centerTop={fmt(total)}
                centerSub={t('tokens.total')}
                hoverKey={hoverKey}
                onHoverKey={setHoverKey}
              />
              <SliceList rows={rows} hoverKey={hoverKey} onHoverKey={setHoverKey} />
            </div>
          )}
      </section>
    )
  }
  return InsightsComposition
}

export function makeInsightsSessions({ ctx, kit }: InsightsDeps): (props: { busy?: boolean }) => ReactElement | null {
  const { t, fmt } = kit
  const OverviewCard = makeOverviewCard(kit)
  const OverviewSkills = makeOverviewSkills(kit)
  const OverviewTally = makeOverviewTally(kit)
  const currency = currencyOf(ctx)

  function InsightsSessions({ busy }: { busy?: boolean }): ReactElement | null {
    const [sort, setSort] = useState<OverviewSort>('recent')
    const [coverage, setCoverage] = useState<OverviewCoverage>('all')
    const [query, setQuery] = useState('')
    const [group, setGroup] = useState<string | null>(null)
    const [page, setPage] = useState(0)
    const [pick, setPick] = useState<{ field: 'skills' | 'cmds'; name: string } | null>(null)
    const { zoneProps, bubble } = useHoverTip()
    const listScope = useMemo<OverviewScope>(() => ({
      range: ALL_SESSIONS_RANGE,
      coverage,
      ...(group === null ? {} : { group: group === UNGROUPED_KEY ? '__ungrouped__' : group }),
      ...(query.trim() === '' ? {} : { query: query.trim() }),
    }), [coverage, group, query])
    const pageState = useOverviewPage({
      part: 'page',
      scope: listScope,
      sort,
      page,
      ...(pick === null ? {} : { pick }),
    }, true)
    const skillsState = useOverviewTally({ part: 'tally', tally: 'skills' }, true)
    const cmdsState = useOverviewTally({ part: 'tally', tally: 'cmds' }, true)
    const pageValue = pageState.data?.page ?? null
    const rows = useMemo<OverviewCardRow[]>(
      () => (pageValue?.items ?? []).map(row => ({ ...row, current: false })),
      [pageValue],
    )
    const chips = useMemo(() => {
      const base = pageValue?.groups ?? []
      return group !== null && !base.some(chip => chip.key === group) ? [...base, { key: group, count: 0 }] : base
    }, [pageValue, group])
    const skillStats = useMemo<TallyStat[]>(() => [...(skillsState.data?.tally.stats ?? [])], [skillsState.data])
    const commandStats = useMemo<TallyStat[]>(() => [...(cmdsState.data?.tally.stats ?? [])], [cmdsState.data])
    const pageLoading = awaitingValueOf(pageState)
    const pageIndex = pageValue?.index ?? 0
    const pageCount = pageValue?.count ?? 1
    const listTotal = pageValue?.total ?? 0
    const scopeTotal = pageValue?.scopeTotal ?? 0
    const now = Date.now()
    const refreshing = busy === true || pageState.pending || skillsState.pending || cmdsState.pending
    const openOne = (id: string): void => { openSessionVia(ctx, id) }
    const choose = (next: { field: 'skills' | 'cmds'; name: string } | null): void => {
      setPick(next)
      setPage(0)
    }
    return (
      <div className="damping-sessions-insights" {...zoneProps}>
        {bubble}
        <div className="damping-sessions-insight-tallies">
          <OverviewSkills
            stats={skillStats}
            scope={t('ov.scope.lifetime')}
            selected={pick !== null && pick.field === 'skills' ? pick.name : null}
            onSelect={(name) => { choose(name === null ? null : { field: 'skills', name }) }}
            pending={awaitingValueOf(skillsState)}
            limit={6}
          />
          <OverviewTally
            kind="command"
            stats={commandStats}
            scope={t('ov.scope.lifetime')}
            selected={pick !== null && pick.field === 'cmds' ? pick.name : null}
            onSelect={(name) => { choose(name === null ? null : { field: 'cmds', name }) }}
            pending={awaitingValueOf(cmdsState)}
            limit={6}
          />
        </div>
        <section className="damping-overview-card damping-sessions-insight-list" aria-label={t('sessions.insight.listTitle')}>
          <div className="damping-overview-card-head">
            <h3 className="damping-overview-card-title">{t('sessions.insight.listTitle')}</h3>
            <div className="damping-insight-card-aside">
              {refreshing && (
                <span className="damping-insight-busy" role="status">
                  <span className="damping-spinner" aria-hidden="true" />
                  {t('overview.refreshing')}
                </span>
              )}
              <span className="damping-overview-card-aside">{t('requests.list.count', { shown: fmt(listTotal), total: fmt(scopeTotal) })}</span>
            </div>
          </div>
          <div className="damping-sessions-insight-toolbar">
            <input
              type="search"
              className="damping-requests-search-input damping-sessions-insight-search"
              value={query}
              placeholder={t('ov.list.search')}
              aria-label={t('ov.list.search')}
              onChange={(event) => { setQuery(event.currentTarget.value); setPage(0) }}
            />
            <select
              className="damping-requests-select"
              value={coverage}
              aria-label={t('ov.cover.label')}
              onChange={(event) => { setCoverage(event.currentTarget.value as OverviewCoverage); setPage(0) }}
            >
              {COVERAGES.map(entry => <option key={entry} value={entry}>{t(`ov.cover.${entry}`)}</option>)}
            </select>
            <div className="damping-requests-chart-tabs" role="group" aria-label={t('ov.list.sortLabel')}>
              {SORTS.map(entry => (
                <button
                  key={entry}
                  type="button"
                  className="damping-requests-chart-tab"
                  aria-pressed={sort === entry}
                  onClick={() => { setSort(entry); setPage(0) }}
                >{t(`ov.list.sort.${entry}`)}</button>
              ))}
            </div>
            {pick !== null && (
              <button type="button" className="damping-context-ov-day-chip" onClick={() => { choose(null) }}>
                {t(pick.field === 'skills' ? 'ov.list.skillClear' : 'ov.list.commandClear')} · {pick.name} ×
              </button>
            )}
          </div>
          {pageValue !== null && (
            <div className="damping-context-ov-groups" role="group" aria-label={t('ov.group.label')}>
              <button
                type="button"
                className={`damping-context-ov-chip${group === null ? ' damping-context-ov-chip-on' : ''}`}
                onClick={() => { setGroup(null); setPage(0) }}
              >{t('ov.group.all')}<span className="damping-context-ov-chip-n">{scopeTotal}</span></button>
              {chips.map(chip => (
                <button
                  key={chip.key}
                  type="button"
                  className={`damping-context-ov-chip${group === chip.key ? ' damping-context-ov-chip-on' : ''}`}
                  onClick={() => { setGroup(group === chip.key ? null : chip.key); setPage(0) }}
                >{chip.key === UNGROUPED_KEY ? t('ov.group.ungrouped') : chip.key}<span className="damping-context-ov-chip-n">{chip.count}</span></button>
              ))}
            </div>
          )}
          {pageLoading ? (
            <div className="damping-context-ov-grid" aria-hidden="true">
              {SESSION_SKELETON.map(index => <div key={index} className="damping-context-card damping-context-ov-skel-card" />)}
            </div>
          ) : rows.length === 0 ? (
            <p className="damping-overview-card-empty">{t('ov.list.noMatch')}</p>
          ) : (
            <>
              <div className="damping-context-ov-grid">
                {rows.map(row => (
                  <OverviewCard
                    key={row.id}
                    row={row}
                    {...(row.group === undefined ? {} : { group: row.group })}
                    costLabel={row.costUsd === null ? '—' : formatCost(toCurrency(row.costUsd, currency), currency)}
                    now={now}
                    onOpen={openOne}
                  />
                ))}
              </div>
              {pageCount > 1 && (
                <div className="damping-sessions-insight-pager" role="navigation" aria-label={t('ov.list.pager')}>
                  <button
                    type="button"
                    className="damping-requests-more"
                    disabled={pageIndex === 0}
                    aria-label={t('ov.list.prev')}
                    onClick={() => { setPage(pageIndex - 1) }}
                  >‹</button>
                  <span className="damping-overview-card-aside">{t('ov.list.page', { n: pageIndex + 1, total: pageCount })}</span>
                  <button
                    type="button"
                    className="damping-requests-more"
                    disabled={pageIndex === pageCount - 1}
                    aria-label={t('ov.list.next')}
                    onClick={() => { setPage(pageIndex + 1) }}
                  >›</button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    )
  }
  return InsightsSessions
}
