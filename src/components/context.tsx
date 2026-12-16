import { useEffect, useState, type ReactNode } from 'react'
import { invalidate } from '../client/context-invalidation'
import {
  type ContextCategoryId,
  type ContextItem,
  type ContextItemKind,
  type ContextSnapshot,
  type ContextWindowSummary,
} from '../core/context'
import {
  formatClock,
  formatCount,
  formatCny,
  formatDateTime,
  formatPercentage,
  formatShare,
  formatTokenCount,
} from '../core/overview-control'
import { CONTEXT_AUTO_REFRESH_MS, requestContextSnapshot } from '../core/context-control'
import type { Translate } from '../core/types'
import type { ContextRuntime } from '../client/context-register'
import { useSnapshotView, type SnapshotDisplayError } from '../hook/use-snapshot-view'
import { ContextCompositionChart, ContextTimelineChart, type ContextTimelineMetric } from './context-charts'
import { DataDialog } from './data-dialog'
import { UsagePageHeader } from './usage-header'

type ItemFilter = 'all' | ContextItemKind

const ERROR_KEYS: Record<SnapshotDisplayError, string> = {
  network: 'overview.error.network',
  timeout: 'overview.error.timeout',
  unavailable: 'context.error.unavailable',
  invalid: 'context.error.invalid',
}

const CATEGORY_KEYS: Record<ContextCategoryId, string> = {
  system: 'context.category.system',
  tools: 'context.category.tools',
  toolResults: 'context.category.toolResults',
  conversation: 'context.category.conversation',
  remaining: 'context.category.remaining',
}

const ITEM_FILTERS: readonly ItemFilter[] = ['all', 'system', 'tools', 'toolResult', 'conversation']

const FILTER_KEYS: Record<ItemFilter, string> = {
  all: 'context.items.all',
  system: 'context.category.system',
  tools: 'context.category.tools',
  toolResult: 'context.category.toolResults',
  conversation: 'context.category.conversation',
}

interface RequestState {
  readonly session: string | null
  readonly refresh: boolean
  readonly sequence: number
}

function modelLabel(model: string, name: string | null, t: Translate): string {
  return name ?? (model === 'unknown' ? t('overview.models.unknown') : model)
}

function kindCategory(kind: ContextItemKind): ContextCategoryId {
  return kind === 'toolResult' ? 'toolResults' : kind
}

function itemLabel(item: ContextItem, t: Translate): string {
  if (item.kind === 'system') return t('context.category.system')
  if (item.kind === 'tools') return t('context.items.tools')
  if (item.kind === 'conversation') return t('context.items.turn', { turn: String(item.turn ?? 0) })
  if (item.name === null || item.name === 'unknown') return t('context.items.unknownTool')
  return item.name
}

