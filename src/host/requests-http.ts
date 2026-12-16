import type { IncomingMessage, ServerResponse } from 'node:http'
import { isOverviewRangeId, OVERVIEW_DEFAULT_RANGE } from '../core/overview.js'
import type { OverviewService } from './overview.js'
import { writeJson } from './overview-http.js'

export interface RequestsHttpOptions {
  readonly log?: (error: Error) => void
}

export async function handleRequestsRequest(
  req: IncomingMessage,
  res: ServerResponse,
  service: OverviewService,
  options: RequestsHttpOptions = {},
): Promise<void> {
  const method = req.method ?? 'GET'
  try {
    if (method !== 'GET' && method !== 'HEAD') {
      writeJson(res, 405, { error: 'method-not-allowed' }, false, { allow: 'GET, HEAD' })
      return
    }
    const url = new URL(req.url ?? '/', 'http://dsh.invalid')
    const requestedRange = url.searchParams.get('range') ?? OVERVIEW_DEFAULT_RANGE
    if (!isOverviewRangeId(requestedRange)) {
      writeJson(res, 400, { error: 'invalid-range' }, method === 'HEAD')
      return
    }
    const refresh = url.searchParams.get('refresh') === '1'
    const snapshot = await service.requestsSnapshot(requestedRange, { refresh })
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
