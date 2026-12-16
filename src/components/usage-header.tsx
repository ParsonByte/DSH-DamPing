import type { ReactNode } from 'react'
import { OVERVIEW_RANGES, type OverviewRangeId } from '../core/overview'
import type { Translate } from '../core/types'
import { PanelMarkIcon, ResetIcon } from './icons'

const RANGE_LABEL_KEYS: Record<OverviewRangeId, string> = {
  today: 'overview.range.today',
  '24h': 'overview.range.24h',
  '7d': 'overview.range.7d',
  '30d': 'overview.range.30d',
  all: 'overview.range.all',
}

export interface UsagePageHeaderProps {
  readonly title: string
  readonly subtitle: string
  readonly range?: OverviewRangeId
  readonly loading: boolean
  readonly onRange?: (range: OverviewRangeId) => void
  readonly selector?: ReactNode
  readonly onRefresh: () => void
  readonly t: Translate
}

export function UsagePageHeader({
  title,
  subtitle,
  range,
  loading,
  onRange,
  selector,
  onRefresh,
  t,
}: UsagePageHeaderProps): ReactNode {
  return (
    <header className="damping-panel-header damping-overview-header">
      <div className="damping-overview-brand">
        <span className="damping-panel-brand" aria-hidden="true">
          <PanelMarkIcon size={22} />
        </span>
        <h1 className="damping-panel-title">{t('panel.title')}</h1>
      </div>
      <span className="damping-overview-divider" aria-hidden="true" />
      <div className="damping-overview-heading">
        <h2 className="damping-overview-title">{title}</h2>
        <p className="damping-overview-subtitle">{subtitle}</p>
      </div>
      <div className="damping-overview-toolbar">
        {selector ?? (range !== undefined && onRange !== undefined && (
          <div className="damping-overview-ranges" role="group" aria-label={t('overview.rangeAria')}>
            {OVERVIEW_RANGES.map(entry => (
              <button
                key={entry}
                type="button"
                className="damping-overview-range"
                aria-pressed={range === entry}
                onClick={() => { onRange(entry) }}
              >
                {t(RANGE_LABEL_KEYS[entry])}
              </button>
            ))}
          </div>
        ))}
        <button
          type="button"
          className="damping-overview-refresh"
          disabled={loading}
          aria-busy={loading}
          aria-label={t('overview.refresh')}
          title={t('overview.refresh')}
          onClick={onRefresh}
        >
          <ResetIcon className="damping-overview-refresh-icon" />
          <span>{t('overview.refresh')}</span>
        </button>
      </div>
    </header>
  )
}
