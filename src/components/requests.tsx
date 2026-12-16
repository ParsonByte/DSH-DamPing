import { useEffect, useState, type ReactNode } from 'react'
import {
  OVERVIEW_DEFAULT_RANGE,
  type OverviewRangeId,
  type OverviewUsageTotals,
} from '../core/overview'
import {
  REQUESTS_INITIAL_ROWS,
  type RequestsSnapshot,
  type RequestLogEntry,
  type RequestModelSummary,
} from '../core/requests'
import {
  OVERVIEW_AUTO_REFRESH_MS,
  formatClock,
  formatCount,
  formatCny,
  formatPercentage,
  formatTokenCount,
} from '../core/overview-control'
import {
  formatDurationMs,
  formatRequestTime,
  formatSpeed,
  requestRequestsSnapshot,
} from '../core/requests-control'
import type { OverviewErrorCode } from '../core/overview-control'
import type { Translate } from '../core/types'
import { UsageBucketChart, type UsageBucketMetric } from './usage-bucket-chart'
import { UsagePageHeader } from './usage-header'
import { RequestsHeatmap } from './requests-heatmap'

type DisplayError = Exclude<OverviewErrorCode, 'cancelled'>
type HeatmapMetric = 'tokens' | 'calls'

const ERROR_KEYS: Record<DisplayError, string> = {
  network: 'overview.error.network',
  timeout: 'overview.error.timeout',
  unavailable: 'requests.error.unavailable',
  invalid: 'requests.error.invalid',
}

interface RequestState {
  readonly range: OverviewRangeId
  readonly refresh: boolean
  readonly sequence: number
}

interface ViewState {
  readonly status: 'loading' | 'ready' | 'error'
  readonly snapshot: RequestsSnapshot | null
  readonly error: DisplayError | null
}

function modelKey(provider: string, model: string): string {
  return `${provider}\0${model}`
}

function modelFilterKey(provider: string, model: string): string {
  return `${provider}\u001f${model}`
}

function modelLabel(model: string, name: string | null, t: Translate): string {
  return name ?? (model === 'unknown' ? t('overview.models.unknown') : model)
}

function providerLabel(provider: string, name: string | null): string | null {
  if (provider === 'unknown') return null
  return name ?? provider
}

function RequestsKpis({
  totals,
  snapshot,
  t,
}: {
  readonly totals: OverviewUsageTotals
  readonly snapshot: RequestsSnapshot
  readonly t: Translate
}): ReactNode {
  const performance = snapshot.performance
  const timed = performance.measuredCalls > 0
  const rate = totals.cacheHitRate === null ? 0 : Math.max(0, Math.min(1, totals.cacheHitRate))
  return (
    <div className="damping-requests-kpis">
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('requests.kpi.requests')}</span>
        <strong className="damping-requests-kpi-value">{formatCount(totals.calls)}</strong>
        <span className="damping-requests-kpi-detail">
          {t('requests.kpi.coverage', { sessions: formatCount(totals.sessions), models: formatCount(totals.models) })}
        </span>
      </div>
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('requests.kpi.tokens')}</span>
        <strong className="damping-requests-kpi-value">{formatTokenCount(totals.tokens)}</strong>
        <span className="damping-requests-kpi-detail">
          {t('overview.kpi.inputOutput', { input: formatTokenCount(totals.inputTokens), output: formatTokenCount(totals.outputTokens) })}
        </span>
      </div>
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('requests.kpi.cacheHit')}</span>
        <strong className="damping-requests-kpi-value">{formatPercentage(totals.cacheHitRate)}</strong>
        <span className="damping-requests-kpi-detail">
          {t('requests.kpi.cacheDetail', {
            read: formatTokenCount(totals.cacheReadTokens),
            write: formatTokenCount(totals.cacheWriteTokens),
          })}
        </span>
        <div className="damping-requests-kpi-meter" aria-hidden="true">
          <span style={{ width: `${rate * 100}%` }} />
        </div>
      </div>
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('requests.kpi.speed')}</span>
        <strong className="damping-requests-kpi-value damping-requests-kpi-value--speed">
          {formatSpeed(performance.averageSpeed)}
        </strong>
        <span className="damping-requests-kpi-detail">
          {timed
            ? t('requests.kpi.speedDetail', { count: formatCount(performance.measuredCalls) })
            : t('requests.kpi.noTiming')}
        </span>
      </div>
      <div className="damping-requests-kpi">
        <span className="damping-requests-kpi-label">{t('requests.kpi.duration')}</span>
        <strong className="damping-requests-kpi-value">{formatDurationMs(performance.averageDurationMs)}</strong>
        <span className="damping-requests-kpi-detail">
          {timed
            ? t('requests.kpi.durationDetail', {
                first: formatDurationMs(performance.averageFirstTokenMs),
                count: formatCount(performance.measuredCalls),
              })
            : t('requests.kpi.noTiming')}
        </span>
      </div>
      {typeof totals.estimatedCost === 'number' && (
        <div className="damping-requests-kpi">
          <span className="damping-requests-kpi-label">{t('requests.kpi.estimatedCost')}</span>
          <strong className="damping-requests-kpi-value">{formatCny(totals.estimatedCost)}</strong>
          <span className="damping-requests-kpi-detail">
            {t('requests.kpi.costDetail', { calls: formatCount(totals.calls) })}
          </span>
        </div>
      )}
    </div>
  )
}

