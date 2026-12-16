import type { SessionEvent } from '@deepseek-ai/dsh-session'
import type { MessageLike } from './fold-injections.js'

function messageLikeOf(value: unknown): MessageLike | null {
  return value !== null && typeof value === 'object' ? value as MessageLike : null
}

export function deriveEventMessage(event: SessionEvent): MessageLike | null {
  const raw = event as unknown as { type?: unknown; data?: unknown }
  if (typeof raw.type !== 'string') return null
  const data = raw.data !== null && typeof raw.data === 'object' ? raw.data as { message?: unknown } : undefined
  switch (raw.type) {
    case 'user/message':
      return messageLikeOf(raw.data)
    case 'system/message':
    case 'developer/message':
    case 'assistant/message':
    case 'tool/result': {
      const message = messageLikeOf(data?.message)
      if (message === null) return null
      if (raw.type !== 'tool/result' && (message.content?.length ?? 0) === 0) return null
      return message
    }
    default:
      return null
  }
}
