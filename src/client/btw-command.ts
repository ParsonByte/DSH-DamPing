import { BTW_COMMAND, BTW_COMMAND_PATH } from '../core/btw'
import { BtwIcon } from '../components/icons'
import type { BtwStartResult } from './btw-native'
import type {
  SourcePickOutcome,
  SubmitEnvelope,
  TriggerCandidate,
  TriggerCommandClaim,
} from './context-services'
import type { Translate } from '../i18n/messages'

export interface BtwCommandController {
  start(sessionId: string, question: string): Promise<BtwStartResult>
}

export function btwTokenOf(line: string): string | undefined {
  const trimmed = line.trim()
  for (const base of [`/${BTW_COMMAND_PATH}`, `/${BTW_COMMAND}`]) {
    if (trimmed === base) return `${base} `
    if (!trimmed.startsWith(base)) continue
    const next = trimmed.charAt(base.length)
    if (next === ' ' || next === '\t' || next === '\n' || next === '\r') return `${base} `
  }
  return undefined
}

function btwClaim(
  sessionId: string,
  t: Translate,
  token: string,
  controller: BtwCommandController | undefined,
): TriggerCommandClaim {
  return {
    name: BTW_COMMAND_PATH,
    token,
    hint: t('btw.command.hint'),
    async submit(args, _actx, attachments) {
      if (attachments.length > 0) return { kind: 'error', text: t('btw.errorAttachments') }
      if (controller === undefined) return { kind: 'error', text: t('btw.errorUnavailable') }
      const result = await controller.start(sessionId, args.trim())
      if (result.ok) return { kind: 'success' }
      return { kind: 'error', text: t(result.errorKey ?? 'btw.errorStart') }
    },
  }
}

export function btwMenuClaim(
  sessionId: string,
  t: Translate,
  controller: BtwCommandController | undefined,
): TriggerCommandClaim {
  return btwClaim(sessionId, t, `/${BTW_COMMAND_PATH} `, controller)
}

export function btwCandidate(t: Translate): TriggerCandidate {
  return {
    name: BTW_COMMAND_PATH,
    label: t('btw.command.label'),
    icon: BtwIcon,
    section: t('cmd.section'),
    description: t('btw.command.desc'),
  }
}

export async function matchBtwEnter(
  t: Translate,
  session: { sessionId: string },
  line: string,
  envelope: SubmitEnvelope,
  controller: BtwCommandController | undefined,
): Promise<SourcePickOutcome> {
  const token = btwTokenOf(line)
  if (token === undefined) return undefined
  if (envelope.attachments > 0) throw new Error(t('btw.errorAttachments'))
  return { claim: btwClaim(session.sessionId, t, token, controller) }
}
