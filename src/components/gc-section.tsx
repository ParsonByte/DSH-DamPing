import {
  useEffect, useRef, useState,
  type ComponentType, type ReactNode,
} from 'react'
import type { GcReport } from '../core/gc'
import {
  formatGcBytes,
  formatGcShare,
  gcBarWidth,
  gcErrorText,
  gcFailureText,
  requestGcClean,
  requestGcScan,
} from '../core/gc-control'
import { formatCount } from '../core/overview-control'
import type { Translate } from '../core/types'
import {
  IconAgentsOutlineRegular,
  IconArchiveOutlineRegular,
  IconCheckCircleOutlineRegular,
  IconClockOutlineRegular,
  IconCodeOutlineRegular,
  IconCordisPluginOutlineRegular,
  IconCubeOutlineRegular,
  IconDatabaseOutlineRegular,
  IconDeliverDocRegular,
  IconFilesDiffOutlineRegular,
  IconFolderOpenRegular,
  IconGaugeOutlineRegular,
  IconInfoOutlineRegular,
  IconLayersOutlineRegular,
  IconListPenOutlineRegular,
  IconPaperclipOutlineRegular,
  IconPlayOutlineRegular,
  IconQueueOutlineRegular,
  IconRefreshOutlineRegular,
  IconScreenshotOutlineRegular,
  IconSkillOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconSpeakerOutlineRegular,
  IconTrashOutlineRegular,
  IconWarningTriangleOutlineRegular,
  type IconProps,
} from './ui-kit'

type GcIconComponent = ComponentType<IconProps>
type GcBreakdown = 'categories' | 'types'

const CATEGORY_KEYS: ReadonlyMap<string, string> = new Map([
  ['sessions', 'gc.cat.sessions'],
  ['attachments', 'gc.cat.attachments'],
  ['cache', 'gc.cat.cache'],
  ['logs', 'gc.cat.logs'],
  ['storages', 'gc.cat.storages'],
  ['profiles', 'gc.cat.profiles'],
  ['plugins', 'gc.cat.plugins'],
  ['state', 'gc.cat.state'],
  ['skills', 'gc.cat.skills'],
  ['notes', 'gc.cat.notes'],
  ['llm-deepseek', 'gc.cat.llmDeepseek'],
  ['root', 'gc.cat.root'],
])

const TYPE_KEYS: ReadonlyMap<string, string> = new Map([
  ['image', 'gc.type.image'],
  ['session', 'gc.type.session'],
  ['archive', 'gc.type.archive'],
  ['video', 'gc.type.video'],
  ['audio', 'gc.type.audio'],
  ['document', 'gc.type.document'],
  ['data', 'gc.type.data'],
  ['code', 'gc.type.code'],
  ['config', 'gc.type.config'],
  ['text', 'gc.type.text'],
  ['binary', 'gc.type.binary'],
  ['other', 'gc.type.other'],
])

const BUCKET_KEYS: ReadonlyMap<string, string> = new Map([
  ['cache', 'gc.bucket.cache'],
  ['logs', 'gc.bucket.logs'],
  ['temp', 'gc.bucket.temp'],
  ['orphans', 'gc.bucket.orphans'],
])

const BUCKET_HINT_KEYS: ReadonlyMap<string, string> = new Map([
  ['cache', 'gc.bucketHint.cache'],
  ['logs', 'gc.bucketHint.logs'],
  ['temp', 'gc.bucketHint.temp'],
  ['orphans', 'gc.bucketHint.orphans'],
])

const CATEGORY_ICONS: ReadonlyMap<string, GcIconComponent> = new Map([
  ['sessions', IconQueueOutlineRegular],
  ['attachments', IconPaperclipOutlineRegular],
  ['cache', IconClockOutlineRegular],
  ['logs', IconListPenOutlineRegular],
  ['storages', IconLayersOutlineRegular],
  ['profiles', IconCubeOutlineRegular],
  ['plugins', IconCordisPluginOutlineRegular],
  ['state', IconGaugeOutlineRegular],
  ['skills', IconSkillOutlineRegular],
  ['notes', IconListPenOutlineRegular],
  ['llm-deepseek', IconAgentsOutlineRegular],
  ['root', IconFolderOpenRegular],
])

const TYPE_ICONS: ReadonlyMap<string, GcIconComponent> = new Map([
  ['image', IconScreenshotOutlineRegular],
  ['session', IconQueueOutlineRegular],
  ['archive', IconArchiveOutlineRegular],
  ['video', IconPlayOutlineRegular],
  ['audio', IconSpeakerOutlineRegular],
  ['document', IconDeliverDocRegular],
  ['data', IconDatabaseOutlineRegular],
  ['code', IconCodeOutlineRegular],
  ['config', IconSlidersTwoOutlineRegular],
  ['text', IconListPenOutlineRegular],
  ['binary', IconCubeOutlineRegular],
  ['other', IconFilesDiffOutlineRegular],
])

