import { pathPartsOf } from '../core/workspace-path'
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentType, type ReactElement } from 'react'
import {
  absPathOf, baseNameOf, displayPathOf, displayStyleOf, glyphOf, mergeByDisplay,
  surfaceSeqOf, totalsOf, type FileActivity, type FileEntry, type FileOp, type FileOpKind,
} from '../client/context-file-activity'
import type { ContextSettings, DefaultFileSort } from '../client/context-settings'
import type { DetailState } from '../client/context-timeline-source'
import type { ViewKit } from '../client/context-viewkit'
import { IconWorkspaceTree } from './primitives'
import { ClearableInput } from './clearable-input'
import { makeDetailNote } from './detail-note'
import { LoadingLane } from './skeleton'
import { useSurfaceWindow } from '../hook/use-row-window'
import { remoteStateOf } from '../hook/use-remote-state'

export type FileFilter = 'all' | FileOpKind | 'image'

const FILE_ROW_ESTIMATE = 30
const rowEstimateSize = (): number => FILE_ROW_ESTIMATE

function slashPartsOf(path: string): { directory: string; name: string } {
  const trimmed = path.endsWith('/') ? path.slice(0, -1) : path
  const cut = trimmed.lastIndexOf('/')
  return cut >= 0
    ? { directory: trimmed.slice(0, cut + 1), name: trimmed.slice(cut + 1) }
    : { directory: '', name: trimmed }
}

export interface FileCardProps {
  activity: FileActivity
  workspace?: string
  filterFocus?: FileFilter | null
  onFilterFocusHandled?: () => void
  onPreview?: (entry: FileEntry) => boolean
  onOpen?: (absPath: string) => void
  onLocate?: (op: FileOp) => void
  stampOf?: (seq: number) => { turn: number; step: number } | null
  state?: DetailState
  onRetry?: () => void
}

