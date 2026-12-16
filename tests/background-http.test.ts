import assert from 'node:assert/strict'
import test from 'node:test'
import { request as httpRequest, createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BACKGROUND_META_ROUTE, BACKGROUND_ROUTE } from '../src/core/background'
import {
  handleBackgroundMetaRequest,
  handleBackgroundRequest,
} from '../src/host/background-http'
import { BackgroundStore } from '../src/host/background-store'

const PNG_A = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])
const PNG_LONG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array<number>(24).fill(7)])

async function withServer(
  store: BackgroundStore,
  maxBytes: number,
  run: (base: string) => Promise<void>,
): Promise<void> {
  const server: Server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    if (url.pathname === BACKGROUND_ROUTE) {
      void handleBackgroundRequest(req, res, store, { maxBytes })
      return
    }
    if (url.pathname === BACKGROUND_META_ROUTE) {
      void handleBackgroundMetaRequest(req, res, store, { maxBytes })
      return
    }
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'not-found' }))
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => { resolve() })
  })
  const { port } = server.address() as AddressInfo
  try {
    await run(`http://127.0.0.1:${port}`)
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve) => { server.close(() => { resolve() }) })
  }
}

async function temporaryStore(maxBytes?: number) {
  const dir = await mkdtemp(join(tmpdir(), 'damping-background-http-'))
  return {
    dir,
    store: new BackgroundStore(dir, maxBytes),
    cleanup: () => rm(dir, { recursive: true, force: true }),
  }
}

test('background routes store, inspect, serve, cache, and delete one asset', async () => {
  const { store, cleanup } = await temporaryStore()
  try {
    await withServer(store, 1024, async (base) => {
      let response = await fetch(base + BACKGROUND_META_ROUTE)
      assert.equal(response.status, 404)
      assert.deepEqual(await response.json(), { error: 'not-found' })

      response = await fetch(`${base}${BACKGROUND_ROUTE}?name=${encodeURIComponent('../wall.png')}`, {
        method: 'PUT',
        headers: { 'content-type': 'text/plain' },
        body: PNG_A,
      })
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('cache-control'), 'no-store')
      const metadata = await response.json() as Record<string, unknown>
      assert.equal(metadata['name'], 'wall.png')
      assert.equal(metadata['mime'], 'image/png')
      assert.equal(metadata['motion'], 'static')
      assert.equal(metadata['kind'], 'image')
      const revision = metadata['revision']
      assert.equal(typeof revision, 'string')

      response = await fetch(base + BACKGROUND_META_ROUTE)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.deepEqual(await response.json(), metadata)

      response = await fetch(base + BACKGROUND_ROUTE)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-type'), 'image/png')
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
      assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin')
      assert.match(response.headers.get('content-security-policy') ?? '', /default-src 'none'.*sandbox/u)
      assert.equal(response.headers.get('content-disposition'), 'inline; filename="background.png"')
      assert.equal(response.headers.get('cache-control'), 'private, max-age=31536000, immutable')
      const etag = `"${String(revision)}"`
      assert.equal(response.headers.get('etag'), etag)
      assert.deepEqual(new Uint8Array(await response.arrayBuffer()), PNG_A)

      response = await fetch(base + BACKGROUND_ROUTE, { headers: { 'if-none-match': etag } })
      assert.equal(response.status, 304)
      assert.equal(await response.text(), '')

      response = await fetch(base + BACKGROUND_ROUTE, { method: 'HEAD' })
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-length'), String(PNG_A.length))
      assert.equal(await response.text(), '')

      response = await fetch(base + BACKGROUND_META_ROUTE, { method: 'HEAD' })
      assert.equal(response.status, 200)
      assert.equal(await response.text(), '')

      response = await fetch(base + BACKGROUND_ROUTE, { method: 'DELETE' })
      assert.equal(response.status, 204)
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.equal(await store.readMetadata(), null)

      response = await fetch(base + BACKGROUND_ROUTE)
      assert.equal(response.status, 404)
      response = await fetch(base + BACKGROUND_META_ROUTE)
      assert.equal(response.status, 404)
      response = await fetch(base + BACKGROUND_ROUTE, { method: 'DELETE' })
      assert.equal(response.status, 204)
    })
  } finally {
    await cleanup()
  }
})

