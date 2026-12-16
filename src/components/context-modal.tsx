import { createElement as h, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import { providerModelLabelOf } from '../client/context-agent-tree'
import { makeAttachmentOpener } from '../client/context-attachment-source'
import { measureDock } from '../client/context-dock-measure'
import { headlineOf } from '../client/context-headline'
import { modalStoreOf, takePendingConsume } from '../client/context-modal-store'
import {
  contextBreakdownOf, contextPressureOf, conversationNodesOf, headersOf, imageLoaderOf,
  projectionOf, seatKeyOf, seatOf, sessionAddressOf, workspaceOf,
  type ClientCtx, type SessionStandardProps, type SessionsFace,
} from '../client/context-services'
import type { ContextSettings } from '../client/context-settings'
import { makeContentFetcher, makeHeaderFetcher, useHistoryFace } from '../client/context-history-page'
import { useSessionDetailWarm } from '../client/context-prefetch'
import { COLD_TIMELINE } from '../client/context-cold-timeline'
import { makeDeltaFetcher, useTimelineSource } from '../client/context-timeline-source'
import type { ViewKit } from '../client/context-viewkit'
import { makeContextBrowser } from './browser'
import { makeCurrentComposition } from './current-composition'
import { makeDetailNote } from './detail-note'
import { makeErrorBoundary } from './error-boundary'
import { useEscapeClose } from './escape-close'
import { makeLegend, makeStackedBar } from './stacked-bar'

export interface ContextModalProps extends SessionStandardProps {
  useContextModal?: (sel: (open: boolean) => boolean) => boolean
  warm?: boolean
}

type ModalSeat = NonNullable<ContextModalProps['useContextModal']>

const NO_MODAL: ModalSeat = () => false

export function makeContextModal(
  ctx: ClientCtx,
  kit: ViewKit,
  settings: ContextSettings,
): (props: ContextModalProps) => ReactElement | null {
  const { t } = kit
  const StackedBar = makeStackedBar(kit)
  const Legend = makeLegend(kit)
  const CurrentComposition = makeCurrentComposition(kit, StackedBar, Legend)
  const ContextBrowser = makeContextBrowser(kit, StackedBar, settings)
  const DetailNote = makeDetailNote(kit)
  const ErrorBoundary = makeErrorBoundary(t)

  function activeLocale(): string {
    const locale = ctx.locale
    /* v8 ignore next 1 */
    return typeof locale.getLocale === 'function' ? locale.getLocale().active : 'en'
  }

  function ContextModalGate(props: ContextModalProps): ReactElement | null {
    const warm = props.warm === true
    const open = seatOf(props.useContextModal, NO_MODAL)
    useSessionDetailWarm(warm ? props.sessionId : undefined, warm ? props.useProjection : undefined)
    return open(s => s) ? h(ContextModalBody, props) : null
  }

  function ContextModalBody(props: ContextModalProps): ReactElement {
    const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''
    const source = useTimelineSource(props)
    const data = source.data ?? COLD_TIMELINE
    const pressure = projectionOf(props, 'contextPressure', contextPressureOf)
    const breakdown = projectionOf(props, 'contextBreakdown', contextBreakdownOf)
    const headers = projectionOf(props, 'dampingContextHeaders', headersOf)
    const convNodes = conversationNodesOf(props)
    const [hoverCat, setHoverCat] = useState<string | null>(null)
    const [dock, setDock] = useState({ left: 0, right: 0 })
    const backdropRef = useRef<HTMLDivElement | null>(null)
    const surfaceRef = useRef<HTMLSpanElement | null>(null)
    const loadImage = useMemo(
      () => imageLoaderOf(ctx, sessionId !== '' ? sessionId : undefined),
      [ctx, sessionId],
    )
    const openAttachment = useMemo(
      () => makeAttachmentOpener(ctx, sessionId !== '' ? sessionId : undefined, workspaceOf(ctx, sessionId !== '' ? sessionId : undefined)),
      [ctx, sessionId],
    )

    const historyFace = useHistoryFace()

    const fetchContent = useMemo(
      () => (sessionId !== '' && historyFace !== undefined
        ? makeContentFetcher(() => sessionAddressOf(ctx, sessionId))
        : undefined),
      [ctx, sessionId, historyFace],
    )
    const fetchHeader = useMemo(
      () => (sessionId !== '' && historyFace !== undefined
        ? makeHeaderFetcher(() => sessionAddressOf(ctx, sessionId))
        : undefined),
      [ctx, sessionId, historyFace],
    )
    const fetchDelta = useMemo(
      () => (sessionId !== '' ? makeDeltaFetcher(sessionId) : undefined),
      [sessionId],
    )

    const close = useCallback(() => {
      if (sessionId === '') return
      modalStoreOf(sessionId).set(false)
      const guard = takePendingConsume(sessionId)
      const sessions = ctx.get('sessions') as SessionsFace | undefined
      if (guard === undefined || sessions === undefined) return
      const scope = sessions.scope(sessionId)
      if (scope !== undefined) scope.bail(scope, 'slash/input-consume-token', { guard })
    }, [ctx, sessionId])

    useEffect(() => {
      if (source.detailState === 'ready') source.ensurePart('nodes')
    }, [source.detailState, source.ensurePart])

    useEscapeClose(true, close)

    useLayoutEffect(() => {
      const dock = measureDock(surfaceRef.current)
      setDock({ left: dock.left, right: dock.right })
      if (dock.frame === null) return
      const observer = new MutationObserver(() => {
        const next = measureDock(surfaceRef.current)
        setDock({ left: next.left, right: next.right })
      })
      observer.observe(dock.frame, { attributes: true, attributeFilter: ['style'] })
      return () => { observer.disconnect() }
    }, [])

    const head = headlineOf(data, pressure, breakdown)
    const subtitle = providerModelLabelOf(data.provider, data.model, data.reasoningEffort)

    return (
      <>
        <span ref={surfaceRef} hidden />
        {createPortal(
          <div ref={backdropRef} className="damping-context-modal-backdrop" style={{ left: dock.left, right: dock.right }} onClick={close}>
            <div className="damping-context-modal-card damping-context-modal-fill" onClick={(ev) => { ev.stopPropagation() }}>
              <div className="damping-context-modal-head">
                <span className="damping-context-modal-title">{t('panel.title')}</span>
                <button className="damping-context-modal-close damping-context-u-hover-text-primary damping-context-u-hover-bg-hover" aria-label={t('cmd.close')} onClick={close}>×</button>
              </div>

              {source.detailState === 'failed' && source.data === null ? (
                <DetailNote state="failed" onRetry={source.retryDetail} />
              ) : (
                <div className="damping-context-modal-body">
                  <CurrentComposition
                    head={head}
                    subtitle={subtitle}
                    hoverKey={hoverCat}
                    onHoverKey={setHoverCat}
                  />
                  <ContextBrowser
                    data={data}
                    headers={headers}
                    convNodes={convNodes}
                    fetchContent={fetchContent}
                    fetchHeader={fetchHeader}
                    fetchDelta={fetchDelta}
                    loadImage={loadImage}
                    openAttachment={openAttachment}
                    hoverKey={hoverCat}
                    onHoverKey={setHoverCat}
                    detailState={source.detailState}
                    onDetailRetry={source.retryDetail}
                    locale={activeLocale()}
                    session={sessionId !== '' ? sessionId : undefined}
                  />
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
      </>
    )
  }

  return function ContextModal(props: ContextModalProps): ReactElement | null {
    const key = `${props.warm === true ? 'warm' : 'cold'}:${seatKeyOf(props)}`
    return h(ErrorBoundary, null, h(ContextModalGate, { ...props, key }))
  }
}
