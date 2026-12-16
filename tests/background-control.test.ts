import assert from 'node:assert/strict'
import test from 'node:test'
import { BACKGROUND_MAX_BYTES, BACKGROUND_META_ROUTE, BACKGROUND_ROUTE, type BackgroundMetadata } from '../src/core/background'
import {
  createBackgroundService,
  inspectBackgroundFile,
} from '../src/client/core/background-control'

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
const GIF = new TextEncoder().encode('GIF89a')

const metadata: BackgroundMetadata = {
  revision: 'a'.repeat(32),
  name: 'wall.png',
  mime: 'image/png',
  size: PNG.length,
  kind: 'image',
  motion: 'static',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { 'content-type': 'application/json', ...init.headers },
  })
}

function pngFile(name = 'wall.png'): File {
  return new File([PNG], name, { type: 'image/png' })
}

function recordingFetch(
  respond: (url: string, init: RequestInit | undefined) => Promise<Response> | Response,
) {
  const calls: { url: string; init: RequestInit | undefined }[] = []
  return {
    calls,
    fetch: async (url: string, init?: RequestInit) => {
      calls.push({ url, init })
      return respond(url, init)
    },
  }
}

test('inspectBackgroundFile validates empty, oversized, unsupported, and dynamic files', async () => {
  const empty = await inspectBackgroundFile(new File([], 'empty.png'))
  assert.deepEqual(empty, { ok: false, error: 'empty' })

  const oversized = await inspectBackgroundFile(new File([new Uint8Array(BACKGROUND_MAX_BYTES + 1)], 'huge.png'))
  assert.deepEqual(oversized, { ok: false, error: 'too-large' })

  const unsupported = await inspectBackgroundFile(new File(['plain text'], 'note.txt', { type: 'text/plain' }))
  assert.deepEqual(unsupported, { ok: false, error: 'unsupported' })

  const png = await inspectBackgroundFile(pngFile())
  assert.deepEqual(png, {
    ok: true,
    format: { mime: 'image/png', extension: 'png', kind: 'image', motion: 'static' },
  })
  const gif = await inspectBackgroundFile(new File([GIF], 'motion.gif', { type: 'image/gif' }))
  assert.deepEqual(gif, {
    ok: true,
    format: { mime: 'image/gif', extension: 'gif', kind: 'image', motion: 'dynamic' },
  })
})

test('load publishes metadata, handles no background, and keeps request options scoped', async () => {
  const { calls, fetch } = recordingFetch(() => jsonResponse(metadata))
  const service = createBackgroundService({ fetch })
  let notifications = 0
  const off = service.subscribe(() => { notifications += 1 })
  assert.deepEqual(await service.load(), { ok: true })
  assert.deepEqual(service.getSnapshot(), {
    metadata,
    loaded: true,
    loading: false,
    saving: false,
    loadError: null,
    operationError: null,
    playbackError: null,
  })
  assert.ok(notifications >= 2)
  off()
  assert.deepEqual(calls[0], {
    url: BACKGROUND_META_ROUTE,
    init: {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json' },
      signal: calls[0]?.init?.signal,
    },
  })

  const empty = createBackgroundService({
    fetch: async () => new Response(null, { status: 404 }),
  })
  assert.deepEqual(await empty.load(), { ok: true })
  assert.equal(empty.getSnapshot().metadata, null)
  assert.equal(empty.getSnapshot().loaded, true)
  assert.equal(empty.getSnapshot().loadError, null)
})

test('load maps HTTP, network, and invalid metadata failures to stable codes', async () => {
  const cases: { name: string; respond: () => Promise<Response> | Response; expected: string }[] = [
    { name: 'server', respond: () => jsonResponse({ error: 'storage' }, { status: 500 }), expected: 'storage' },
    { name: 'invalid-json', respond: () => new Response('<html>', { status: 200 }), expected: 'invalid' },
    { name: 'invalid-shape', respond: () => jsonResponse({ nope: true }), expected: 'invalid' },
    { name: 'network', respond: () => Promise.reject(new TypeError('offline')), expected: 'network' },
  ]
  for (const item of cases) {
    const service = createBackgroundService({ fetch: async () => item.respond() })
    const result = await service.load()
    assert.deepEqual(result, { ok: false, error: item.expected }, item.name)
    assert.equal(service.getSnapshot().loaded, true, item.name)
    assert.equal(service.getSnapshot().loading, false, item.name)
    assert.equal(service.getSnapshot().loadError, item.expected, item.name)
  }
})

test('apply uploads the raw file and commits only a validated metadata response', async () => {
  let method = 'GET'
  const uploaded = { ...metadata, motion: 'static' as const, name: 'my wall #1.png' }
  const { calls, fetch } = recordingFetch((_url, init) => {
    method = init?.method ?? 'GET'
    if (method === 'PUT') return jsonResponse(uploaded)
    return new Response(null, { status: 404 })
  })
  const service = createBackgroundService({ fetch })
  await service.load()
  const file = pngFile('my wall #1.png')
  assert.deepEqual(await service.apply(file), { ok: true })
  assert.equal(method, 'PUT')
  assert.equal(calls.at(-1)?.url, `${BACKGROUND_ROUTE}?name=my%20wall%20%231.png`)
  assert.equal(calls.at(-1)?.init?.method, 'PUT')
  assert.equal(calls.at(-1)?.init?.credentials, 'same-origin')
  assert.equal(calls.at(-1)?.init?.body, file)
  const snapshot = service.getSnapshot()
  assert.deepEqual(snapshot.metadata, uploaded)
  assert.equal(snapshot.saving, false)
  assert.equal(snapshot.operationError, null)
})