function RequestsModelTable({
  models,
  t,
}: {
  readonly models: readonly RequestModelSummary[]
  readonly t: Translate
}): ReactNode {
  const sorted = [...models].sort((left, right) => (right.speed ?? -1) - (left.speed ?? -1)
    || right.calls - left.calls
    || modelLabel(left.model, left.modelName, t).localeCompare(modelLabel(right.model, right.modelName, t)))
  return (
    <section className="damping-overview-card damping-requests-model-card" aria-label={t('requests.models.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('requests.models.title')}</h3>
        <span className="damping-overview-card-aside">
          {t('overview.models.count', { count: formatCount(models.length) })}
        </span>
      </div>
      {models.length === 0 ? (
        <p className="damping-overview-card-empty">{t('requests.models.empty')}</p>
      ) : (
        <div className="damping-requests-table-wrap">
          <table className="damping-requests-table damping-requests-models-table">
            <thead>
              <tr>
                <th scope="col">{t('requests.models.model')}</th>
                <th scope="col">{t('requests.models.speed')}</th>
                <th scope="col">{t('requests.models.firstToken')}</th>
                <th scope="col">{t('requests.models.duration')}</th>
                <th scope="col">{t('requests.models.calls')}</th>
                <th scope="col">{t('requests.kpi.estimatedCost')}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((model) => {
                const provider = providerLabel(model.provider, model.providerName)
                return (
                  <tr key={modelKey(model.provider, model.model)}>
                    <th scope="row">
                      <span className="damping-requests-model-name">
                        {modelLabel(model.model, model.modelName, t)}
                      </span>
                      <span className="damping-requests-cell-sub">
                        {[provider, model.model].filter((part): part is string => part !== null && part !== '').join(' · ')}
                      </span>
                    </th>
                    <td className="damping-requests-emphasis">{formatSpeed(model.speed)}</td>
                    <td>{formatDurationMs(model.averageFirstTokenMs)}</td>
                    <td>{formatDurationMs(model.averageDurationMs)}</td>
                    <td>{formatCount(model.calls)}</td>
                    <td>{formatCny(model.estimatedCost)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function RequestsDetailTable({
  snapshot,
  t,
}: {
  readonly snapshot: RequestsSnapshot
  readonly t: Translate
}): ReactNode {
  const [query, setQuery] = useState('')
  const [modelFilter, setModelFilter] = useState('')
  const [visibleRows, setVisibleRows] = useState(REQUESTS_INITIAL_ROWS)
  useEffect(() => {
    setQuery('')
    setModelFilter('')
  }, [snapshot.range.id])
  useEffect(() => {
    setVisibleRows(REQUESTS_INITIAL_ROWS)
  }, [query, modelFilter, snapshot.range.id])
  const normalizedQuery = query.trim().toLowerCase()
  const filtered = snapshot.requests.filter((entry) => {
    if (modelFilter !== '' && modelFilterKey(entry.provider, entry.model) !== modelFilter) return false
    if (normalizedQuery === '') return true
    return [
      entry.sessionTitle ?? '',
      entry.workspace ?? '',
      entry.provider,
      entry.providerName ?? '',
      entry.model,
      entry.modelName ?? '',
    ].join(' ').toLowerCase().includes(normalizedQuery)
  })
  const visible = filtered.slice(0, visibleRows)
  const includeDate = snapshot.range.id !== 'today'
  return (
    <section className="damping-overview-card damping-requests-log-card" aria-label={t('requests.list.title')}>
      <div className="damping-overview-card-head">
        <h3 className="damping-overview-card-title">{t('requests.list.title')}</h3>
        <span className="damping-overview-card-aside">
          {t('requests.list.count', { shown: formatCount(visible.length), total: formatCount(filtered.length) })}
        </span>
      </div>
      <div className="damping-requests-filters">
        <input
          type="search"
          className="damping-requests-search-input"
          value={query}
          onChange={(event) => { setQuery(event.currentTarget.value) }}
          placeholder={t('requests.list.search')}
          aria-label={t('requests.list.searchAria')}
        />
        <select
          className="damping-requests-select"
          value={modelFilter}
          onChange={(event) => { setModelFilter(event.currentTarget.value) }}
          aria-label={t('requests.list.modelFilterAria')}
        >
          <option value="">{t('requests.list.allModels')}</option>
          {snapshot.models.map((model) => {
            const provider = providerLabel(model.provider, model.providerName)
            return (
              <option key={modelKey(model.provider, model.model)} value={modelFilterKey(model.provider, model.model)}>
                {[provider, modelLabel(model.model, model.modelName, t)].filter(Boolean).join(' · ')}
              </option>
            )
          })}
        </select>
      </div>
      {snapshot.totals.calls > snapshot.requests.length && (
        <p className="damping-requests-note">
          {t('requests.list.limitNote', { limit: formatCount(snapshot.requests.length) })}
        </p>
      )}
      {filtered.length === 0 ? (
        <p className="damping-overview-card-empty">{t('requests.list.noMatches')}</p>
      ) : (
        <>
          <div className="damping-requests-table-wrap">
            <table className="damping-requests-table damping-requests-log-table">
              <colgroup>
                <col className="damping-requests-col-time" />
                <col className="damping-requests-col-session" />
                <col className="damping-requests-col-model" />
                <col className="damping-requests-col-input" />
                <col className="damping-requests-col-output" />
                <col className="damping-requests-col-cache" />
                <col className="damping-requests-col-duration" />
                <col className="damping-requests-col-speed" />
                <col className="damping-requests-col-cost" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">{t('requests.list.time')}</th>
                  <th scope="col">{t('requests.list.session')}</th>
                  <th scope="col">{t('requests.list.model')}</th>
                  <th scope="col">{t('requests.list.input')}</th>
                  <th scope="col">{t('requests.list.output')}</th>
                  <th scope="col">{t('requests.list.cacheHit')}</th>
                  <th scope="col">{t('requests.list.duration')}</th>
                  <th scope="col">{t('requests.list.speed')}</th>
                  <th scope="col">{t('requests.list.cost')}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(entry => (
                  <RequestLogRow key={entry.id} entry={entry} includeDate={includeDate} t={t} />
                ))}
              </tbody>
            </table>
          </div>
          {visible.length < filtered.length && (
            <div className="damping-requests-load-more">
              <button
                type="button"
                className="damping-requests-more"
                onClick={() => { setVisibleRows(previous => previous + REQUESTS_INITIAL_ROWS) }}
              >
                {t('requests.list.showMore')} ({formatCount(filtered.length - visible.length)})
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function RequestLogRow({
  entry,
  includeDate,
  t,
}: {
  readonly entry: RequestLogEntry
  readonly includeDate: boolean
  readonly t: Translate
}): ReactNode {
  const provider = providerLabel(entry.provider, entry.providerName)
  const contextTokens = entry.inputTokens + entry.cacheReadTokens + entry.cacheWriteTokens
  const title = entry.sessionTitle ?? t('overview.sessions.untitled')
  return (
    <tr>
      <td className="damping-requests-time">{formatRequestTime(entry.time, includeDate)}</td>
      <td className="damping-requests-session">
        <span className="damping-requests-primary" title={title}>{title}</span>
        <span className="damping-requests-cell-sub">{entry.workspace ?? t('overview.sessions.workspaceFallback')}</span>
      </td>
      <td className="damping-requests-model">
        <span className="damping-requests-primary">{modelLabel(entry.model, entry.modelName, t)}</span>
        <span className="damping-requests-cell-sub">
          {[provider, entry.model].filter((part): part is string => part !== null && part !== '').join(' · ')}
        </span>
      </td>
      <td>{formatTokenCount(contextTokens)}</td>
      <td>{formatTokenCount(entry.outputTokens)}</td>
      <td>{formatPercentage(entry.cacheHitRate)}</td>
      <td>{formatDurationMs(entry.durationMs)}</td>
      <td>{formatSpeed(entry.speed)}</td>
      <td className="damping-requests-cost">{formatCny(entry.estimatedCost)}</td>
    </tr>
  )
}

export function RequestsView({ t }: { readonly t: Translate }): ReactNode {
  const [request, setRequest] = useState<RequestState>({
    range: OVERVIEW_DEFAULT_RANGE,
    refresh: false,
    sequence: 0,
  })
  const [state, setState] = useState<ViewState>({ status: 'loading', snapshot: null, error: null })
  const [metric, setMetric] = useState<UsageBucketMetric>('tokens')

  useEffect(() => {
    const controller = new AbortController()
    let backgroundBusy = false
    const loadInBackground = (): void => {
      if (controller.signal.aborted || backgroundBusy || document.visibilityState === 'hidden') return
      backgroundBusy = true
      void requestRequestsSnapshot(request.range, { signal: controller.signal }).then((result) => {
        backgroundBusy = false
        if (controller.signal.aborted || !result.ok) return
        setState(previous => previous.snapshot?.range.id === request.range
          ? { status: 'ready', snapshot: result.snapshot, error: null }
          : previous)
      })
    }
    setState(previous => ({
      status: 'loading',
      snapshot: previous.snapshot?.range.id === request.range ? previous.snapshot : null,
      error: null,
    }))
    void requestRequestsSnapshot(request.range, {
      refresh: request.refresh,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted) return
      if (result.ok) {
        setState({ status: 'ready', snapshot: result.snapshot, error: null })
        return
      }
      const error = result.error
      if (error === 'cancelled') return
      const displayError: DisplayError = error
      setState(previous => ({
        status: 'error',
        snapshot: previous.snapshot?.range.id === request.range ? previous.snapshot : null,
        error: displayError,
      }))
    })
    const timer = window.setInterval(loadInBackground, OVERVIEW_AUTO_REFRESH_MS)
    const onVisibility = (): void => {
      if (document.visibilityState === 'visible') loadInBackground()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [request])

  const chooseRange = (range: OverviewRangeId): void => {
    setRequest(previous => previous.range === range
      ? previous
      : { range, refresh: false, sequence: previous.sequence + 1 })
  }

  const refresh = (): void => {
    setRequest(previous => ({
      range: previous.range,
      refresh: true,
      sequence: previous.sequence + 1,
    }))
  }

  const loading = state.status === 'loading'
  const snapshot = state.snapshot
  return (
    <>
      <UsagePageHeader
        title={t('panel.section.requests')}
        subtitle={t('requests.subtitle')}
        range={request.range}
        loading={loading}
        onRange={chooseRange}
        onRefresh={refresh}
        t={t}
      />
      <section className="damping-panel-content" aria-label={t('panel.section.requests')}>
        <div className="damping-overview damping-requests">
          {state.status === 'error' && state.error !== null && (
            <div className="damping-overview-state damping-overview-error" role="alert">
              <span>{t(ERROR_KEYS[state.error])}</span>
              <button type="button" className="damping-overview-retry" onClick={refresh}>
                {t('overview.retry')}
              </button>
            </div>
          )}

          {state.status === 'loading' && snapshot === null && (
            <div className="damping-overview-state" role="status">
              <span className="damping-spinner" aria-hidden="true" />
              <span>{t('overview.loading')}</span>
            </div>
          )}

          {snapshot !== null && (
            <>
              <div className="damping-overview-meta">
                {loading
                  ? <span role="status">{t('overview.refreshing')}</span>
                  : <span>{t('overview.updated', { time: formatClock(snapshot.generatedAt) })}</span>}
                {snapshot.skippedSessions > 0 && (
                  <span className="damping-overview-note">
                    {t('overview.skipped', { count: formatCount(snapshot.skippedSessions) })}
                  </span>
                )}
              </div>
              {snapshot.totals.calls === 0 ? (
                <div className="damping-overview-empty" role="status">
                  <strong>{t('requests.empty.title')}</strong>
                  <p>{t('requests.empty.hint')}</p>
                </div>
              ) : (
                <>
                  <RequestsKpis totals={snapshot.totals} snapshot={snapshot} t={t} />
                  <UsageBucketChart
                    series={snapshot.series}
                    unit={snapshot.range.unit}
                    metric={metric}
                    title={t('requests.chart.title')}
                    ariaLabel={t('requests.chart.aria')}
                    formatValue={metric === 'tokens'
                      ? formatTokenCount
                      : metric === 'cost'
                        ? formatCny
                        : formatCount}
                    controls={(
                      <div className="damping-requests-chart-tabs" role="group" aria-label={t('requests.chart.metricAria')}>
                        {(['tokens', 'cost', 'calls'] as const).map(option => (
                          <button
                            key={option}
                            type="button"
                            className="damping-requests-chart-tab"
                            aria-pressed={metric === option}
                            onClick={() => { setMetric(option) }}
                          >
                            {t(option === 'tokens'
                              ? 'requests.chart.tokens'
                              : option === 'cost'
                                ? 'requests.chart.cost'
                                : 'requests.chart.calls')}
                          </button>
                        ))}
                      </div>
                    )}
                    t={t}
                  />
                  <RequestsModelTable models={snapshot.models} t={t} />
                  <RequestsHeatmap snapshot={snapshot} t={t} />
                  <RequestsDetailTable snapshot={snapshot} t={t} />
                </>
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
