
import { parseRecapScopeText, type RecapLanguage } from '../core/recap'
import type { Translate } from '../i18n/messages'
import { clientLanguageFor } from './locale-language'
import { recapStoreOf } from './recap-store'
import type {
  ClientCtx,
  SessionsFace,
  SourcePickOutcome,
  SubmitEnvelope,
  TriggerCandidate,
  TriggerCommandClaim,
} from './context-services'

interface ConversationFace {
  input?: { for?(actx: unknown): { focus?(): void } }
}

export function recapLanguageFor(ctx: ClientCtx): RecapLanguage {
  return clientLanguageFor(ctx)
}

export function focusRecapComposer(ctx: ClientCtx, sessionId: string): void {
  try {
    const sessions = ctx.get('sessions') as SessionsFace | undefined
    const conversation = ctx.get('conversation') as ConversationFace | undefined
    const actx = sessions?.scope(sessionId)
    if (actx === undefined) return
    const input = conversation?.input?.for?.(actx)
    input?.focus?.()
  } catch {
    // The overlay can finish closing after its plugin context is replaced.
    return
  }
}

export function recapTokenOf(line: string): string | undefined {
  const trimmed = line.trim()
  if (trimmed === '/recap') return '/recap '
  if (!trimmed.startsWith('/recap')) return undefined
  const next = trimmed.charAt('/recap'.length)
  if (next === ' ' || next === '\t' || next === '\n' || next === '\r') return '/recap '
  return undefined
}

export function recapClaim(
  ctx: ClientCtx,
  t: Translate,
  sessionId: string,
  token: string,
): TriggerCommandClaim {
  const language = recapLanguageFor(ctx)
  return {
    name: 'recap',
    token,
    hint: t('recap.command.hint'),
    async submit(args, _actx, attachments) {
      if (attachments.length > 0) return { kind: 'error', text: t('recap.errorAttachments') }
      const scope = parseRecapScopeText(args)
      if (scope === null) return { kind: 'error', text: t('recap.errorTurns') }
      recapStoreOf(sessionId).open(scope, language)
      return { kind: 'success' }
    },
  }
}

export function recapCandidate(t: Translate): TriggerCandidate {
  return {
    name: 'recap',
    label: t('recap.command.label'),
    description: t('recap.command.desc'),
    section: t('cmd.section'),
  }
}

export async function matchRecapEnter(
  ctx: ClientCtx,
  t: Translate,
  session: { sessionId: string },
  line: string,
  envelope: SubmitEnvelope,
): Promise<SourcePickOutcome> {
  const token = recapTokenOf(line)
  if (token === undefined) return undefined
  if (envelope.attachments > 0) throw new Error(t('recap.errorAttachments'))
  return { claim: recapClaim(ctx, t, session.sessionId, token) }
}
