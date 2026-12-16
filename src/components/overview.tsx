import { useEffect, useState, type ReactNode } from 'react'
import {
  OVERVIEW_DEFAULT_RANGE,
  type OverviewModelSummary,
  type OverviewRangeId,
  type OverviewSessionSummary,
  type OverviewSnapshot,
  type OverviewUsageTotals,
} from '../core/overview'
import {
  OVERVIEW_AUTO_REFRESH_MS,
  formatClock,
  formatCount,
  formatCny,
  formatDateTime,
  formatPercentage,
  formatShare,
  formatTokenCount,
  requestOverviewSnapshot,
} from '../core/overview-control'
import type { Translate } from '../core/types'
import type { ContextRuntime } from '../client/context-register'
import { useSnapshotView, type SnapshotDisplayError } from '../hook/use-snapshot-view'
import { invalidate } from '../client/context-invalidation'
import { OverviewInsightsCard, OverviewMixCard } from './overview-mix'
import { UsageBucketChart, type UsageBucketMetric } from './usage-bucket-chart'
import { UsagePageHeader } from './usage-header'

const ERROR_KEYS: Record<SnapshotDisplayError, string> = {
  network: 'overview.error.network',
  timeout: 'overview.error.timeout',
  unavailable: 'overview.error.unavailable',
  invalid: 'overview.error.invalid',
}

interface RequestState {
  readonly range: OverviewRangeId
  readonly refresh: boolean
  readonly sequence: number
}

function modelLabel(model: string, name: string | null, t: Translate): string {
  return name ?? (model === 'unknown' ? t('overview.models.unknown') : model)
}

function providerLabel(provider: string, name: string | null): string | null {
  if (provider === 'unknown') return null
  return name ?? provider
}

function DeltaBadge({
  current,
  previous,
  t,
}: {
  readonly current: number
  readonly previous: number | undefined
  readonly t: Translate
}): ReactNode {
  if (previous === undefined) return null
  let text: string
  let direction: 'up' | 'down' | 'flat'
  if (previous > 0) {
    const percent = ((current - previous) / previous) * 100
    const magnitude = Math.abs(percent) >= 100 ? `${Math.round(Math.abs(percent))}%` : `${Math.abs(percent).toFixed(1)}%`
    direction = percent > 0 ? 'up' : percent < 0 ? 'down' : 'flat'
    text = `${percent > 0 ? '↑' : percent < 0 ? '↓' : '→'} ${magnitude}`
  } else if (current > 0) {
    direction = 'up'
    text = t('overview.kpi.new')
  } else {
    return null
  }
  return (
    <span
      className="damping-overview-kpi-delta"
      data-direction={direction}
      title={t('overview.kpi.deltaAria', { value: text })}
      aria-label={t('overview.kpi.deltaAria', { value: text })}
    >
      {text}
    </span>
  )
}

function OverviewKpis({
  totals,
  previous,
  t,
}: {
  readonly totals: OverviewUsageTotals
  readonly previous?: OverviewUsageTotals
  readonly t: Translate
}): ReactNode {
  return (
    <div className="damping-overview-kpis" data-count={totals.estimatedCost === undefined ? 4 : 5}>
      <div className="damping-overview-kpi">
        <span className="damping-overview-kpi-label">
          {t('overview.kpi.tokens')}
          <DeltaBadge current={totals.tokens} previous={previous?.tokens} t={t} />
        </span>
        <strong className="damping-overview-kpi-value">{formatTokenCount(totals.tokens)}</strong>
        <span className="damping-overview-kpi-detail">
          {t('overview.kpi.inputOutput', { input: formatTokenCount(totals.inputTokens), output: formatTokenCount(totals.outputTokens) })}
        </span>
      </div>
      <div className="damping-overview-kpi">
        <span className="damping-overview-kpi-label">{t('overview.kpi.cacheRead')}</span>
        <strong className="damping-overview-kpi-value">{formatTokenCount(totals.cacheReadTokens)}</strong>
        <span className="damping-overview-kpi-detail">
          {t('overview.kpi.cacheDetail', {
            rate: formatPercentage(totals.cacheHitRate),
            write: formatTokenCount(totals.cacheWriteTokens),
          })}
        </span>
      </div>
      <div className="damping-overview-kpi">
        <span className="damping-overview-kpi-label">{t('overview.kpi.sessions')}</span>
        <strong className="damping-overview-kpi-value">{formatCount(totals.sessions)}</strong>
        <span className="damping-overview-kpi-detail">{t('overview.kpi.sessionsDetail')}</span>
      </div>
      <div className="damping-overview-kpi">
        <span className="damping-overview-kpi-label">
          {t('overview.kpi.calls')}
          <DeltaBadge current={totals.calls} previous={previous?.calls} t={t} />
        </span>
        <strong className="damping-overview-kpi-value">{formatCount(totals.calls)}</strong>
        <span className="damping-overview-kpi-detail">{t('overview.kpi.callsDetail', { count: formatCount(totals.models) })}</span>
      </div>
      {typeof totals.estimatedCost === 'number' && (
        <div className="damping-overview-kpi">
          <span className="damping-overview-kpi-label">
            {t('overview.kpi.estimatedCost')}
            <DeltaBadge current={totals.estimatedCost} previous={previous?.estimatedCost} t={t} />
          </span>
          <strong className="damping-overview-kpi-value">{formatCny(totals.estimatedCost)}</strong>
          <span className="damping-overview-kpi-detail">
            {t('overview.kpi.costDetail', { saving: formatCny(totals.cacheSavings) })}
          </span>
        </div>
      )}
    </div>
  )
}