function ContextWindow({
  current,
  t,
}: {
  readonly current: ContextWindowSummary
  readonly t: Translate
}): ReactNode {
  const [tableOpen, setTableOpen] = useState(false)
  const usedPercent = formatShare(current.usedTokens, current.contextWindow)
  const categories = current.categories
  return (
    <section className="damping-overview-card damping-context-window" aria-label={t('context.window.title')}>
      <div className="damping-context-window-head">
        <div className="damping-context-heading">
          <h3 className="damping-overview-card-title">{t('context.window.title')}</h3>
          <span
            className="damping-context-session-title"
            title={current.title ?? t('overview.sessions.untitled')}
          >
            {current.title ?? t('overview.sessions.untitled')}
          </span>
          <span className="damping-context-session-sub">
            {current.workspace ?? t('overview.sessions.workspaceFallback')}
            {' · '}
            {modelLabel(current.model, current.modelName, t)}
          </span>
        </div>
        <div className="damping-context-window-meta">
          <span className="damping-context-live-dot" aria-hidden="true" />
          {t('context.window.latest')}
          {' · '}
          {formatDateTime(current.latestRequestAt)}
        </div>
      </div>

      <div className="damping-context-metrics">
        <div className="damping-context-metric">
          <span className="damping-context-metric-label">{t('context.window.used')}</span>
          <div className="damping-context-used">
            <strong>{formatTokenCount(current.usedTokens)}</strong>
            <span>{t('context.window.limit', { total: formatTokenCount(current.contextWindow) })}</span>
          </div>
          <div className="damping-context-usage-track" aria-hidden="true">
            <span style={{ width: `${Math.max(0, Math.min(1, current.usedShare)) * 100}%` }} />
          </div>
          <span className="damping-context-metric-detail">
            {t('context.window.usedDetail', {
              percent: usedPercent,
              remaining: formatTokenCount(current.remainingTokens),
            })}
          </span>
        </div>
        <div className="damping-context-metric">
          <span className="damping-context-metric-label">{t('context.window.cache')}</span>
          <div className="damping-context-cache-value">{formatPercentage(current.cacheHitRate)}</div>
          <div className="damping-context-usage-track damping-context-cache-track" aria-hidden="true">
            <span style={{ width: `${Math.max(0, Math.min(1, current.cacheHitRate ?? 0)) * 100}%` }} />
          </div>
          <span className="damping-context-metric-detail">{t('context.window.cacheHint')}</span>
          <span className="damping-context-metric-detail">
            {t('context.window.cacheDetail', {
              read: formatTokenCount(Math.round(current.usedTokens * (current.cacheHitRate ?? 0))),
              miss: formatTokenCount(Math.max(0, current.usedTokens - Math.round(current.usedTokens * (current.cacheHitRate ?? 0)))),
            })}
          </span>
        </div>
        {typeof current.estimatedCost === 'number' && (
          <div className="damping-context-metric">
            <span className="damping-context-metric-label">{t('context.window.estimatedCost')}</span>
            <div className="damping-context-cache-value">{formatCny(current.estimatedCost)}</div>
            <span className="damping-context-metric-detail">{t('context.window.costDetail')}</span>
          </div>
        )}
      </div>

      <div className="damping-context-section-head">
        <h4 className="damping-context-section-title">{t('context.composition.title')}</h4>
        <span className="damping-context-estimate-badge">{t('context.estimated')}</span>
        <span className="damping-context-composition-scope">
          {t('context.composition.scope', { remaining: formatTokenCount(current.remainingTokens) })}
        </span>
      </div>
      <ContextCompositionChart current={current} t={t} />
      <div className="damping-context-category-legend">
        {categories.filter(category => category.id !== 'remaining').map(category => (
          <span key={category.id} className="damping-context-category-item">
            <span
              className={`damping-context-category-dot damping-context-category-dot--${category.id}`}
              aria-hidden="true"
            />
            {t(CATEGORY_KEYS[category.id])}
            {' '}
            <strong>{formatTokenCount(category.tokens)}</strong>
          </span>
        ))}
      </div>
      <p className="damping-context-estimate-note">{t('context.window.estimateNote')}</p>
      <div className="damping-overview-data">
        <button
          type="button"
          className="damping-overview-data-trigger"
          aria-haspopup="dialog"
          onClick={() => { setTableOpen(true) }}
        >
          {t('context.tableToggle')}
        </button>
      </div>
      <DataDialog
        open={tableOpen}
        onClose={() => { setTableOpen(false) }}
        title={t('context.tableToggle')}
        subtitle={t('context.composition.title')}
        t={t}
      >
        {tableOpen && (
          <div className="damping-overview-table-wrap">
            <table className="damping-overview-table">
              <thead>
                <tr>
                  <th scope="col">{t('context.column.category')}</th>
                  <th scope="col">{t('requests.kpi.tokens')}</th>
                  <th scope="col">{t('context.column.share')}</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(category => (
                  <tr key={category.id}>
                    <th scope="row">{t(CATEGORY_KEYS[category.id])}</th>
                    <td>{formatCount(category.tokens)}</td>
                    <td>{formatShare(category.tokens, current.contextWindow)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataDialog>
    </section>
  )
}

function ContextItems({
  current,
  t,
}: {
  readonly current: ContextWindowSummary
  readonly t: Translate
}): ReactNode {
  const [filter, setFilter] = useState<ItemFilter>('all')
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    setFilter('all')
    setExpanded(false)
  }, [current.sessionId])
  useEffect(() => {
    setExpanded(false)
  }, [filter])
  const filtered = filter === 'all'
    ? current.items
    : current.items.filter(item => item.kind === filter)
  const visible = expanded ? filtered : filtered.slice(0, 8)
  const maxTokens = Math.max(1, ...filtered.map(item => item.tokens))
  return (
    <section className="damping-overview-card damping-context-items" aria-label={t('context.items.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('context.items.title')}</h3>
        <span className="damping-overview-card-aside">
          {t('context.items.count', { count: formatCount(filtered.length) })}
        </span>
      </div>
      <div
        className="damping-requests-chart-tabs damping-context-filter-tabs"
        role="group"
        aria-label={t('context.items.filterAria')}
      >
        {ITEM_FILTERS.map(option => (
          <button
            key={option}
            type="button"
            className="damping-requests-chart-tab"
            aria-pressed={filter === option}
            onClick={() => { setFilter(option) }}
          >
            {t(FILTER_KEYS[option])}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="damping-overview-card-empty">{t('context.items.empty')}</p>
      ) : (
        <>
          <ul className="damping-context-item-list">
            {visible.map(item => {
              const name = itemLabel(item, t)
              const category = kindCategory(item.kind)
              const width = item.tokens > 0 ? Math.max(2, (item.tokens / maxTokens) * 100) : 0
              return (
                <li key={item.id} className="damping-context-item-row">
                  <span
                    className={`damping-context-category-dot damping-context-category-dot--${category}`}
                    aria-hidden="true"
                  />
                  <span className="damping-context-item-name" title={name}>{name}</span>
                  <span className="damping-context-item-badge">
                    {item.kind === 'toolResult' && item.calls !== null && (
                      <>
                        ×{formatCount(item.calls)}
                        <span className="damping-context-item-badge-sub">{t('context.items.result')}</span>
                      </>
                    )}
                  </span>
                  <span className="damping-context-item-meter" aria-hidden="true">
                    <span
                      className={`damping-context-item-fill damping-context-item-fill--${category}`}
                      style={{ width: `${Math.min(100, width)}%` }}
                    />
                  </span>
                  <span className="damping-context-item-tokens">{formatTokenCount(item.tokens)}</span>
                </li>
              )
            })}
          </ul>
          {!expanded && filtered.length > 8 && (
            <div className="damping-requests-load-more">
              <button
                type="button"
                className="damping-requests-more"
                onClick={() => { setExpanded(true) }}
              >
                {t('context.items.showAll', { count: formatCount(filtered.length) })}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function ContextTimeline({
  current,
  t,
}: {
  readonly current: ContextWindowSummary
  readonly t: Translate
}): ReactNode {
  const requests = current.requests
  const latest = requests[requests.length - 1]
  const [metric, setMetric] = useState<ContextTimelineMetric>('prompt')
  const [tableOpen, setTableOpen] = useState(false)
  return (
    <section className="damping-overview-card damping-context-timeline-card" aria-label={t('context.timeline.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('context.timeline.title')}</h3>
        <div className="damping-overview-chart-tools">
          <div className="damping-requests-chart-tabs" role="group" aria-label={t('context.timeline.metricAria')}>
            {(['prompt', 'output', 'cache'] as const).map(option => (
              <button
                key={option}
                type="button"
                className="damping-requests-chart-tab"
                aria-pressed={metric === option}
                onClick={() => { setMetric(option) }}
              >
                {t(option === 'prompt'
                  ? 'context.timeline.metric.prompt'
                  : option === 'output'
                    ? 'context.timeline.metric.output'
                    : 'context.timeline.metric.cache')}
              </button>
            ))}
          </div>
          <span className="damping-overview-card-aside">
            {t('context.timeline.count', { count: formatCount(current.requestCount) })}
          </span>
        </div>
      </div>
      {requests.length < current.requestCount && (
        <p className="damping-context-timeline-note">
          {t('context.timeline.truncated', {
            shown: formatCount(requests.length),
            total: formatCount(current.requestCount),
          })}
        </p>
      )}
      {requests.length === 0 ? (
        <p className="damping-overview-card-empty">{t('context.items.empty')}</p>
      ) : (
        <>
          <ContextTimelineChart current={current} metric={metric} t={t} />
          {latest !== undefined && (
            <p className="damping-context-timeline-summary">
              {metric === 'prompt'
                ? t('context.timeline.summary', {
                    prompt: formatTokenCount(latest.promptTokens),
                    output: formatTokenCount(latest.outputTokens),
                  })
                : metric === 'output'
                  ? t('context.timeline.outputSummary', {
                      output: formatTokenCount(latest.outputTokens),
                    })
                  : t('context.timeline.cacheSummary', {
                      rate: formatPercentage(latest.cacheHitRate),
                    })}
            </p>
          )}
          <div className="damping-overview-data">
            <button
              type="button"
              className="damping-overview-data-trigger"
              aria-haspopup="dialog"
              onClick={() => { setTableOpen(true) }}
            >
              {t('context.timeline.tableToggle')}
            </button>
          </div>
          <DataDialog
            open={tableOpen}
            onClose={() => { setTableOpen(false) }}
            title={t('context.timeline.tableToggle')}
            subtitle={t('context.timeline.title')}
            t={t}
          >
            {tableOpen && (
              <div className="damping-overview-table-wrap">
                <table className="damping-overview-table damping-context-timeline-table">
                  <thead>
                    <tr>
                      <th scope="col">{t('overview.chart.columnTime')}</th>
                      <th scope="col">{t('requests.list.input')}</th>
                      <th scope="col">{t('requests.list.output')}</th>
                      <th scope="col">{t('requests.list.cacheHit')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map(request => (
                      <tr key={request.id}>
                        <th scope="row">{formatDateTime(request.time)}</th>
                        <td>{formatCount(request.promptTokens)}</td>
                        <td>{formatCount(request.outputTokens)}</td>
                        <td>{formatPercentage(request.cacheHitRate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DataDialog>
        </>
      )}
    </section>
  )
}

export function ContextView({
  t,
  active = true,
  insights,
}: {
  readonly t: Translate
  readonly active?: boolean
  readonly insights?: ContextRuntime
}): ReactNode {
  const [request, setRequest] = useState<RequestState>({ session: null, refresh: false, sequence: 0 })
  const { snapshot, loading, error, held, contentProps } = useSnapshotView<ContextSnapshot>({
    sequence: request.sequence,
    refresh: request.refresh,
    active,
    autoRefreshMs: CONTEXT_AUTO_REFRESH_MS,
    backgroundRefresh: true,
    load: (signal, refresh) => requestContextSnapshot(request.session, { refresh, signal }),
  })
  const snapshotSessionId = snapshot?.current?.sessionId ?? null

  useEffect(() => {
    if (snapshot !== null) invalidate('overview')
  }, [snapshot])

  useEffect(() => {
    if (snapshotSessionId === null || request.session !== null) return
    setRequest(previous => previous.session === null ? { ...previous, session: snapshotSessionId } : previous)
  }, [snapshotSessionId, request.session])

  const refresh = (): void => {
    setRequest(previous => ({
      session: previous.session,
      refresh: true,
      sequence: previous.sequence + 1,
    }))
  }

  const current = snapshot?.current ?? null
  const chooseSession = (sessionId: string): void => {
    setRequest(previous => {
      if (previous.session === sessionId && snapshot?.current?.sessionId === sessionId) return previous
      const active = previous.session ?? snapshot?.current?.sessionId ?? null
      if (previous.session === null && active === sessionId) {
        return { ...previous, session: sessionId, refresh: false }
      }
      return { session: sessionId, refresh: false, sequence: previous.sequence + 1 }
    })
  }
  const selector = snapshot !== null && snapshot.sessions.length > 0 ? (
    <select
      className="damping-requests-select damping-context-session-select"
      value={request.session ?? current?.sessionId ?? ''}
      onChange={(event) => { chooseSession(event.currentTarget.value) }}
      aria-label={t('context.session.aria')}
    >
      {snapshot.sessions.map(option => (
        <option key={option.id} value={option.id}>
          {[option.title ?? t('overview.sessions.untitled'), option.workspace ?? t('overview.sessions.workspaceFallback')].join(' · ')}
        </option>
      ))}
    </select>
  ) : undefined
  return (
    <>
      <UsagePageHeader
        title={t('panel.section.context')}
        subtitle={t('context.subtitle')}
        selector={selector}
        loading={loading}
        onRefresh={refresh}
        t={t}
      />
      <section
        className="damping-panel-content"
        aria-label={t('panel.section.context')}
        aria-busy={loading || undefined}
        {...contentProps}
      >
        <div className="damping-overview damping-context">
          {error !== null && (
            <div className="damping-overview-state damping-overview-error" role="alert">
              <span>{t(ERROR_KEYS[error])}</span>
              {snapshot?.current != null && request.session !== null
                && snapshot.current.sessionId !== request.session && (
                  <span className="damping-overview-stale-note">
                    {t('context.staleSession', {
                      title: snapshot.current.title ?? t('overview.sessions.untitled'),
                    })}
                  </span>
                )}
              <button type="button" className="damping-overview-retry" onClick={refresh}>
                {t('overview.retry')}
              </button>
            </div>
          )}
          {loading && snapshot === null && (
            <div className="damping-overview-state" role="status">
              <span className="damping-spinner" aria-hidden="true" />
              <span>{t('overview.loading')}</span>
            </div>
          )}
          {snapshot !== null && (
            <>
              <div className="damping-overview-meta">
                <span
                  className="damping-context-live"
                  title={t('context.liveHint', { seconds: String(CONTEXT_AUTO_REFRESH_MS / 1000) })}
                >
                  <span className="damping-context-live-dot" aria-hidden="true" />
                  {t('context.live')}
                </span>
                {loading
                  ? <span role="status">{t('overview.refreshing')}</span>
                  : held
                    ? <span>{t('overview.refreshPaused')}</span>
                    : <span>{t('overview.updated', { time: formatClock(snapshot.generatedAt) })}</span>}
                {snapshot.skippedSessions > 0 && (
                  <span className="damping-overview-note">
                    {t('overview.skipped', { count: formatCount(snapshot.skippedSessions) })}
                  </span>
                )}
              </div>
              {current === null ? (
                <div className="damping-overview-empty" role="status">
                  <strong>{t('context.empty.title')}</strong>
                  <p>{t('context.empty.hint')}</p>
                </div>
              ) : (
                <>
                  <ContextWindow current={current} t={t} />
                  <ContextItems current={current} t={t} />
                  <ContextTimeline current={current} t={t} />
                </>
              )}
            </>
          )}
          {insights !== undefined && snapshot !== null && <insights.InsightsComposition sessionId={request.session ?? snapshot.current?.sessionId ?? undefined} busy={loading} />}
        </div>
      </section>
    </>
  )
}
