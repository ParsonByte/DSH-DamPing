import type { ReactElement, ReactNode } from 'react'
import type { Category } from '../core/context-types'
import { CATS } from '../client/context-categories'

export function TimelineReserved(props: { children: ReactNode; catLabel: (cat: Category | 'system' | 'tools') => string }): ReactElement {
  return (
    <div className="damping-context-timeline-lane">
      <div className="damping-context-timeline-plot">{props.children}</div>
      <div className="damping-context-detail">
        <div className="damping-context-detail-head" />
        <div className="damping-context-brief" />
        <div className="damping-context-stacked-wrap"><div className="damping-context-stacked" /></div>
        <div className="damping-context-legend">
          {CATS.map(c => (
            <span key={c.key} className="damping-context-chip">
              <i style={{ background: c.color }} />
              <span className="damping-context-chip-label">{props.catLabel(c.key)}</span>
              <span className="damping-context-chip-nums" />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
