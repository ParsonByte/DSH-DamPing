import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import { dayKeyOf } from '../core/days'
import type { SkillInfo } from '../core/context-types'
import type { TallyStat } from '../client/context-overview'
import { copySkillPath } from '../client/context-skills'
import { nameColorOf } from '../client/context-name-color'
import { IconCheck, IconCopy } from './primitives'
import type { ViewKit } from '../client/context-viewkit'
import { SkeletonRows } from './skeleton'
import { TallyCard, TallyRow, shareOf } from './overview-tally'

const MAX_ROWS = 20

const MAX_DESC = 160

const COPIED_MS = 1500

const TIP_GAP = 6
const TIP_MARGIN = 8

const TIP_ID = 'damping-context-skilltip-bubble'

export const skillColorOf = nameColorOf

function originLabelOf(t: ViewKit['t'], info: SkillInfo): string {
  const source = info.source
  if (source === 'project-dsh' || source === 'project-agents') return t('ov.skills.src.project')
  if (source === 'user-dsh' || source === 'user-agents') return t('ov.skills.src.user')
  if (source === 'bundled') return t('ov.skills.src.bundled')
  return source ?? ''
}

function descriptionOf(info: SkillInfo): string {
  const flat = info.description.replace(/\s+/g, ' ').trim()
  return flat.length > MAX_DESC ? `${flat.slice(0, MAX_DESC)}…` : flat
}

function usageLineOf(kit: ViewKit, s: TallyStat): string {
  return `${kit.t('ov.skills.loads', { n: kit.fmt(s.n) })} · ${kit.t('ov.skills.sessions', { n: kit.fmt(s.sessions) })}`
}

function lastLineOf(kit: ViewKit, s: TallyStat): string {
  return `${dayKeyOf(s.last) ?? ''} ${kit.fmtTime(s.last)}`.trim()
}

function statsLineOf(kit: ViewKit, s: TallyStat): string {
  return `${usageLineOf(kit, s)} · ${lastLineOf(kit, s)}`
}

function DetailHead(props: { name: string; origin: string }): ReactElement {
  return (
    <div className="damping-context-skilld-head">
      <i className="damping-context-ov-tally-dot" style={{ background: skillColorOf(props.name) }} />
      <span className="damping-context-skilld-name">{props.name}</span>
      {props.origin !== '' && <span className="damping-context-skilld-chip">{props.origin}</span>}
    </div>
  )
}

interface HoverRow {
  name: string
  rect: { left: number; top: number; width: number; bottom: number }
}

export interface OverviewSkillsProps {
  stats: TallyStat[]
  scope?: string
  selected?: string | null
  onSelect?: (name: string | null) => void
  catalog?: ReadonlyMap<string, SkillInfo> | null
  pending?: boolean
  limit?: number
}

