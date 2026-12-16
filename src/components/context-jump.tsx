import { useSyncExternalStore, type ReactElement } from 'react'
import { ContextIcon } from './icons'
import { Tooltip } from './ui-kit'
import { conversationNodesOf, seatKeyOf, type ClientCtx, type ConversationNodeLike, type UseChatLike } from '../client/context-services'
import { activateViewTab, openContextSidebar, requestContextFocus } from '../client/context-view-focus'
import { placementSurfaces } from '../client/context-placement'
import type { ContextSettings } from '../client/context-settings'
import type { ViewKit } from '../client/context-viewkit'

export interface ContextJumpProps {
  messageId?: unknown
  sessionId?: unknown
  useChat?: UseChatLike
}

function seqOfMessageId(nodes: readonly ConversationNodeLike[] | undefined, messageId: string): number | null {
  for (const node of nodes ?? []) {
    try {
      if (node.kind !== 'assistant' || node.messageId !== messageId) continue
      return typeof node.seq === 'number' && Number.isFinite(node.seq) ? node.seq : null
    } catch {
      continue
    }
  }
  return null
}


export function makeContextJumpButton(
  ctx: ClientCtx,
  kit: ViewKit,
  settings: ContextSettings,
): (props: ContextJumpProps) => ReactElement | null {
  const { t } = kit
  const subscribeSettings = settings.store.subscribe.bind(settings.store)
  return function ContextJump(props: ContextJumpProps): ReactElement | null {
    return <ContextJumpBody key={seatKeyOf(props)} {...props} />
  }
  function ContextJumpBody(props: ContextJumpProps): ReactElement | null {
    const nodes = conversationNodesOf(props)
    const placement = useSyncExternalStore(subscribeSettings, () => settings.defaultPlacement())
    const messageId = props.messageId
    if (typeof messageId !== 'string' || messageId === '') return null
    const surfaces = placementSurfaces(placement)
    if (!surfaces.tab && !surfaces.sidebar) return null
    const seq = seqOfMessageId(nodes, messageId)
    const jump = (): void => {
      const sessionId = props.sessionId
      if (seq !== null && typeof sessionId === 'string' && sessionId !== '') {
        requestContextFocus(sessionId, seq)
      }
      if (!openContextSidebar(ctx)) activateViewTab(t('tab.context'))
    }
    return (
      <Tooltip label={t('jump.title')} side="bottom">
        <button type="button" className="damping-context-jump damping-context-u-hover-bg-hover damping-context-u-hover-text-secondary" aria-label={t('jump.title')} onClick={jump}>
          <ContextIcon />
        </button>
      </Tooltip>
    )
  }
}