function OverviewModelRow({
  model,
  totalTokens,
  t,
}: {
  readonly model: OverviewModelSummary
  readonly totalTokens: number
  readonly t: Translate
}): ReactNode {
  const provider = providerLabel(model.provider, model.providerName)
  const name = modelLabel(model.model, model.modelName, t)
  const width = totalTokens > 0 ? `${Math.min(100, (model.tokens / totalTokens) * 100)}%` : '0%'
  return (
    <li className="damping-overview-row damping-overview-model-row">
      <div className="damping-overview-row-head">
        <span className="damping-overview-row-title" title={name}>{name}</span>
        <span className="damping-overview-row-sub">
          {provider === null ? model.model : `${provider} · ${model.model}`}
        </span>
      </div>
      <div className="damping-overview-row-meter">
        <div className="damping-overview-meter-track" aria-hidden="true">
          <span className="damping-overview-meter-fill" style={{ width }} />
        </div>
        <span className="damping-overview-share">{formatShare(model.tokens, totalTokens)}</span>
      </div>
      <div className="damping-overview-row-values">
        <span className="damping-overview-row-tokens">{formatTokenCount(model.tokens)} Token</span>
        {typeof model.estimatedCost === 'number' && (
          <span className="damping-overview-row-sub">{t('overview.models.cost', { cost: formatCny(model.estimatedCost) })}</span>
        )}
        <span className="damping-overview-row-sub">
          {t('overview.models.calls', { count: formatCount(model.calls) })} · {t('overview.models.sessions', { count: formatCount(model.sessions) })}
        </span>
        <span className="damping-overview-row-sub">
          {t('overview.models.breakdown', {
            input: formatTokenCount(model.inputTokens),
            output: formatTokenCount(model.outputTokens),
            cache: formatTokenCount(model.cacheReadTokens + model.cacheWriteTokens),
          })}
        </span>
      </div>
    </li>
  )
}

function OverviewSessionRow({
  session,
  t,
}: {
  readonly session: OverviewSessionSummary
  readonly t: Translate
}): ReactNode {
  const visibleModels = session.models.slice(0, 3)
  const hiddenModels = session.models.length - visibleModels.length
  return (
    <li className="damping-overview-row damping-overview-session-row">
      <div className="damping-overview-row-head">
        <span className="damping-overview-row-title" title={session.title ?? t('overview.sessions.untitled')}>
          {session.title ?? t('overview.sessions.untitled')}
        </span>
        <span className="damping-overview-row-sub">
          {session.workspace ?? t('overview.sessions.workspaceFallback')} · {formatDateTime(session.lastUsedAt)}
        </span>
      </div>
      <div className="damping-overview-session-models">
        {visibleModels.map((model) => (
          <span key={`${model.provider}\0${model.model}`} className="damping-overview-chip">
            {modelLabel(model.model, model.modelName, t)}
          </span>
        ))}
        {hiddenModels > 0 && <span className="damping-overview-chip damping-overview-chip--quiet">+{hiddenModels}</span>}
      </div>
      <div className="damping-overview-row-values">
        <span className="damping-overview-row-tokens">{formatTokenCount(session.tokens)} Token</span>
        {typeof session.estimatedCost === 'number' && (
          <span className="damping-overview-row-sub">{t('overview.sessions.cost', { cost: formatCny(session.estimatedCost) })}</span>
        )}
        <span className="damping-overview-row-sub">{t('overview.sessions.calls', { count: formatCount(session.calls) })}</span>
      </div>
    </li>
  )
}

const OVERVIEW_SESSION_PAGE_SIZE = 5

