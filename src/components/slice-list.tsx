import { type ReactElement } from 'react'

export interface SliceRow {
  key: string
  color: string
  label: string
  pct: string
  count: string
  tip?: string
  dim?: boolean
}

export interface SliceListProps {
  rows: SliceRow[]
  hoverKey?: string | null
  onHoverKey?: (key: string | null) => void
}

export function SliceList(props: SliceListProps): ReactElement {
  const setHoverKey = props.onHoverKey
  return (
    <div className="damping-context-sl damping-context-u-flex-auto damping-context-u-card240-basis-full" onMouseLeave={() => { setHoverKey?.(null) }}>
      {props.rows.map(r => (
        <div
          key={r.key}
          className={`damping-context-sl-row${
            r.dim ? ' damping-context-sl-row-dim' : ''
          }${props.hoverKey !== undefined && props.hoverKey === r.key ? ' damping-context-sl-row-on' : ''}`}
          title={r.tip}
          {...(setHoverKey === undefined ? {} : {
            tabIndex: 0,
            onFocus: () => { setHoverKey(r.key) },
            onBlur: () => { setHoverKey(null) },
          })}
          onMouseEnter={() => { setHoverKey?.(r.key) }}
        >
          <div className="damping-context-sl-main">
            <i className="damping-context-sl-dot" style={{ background: r.color }} />
            <span className="damping-context-sl-label" title={r.tip ?? r.label}>{r.label}</span>
            <span className="damping-context-sl-pct">{r.pct}</span>
          </div>
          {r.count !== '' ? <div className="damping-context-sl-sub" title={r.count}>{r.count}</div> : null}
        </div>
      ))}
    </div>
  )
}
