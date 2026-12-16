import type { IncomingHttpHeaders, IncomingMessage, OutgoingHttpHeaders, ServerResponse } from 'node:http'
import {
  BACKGROUND_MAX_BYTES,
  extensionForMime,
  type BackgroundErrorCode,
} from '../core/background.js'
import { BackgroundStore, BackgroundStoreError } from './background-store.js'

export interface BackgroundHttpOptions {
  readonly maxBytes?: number
  readonly log?: (error: Error) => void
}

class BackgroundHttpError extends Error {
  readonly code: BackgroundErrorCode
  readonly status: number

  constructor(code: BackgroundErrorCode, status: number, message: string) {
    super(message)
    this.name = 'BackgroundHttpError'
    this.code = code
    this.status = status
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
    ...extraHeaders,
  })
  if (head) res.end()
  else res.end(body)
}

function writeNoContent(res: ServerResponse, status: number, extraHeaders: OutgoingHttpHeaders = {}): void {
  res.writeHead(status, { 'cache-control': 'no-store', ...extraHeaders })
  res.end()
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
      return Promise.reject(new BackgroundHttpError('too-large', 413, 'background file is too large'))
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
        fail(new BackgroundHttpError('too-large', 413, 'background file is too large'))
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
    const onAborted = (): void => {
      fail(new BackgroundHttpError('empty', 400, 'background upload was aborted'))
    }
    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', onError)
    req.on('aborted', onAborted)
  })
}

function respondFailure(
  res: ServerResponse,
  error: unknown,
  options: BackgroundHttpOptions,
): void {
  if (res.headersSent) {
    res.destroy(error instanceof Error ? error : undefined)
    return
  }
  if (error instanceof BackgroundStoreError || error instanceof BackgroundHttpError) {
    writeJson(res, error.status, { error: error.code }, false)
    return
  }
  const failure = error instanceof Error ? error : new Error(String(error))
  options.log?.(failure)
  writeJson(res, 500, { error: 'storage' }, false)
}

function requestUrl(req: IncomingMessage): URL {
  return new URL(req.url ?? '/', 'http://dsh.invalid')
}

export async function handleBackgroundRequest(
  req: IncomingMessage,
  res: ServerResponse,
  store: BackgroundStore,
  options: BackgroundHttpOptions = {},
): Promise<void> {
  const method = req.method ?? 'GET'
  try {
    if (method === 'GET' || method === 'HEAD') {
      const media = await store.readMedia()
      if (media === null) {
        writeJson(res, 404, { error: 'not-found' }, method === 'HEAD')
        return
      }
      const { metadata, bytes } = media
      const etag = `"${metadata.revision}"`
      const headers: OutgoingHttpHeaders = {
        'cache-control': 'private, max-age=31536000, immutable',
        etag,
      }
      if (headerValue(req.headers, 'if-none-match') === etag) {
        res.writeHead(304, headers)
        res.end()
        return
      }
      res.writeHead(200, {
        ...headers,
        'content-type': metadata.mime,
        'content-length': String(bytes.length),
        'content-disposition': `inline; filename="background.${extensionForMime(metadata.mime)}"`,
        'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        'cross-origin-resource-policy': 'same-origin',
        'x-content-type-options': 'nosniff',
      })
      if (method === 'HEAD') res.end()
      else res.end(bytes)
      return
    }
    if (method === 'PUT') {
      const bytes = await readBody(req, options.maxBytes ?? BACKGROUND_MAX_BYTES)
      const name = requestUrl(req).searchParams.get('name') ?? ''
      const metadata = await store.save(bytes, name)
      writeJson(res, 200, metadata, false)
      return
    }
    if (method === 'DELETE') {
      await store.clear()
      writeNoContent(res, 204)
      return
    }
    writeJson(res, 405, { error: 'method-not-allowed' }, false, { allow: 'GET, HEAD, PUT, DELETE' })
  } catch (error) {
    respondFailure(res, error, options)
  }
}

export async function handleBackgroundMetaRequest(
  req: IncomingMessage,
  res: ServerResponse,
  store: BackgroundStore,
  options: BackgroundHttpOptions = {},
): Promise<void> {
  const method = req.method ?? 'GET'
  try {
    if (method !== 'GET' && method !== 'HEAD') {
      writeJson(res, 405, { error: 'method-not-allowed' }, false, { allow: 'GET, HEAD' })
      return
    }
    const metadata = await store.readMetadata()
    if (metadata === null) {
      writeJson(res, 404, { error: 'not-found' }, method === 'HEAD')
      return
    }
    writeJson(res, 200, metadata, method === 'HEAD')
  } catch (error) {
    respondFailure(res, error, options)
  }
}
