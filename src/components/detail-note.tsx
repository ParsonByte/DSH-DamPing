import { type ReactElement } from 'react'
import type { ViewKit } from '../client/context-viewkit'
import { SkeletonBar } from './skeleton'

export function makeDetailNote(kit: ViewKit): (props: {
  state: 'loading' | 'failed'
  onRetry?: () => void
  className?: string
}) => ReactElement {
  const { t } = kit
  return function DetailNote(props: {
    state: 'loading' | 'failed'
    onRetry?: () => void
    className?: string
  }): ReactElement {
    const cls = props.className ?? 'damping-context-empty'
    if (props.state === 'loading') {
      return (
        <div className={cls} role="status" aria-busy="true">
          <SkeletonBar className="damping-context-skel-note" />
        </div>
      )
    }
    return (
      <div className={cls}>
        {props.onRetry !== undefined
          ? <button type="button" className="damping-context-br-retry damping-context-u-hover-brightness-115" onClick={props.onRetry}>{t('detail.loadFailed')}</button>
          : t('detail.loadFailed')}
      </div>
    )
  }
}