test('background upload failures use stable public codes and preserve the old asset', async () => {
  const { store, cleanup } = await temporaryStore(20)
  try {
    await withServer(store, 20, async (base) => {
      const saved = await store.save(PNG_A, 'original.png')

      let response = await fetch(`${base}${BACKGROUND_ROUTE}?name=note.txt`, {
        method: 'PUT',
        body: new TextEncoder().encode('plain text'),
      })
      assert.equal(response.status, 415)
      assert.deepEqual(await response.json(), { error: 'unsupported' })

      response = await fetch(`${base}${BACKGROUND_ROUTE}?name=empty.png`, {
        method: 'PUT',
        body: new Uint8Array(),
      })
      assert.equal(response.status, 400)
      assert.deepEqual(await response.json(), { error: 'empty' })

      response = await fetch(`${base}${BACKGROUND_ROUTE}?name=large.png`, {
        method: 'PUT',
        body: PNG_LONG,
      })
      assert.equal(response.status, 413)
      assert.deepEqual(await response.json(), { error: 'too-large' })

      response = await fetch(base + BACKGROUND_ROUTE, { method: 'POST' })
      assert.equal(response.status, 405)
      assert.equal(response.headers.get('allow'), 'GET, HEAD, PUT, DELETE')
      assert.deepEqual(await response.json(), { error: 'method-not-allowed' })

      response = await fetch(base + BACKGROUND_META_ROUTE, { method: 'PUT' })
      assert.equal(response.status, 405)
      assert.equal(response.headers.get('allow'), 'GET, HEAD')

      assert.deepEqual(await store.readMetadata(), saved)
      assert.deepEqual((await store.readMedia())?.bytes, Buffer.from(PNG_A))
    })
  } finally {
    await cleanup()
  }
})

test('chunked uploads that exceed the limit are rejected while streaming', async () => {
  const { store, cleanup } = await temporaryStore(20)
  try {
    await withServer(store, 20, async (base) => {
      const target = new URL(BACKGROUND_ROUTE, base)
      const status = await new Promise<number | undefined>((resolve, reject) => {
        const request = httpRequest({
          hostname: target.hostname,
          port: target.port,
          path: target.pathname,
          method: 'PUT',
          headers: { 'transfer-encoding': 'chunked' },
        }, (response) => {
          response.resume()
          response.on('end', () => { resolve(response.statusCode) })
        })
        request.on('error', reject)
        request.write(Buffer.from(PNG_A))
        request.write(Buffer.from(PNG_A))
        request.end()
      })
      assert.equal(status, 413)
      assert.equal(await store.readMetadata(), null)
    })
  } finally {
    await cleanup()
  }
})

test('corrupt stored metadata returns a sanitized server error', async () => {
  const { dir, store, cleanup } = await temporaryStore()
  try {
    await writeFile(join(dir, 'meta.json'), '{broken')
    const logged: Error[] = []
    const server = createServer((req, res) => {
      void handleBackgroundMetaRequest(req, res, store, { log: error => { logged.push(error) } })
    })
    await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve) })
    const { port } = server.address() as AddressInfo
    try {
      const response = await fetch(`http://127.0.0.1:${port}/meta`)
      assert.equal(response.status, 500)
      assert.deepEqual(await response.json(), { error: 'invalid' })
      assert.equal(logged.length, 0)
    } finally {
      server.closeAllConnections()
      await new Promise<void>((resolve) => { server.close(() => { resolve() }) })
    }
  } finally {
    await cleanup()
  }
})
