export const SESSION_KIT_DELETE_ROUTE = '/api/dsh-damping/session/delete'

export const SESSION_KIT_MENU_ID = 'damping-session-kit'
export const SESSION_KIT_MENU_ORDER = 900

export interface SessionPurgeResult {
  readonly removed: boolean
  readonly detached: number
  readonly released: boolean
}

export type SessionPurgeFailureCode = 'session/invalid-id' | 'session/live' | 'session/delete-failed'

export interface SessionDeleteErrorBody {
  readonly code?: SessionPurgeFailureCode | string
  readonly error?: string
}