export function makeFileCard(kit: ViewKit, settings: ContextSettings): ComponentType<FileCardProps> {
  const { t, fmt, fmtTime } = kit
  const DetailNote = makeDetailNote(kit)

  function matches(e: FileEntry, f: FileFilter): boolean {
    if (f === 'all') return true
    if (f === 'image') return e.form === 'image'
    if (f === 'read') return e.reads > 0
    if (f === 'write') return e.writes > 0
    return e.searches > 0
  }

  function DeltaPair(props: { added: number; removed: number }): ReactElement {
    return (
      <span className="damping-context-fa-delta">
        {props.added > 0 ? <span className="damping-context-fa-up">{`+${fmt(props.added)}`}</span> : null}
        {props.removed > 0 ? <span className="damping-context-fa-down">{`−${fmt(props.removed)}`}</span> : null}
      </span>
    )
  }

  return memo((props: FileCardProps): ReactElement => {
    kit.useLocaleTick()
    const { activity } = props
    const [filter, setFilter] = useState<FileFilter>('all')
    const [sort, setSort] = useState<DefaultFileSort>(() => settings.defaultFileSort())
    const [query, setQuery] = useState('')
    const [openPath, setOpenPath] = useState<string | null>(null)
    const listRef = useRef<HTMLDivElement | null>(null)
    const idBase = useId()

    const filterFocus = props.filterFocus
    useEffect(() => {
      if (filterFocus === null || filterFocus === undefined) return
      setFilter(filterFocus)
      setQuery('')
      setOpenPath(null)
      if (props.onFilterFocusHandled !== undefined) props.onFilterFocusHandled()
    }, [filterFocus, props.onFilterFocusHandled])

    const workspace = props.workspace
    const displayOf = useCallback(
      (e: FileEntry): string => (e.pattern === true ? e.path : displayPathOf(e.path, workspace)),
      [workspace],
    )
    const entries = useMemo(() => mergeByDisplay(activity.entries, workspace), [activity.entries, workspace])
    const matched = useMemo(() => {
      const needle = query.trim().toLowerCase()
      if (needle === '') return entries
      return entries.filter(e => displayOf(e).toLowerCase().includes(needle))
    }, [displayOf, entries, query])
    const shown = useMemo(() => {
      const byLatest = (a: FileEntry, b: FileEntry): number => (b.ops[0]?.seq ?? 0) - (a.ops[0]?.seq ?? 0)
      const byPath = (a: FileEntry, b: FileEntry): number => (a.path < b.path ? -1 : 1)
      const linesOf = (e: FileEntry): number => e.added + e.removed
      const keyOf = (e: FileEntry): number =>
        filter === 'read' ? e.reads : filter === 'write' ? e.writes : filter === 'search' ? e.searches : e.ops.length
      const byName = (a: FileEntry, b: FileEntry): number => {
        const an = baseNameOf(displayOf(a))
        const bn = baseNameOf(displayOf(b))
        return an !== bn ? (an < bn ? -1 : 1) : byPath(a, b)
      }
      const byVolume = (key: (e: FileEntry) => number, tie: (a: FileEntry, b: FileEntry) => number) =>
        (a: FileEntry, b: FileEntry): number => key(b) - key(a) || tie(a, b)
      const comparators: Record<DefaultFileSort, (a: FileEntry, b: FileEntry) => number> = {
        count: byVolume(keyOf, byLatest),
        lines: byVolume(linesOf, byPath),
        latest: byLatest,
        name: byName,
        path: byPath,
      }
      return matched.filter(e => matches(e, filter)).sort(comparators[sort])
    }, [displayOf, filter, matched, sort])
    const matchedTotals = useMemo(() => totalsOf(matched), [matched])
    const shownTotals = useMemo(() => totalsOf(shown), [shown])
    const getKey = useCallback((index: number): string => shown[index].path, [shown])
    const scope = useSurfaceWindow(listRef, { count: shown.length, getKey, estimateSize: rowEstimateSize, overscan: 240, seed: 10 })
    const remote = remoteStateOf(entries.length, props.state, props.onRetry)
    const chips: { key: FileFilter; files: number; ops: number }[] = [
      { key: 'all', files: matched.length, ops: matchedTotals.read.ops + matchedTotals.write.ops + matchedTotals.search.ops },
      { key: 'read', files: matchedTotals.read.files, ops: matchedTotals.read.ops },
      { key: 'write', files: matchedTotals.write.files, ops: matchedTotals.write.ops },
      { key: 'search', files: matchedTotals.search.files, ops: matchedTotals.search.ops },
      { key: 'image', files: matchedTotals.image.files, ops: matchedTotals.image.ops },
    ]
    const bodyIdOf = (index: number): string => `${idBase}-${index}`

    const opLine = (op: FileOp): ReactElement => {
      const stamp = props.stampOf?.(surfaceSeqOf(op)) ?? null
      const stampText = stamp !== null ? t('browser.stepAt', { t: stamp.turn, s: stamp.step }) : null
      const timeText = op.time !== undefined ? fmtTime(op.time) : null
      return (
        <>
          <span className="damping-context-fa-op-tool" title={op.tool}>{op.tool}</span>
          {op.detail !== undefined ? <span className="damping-context-fa-op-detail">{op.detail}</span> : null}
          {op.hits !== undefined ? <span className="damping-context-fa-op-detail">{t('files.hits', { n: fmt(op.hits) })}</span> : null}
          {op.detail === undefined && op.hits === undefined && op.program !== undefined
            ? <span className="damping-context-fa-op-detail">{op.program}</span>
            : null}
          <span className="damping-context-fa-op-meta">
            {op.read !== undefined
              ? (
                <span
                  className="damping-context-fa-read"
                  title={'est' in op.read
                    ? t('files.readEst')
                    : t('files.readTip', { a: fmt(op.read.start), b: fmt(op.read.start + op.read.count - 1) })}
                >
                  {('est' in op.read ? '≈' : '>>') + fmt(op.read.count)}
                </span>
              )
              : null}
            {op.added + op.removed > 0 ? <DeltaPair added={op.added} removed={op.removed} /> : null}
            {op.err ? <span className="damping-context-br-err-dot" title={t('node.failed')} /> : null}
            <span
              className="damping-context-fa-op-time"
              title={stamp !== null ? t('browser.stepAtTip', { t: stamp.turn, s: stamp.step }) : undefined}
            >
              {[stampText, timeText].filter(part => part !== null).join(' · ') || '—'}
            </span>
          </span>
        </>
      )
    }

    return (
      <div className="damping-context-card damping-context-fa-card damping-context-col damping-context-u-flex-1 damping-context-u-minw-360">
        <div className="damping-context-card-title">
          <span className="damping-context-card-title-text">
            <IconWorkspaceTree size={14} />
            {t('files.title')}
          </span>
          <span className="damping-context-fa-meta">
            <span>{t(shown.length === 1 ? 'files.file' : 'files.files', { n: shown.length })}</span>
            {shownTotals.added + shownTotals.removed > 0 ? (
              <span className="damping-context-fa-meta-delta damping-context-group-tip">
                <DeltaPair added={shownTotals.added} removed={shownTotals.removed} />
                <span className="damping-context-tip damping-context-fa-meta-tip damping-context-u-group-tip-opacity" role="tooltip">{t('files.deltaTip')}</span>
              </span>
            ) : null}
          </span>
          <div className="damping-context-gran damping-context-fa-chips damping-context-u-card380-flex-wrap">
            {chips.map(c => (
              <button
                key={c.key}
                type="button"
                className={`damping-context-gran-btn${filter === c.key ? ' damping-context-gran-on' : ''}${c.key === 'image' ? '' : ` damping-context-fa-chip-${c.key}`}`}
                aria-pressed={filter === c.key}
                title={t('files.chipTip', { files: c.files, ops: c.ops })}
                onClick={() => { setFilter(cur => (cur === c.key ? 'all' : c.key)) }}
              >
                {t(`files.kind.${c.key}`)}
                <b className="damping-context-fa-n">{fmt(c.ops)}</b>
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="damping-context-fa-ctl">
            <ClearableInput
              className="damping-context-fa-search"
              value={query}
              placeholder={t('files.search')}
              clearLabel={t('field.clear')}
              onChange={setQuery}
            />
            <span className="damping-context-gran damping-context-fa-sort" role="group" title={t('files.sortTip')}>
              {(['count', 'lines', 'latest', 'path', 'name'] as const).map(k => (
                <button
                  key={k}
                  type="button"
                  className={`damping-context-gran-btn${sort === k ? ' damping-context-gran-on' : ''}`}
                  aria-pressed={sort === k}
                  onClick={() => { setSort(k) }}
                >
                  {t(`files.sort.${k}`)}
                </button>
              ))}
            </span>
          </div>
          {remote.kind === 'loading' ? (
            <LoadingLane />
          ) : remote.kind === 'failed' ? (
            <DetailNote state="failed" onRetry={remote.retry} className="damping-context-empty damping-context-lane" />
          ) : shown.length === 0 ? (
            <div className="damping-context-empty damping-context-lane">{t(entries.length === 0 ? 'files.empty' : 'files.noMatch')}</div>
          ) : (
            <div className="damping-context-fa-list" ref={listRef} onKeyDown={scope.onKeyDown}>
              {scope.topPad > 0
                ? <div className="damping-context-row-pad" style={{ height: scope.topPad }} aria-hidden="true" />
                : null}
              {shown.slice(scope.from, scope.to + 1).map((e, i) => {
                const index = scope.from + i
                const open = openPath === e.path
                const alt = index % 2 === 0
                const display = displayOf(e)
                const windows = e.pattern !== true && displayStyleOf(e.path, workspace) === 'windows'
                const { directory: dir, name: base } = windows || !display.includes('\\')
                  ? pathPartsOf(display)
                  : slashPartsOf(display)
                const glyph = glyphOf(e.path, e.form)
                const abs = e.pattern === true ? undefined : absPathOf(e.path, workspace)
                const previewable = props.onPreview !== undefined && e.pattern !== true && e.form !== 'dir'
                const openable = previewable || (abs !== undefined && props.onOpen !== undefined)
                const bodyId = bodyIdOf(index)
                return (
                  <div key={e.path} className="damping-context-fa-slot" ref={scope.measure(e.path)}>
                    <div className={`damping-context-fa-item${open ? ' damping-context-fa-item-on' : ''}${alt ? ' damping-context-fa-item-alt' : ''}`}>
                      <div
                        className="damping-context-fa-row damping-context-u-hover-bg-hover damping-context-u-card380-flex-wrap"
                        title={e.path}
                        onClick={() => { setOpenPath(open ? null : e.path) }}
                      >
                        <button
                          type="button"
                          className="damping-context-fa-toggle"
                          tabIndex={scope.tabIndexFor(e.path)}
                          aria-expanded={open}
                          {...(open ? { 'aria-controls': bodyId } : {})}
                          aria-label={t(open ? 'fleet.collapse' : 'fleet.expand')}
                          onClick={(ev) => {
                            ev.stopPropagation()
                            setOpenPath(open ? null : e.path)
                          }}
                        >
                          <span className={`damping-context-br-chev${open ? ' damping-context-br-chev-on' : ''}`} />
                          <span className="damping-context-fa-form" title={t(glyph.tip)}>
                            {glyph.color !== undefined
                              ? (
                                <span className="damping-context-fa-lang" style={{ background: glyph.color, color: glyph.text }}>
                                  {glyph.glyph}
                                </span>
                              )
                              : glyph.glyph}
                          </span>
                        </button>
                        <span className="damping-context-fa-path damping-context-u-flex-1 damping-context-u-card380-basis-46">
                          {dir !== '' ? <em>{dir}</em> : null}
                          {openable
                            ? (
                              <button
                                type="button"
                                className="damping-context-fa-file damping-context-u-hover-underline"
                                title={t(previewable ? 'files.preview' : 'files.open')}
                                aria-label={`${t(previewable ? 'files.preview' : 'files.open')} ${base}`}
                                onClick={(ev) => {
                                  ev.stopPropagation()
                                  if (previewable && props.onPreview?.(e) === true) return
                                  if (abs !== undefined) props.onOpen?.(abs)
                                }}
                              >
                                {base}
                              </button>
                            )
                            : <b>{base}</b>}
                        </span>
                        {e.reads > 0 ? (
                          <span className="damping-context-fa-badge damping-context-fa-b-read" title={t('files.kind.read')}><i />{fmt(e.reads)}</span>
                        ) : null}
                        {e.writes > 0 ? (
                          <span className="damping-context-fa-badge damping-context-fa-b-write" title={t('files.kind.write')}><i />{fmt(e.writes)}</span>
                        ) : null}
                        {e.searches > 0 ? (
                          <span className="damping-context-fa-badge damping-context-fa-b-search" title={t('files.kind.search')}><i />{fmt(e.searches)}</span>
                        ) : null}
                        {e.added + e.removed > 0 ? <DeltaPair added={e.added} removed={e.removed} /> : null}
                        {e.ops[0]?.time !== undefined
                          ? <span className="damping-context-fa-time">{fmtTime(e.ops[0].time)}</span>
                          : null}
                      </div>
                      {open ? (
                        <div className="damping-context-fa-ops" id={bodyId}>
                          {e.ops.map((op, opIndex) => {
                            const onLocate = props.onLocate
                            const key = `${op.seq}:${opIndex}`
                            return onLocate !== undefined
                              ? (
                                <button
                                  key={key}
                                  type="button"
                                  className="damping-context-fa-op damping-context-fa-op-link damping-context-u-hover-bg-hover"
                                  title={t('files.locate')}
                                  onClick={() => { onLocate(op) }}
                                >
                                  {opLine(op)}
                                </button>
                              )
                              : <div key={key} className="damping-context-fa-op">{opLine(op)}</div>
                          })}
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
              {scope.bottomPad > 0
                ? <div className="damping-context-row-pad" style={{ height: scope.bottomPad }} aria-hidden="true" />
                : null}
            </div>
          )}
        </div>
      </div>
    )
  })
}
