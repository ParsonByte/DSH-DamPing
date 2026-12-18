import { CommandBrandIcon } from '../components/context-icon'
import { BTW_COMMAND, BTW_COMMAND_PATH } from '../core/btw'
import { btwCandidate, btwMenuClaim, matchBtwEnter, type BtwCommandController } from './btw-command'
import { modalStoreOf, setPendingConsume } from './context-modal-store'
import {
  matchRecapEnter, recapCandidate, recapClaim,
} from './recap-command'
import { handoffCandidate, handoffClaim, matchHandoffEnter } from './handoff-command'
import type { ClientCtx, InputTriggersFace, TriggerCandidate } from './context-services'
import type { ViewKit } from './context-viewkit'

const COMMAND = 'damping'
const LINE = `/${COMMAND}`

export function registerContextCommand(ctx: ClientCtx, kit: ViewKit, btw?: BtwCommandController): void {
  ctx.inject(['inputTriggers'], (ictx) => {
    const inputTriggers = (ictx as ClientCtx).get('inputTriggers') as InputTriggersFace | undefined
    if (inputTriggers === undefined || typeof inputTriggers.registerSource !== 'function') return
    ictx.effect(() => inputTriggers.registerSource({
      trigger: '/',
      name: COMMAND,
      order: 1,
      candidates: (_session, req) => {
        if (req.position !== 'leading') return Promise.resolve([])
        const query = req.query.trim().toLowerCase()
        const candidates: TriggerCandidate[] = []
        if (query === '' || COMMAND.startsWith(query)) {
          candidates.push({
            name: COMMAND,
            label: kit.t('cmd.label'),
            icon: CommandBrandIcon,
            section: kit.t('cmd.section'),
            description: kit.t('cmd.desc'),
          })
        }
        if (query === '' || BTW_COMMAND.startsWith(query) || BTW_COMMAND_PATH.startsWith(query)) {
          candidates.push(btwCandidate(kit.t))
        }
        if (query === '' || 'recap'.startsWith(query)) {
          candidates.push(recapCandidate(kit.t))
        }
        if (query === '' || 'handoff'.startsWith(query)) {
          candidates.push(handoffCandidate(kit.t))
        }
        return Promise.resolve(candidates)
      },
      onPick: (pick) => {
        if (pick.candidate.name === 'recap') {
          return { claim: recapClaim(ctx, kit.t, pick.session.sessionId, '/recap ') }
        }
        if (pick.candidate.name === 'handoff') {
          return { claim: handoffClaim(ctx, kit.t, pick.session.sessionId, '/handoff ') }
        }
        if (pick.candidate.name === BTW_COMMAND_PATH) {
          return { claim: btwMenuClaim(pick.session.sessionId, kit.t, btw) }
        }
        setPendingConsume(pick.session.sessionId, { kind: 'span', span: pick.span })
        modalStoreOf(pick.session.sessionId).set(true)
        return 'handled'
      },
      matchEnter: async (session, line, _signal, envelope) => {
        const outcome = await matchBtwEnter(kit.t, session, line, envelope, btw)
        if (outcome !== undefined) return outcome
        const recapOutcome = await matchRecapEnter(ctx, kit.t, session, line, envelope)
        if (recapOutcome !== undefined) return recapOutcome
        const handoffOutcome = await matchHandoffEnter(ctx, kit.t, session, line, envelope)
        if (handoffOutcome !== undefined) return handoffOutcome
        if (line !== LINE) return Promise.resolve(undefined)
        setPendingConsume(session.sessionId, { kind: 'bare-token', token: LINE })
        modalStoreOf(session.sessionId).set(true)
        return 'handled'
      },
    }), 'dsh-damping: /damping command')
  })
}