const BUCKET_ICONS: ReadonlyMap<string, GcIconComponent> = new Map([
  ['cache', IconClockOutlineRegular],
  ['logs', IconListPenOutlineRegular],
  ['temp', IconTrashOutlineRegular],
  ['orphans', IconPaperclipOutlineRegular],
])

interface GcViewState {
  readonly phase: 'loading' | 'ready' | 'failed'
  readonly report: GcReport | null
  readonly error: string
  readonly stale: boolean
  readonly notice: string
  readonly noticeDetail: string
  readonly noticeError: boolean
  readonly confirming: boolean
  readonly busy: boolean
  readonly scanning: boolean
  readonly focusRescan: boolean
}

const INITIAL_STATE: GcViewState = {
  phase: 'loading',
  report: null,
  error: '',
  stale: false,
  notice: '',
  noticeDetail: '',
  noticeError: false,
  confirming: false,
  busy: false,
  scanning: false,
  focusRescan: false,
}

function labelOf(keys: ReadonlyMap<string, string>, id: string, t: Translate): string {
  const key = keys.get(id)
  return key === undefined ? id : t(key)
}

function iconOf(keys: ReadonlyMap<string, GcIconComponent>, id: string, fallback: GcIconComponent): GcIconComponent {
  return keys.get(id) ?? fallback
}

export interface GcSectionProps {
  readonly t: Translate
}

export interface GcSettingsIconProps {
  readonly size?: number
}

export function GcSettingsIcon({ size = 16 }: GcSettingsIconProps): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2.4" y="4.2" width="11.2" height="7.6" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M2.4 9.1h11.2" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="11.9" cy="10.4" r="0.8" fill="currentColor" />
    </svg>
  )
}

