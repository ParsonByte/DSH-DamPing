import type { ReactElement } from 'react'
import type { Translate } from '../i18n/messages'
import { PanelMarkIcon } from './icons'

interface ContextIconProps {
  size?: number
  className?: string
  mono?: boolean
}

export function ContextIcon({ size = 20, className }: ContextIconProps): ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 2.4 14.1 5.5 8 8.6 1.9 5.5 8 2.4Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m1.9 8.1 6.1 3.1 6.1-3.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m1.9 10.7 6.1 3.1 6.1-3.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function CommandBrandIcon({ size = 20, className }: ContextIconProps): ReactElement {
  return <PanelMarkIcon size={size} className={className} />
}

export function InsightPanelIcon({ size = 18 }: { size?: number }): ReactElement {
  return <ContextIcon size={size} mono />
}

export function makeContextTabTitle(t: Translate): () => ReactElement {
  return function ContextTabTitle(): ReactElement {
    return (
      <>
        <ContextIcon size={16} className="damping-context-title-icon" />
        <span className="damping-context-title-label">{t('tab.context')}</span>
      </>
    )
  }
}