export function OverviewView({
  t,
  active = true,
  insights,
}: {
  readonly t: Translate
  readonly active?: boolean
  readonly insights?: ContextRuntime
}): ReactNode {
  const [request, setRequest] = useState<RequestState>({
    range: OVERVIEW_DEFAULT_RANGE,
    refresh: false,
    sequence: 0,
  })
  const [chartMetric, setChartMetric] = useState<UsageBucketMetric>('tokens')
  const [visibleSessionCount, setVisibleSessionCount] = useState(OVERVIEW_SESSION_PAGE_SIZE)
  const { snapshot, loading, error, held, contentProps } = useSnapshotView<OverviewSnapshot>({
    sequence: request.sequence,
    refresh: request.refresh,
    active,
    autoRefreshMs: OVERVIEW_AUTO_REFRESH_MS,
    load: (signal, refresh) => requestOverviewSnapshot(request.range, { refresh, signal }),
  })

  useEffect(() => {
    if (snapshot !== null) invalidate('overview')
  }, [snapshot])

  useEffect(() => {
    setVisibleSessionCount(OVERVIEW_SESSION_PAGE_SIZE)
  }, [request.range])

  const chooseRange = (range: OverviewRangeId): void => {
    setRequest(previous => {
      const retry = error !== null && (snapshot === null || snapshot.range.id !== range)
      if (previous.range === range && !retry) return previous
      return { range, refresh: false, sequence: previous.sequence + 1 }
    })
  }

  const refresh = (): void => {
    setRequest(previous => ({
      range: previous.range,
      refresh: true,
      sequence: previous.sequence + 1,
    }))
  }

  const visibleSessions = snapshot === null ? [] : snapshot.sessions.slice(0, visibleSessionCount)
  return (
    <>
      <UsagePageHeader
        title={t('panel.section.overview')}
        subtitle={t('overview.subtitle')}
        range={request.range}
        loading={loading}
        onRange={chooseRange}
        onRefresh={refresh}
        t={t}
      />

      <section
        className="damping-panel-content"
        aria-label={t('panel.section.overview')}
        aria-busy={loading || undefined}
        {...contentProps}
      >
        <div className="damping-overview">
          {error !== null && (
            <div className="damping-overview-state damping-overview-error" role="alert">
              <span>{t(ERROR_KEYS[error])}</span>
              {snapshot !== null && snapshot.range.id !== request.range && (
                <span className="damping-overview-stale-note">
                  {t('overview.staleRange', { range: t(`overview.range.${snapshot.range.id}`) })}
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
              {snapshot.totals.calls === 0 ? (
                <div className="damping-overview-empty" role="status">
                  <strong>{t('overview.empty.title')}</strong>
                  <p>{t('overview.empty.hint')}</p>
                </div>
              ) : (
                <>
                  <OverviewKpis totals={snapshot.totals} previous={snapshot.previous} t={t} />
                  <UsageBucketChart
                    series={snapshot.series}
                    unit={snapshot.range.unit}
                    metric={chartMetric}
                    title={t('overview.chart.title')}
                    ariaLabel={t('overview.chart.aria')}
                    formatValue={chartMetric === 'tokens'
                      ? formatTokenCount
                      : chartMetric === 'cost'
                        ? formatCny
                        : formatCount}
                    controls={(
                      <div className="damping-requests-chart-tabs" role="group" aria-label={t('requests.chart.metricAria')}>
                        {(['tokens', 'cost', 'calls'] as const).map(option => (
                          <button
                            key={option}
                            type="button"
                            className="damping-requests-chart-tab"
                            aria-pressed={chartMetric === option}
                            onClick={() => { setChartMetric(option) }}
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
                  <div className="damping-overview-analysis-grid">
                    <OverviewMixCard snapshot={snapshot} t={t} />
                    <OverviewInsightsCard snapshot={snapshot} t={t} />
                  </div>
                  <div className="damping-overview-sections">
                    <section className="damping-overview-card" aria-label={t('overview.models.title')}>
                      <div className="damping-overview-card-head">
                        <h3 className="damping-overview-card-title">{t('overview.models.title')}</h3>
                        <span className="damping-overview-card-aside">
                          {t('overview.models.count', { count: formatCount(snapshot.models.length) })}
                        </span>
                      </div>
                      {snapshot.models.length === 0 ? (
                        <p className="damping-overview-card-empty">{t('overview.models.empty')}</p>
                      ) : (
                        <ul className="damping-overview-rows">
                          {snapshot.models.map((model) => (
                            <OverviewModelRow
                              key={`${model.provider}\0${model.model}`}
                              model={model}
                              totalTokens={snapshot.totals.tokens}
                              t={t}
                            />
                          ))}
                        </ul>
                      )}
                    </section>
                    <section className="damping-overview-card" aria-label={t('overview.sessions.title')}>
                      <div className="damping-overview-card-head">
                        <h3 className="damping-overview-card-title">{t('overview.sessions.title')}</h3>
                        <span className="damping-overview-card-aside">
                          {t('overview.sessions.count', { count: formatCount(snapshot.sessions.length) })}
                        </span>
                      </div>
                      {snapshot.sessions.length === 0 ? (
                        <p className="damping-overview-card-empty">{t('overview.sessions.empty')}</p>
                      ) : (
                        <>
                          <ul className="damping-overview-rows">
                            {visibleSessions.map((session) => (
                              <OverviewSessionRow key={session.id} session={session} t={t} />
                            ))}
                          </ul>
                          {snapshot.sessions.length > visibleSessions.length && (
                            <div className="damping-requests-load-more">
                              <button
                                type="button"
                                className="damping-requests-more"
                                onClick={() => {
                                  setVisibleSessionCount(previous => previous + OVERVIEW_SESSION_PAGE_SIZE)
                                }}
                              >
                                {t('requests.list.showMore')} ({formatCount(snapshot.sessions.length - visibleSessions.length)})
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </section>
                  </div>
                </>
              )}
            </>
          )}
          {insights !== undefined && snapshot !== null && <insights.InsightsOverview busy={loading} />}
        </div>
      </section>
    </>
  )
}
