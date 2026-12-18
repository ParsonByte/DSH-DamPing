import { HANDOFF_CLIENT_TIMEOUT_MS, parseHandoffExtra } from '../core/handoff'
import type { Translate } from '../i18n/messages'
import type {
  ClientCtx,
  SourcePickOutcome,
  SubmitEnvelope,
  TriggerCandidate,
  TriggerCommandClaim,
} from './context-services'
import { handoffErrorKey, requestHandoff } from './handoff-client'
import { handoffStoreOf, type HandoffStore } from './handoff-store'
import { clientLanguageFor } from './locale-language'
import { openSessionVia } from './context-dsh-faces'

export const HANDOFF_AUTO_OPEN_DELAY_MS = 1_500

function newHandoffId(): string {
  const cryptoApi = globalThis.crypto
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID()
  return `handoff-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function handoffTokenOf(line: string): string | undefined {
  const trimmed = line.trim()
  if (trimmed === '/handoff') return '/handoff '
  if (!trimmed.startsWith('/handoff')) return undefined
  const next = trimmed.charAt('/handoff'.length)
  if (next === ' ' || next === '\t' || next === '\n' || next === '\r') return '/handoff '
  return undefined
}

export function handoffCandidate(t: Translate): TriggerCandidate {
  return {
    name: 'handoff',
    label: t('handoff.command.label'),
    description: t('handoff.command.desc'),
    section: t('cmd.section'),
  }
}

export function handoffClaim(
  ctx: ClientCtx,
  t: Translate,
  sessionId: string,
  token: string,
): TriggerCommandClaim {
  return {
    name: 'handoff',
    token,
    hint: t('handoff.command.hint'),
    async submit(args, _actx, attachments) {
      if (attachments.length > 0) return { kind: 'error', text: t('handoff.errorAttachments') }
      const extra = parseHandoffExtra(args)
      if (extra === null) return { kind: 'error', text: t('handoff.errorExtra') }
      const controller = new AbortController()
      const store = handoffStoreOf(sessionId)
      const attempt = store.begin(() => { controller.abort() })
      if (attempt === null) return { kind: 'error', text: t('handoff.errorBusy') }
      const language = clientLanguageFor(ctx)
      const handoffId = store.ensureAttemptId(JSON.stringify([extra, language]), newHandoffId)
      let timedOut = false
      const timer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, HANDOFF_CLIENT_TIMEOUT_MS)
      try {
        const result = await requestHandoff(
          sessionId, extra, handoffId, language, controller.signal,
        )
        if (!store.isCurrent(attempt)) {
          return {
            kind: 'error',
            text: t(controller.signal.aborted ? 'handoff.errorCancelled' : 'handoff.error'),
          }
        }
        // Let the success result be visible for a moment, then switch on our
        // own. The dialog stays as the fallback when navigation is unavailable.
        store.open(result)
        setTimeout(() => {
          const current = store.getSnapshot()
          if (current.status !== 'open' || current.result?.sessionId !== result.sessionId) return
          if (openSessionVia(ctx, result.sessionId)) store.close()
        }, HANDOFF_AUTO_OPEN_DELAY_MS)
        return { kind: 'success' }
      } catch (error) {
        if (store.isCurrent(attempt)) store.close()
        return {
          kind: 'error',
          text: t(timedOut
            ? 'handoff.errorTimeout'
            : controller.signal.aborted ? 'handoff.errorCancelled' : handoffErrorKey(error)),
        }
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

export function openHandoffResult(ctx: ClientCtx, store: HandoffStore, newSessionId: string): boolean {
  const opened = openSessionVia(ctx, newSessionId)
  if (opened) store.close()
  return opened
}

export async function matchHandoffEnter(
  ctx: ClientCtx,
  t: Translate,
  session: { sessionId: string },
  line: string,
  envelope: SubmitEnvelope,
): Promise<SourcePickOutcome> {
  const token = handoffTokenOf(line)
  if (token === undefined) return undefined
  if (envelope.attachments > 0) throw new Error(t('handoff.errorAttachments'))
  return { claim: handoffClaim(ctx, t, session.sessionId, token) }
}
