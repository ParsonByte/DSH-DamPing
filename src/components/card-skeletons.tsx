import type { ReactElement } from 'react'
import { IconApi, IconBrowse, IconFlatList, IconWorkspaceTree } from './primitives'
import type { ViewKit } from '../client/context-viewkit'
import { EVENT_FILTERS, eventFilterLabelOf } from './events'
import { LoadingLane, SkeletonRows } from './skeleton'

export interface CardSkeletons {
  Browser: () => ReactElement
  Events: () => ReactElement
  Files: () => ReactElement
  Commands: () => ReactElement
}

const FILE_KINDS = ['all', 'read', 'write', 'search', 'image'] as const

const FILE_SORTS = ['count', 'lines', 'latest', 'path', 'name'] as const

const COMMAND_FILTERS = ['all', 'failed', 'slow', 'background'] as const

export function makeCardSkeletons(kit: ViewKit): CardSkeletons {
  const { t } = kit
  function Browser(): ReactElement {
    return (
      <div className="damping-context-card damping-context-br" aria-hidden="true">
        <div className="damping-context-br-head">
          <div className="damping-context-card-title">
            <span className="damping-context-card-title-text">
              <IconBrowse size={14} />
              {t('browser.title')}
            </span>
          </div>
        </div>
        <div className="damping-context-br-scroll"><SkeletonRows rows={8} /></div>
      </div>
    )
  }
  function Events(): ReactElement {
    return (
      <div className="damping-context-card damping-context-events-card damping-context-col damping-context-u-flex-1 damping-context-u-minw-360">
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <IconFlatList size={14} />
            {t('events.title')}
          </span>
          <div className="damping-context-kinds damping-context-u-card380-flex-wrap">
            {EVENT_FILTERS.map(k => (
              <span key={k} className={`damping-context-gran-btn damping-context-kind-${k}${k === 'all' ? ' damping-context-gran-on' : ''}`}>
                {eventFilterLabelOf(t, k)}
                <span className="damping-context-kind-n">0</span>
              </span>
            ))}
          </div>
        </div>
        <LoadingLane />
      </div>
    )
  }
  function Files(): ReactElement {
    return (
      <div className="damping-context-card damping-context-fa-card damping-context-col damping-context-u-flex-1 damping-context-u-minw-360">
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <IconWorkspaceTree size={14} />
            {t('files.title')}
          </span>
          <span className="damping-context-fa-meta"><span>{t('files.files', { n: 0 })}</span></span>
          <div className="damping-context-gran damping-context-fa-chips damping-context-u-card380-flex-wrap">
            {FILE_KINDS.map(k => (
              <span key={k} className="damping-context-gran-btn">
                {t(`files.kind.${k}`)}
                <b className="damping-context-fa-n">0</b>
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="damping-context-fa-ctl">
            <span className="damping-context-searchbox"><span className="damping-context-skel-bar damping-context-skel-search" /></span>
            <span className="damping-context-gran damping-context-fa-sort">
              {FILE_SORTS.map(k => <span key={k} className="damping-context-gran-btn">{t(`files.sort.${k}`)}</span>)}
            </span>
          </div>
          <LoadingLane />
        </div>
      </div>
    )
  }
  function Commands(): ReactElement {
    return (
      <div className="damping-context-card damping-context-cmd-card damping-context-col damping-context-u-flex-1 damping-context-u-minw-360">
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <IconApi size={14} />
            {t('cmds.title')}
          </span>
          <div className="damping-context-gran damping-context-cmd-chips damping-context-u-card380-flex-wrap">
            {COMMAND_FILTERS.map(f => (
              <span key={f} className="damping-context-gran-btn">
                {t(`cmds.filter.${f}`)}
                <b className="damping-context-fa-n">0</b>
              </span>
            ))}
          </div>
        </div>
        <LoadingLane className="damping-context-cmd-lane" />
      </div>
    )
  }
  return { Browser, Events, Files, Commands }
}
