import { type ReactElement } from 'react'
import type { Headline } from '../client/context-headline'
import type { ViewKit } from '../client/context-viewkit'
import { IconGauge } from './primitives'
import type { StackedBarProps, LegendProps } from './stacked-bar'

type LegendFn = (props: LegendProps) => ReactElement

export interface CurrentCompositionProps {
  head: Headline
  subtitle?: string
  hoverKey?: string | null
  onHoverKey?: (key: string | null) => void
}

export function makeCurrentComposition(
  kit: ViewKit,
  StackedBar: (props: StackedBarProps) => ReactElement,
  Legend: LegendFn,
): (props: CurrentCompositionProps) => ReactElement {
  const { t, fmt } = kit
  return function CurrentComposition(props: CurrentCompositionProps): ReactElement {
    const head = props.head
    return (
      <div className="damping-context-card" data-damping-context-current>
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <IconGauge size={14} />
            {t('overview.title')}
          </span>
          {props.subtitle !== undefined && props.subtitle !== ''
            ? <span className="damping-context-card-sub">{props.subtitle}</span>
            : null}
        </div>
        <div className="damping-context-overview-num">
          <b>{fmt(head.tokens)}</b>
          <span>
            {head.window
              ? ` / ${fmt(head.window)} tokens`
              : ` ${t('overview.estimate')}`}
          </span>
          {head.pct !== null ? (
            <span className="damping-context-overview-pct">
              <b>{`${head.pct.toFixed(1)}%`}</b>
              {t('overview.used')}
            </span>
          ) : null}
        </div>
        <StackedBar
          parts={head.parts}
          height={16}
          max={head.window}
          hoverKey={props.hoverKey}
          onHoverKey={props.onHoverKey}
          reserve={head.reserve}
        />
        <Legend parts={head.parts} hoverKey={props.hoverKey} onHoverKey={props.onHoverKey} />
      </div>
    )
  }
}
