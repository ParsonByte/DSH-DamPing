import type { IncomingHttpHeaders, IncomingMessage, OutgoingHttpHeaders, ServerResponse } from 'node:http'
import { WORKSPACE_FOLDERS_MAX_BODY_BYTES } from '../core/workspace-folders.js'
import {
  WorkspaceFoldersError,
  type WorkspaceFoldersStore,
  type WorkspaceRegistryLike,
} from './workspace-folders-store.js'

export interface WorkspaceFoldersHttpOptions {
  readonly store: WorkspaceFoldersStore
  readonly registry: WorkspaceRegistryLike
  readonly maxBytes?: number
  readonly log?: (error: Error) => void
}

class ExcessBodyError extends Error {
  constructor() {
    super('workspace folder request body exceeds the limit')
    this.name = 'ExcessBodyError'
  }
}

function writeJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  head: boolean,
  extraHeaders: OutgoingHttpHeaders = {},
): void {
  const body = Buffer.from(JSON.stringify(payload))
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extraHeaders,
  })
  if (head) res.end()
  else res.end(body)
}

function headerValue(headers: IncomingHttpHeaders, name: string): string | undefined {
  const value = headers[name]
  return Array.isArray(value) ? value[0] : value
}

function readBody(req: IncomingMessage, maxBytes: number): Promise<Buffer> {
  const declared = headerValue(req.headers, 'content-length')
  if (declared !== undefined) {
    const length = Number(declared)
    if (Number.isFinite(length) && length > maxBytes) {
      req.resume()
      return Promise.reject(new ExcessBodyError())
    }
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let total = 0
    let settled = false
    const cleanup = (): void => {
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('error', onError)
      req.off('aborted', onAborted)
    }
    const fail = (error: Error): void => {
      if (settled) return
      settled = true
      cleanup()
      reject(error)
    }
    const onData = (chunk: Buffer | string): void => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      total += buffer.length
      if (total > maxBytes) {
        fail(new ExcessBodyError())
        req.resume()
        return
      }
      chunks.push(buffer)
    }
    const onEnd = (): void => {
      if (settled) return
      settled = true
      cleanup()
      resolve(Buffer.concat(chunks))
    }
    const onError = (error: Error): void => { fail(error) }
    const onAborted = (): void => { fail(new ExcessBodyError()) }
    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', onError)
    req.on('aborted', onAborted)
  })
}

function respondFailure(res: ServerResponse, error: unknown, options: WorkspaceFoldersHttpOptions): void {
  if (res.headersSent) {
    res.destroy(error instanceof Error ? error : undefined)
    return
  }
  if (error instanceof ExcessBodyError) {
    writeJson(res, 413, { error: 'too-large' }, false)
    return
  }
  if (error instanceof WorkspaceFoldersError) {
    writeJson(res, error.status, { error: error.code }, false)
    return
  }
  const failure = error instanceof Error ? error : new Error(String(error))
  options.log?.(failure)
  writeJson(res, 500, { error: 'storage' }, false)
}

export async function handleWorkspaceFoldersRequest(
  req: IncomingMessage,
  res: ServerResponse,
  options: WorkspaceFoldersHttpOptions,
): Promise<void> {
  const method = req.method ?? 'GET'
  try {
    if (method === 'GET' || method === 'HEAD') {
      await options.store.ensureLoaded()
      writeJson(res, 200, options.store.snapshot(options.registry.list()), method === 'HEAD')
      return
    }
    if (method === 'PUT') {
      const bytes = await readBody(req, options.maxBytes ?? WORKSPACE_FOLDERS_MAX_BODY_BYTES)
      let body: unknown
      try {
        body = bytes.length === 0 ? undefined : JSON.parse(bytes.toString('utf8'))
      } catch {
        writeJson(res, 400, { error: 'invalid-request' }, false)
        return
      }
      await options.store.save(body, options.registry)
      writeJson(res, 200, options.store.snapshot(options.registry.list()), false)
      return
    }
    writeJson(res, 405, { error: 'method-not-allowed' }, false, { allow: 'GET, HEAD, PUT' })
  } catch (error) {
    respondFailure(res, error, options)
  }
}
