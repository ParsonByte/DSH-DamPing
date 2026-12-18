import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, readFile, readdir, rm, unlink, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  BackgroundStore,
  BackgroundStoreError,
  resolveBackgroundDataDir,
} from '../src/host/background-store'

const PNG_A = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])
const PNG_B = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 5, 6, 7, 8])
const GIF = new TextEncoder().encode('GIF89a')

async function temporaryStore(maxBytes?: number) {
  const dir = await mkdtemp(join(tmpdir(), 'damping-background-'))
  return {
    dir,
    store: new BackgroundStore(dir, maxBytes),
    cleanup: () => rm(dir, { recursive: true, force: true }),
  }
}

test('resolveBackgroundDataDir uses DSH_HOME and its documented fallback', () => {
  assert.equal(
    resolveBackgroundDataDir({ DSH_HOME: '/tmp/custom-dsh' }, '/home/tester'),
    join(resolve('/tmp/custom-dsh'), 'data', 'dsh-damping', 'background'),
  )
  assert.equal(
    resolveBackgroundDataDir({}, '/home/tester'),
    join('/home/tester', '.dsh', 'data', 'dsh-damping', 'background'),
  )
})

test('save persists bytes and metadata across store instances without trusting the filename', async () => {
  const { dir, store, cleanup } = await temporaryStore()
  try {
    const metadata = await store.save(PNG_A, '..\\private\\../wallpaper.png')
    assert.equal(metadata.name, 'wallpaper.png')
    assert.equal(metadata.mime, 'image/png')
    assert.equal(metadata.kind, 'image')
    assert.equal(metadata.motion, 'static')
    assert.equal(metadata.size, PNG_A.length)
    assert.match(metadata.revision, /^[0-9a-f]{32}$/)
    assert.deepEqual(await store.readMetadata(), metadata)
    assert.deepEqual(await new BackgroundStore(dir).readMedia(), { metadata, bytes: Buffer.from(PNG_A) })
    assert.deepEqual(await readdir(join(dir, 'assets')), [`${metadata.revision}.png`])
    assert.equal((await readFile(join(dir, 'meta.json'), 'utf8')).includes('wallpaper.png'), true)
  } finally {
    await cleanup()
  }
})

test('save records dynamic media and sanitizes display-only names', async () => {
  const { store, cleanup } = await temporaryStore()
  try {
    const metadata = await store.save(GIF, '\u0000bad\u202ename\u001f.gif')
    assert.equal(metadata.motion, 'dynamic')
    assert.equal(metadata.mime, 'image/gif')
    assert.equal(metadata.name, 'badname.gif')
    const long = await store.save(PNG_A, 'a'.repeat(400))
    assert.equal(long.name.length, 120)
    const empty = await store.save(PNG_B, '')
    assert.equal(empty.name, 'background.png')
  } finally {
    await cleanup()
  }
})

test('save rejects empty, oversized, and unsupported bytes without writing metadata', async () => {
  const { store, cleanup } = await temporaryStore(10)
  try {
    await assert.rejects(store.save(new Uint8Array(), 'empty.png'), (error: unknown) => {
      return error instanceof BackgroundStoreError && error.code === 'empty' && error.status === 400
    })
    await assert.rejects(store.save(new Uint8Array(11).fill(1), 'big.png'), (error: unknown) => {
      return error instanceof BackgroundStoreError && error.code === 'too-large' && error.status === 413
    })
    await assert.rejects(store.save(new TextEncoder().encode('plain text'), 'note.txt'), (error: unknown) => {
      return error instanceof BackgroundStoreError && error.code === 'unsupported' && error.status === 415
    })
    assert.equal(await store.readMetadata(), null)
  } finally {
    await cleanup()
  }
})

test('concurrent saves serialize and leave only the committed asset', async () => {
  const { store, cleanup } = await temporaryStore()
  try {
    const [first, second] = await Promise.all([
      store.save(PNG_A, 'first.png'),
      store.save(PNG_B, 'second.png'),
    ])
    assert.notEqual(first.revision, second.revision)
    const current = await store.readMetadata()
    assert.deepEqual(current, second)
    assert.deepEqual((await store.readMedia())?.bytes, Buffer.from(PNG_B))
    assert.deepEqual(await readdir(join(store.dataDir, 'assets')), [`${second.revision}.png`])
  } finally {
    await cleanup()
  }
})

test('clear removes metadata and assets and tolerates repeated clears', async () => {
  const { store, cleanup } = await temporaryStore()
  try {
    await store.save(PNG_A, 'a.png')
    await store.clear()
    assert.equal(await store.readMetadata(), null)
    assert.equal(await store.readMedia(), null)
    assert.deepEqual(await readdir(join(store.dataDir, 'assets')), [])
    await store.clear()
  } finally {
    await cleanup()
  }
})

test('corrupt metadata and a missing referenced asset reject explicitly', async () => {
  const { dir, store, cleanup } = await temporaryStore()
  try {
    const metadata = await store.save(PNG_A, 'a.png')
    await writeFile(join(dir, 'meta.json'), '{not-json')
    await assert.rejects(store.readMetadata(), (error: unknown) => {
      return error instanceof BackgroundStoreError && error.code === 'invalid' && error.status === 500
    })
    await unlink(join(dir, 'meta.json'))
    await mkdir(join(dir, 'assets'), { recursive: true })
    await writeFile(join(dir, 'meta.json'), JSON.stringify({ version: 1, metadata }))
    await unlink(join(dir, 'assets', `${metadata.revision}.png`))
    await assert.rejects(store.readMedia(), (error: unknown) => {
      return error instanceof BackgroundStoreError && error.code === 'invalid' && error.status === 500
    })
  } finally {
    await cleanup()
  }
})