export function GcSection({ t }: GcSectionProps): ReactNode {
  const [breakdown, setBreakdown] = useState<GcBreakdown>('categories')
  const [state, setState] = useState<GcViewState>(INITIAL_STATE)
  const alive = useRef(true)
  const cancelRef = useRef<HTMLButtonElement | null>(null)
  const rescanRef = useRef<HTMLButtonElement | null>(null)
  const cleanRef = useRef<HTMLButtonElement | null>(null)
  const wasConfirming = useRef(false)

  const patch = (next: Partial<GcViewState>): void => {
    setState(previous => ({ ...previous, ...next }))
  }

  useEffect(() => {
    alive.current = true
    requestGcScan().then((report) => {
      if (!alive.current) return
      patch({ phase: 'ready', report, error: '', stale: false })
    }).catch((error: unknown) => {
      if (!alive.current) return
      patch({ phase: 'failed', error: gcErrorText(error, 'scan', t) })
    })
    return () => { alive.current = false }
  }, [])

  // Focusing Cancel first keeps a held Enter from deleting anything; leaving confirmation returns to Clean.
  useEffect(() => {
    if (state.confirming) {
      wasConfirming.current = true
      cancelRef.current?.focus()
      return
    }
    if (!wasConfirming.current) return
    wasConfirming.current = false
    cleanRef.current?.focus()
  }, [state.confirming])

  useEffect(() => {
    if (!state.focusRescan) return
    rescanRef.current?.focus()
    patch({ focusRescan: false })
  }, [state.focusRescan])

  const rescan = (): void => {
    patch({ scanning: true, notice: '', noticeDetail: '' })
    requestGcScan().then((report) => {
      if (!alive.current) return
      patch({ scanning: false, phase: 'ready', report, error: '', stale: false })
    }).catch((error: unknown) => {
      if (!alive.current) return
      const message = gcErrorText(error, 'scan', t)
      if (state.report === null) {
        patch({ scanning: false, phase: 'failed', error: message })
        return
      }
      patch({
        scanning: false,
        stale: true,
        notice: t('gc.scanFailed', { message }),
        noticeDetail: '',
        noticeError: true,
      })
    })
  }

  const clean = (): void => {
    patch({ busy: true, confirming: false, notice: '', noticeDetail: '' })
    requestGcClean().then((result) => {
      if (!alive.current) return
      const failures = result.failed
      const first = failures[0]
      const size = formatGcBytes(result.freed.bytes)
      const count = formatCount(result.freed.files)
      patch({
        busy: false,
        phase: 'ready',
        stale: false,
        report: result.scan,
        notice: failures.length > 0
          ? t('gc.cleanedWithFailures', { size, count, failed: formatCount(failures.length) })
          : t('gc.cleaned', { size, count }),
        noticeDetail: first === undefined
          ? ''
          : t('gc.failureDetail', { reason: gcFailureText(first.reason, t) }),
        noticeError: failures.length > 0,
        focusRescan: true,
      })
    }).catch((error: unknown) => {
      if (!alive.current) return
      patch({
        busy: false,
        notice: t('gc.cleanFailed', { message: gcErrorText(error, 'clean', t) }),
        noticeDetail: '',
        noticeError: true,
        focusRescan: true,
      })
    })
  }

  const report = state.report
  const header = (
    <div className="damping-gc-header">
      <div className="damping-gc-header-copy">
        <h2 className="damping-gc-heading">{t('gc.title')}</h2>
        <p className="damping-gc-intro">{t('gc.intro')}</p>
      </div>
      {state.phase !== 'loading' ? (
        <button
          ref={rescanRef}
          type="button"
          className="damping-gc-btn damping-gc-btn-ghost"
          disabled={state.busy || state.scanning || state.confirming}
          onClick={rescan}
        >
          <IconRefreshOutlineRegular size={15} />
          <span>{state.scanning ? t('gc.scanning') : t(report === null ? 'gc.retry' : 'gc.rescan')}</span>
        </button>
      ) : null}
    </div>
  )

  if (state.phase === 'loading') {
    return (
      <div className="damping-gc-section">
        {header}
        <p className="damping-gc-notice" role="status">
          <IconClockOutlineRegular size={14} />
          <span>{t('gc.scanning')}</span>
        </p>
      </div>
    )
  }

  if (report === null) {
    return (
      <div className="damping-gc-section">
        {header}
        <p className="damping-gc-notice is-error" role="alert">
          <IconWarningTriangleOutlineRegular size={14} />
          <span>{t('gc.scanFailed', { message: state.error })}</span>
        </p>
      </div>
    )
  }

  const byCategory = breakdown === 'categories'
  const rows = report[breakdown].filter(row => row.bytes > 0)
  const garbage = report.garbage
  const bucketRows = garbage.buckets.filter(bucket => bucket.bytes > 0)
  const total = report.total.bytes
  const reclaimable = formatGcBytes(garbage.bytes)
  const fallbackTypeIcon = IconFilesDiffOutlineRegular

  const summary = (
    <div className="damping-gc-card damping-gc-summary" aria-busy={state.scanning}>
      <div className="damping-gc-metrics">
        <div className="damping-gc-stat">
          <div className="damping-gc-stat-label"><GcSettingsIcon size={14} /><span>{t('gc.total')}</span></div>
          <div className="damping-gc-stat-value">{formatGcBytes(report.total.bytes)}</div>
          <div className="damping-gc-stat-sub">{t('gc.files', { count: formatCount(report.total.files) })}</div>
        </div>
        <div className="damping-gc-stat">
          <div className="damping-gc-stat-label"><IconRefreshOutlineRegular size={14} /><span>{t('gc.garbage')}</span></div>
          <div className="damping-gc-stat-value">{reclaimable}</div>
          <div className="damping-gc-stat-sub">{t('gc.garbageShare', { percent: formatGcShare(garbage.bytes, total) })}</div>
        </div>
      </div>
      <div className="damping-gc-meter" aria-hidden="true">
        <span className="damping-gc-meter-fill" style={{ width: gcBarWidth(garbage.bytes, total) }} />
      </div>
      <div className="damping-gc-meta">
        <div className="damping-gc-path"><IconFolderOpenRegular size={13} /><code>{report.home}</code></div>
        <div className="damping-gc-time">
          <IconClockOutlineRegular size={13} />
          <span>{t(state.stale ? 'gc.staleAt' : 'gc.scannedAt', { time: new Date(report.generatedAt).toLocaleTimeString() })}</span>
        </div>
      </div>
    </div>
  )

  const distribution = (
    <section className="damping-gc-card damping-gc-panel" aria-label={t('gc.breakdown')}>
      <h3 className="damping-gc-panel-heading">{t('gc.breakdown')}</h3>
      <div className="damping-gc-switch" role="group" aria-label={t('gc.breakdown')}>
        {(['categories', 'types'] as const).map(mode => (
          <button
            key={mode}
            type="button"
            aria-pressed={mode === breakdown}
            onClick={() => { setBreakdown(mode) }}
          >
            {t(mode === 'categories' ? 'gc.categories' : 'gc.types')}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="damping-gc-empty"><IconInfoOutlineRegular size={14} /><span>{t('gc.breakdownEmpty')}</span></p>
      ) : (
        <ul className="damping-gc-rows" role="list" aria-label={t(byCategory ? 'gc.categories' : 'gc.types')}>
          {rows.map((row) => {
            const RowIcon = byCategory
              ? iconOf(CATEGORY_ICONS, row.id, fallbackTypeIcon)
              : iconOf(TYPE_ICONS, row.id, fallbackTypeIcon)
            return (
              <li key={row.id} className="damping-gc-row">
                <span className="damping-gc-row-icon"><RowIcon size={15} /></span>
                <span className="damping-gc-row-name">{labelOf(byCategory ? CATEGORY_KEYS : TYPE_KEYS, row.id, t)}</span>
                <span className="damping-gc-row-size">{formatGcBytes(row.bytes)}</span>
                <span className="damping-gc-row-share">{formatGcShare(row.bytes, total)}</span>
                <span className="damping-gc-row-track" aria-hidden="true">
                  <span className="damping-gc-row-fill" style={{ width: gcBarWidth(row.bytes, total) }} />
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )

  const confirmation = state.confirming ? (
    <div className="damping-gc-confirm">
      <span className="damping-gc-confirm-icon"><IconWarningTriangleOutlineRegular size={16} /></span>
      <div>
        <p className="damping-gc-confirm-title">{t('gc.confirmTitle')}</p>
        <p className="damping-gc-confirm-text">{t('gc.confirmHint')}</p>
      </div>
      <div className="damping-gc-confirm-actions">
        <button
          ref={cancelRef}
          type="button"
          className="damping-gc-btn damping-gc-btn-ghost"
          onClick={() => { patch({ confirming: false }) }}
        >
          {t('gc.cancel')}
        </button>
        <button type="button" className="damping-gc-btn damping-gc-btn-danger" onClick={clean}>
          <IconTrashOutlineRegular size={15} />
          <span>{t('gc.confirm', { size: reclaimable })}</span>
        </button>
      </div>
    </div>
  ) : null

  const cleanup = (
    <section className="damping-gc-card damping-gc-panel" aria-label={t('gc.garbageTitle')}>
      <h3 className="damping-gc-panel-heading">{t('gc.garbageTitle')}</h3>
      {bucketRows.length === 0 ? (
        <p className="damping-gc-empty"><IconCheckCircleOutlineRegular size={15} /><span>{t('gc.empty')}</span></p>
      ) : (
        <ul className="damping-gc-buckets" role="list">
          {bucketRows.map((bucket) => {
            const BucketIcon = iconOf(BUCKET_ICONS, bucket.id, IconFilesDiffOutlineRegular)
            return (
              <li key={bucket.id} className="damping-gc-bucket">
                <span className="damping-gc-bucket-icon"><BucketIcon size={15} /></span>
                <div className="damping-gc-bucket-main">
                  <div className="damping-gc-bucket-name">{labelOf(BUCKET_KEYS, bucket.id, t)}</div>
                  <div className="damping-gc-bucket-hint">{labelOf(BUCKET_HINT_KEYS, bucket.id, t)}</div>
                </div>
                <div className="damping-gc-bucket-size">
                  <div>{formatGcBytes(bucket.bytes)}</div>
                  <div className="damping-gc-bucket-count">{t('gc.files', { count: formatCount(bucket.files) })}</div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {garbage.orphanCheck !== 'ok' ? (
        <p className="damping-gc-inline-hint">
          <IconInfoOutlineRegular size={14} />
          <span>{t(garbage.orphanCheck === 'no-sessions' ? 'gc.orphanCheckNoSessions' : 'gc.orphanCheckOff')}</span>
        </p>
      ) : null}
      {garbage.bytes > 0 ? (
        <div className="damping-gc-clean-actions">
          <button
            ref={cleanRef}
            type="button"
            className="damping-gc-btn damping-gc-btn-primary"
            disabled={state.busy || state.scanning || state.confirming}
            aria-expanded={state.confirming}
            onClick={() => { patch({ confirming: true, notice: '', noticeDetail: '' }) }}
          >
            <IconTrashOutlineRegular size={15} />
            <span>{state.busy ? t('gc.cleaning') : t('gc.cleanWithSize', { size: reclaimable })}</span>
          </button>
        </div>
      ) : null}
      {confirmation}
    </section>
  )

  return (
    <div className="damping-gc-section">
      {header}
      {summary}
      <div className="damping-gc-status" role="status">
        {state.notice !== '' ? (
          <div className={'damping-gc-notice' + (state.noticeError ? ' is-error' : '')}>
            {state.noticeError
              ? <IconWarningTriangleOutlineRegular size={15} />
              : <IconCheckCircleOutlineRegular size={15} />}
            <div>
              <span>{state.notice}</span>
              {state.noticeDetail !== '' ? <div className="damping-gc-hint">{state.noticeDetail}</div> : null}
            </div>
          </div>
        ) : null}
      </div>
      <div className="damping-gc-content">
        {distribution}
        {cleanup}
      </div>
    </div>
  )
}
