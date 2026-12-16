import { useState, type ReactElement } from 'react'
import type { TokenPartTotal } from '../client/context-overview'
import type { ViewKit } from '../client/context-viewkit'

import { SliceList } from './slice-list'
import type { DonutProps } from './donut'
import { tokenRowsOf } from './token-rows'
import { IconDatabase } from './primitives'
import { SkeletonRows } from './skeleton'

export function makeOverviewTokens(kit: ViewKit, Donut: (props: DonutProps) => ReactElement): (props: {
  tokens: { parts: TokenPartTotal[]; total: number } | null
  pending?: boolean
}) => ReactElement {
  const { t, fmt } = kit
  return function OverviewTokens(props: {
    tokens: { parts: TokenPartTotal[]; total: number } | null
    pending?: boolean
  }): ReactElement {
    const [hoverKey, setHoverKey] = useState<string | null>(null)
    const tokens = props.tokens
    const total = tokens?.total ?? 0
    const shown = tokens !== null && total > 0 ? tokens.parts.filter(p => p.value > 0) : []
    const rows = tokenRowsOf(kit, shown, total)
    return (
      <div className="damping-context-card damping-context-col-donut damping-context-u-flex-1 damping-context-u-minw-360">
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <IconDatabase size={14} />
            {t('tokens.title')}
          </span>
        </div>
        {shown.length === 0
          ? (props.pending === true
            ? (
              <div className="damping-context-donut-row damping-context-u-flex damping-context-u-items-center damping-context-u-justify-start damping-context-u-gap-3 damping-context-u-minw-0 damping-context-u-card320-gap-2 damping-context-u-card240-flex-wrap">
                <span className="damping-context-skel-donut" aria-hidden="true" />
                <SkeletonRows rows={6} />
              </div>
            )
            : <div className="damping-context-empty">{t('ov.stats.empty')}</div>)
          : (
            <div className="damping-context-donut-row damping-context-u-flex damping-context-u-items-center damping-context-u-justify-start damping-context-u-gap-3 damping-context-u-minw-0 damping-context-u-card320-gap-2 damping-context-u-card240-flex-wrap">
              <Donut
                segments={shown.map(p => ({ key: p.key, color: p.color, value: p.value }))}
                size={96}
                centerTop={fmt(total)}
                centerSub={t('tokens.total')}
                hoverKey={hoverKey}
                onHoverKey={setHoverKey}
              />
              <SliceList rows={rows} hoverKey={hoverKey} onHoverKey={setHoverKey} />
            </div>
          )}
      </div>
    )
  }
}
