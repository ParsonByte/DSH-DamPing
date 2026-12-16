import type { IncomingMessage, ServerResponse } from 'node:http'
import type { OverviewService } from './overview.js'
import { writeJson } from './overview-http.js'

export interface ContextHttpOptions {
  readonly log?: (error: Error) => void
}

export async function handleContextRequest(
  req: IncomingMessage,
  res: ServerResponse,
  service: OverviewService,
  options: ContextHttpOptions = {},
): Promise<void> {
  const method = req.method ?? 'GET'
  try {
    if (method !== 'GET' && method !== 'HEAD') {
      writeJson(res, 405, { error: 'method-not-allowed' }, false, { allow: 'GET, HEAD' })
      return
    }
    const url = new URL(req.url ?? '/', 'http://dsh.invalid')
    const rawSession = url.searchParams.get('session')
    if (rawSession !== null && (rawSession.trim() === '' || rawSession.length > 200)) {
      writeJson(res, 400, { error: 'invalid-session' }, method === 'HEAD')
      return
    }
    const refresh = url.searchParams.get('refresh') === '1'
    const snapshot = await service.contextSnapshot(rawSession, { refresh })
    if (rawSession !== null && (snapshot.current === null || snapshot.current.sessionId !== rawSession)) {
      writeJson(res, 404, { error: 'session-not-found' }, method === 'HEAD')
      return
    }
    writeJson(res, 200, snapshot, method === 'HEAD')
  } catch (error) {
    if (res.headersSent) {
      res.destroy(error instanceof Error ? error : undefined)
      return
    }
    const failure = error instanceof Error ? error : new Error(String(error))
    options.log?.(failure)
    writeJson(res, 500, { error: 'query-failed' }, false)
  }
}
