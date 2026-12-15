import { en, zh } from './i18n/messages'
import { isModelSelectable } from './core/model-control'
import { AgentTeamComposerStatus } from './components/agent-team'
import { ModelSelector } from './components/selector'
import type { DshClientContext, DshRemoteScope, ModelSelection, SelectResult } from './core/types'

const NS = 'damping'

export const inject = ['slots', 'modelDirectories', 'sessions', 'locale']

export function apply(ctx: DshClientContext): void {
  let teamRemote: DshRemoteScope['remote']['agentTeams'] | null = null
  ctx.inject?.(['remote', 'remote.agentTeams'], (scope) => {
    teamRemote = scope.remote.agentTeams
    scope.effect(() => () => { teamRemote = null })
  })
  ctx.effect(() => ctx.locale.register(NS, { zh, en }))
  ctx.slots.inject('conversation.input.model', () => ctx.slots.register({
    name: 'conversation.input.model',
    locale: NS,
    priority: -1,
    inject(sessionId: string) {
      const directory = ctx.modelDirectories.directoryFor(sessionId)
      const available = isModelSelectable(ctx.sessions.subagentAddress(sessionId))
      return {
        available,
        sessionId,
        directory: directory.store,
        load: () => {
          if (!available) return
          // Load failures are already published on the directory store.
          directory.load().catch(() => undefined)
        },
        select: (selection: ModelSelection) => {
          if (!available) return Promise.resolve(undefined)
          return directory.select(selection)
        },
        selectTeamMode: (enabled: boolean): Promise<SelectResult | undefined> => {
          if (!available || teamRemote === null) return Promise.resolve(undefined)
          return teamRemote.setEnabled(sessionId, enabled)
        },
        resolveText: (text: string | Record<string, string>) => ctx.locale.resolveText(text),
      }
    },
  }, ModelSelector))
  ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: 'damping-team',
    locale: NS,
  }, AgentTeamComposerStatus))
}