export function makeOverviewSkills(kit: ViewKit): (props: OverviewSkillsProps) => ReactElement {
  const { t, fmt } = kit
  return function OverviewSkills(props: OverviewSkillsProps): ReactElement {
    const { stats } = props
    const maxRows = Math.max(1, Math.min(MAX_ROWS, props.limit ?? MAX_ROWS))
    const max = stats.reduce((top, s) => Math.max(top, s.n), 0)
    const total = stats.reduce((sum, s) => sum + s.n, 0)

    const [hoverRow, setHoverRow] = useState<HoverRow | null>(null)
    const [spot, setSpot] = useState<{ forRow: HoverRow; left: number; top: number } | null>(null)
    const bubbleRef = useRef<HTMLDivElement | null>(null)
    const hoverStat = hoverRow === null ? undefined : stats.find(s => s.name === hoverRow.name)

    useEffect(() => {
      if (hoverRow === null) return
      const retract = (): void => { setHoverRow(null) }
      window.addEventListener('resize', retract)
      window.addEventListener('scroll', retract, true)
      return () => {
        window.removeEventListener('resize', retract)
        window.removeEventListener('scroll', retract, true)
      }
    }, [hoverRow])

    useLayoutEffect(() => {
      if (hoverRow === null) return
      const el = bubbleRef.current
      /* v8 ignore next */
      if (el === null) return
      const w = el.offsetWidth
      const h = el.offsetHeight
      const { rect } = hoverRow
      const left = Math.max(TIP_MARGIN, Math.min(rect.left + rect.width / 2 - w / 2, window.innerWidth - w - TIP_MARGIN))
      const top = rect.top - h - TIP_GAP < TIP_MARGIN ? rect.bottom + TIP_GAP : rect.top - h - TIP_GAP
      setSpot({ forRow: hoverRow, left, top })
    }, [hoverRow])

    const [copied, setCopied] = useState(false)
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
    useEffect(() => { setCopied(false) }, [props.selected])
    useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current) }, [])
    const copyPath = async (path: string): Promise<void> => {
      if (await copySkillPath(path)) {
        setCopied(true)
        if (timer.current !== null) clearTimeout(timer.current)
        timer.current = setTimeout(() => { setCopied(false) }, COPIED_MS)
      }
    }

    const selected = props.selected
    const pinnedStat = selected === null || selected === undefined
      ? undefined
      : stats.find(s => s.name === selected)
    const pinnedInfo = selected === null || selected === undefined
      ? undefined
      : props.catalog?.get(selected)
    const detail = selected === null || selected === undefined || (pinnedInfo === undefined && pinnedStat === undefined)
      ? null
      : {
        name: selected,
        origin: pinnedInfo === undefined ? '' : originLabelOf(t, pinnedInfo),
        description: pinnedInfo === undefined ? '' : descriptionOf(pinnedInfo),
        path: pinnedInfo?.path,
      }
    const detailPath = detail?.path
    const pinnedRowVisible = selected !== null && selected !== undefined
      && stats.slice(0, maxRows).some(s => s.name === selected)
    const detailBlock = detail === null ? null : (
      <div className="damping-context-ov-skill-detail">
        {!pinnedRowVisible && <DetailHead name={detail.name} origin="" />}
        {detail.description !== '' && <p className="damping-context-skilld-desc">{detail.description}</p>}
        <div className="damping-context-skilld-grid">
          {detail.origin !== '' && (
            <Fragment>
              <span className="damping-context-skilld-k">{t('ov.skills.k.source')}</span>
              <span className="damping-context-skilld-v">{detail.origin}</span>
            </Fragment>
          )}
          {pinnedStat !== undefined && (
            <Fragment>
              <span className="damping-context-skilld-k">{t('ov.skills.k.usage')}</span>
              <span className="damping-context-skilld-v">{usageLineOf(kit, pinnedStat)}</span>
              <span className="damping-context-skilld-k">{t('ov.skills.k.last')}</span>
              <span className="damping-context-skilld-v">{lastLineOf(kit, pinnedStat)}</span>
            </Fragment>
          )}
          {detailPath !== undefined && (
            <Fragment>
              <span className="damping-context-skilld-k">{t('ov.skills.k.path')}</span>
              <button
                type="button"
                className="damping-context-skilld-v damping-context-skilld-pathv"
                data-damping-context-tip={t('ov.skills.copyPath')}
                onClick={() => { void copyPath(detailPath) }}
              >
                <span className="damping-context-skilld-pathv-text">{copied ? t('ov.skills.copied') : detailPath}</span>
                {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
              </button>
            </Fragment>
          )}
        </div>
      </div>
    )

    const hoverTip = hoverStat === undefined ? null : (() => {
      const info = props.catalog?.get(hoverStat.name)
      const origin = info === undefined ? '' : originLabelOf(t, info)
      const description = info === undefined ? '' : descriptionOf(info)
      const pinned = props.selected === hoverStat.name
      const shown = spot?.forRow === hoverRow ? spot : null
      return createPortal(
        <div
          ref={bubbleRef}
          id={TIP_ID}
          role="tooltip"
          className="damping-context-tip damping-context-skilltip"
          style={shown === null
            ? { left: 0, top: 0, visibility: 'hidden' }
            : { left: shown.left, top: shown.top, opacity: 1 }}
        >
          <DetailHead name={hoverStat.name} origin={origin} />
          {description !== '' && <p className="damping-context-skilld-desc">{description}</p>}
          {info?.path !== undefined && <div className="damping-context-skilld-path">{info.path}</div>}
          <div className="damping-context-skilld-foot">
            <span>{statsLineOf(kit, hoverStat)}</span>
            <span className="damping-context-skilld-hint">{pinned ? t('ov.skills.clickRelease') : t('ov.skills.clickFilter')}</span>
          </div>
        </div>,
        document.body,
      )
    })()

    return (
      <TallyCard
        title={t('stats.skills')}
        scope={props.scope}
        summary={t('ov.skills.summary', { skills: fmt(stats.length), loads: fmt(total) })}
      >
        {!pinnedRowVisible && detailBlock}
        {stats.length === 0 ? (
          props.pending === true
            ? <SkeletonRows rows={6} className="damping-context-ov-tallies-skel" />
            : <div className="damping-context-empty">{t('ov.skills.empty')}</div>
        ) : (
          <div className="damping-context-ov-tallies" role="group" aria-label={t('stats.skills')}>
            {stats.slice(0, maxRows).map((s) => {
              const color = skillColorOf(s.name)
              const pinned = props.selected === s.name
              const rowButton = (
                <TallyRow
                  name={s.name}
                  count={fmt(s.n)}
                  share={shareOf(s.n, max)}
                  color={color}
                  selected={pinned}
                  describedBy={hoverRow?.name === s.name ? TIP_ID : undefined}
                  onSelect={() => { props.onSelect?.(pinned ? null : s.name) }}
                  onAnchor={(el) => {
                    const r = el.getBoundingClientRect()
                    setHoverRow({ name: s.name, rect: { left: r.left, top: r.top, width: r.width, bottom: r.bottom } })
                  }}
                  onRelease={() => { setHoverRow(null) }}
                />
              )
              return pinned
                ? <div key={s.name} className="damping-context-ov-skill-unit">{rowButton}{detailBlock}</div>
                : <Fragment key={s.name}>{rowButton}</Fragment>
            })}
            {stats.length > maxRows && (
              <div className="damping-context-ov-tally-more">{t('ov.skills.more', { n: stats.length - maxRows })}</div>
            )}
          </div>
        )}
        {hoverTip}
      </TallyCard>
    )
  }
}