test('apply rejects bad local files without fetching and preserves metadata on server failure', async () => {
  const { calls, fetch } = recordingFetch(() => jsonResponse(metadata))
  const service = createBackgroundService({ fetch })
  await service.load()
  const before = calls.length
  assert.deepEqual(await service.apply(new File(['text'], 'note.txt', { type: 'text/plain' })), {
    ok: false,
    error: 'unsupported',
  })
  assert.equal(calls.length, before)
  assert.equal(service.getSnapshot().operationError, 'unsupported')
  assert.equal(service.getSnapshot().saving, false)

  const rejecting = createBackgroundService({
    fetch: async (_url, init) => {
      if (init?.method === 'GET') return jsonResponse(metadata)
      return jsonResponse({ error: 'storage' }, { status: 500 })
    },
  })
  await rejecting.load()
  assert.deepEqual(await rejecting.apply(pngFile()), { ok: false, error: 'storage' })
  assert.deepEqual(rejecting.getSnapshot().metadata, metadata)
  assert.equal(rejecting.getSnapshot().operationError, 'storage')
  assert.equal(rejecting.getSnapshot().saving, false)

  const network = createBackgroundService({
    fetch: async (_url, init) => {
      if (init?.method === 'GET') return jsonResponse(metadata)
      throw new TypeError('offline')
    },
  })
  await network.load()
  assert.deepEqual(await network.apply(pngFile()), { ok: false, error: 'network' })
  assert.equal(network.getSnapshot().operationError, 'network')
  assert.deepEqual(network.getSnapshot().metadata, metadata)

  const malformed = createBackgroundService({
    fetch: async (_url, init) => {
      if (init?.method === 'GET') return jsonResponse(metadata)
      return jsonResponse({ nope: true })
    },
  })
  await malformed.load()
  assert.deepEqual(await malformed.apply(pngFile()), { ok: false, error: 'invalid' })
  assert.equal(malformed.getSnapshot().operationError, 'invalid')
})

test('clear removes the background and reports failure without dropping saved metadata', async () => {
  let clearResponse: () => Response = () => new Response(null, { status: 204 })
  const { calls, fetch } = recordingFetch((_url, init) => {
    if (init?.method === 'DELETE') return clearResponse()
    return jsonResponse(metadata)
  })
  const service = createBackgroundService({ fetch })
  await service.load()
  assert.deepEqual(await service.clear(), { ok: true })
  assert.equal(calls.at(-1)?.init?.method, 'DELETE')
  assert.equal(service.getSnapshot().metadata, null)
  assert.equal(service.getSnapshot().saving, false)

  const failing = createBackgroundService({
    fetch: async (_url, init) => {
      if (init?.method === 'DELETE') return jsonResponse({ error: 'too-large' }, { status: 413 })
      return jsonResponse(metadata)
    },
  })
  await failing.load()
  assert.deepEqual(await failing.clear(), { ok: false, error: 'too-large' })
  assert.deepEqual(failing.getSnapshot().metadata, metadata)
  assert.equal(failing.getSnapshot().operationError, 'too-large')
  assert.equal(failing.getSnapshot().saving, false)
})

test('cancelPending aborts an in-flight upload without surfacing an error and reloads metadata', async () => {
  let putStartedResolve: (() => void) | undefined
  const putStarted = new Promise<void>((resolve) => { putStartedResolve = resolve })
  let getCount = 0
  const service = createBackgroundService({
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') {
        putStartedResolve?.()
        return new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted', 'AbortError'))
          }, { once: true })
        })
      }
      getCount += 1
      return jsonResponse(metadata)
    },
  })
  await service.load()
  const pending = service.apply(pngFile())
  await putStarted
  service.cancelPending()
  assert.deepEqual(await pending, { ok: false, error: 'cancelled' })
  for (let turn = 0; turn < 20 && (service.getSnapshot().loading || service.getSnapshot().saving); turn += 1) {
    await new Promise<void>((resolve) => { setImmediate(resolve) })
  }
  assert.equal(service.getSnapshot().saving, false)
  assert.equal(service.getSnapshot().operationError, null)
  assert.deepEqual(service.getSnapshot().metadata, metadata)
  assert.equal(getCount, 2)
})

test('a stalled upload times out and keeps the previous background metadata', async () => {
  const service = createBackgroundService({
    timeoutMs: 5,
    fetch: async (_url, init) => {
      if (init?.method === 'PUT') {
        return new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted', 'AbortError'))
          }, { once: true })
        })
      }
      return jsonResponse(metadata)
    },
  })
  await service.load()
  assert.deepEqual(await service.apply(pngFile()), { ok: false, error: 'timeout' })
  assert.equal(service.getSnapshot().saving, false)
  assert.equal(service.getSnapshot().operationError, 'timeout')
  assert.deepEqual(service.getSnapshot().metadata, metadata)
})

test('playback failures are attached only to the matching revision and dispose ignores late responses', async () => {
  const service = createBackgroundService({ fetch: async () => jsonResponse(metadata) })
  await service.load()
  service.reportPlaybackError('b'.repeat(32))
  assert.equal(service.getSnapshot().playbackError, null)
  service.reportPlaybackError(metadata.revision)
  assert.equal(service.getSnapshot().playbackError, metadata.revision)

  let resolveFetch: ((value: Response) => void) | undefined
  const late = createBackgroundService({
    fetch: () => new Promise<Response>((resolve) => { resolveFetch = resolve }),
  })
  const pending = late.load()
  late.dispose()
  resolveFetch?.(jsonResponse(metadata))
  assert.deepEqual(await pending, { ok: false, error: 'unavailable' })
  assert.equal(late.getSnapshot().metadata, null)
})
