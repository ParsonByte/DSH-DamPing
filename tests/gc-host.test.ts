import assert from 'node:assert/strict'
import test from 'node:test'
import { chmod, mkdir, mkdtemp, readFile, rm, stat, symlink, utimes, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { zstdCompressSync } from 'node:zlib'
import { GC_CLEAN_ROUTE, GC_SCAN_ROUTE, type GcCleanResult, type GcReport } from '../src/core/gc'
import { applyGcHost } from '../src/host/gc'

const DAY = 24 * 60 * 60 * 1000

async function put(path: string, bytes: string | Buffer, ageMs?: number): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, bytes)
  if (ageMs !== undefined) {
    const when = new Date(Date.now() - ageMs)
    await utimes(path, when, when)
  }
}

function png(size: number): Buffer {
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(size - 8, 1)])
}

function sessionLog(rows: readonly unknown[]): Buffer {
  return Buffer.concat(rows.map(row => zstdCompressSync(Buffer.from(JSON.stringify(row) + '\n'))))
}

interface RegisteredRoute {
  readonly path: string
  readonly methods: readonly string[]
  readonly requestBody: string
  readonly fetch: (request: Request) => Response | Promise<Response>
}

function harness(home: string) {
  const routes = new Map<string, RegisteredRoute>()
  const warnings: string[] = []
  const connection = {
    fetch: {
      register(route: RegisteredRoute) {
        routes.set(route.path, route)
        return async () => { routes.delete(route.path) }
      },
    },
  }
  const ctx = {
    get(name: string): unknown {
      return name === 'dshHomePath' ? () => home : undefined
    },
    effect(callback: () => unknown): unknown {
      return callback()
    },
    inject(deps: readonly string[], callback: (scope: unknown) => void): void {
      if (deps.includes('connection')) {
        callback({
          get: (name: string) => (name === 'connection' ? connection : undefined),
          effect: ctx.effect,
        })
      }
    },
    logger: { warn: (line: string) => { warnings.push(line) } },
  }
  applyGcHost(ctx as never)
  const scanRoute = routes.get(GC_SCAN_ROUTE)
  const cleanRoute = routes.get(GC_CLEAN_ROUTE)
  assert.ok(scanRoute, 'scan route registered')
  assert.ok(cleanRoute, 'clean route registered')
  assert.deepEqual(scanRoute.methods, ['GET'])
  assert.deepEqual(cleanRoute.methods, ['POST'])
  assert.equal(scanRoute.requestBody, 'buffered')
  assert.equal(cleanRoute.requestBody, 'buffered')
  const scan = (): Promise<Response> => Promise.resolve(scanRoute.fetch(new Request(`http://localhost${GC_SCAN_ROUTE}`)))
  const clean = (body: unknown = {}): Promise<Response> => Promise.resolve(cleanRoute.fetch(new Request(`http://localhost${GC_CLEAN_ROUTE}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })))
  return { ctx, routes, warnings, scan, clean }
}

async function reportOf(response: Response): Promise<GcReport> {
  assert.equal(response.status, 200)
  return await response.json() as GcReport
}

async function cleanOf(response: Response): Promise<GcCleanResult> {
  assert.equal(response.status, 200)
  return await response.json() as GcCleanResult
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

test('GC scan reports usage split and cleans the four reference buckets', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-gc-test-'))
  t.after(async () => { await rm(home, { recursive: true, force: true }) })
  const hashes = {
    referenced: 'a'.repeat(64),
    orphan: 'b'.repeat(64),
    fresh: 'c'.repeat(64),
    cached: 'd'.repeat(64),
  }
  const project = join(home, 'sessions', '--tmp-project--', 'session-abc')
  const logPath = join(project, 'session.v4.jsonl.zstd')
  await put(logPath, sessionLog([
    { type: 'session', version: 4, id: 'session-abc', createdAt: 1, cwd: '/tmp' },
    {
      type: 'user/message',
      seq: 2,
      data: { content: [{ type: 'image', attachment: { attachmentId: `sha256:${hashes.referenced}`, mediaType: 'image/webp' } }] },
    },
  ]), undefined)
  await put(join(project, 'session.lock'), '', undefined)
  await put(join(home, 'attachments/v1/request-images/aa', hashes.referenced), png(1000), 30 * DAY)
  await put(join(home, 'attachments/v1/request-images/bb', hashes.orphan), png(2000), 40 * DAY)
  await put(join(home, 'attachments/v1/request-images/cc', hashes.fresh), png(3000), 5 * 60 * 1000)
  await put(join(home, 'cache/attachments/request-images/dd', hashes.cached), Buffer.alloc(5000, 4), 2 * DAY)
  await put(join(home, 'logs/startup-old.log'), 'x'.repeat(7000), 8 * DAY)
  await put(join(home, 'logs/startup-new.log'), 'y'.repeat(11), undefined)
  await put(join(home, 'notes/.DS_Store'), 'z'.repeat(13), 2 * DAY)
  await put(join(home, 'storages/workspace.json'), '{}', undefined)
  await put(join(home, 'README.md'), '# home\n', undefined)

  const h = harness(home)
  const report = await reportOf(await h.scan())
  const expectedHome = home.startsWith(`${homedir()}/`) ? `~${home.slice(homedir().length)}` : home
  assert.equal(report.home, expectedHome)
  const bucket = (id: string) => report.garbage.buckets.find(entry => entry.id === id)
  assert.deepEqual({ bytes: bucket('cache')?.bytes, files: bucket('cache')?.files }, { bytes: 5000, files: 1 })
  assert.deepEqual({ bytes: bucket('logs')?.bytes, files: bucket('logs')?.files }, { bytes: 7000, files: 1 })
  assert.deepEqual({ bytes: bucket('temp')?.bytes, files: bucket('temp')?.files }, { bytes: 13, files: 1 })
  assert.deepEqual({ bytes: bucket('orphans')?.bytes, files: bucket('orphans')?.files }, { bytes: 2000, files: 1 })
  assert.equal(report.garbage.orphanCheck, 'ok')
  assert.equal(report.garbage.bytes, 5000 + 7000 + 13 + 2000)
  const logSize = (await stat(logPath)).size
  assert.equal(report.total.bytes, 1000 + 2000 + 3000 + 5000 + 7000 + 11 + 13 + 2 + 7 + logSize)
  assert.equal(report.total.files, 11)
  const categories = new Map(report.categories.map(row => [row.id, row.bytes]))
  assert.equal(categories.get('attachments'), 6000)
  assert.equal(categories.get('cache'), 5000)
  assert.equal(categories.get('logs'), 7011)
  const types = new Map(report.types.map(row => [row.id, row.bytes]))
  assert.equal(types.get('session'), logSize)
  assert.equal(types.get('image'), 6000)
  assert.equal(types.get('data'), 2)

  const cleaned = await cleanOf(await h.clean())
  assert.deepEqual(cleaned.freed, { bytes: 5000 + 7000 + 13 + 2000, files: 4 })
  assert.deepEqual(cleaned.failed, [])
  assert.equal(await exists(join(home, 'cache/attachments/request-images/dd', hashes.cached)), false)
  assert.equal(await exists(join(home, 'logs/startup-old.log')), false)
  assert.equal(await exists(join(home, 'notes/.DS_Store')), false)
  assert.equal(await exists(join(home, 'attachments/v1/request-images/bb', hashes.orphan)), false)
  assert.equal((await stat(join(home, 'attachments/v1/request-images/aa', hashes.referenced))).size, 1000)
  assert.equal((await stat(join(home, 'attachments/v1/request-images/cc', hashes.fresh))).size, 3000)
  assert.equal((await stat(join(home, 'logs/startup-new.log'))).size, 11)
  assert.equal((await stat(join(home, 'README.md'))).size, 7)
  assert.ok((await readFile(logPath)).length > 0)
  assert.ok((await stat(join(home, 'cache'))).isDirectory())
  assert.equal(await exists(join(home, 'cache/attachments')), false)
  assert.ok((await stat(join(home, 'notes'))).isDirectory())

  const after = await reportOf(await h.scan())
  assert.equal(after.garbage.bytes, 0)
  assert.equal(after.total.bytes, report.total.bytes - cleaned.freed.bytes)
  assert.equal(after.total.files, 7)
  assert.equal(after.garbage.orphanCheck, 'ok')
})

test('GC clean validates its body and only removes the requested buckets', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-gc-select-'))
  t.after(async () => { await rm(home, { recursive: true, force: true }) })
  const cacheFile = join(home, 'cache', 'old.bin')
  const logFile = join(home, 'logs', 'old.log')
  await put(cacheFile, Buffer.alloc(1000, 1), 2 * DAY)
  await put(logFile, 'l'.repeat(500), 8 * DAY)
  const h = harness(home)

  for (const body of ['', '{bad', '[]', 'null', '{"buckets":[]}', '{"buckets":["bogus"]}', '{"buckets":"cache"}', '{"buckets":[42]}']) {
    const response = await h.clean(body)
    assert.equal(response.status, 400, `body rejected: ${body}`)
    assert.deepEqual(await response.json(), { error: 'bad-request' })
  }
  assert.equal((await stat(cacheFile)).size, 1000)
  assert.equal((await stat(logFile)).size, 500)

  const logsOnly = await cleanOf(await h.clean({ buckets: ['logs', 'not-a-bucket'] }))
  assert.deepEqual(logsOnly.freed, { bytes: 500, files: 1 })
  assert.equal(await exists(logFile), false)
  assert.equal((await stat(cacheFile)).size, 1000)

  const rest = await cleanOf(await h.clean())
  assert.deepEqual(rest.freed, { bytes: 1000, files: 1 })
  assert.equal(await exists(cacheFile), false)
})

test('GC skips unreferenced attachments when local session logs are absent or corrupt', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-gc-nosessions-'))
  t.after(async () => { await rm(home, { recursive: true, force: true }) })
  await mkdir(join(home, 'sessions'), { recursive: true })
  const orphan = join(home, 'attachments/v1/request-images/bb', 'b'.repeat(64))
  await put(orphan, png(4000), 40 * DAY)
  await put(join(home, 'cache/y.bin'), Buffer.alloc(200, 1), 3 * DAY)
  const h = harness(home)
  const report = await reportOf(await h.scan())
  assert.equal(report.garbage.orphanCheck, 'no-sessions')
  assert.equal(report.garbage.buckets.find(bucket => bucket.id === 'orphans')?.bytes, 0)
  assert.equal(report.garbage.buckets.find(bucket => bucket.id === 'cache')?.bytes, 200)
  const cleaned = await cleanOf(await h.clean())
  assert.deepEqual(cleaned.freed, { bytes: 200, files: 1 })
  assert.equal((await stat(orphan)).size, 4000)

  const corruptHome = await mkdtemp(join(tmpdir(), 'dsh-gc-corrupt-'))
  t.after(async () => { await rm(corruptHome, { recursive: true, force: true }) })
  await put(join(corruptHome, 'sessions/--tmp--/session-bad/session.v4.jsonl.zstd'), Buffer.from('not a zstd frame'), undefined)
  const corruptOrphan = join(corruptHome, 'attachments/v1/request-images/bb', 'b'.repeat(64))
  await put(corruptOrphan, png(4000), 40 * DAY)
  await put(join(corruptHome, 'cache/x.bin'), Buffer.alloc(100, 1), 3 * DAY)
  const bad = harness(corruptHome)
  const badReport = await reportOf(await bad.scan())
  assert.equal(badReport.garbage.orphanCheck, 'unreadable')
  assert.equal(badReport.garbage.buckets.find(bucket => bucket.id === 'orphans')?.bytes, 0)
  assert.equal(badReport.garbage.buckets.find(bucket => bucket.id === 'cache')?.bytes, 100)
  const badCleaned = await cleanOf(await bad.clean())
  assert.deepEqual(badCleaned.freed, { bytes: 100, files: 1 })
  assert.equal((await stat(corruptOrphan)).size, 4000)
})

test('GC treats an unreadable sessions directory as unknown references', {
  skip: process.platform === 'win32' || (typeof process.getuid === 'function' && process.getuid() === 0),
}, async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-gc-unreadable-'))
  t.after(async () => { await rm(home, { recursive: true, force: true }) })
  const sessions = join(home, 'sessions')
  await put(join(sessions, '--tmp--', 'session-x', 'session.v4.jsonl.zstd'), sessionLog([{ type: 'session', version: 4, id: 'session-x' }]), undefined)
  const orphan = join(home, 'attachments/v1/request-images/bb', 'b'.repeat(64))
  await put(orphan, png(4000), 40 * DAY)
  await chmod(sessions, 0o000)
  try {
    const h = harness(home)
    const report = await reportOf(await h.scan())
    assert.equal(report.garbage.orphanCheck, 'unreadable')
    assert.equal(report.garbage.buckets.find(bucket => bucket.id === 'orphans')?.bytes, 0)
    const cleaned = await cleanOf(await h.clean())
    assert.deepEqual(cleaned.freed, { bytes: 0, files: 0 })
  } finally {
    await chmod(sessions, 0o700)
  }
  assert.equal((await stat(orphan)).size, 4000)
})

test('GC reads plain JSONL logs completely and ignores a torn zstd tail', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-gc-plain-'))
  t.after(async () => { await rm(home, { recursive: true, force: true }) })
  const plainHash = 'e'.repeat(64)
  const zstdHash = '1'.repeat(64)
  const orphanHash = '2'.repeat(64)
  await put(
    join(home, 'sessions/--p--/session-a/session.jsonl'),
    JSON.stringify({ type: 'user/message', data: { ref: `sha256:${plainHash}` } }) + '\n',
    undefined,
  )
  const zstdFrame = zstdCompressSync(Buffer.from(JSON.stringify({ type: 'user/message', data: { ref: `sha256:${zstdHash}` } }) + '\n'))
  const tornMagicOnly = Buffer.from([0x28, 0xb5, 0x2f, 0xfd])
  await put(join(home, 'sessions/--p--/session-b/session.v4.jsonl.zstd'), Buffer.concat([zstdFrame, tornMagicOnly]), undefined)
  await put(join(home, 'attachments/v1/request-images/ee', plainHash), png(1000), 40 * DAY)
  await put(join(home, 'attachments/v1/request-images/11', zstdHash), png(2000), 40 * DAY)
  await put(join(home, 'attachments/v1/request-images/22', orphanHash), png(3000), 40 * DAY)
  const report = await reportOf(await harness(home).scan())
  assert.equal(report.garbage.orphanCheck, 'ok')
  assert.deepEqual(report.garbage.buckets.find(bucket => bucket.id === 'orphans'), {
    id: 'orphans', bytes: 3000, files: 1,
  })
  assert.equal(report.garbage.bytes, 3000)
})

test('GC ignores symbolic links and never deletes their targets', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-gc-symlink-'))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-gc-outside-'))
  t.after(async () => {
    await rm(home, { recursive: true, force: true })
    await rm(outside, { recursive: true, force: true })
  })
  await put(join(home, 'cache/legit.bin'), Buffer.alloc(100, 1), 2 * DAY)
  const target = join(outside, 'old.tmp')
  await put(target, 'external target', 2 * DAY)
  await symlink(outside, join(home, 'cache-link'), 'dir')
  await mkdir(join(home, 'notes'), { recursive: true })
  await symlink(target, join(home, 'notes/old.tmp'), 'file')
  const h = harness(home)
  const report = await reportOf(await h.scan())
  assert.equal(report.total.bytes, 100)
  assert.equal(report.total.files, 1)
  assert.equal(report.garbage.bytes, 100)
  assert.equal(report.garbage.orphanCheck, 'ok')
  const cleaned = await cleanOf(await h.clean())
  assert.deepEqual(cleaned.freed, { bytes: 100, files: 1 })
  assert.equal(await exists(target), true)
  assert.equal(await exists(join(outside, 'old.tmp')), true)
})

test('GC route errors use stable codes and generic logs', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-gc-errors-'))
  t.after(async () => { await rm(home, { recursive: true, force: true }) })
  const h = harness(home)
  h.ctx.get = (name: string): unknown => {
    if (name === 'dshHomePath') {
      const error = new Error(`EACCES: /secret/${home}`) as NodeJS.ErrnoException
      error.code = 'EACCES'
      throw error
    }
    return undefined
  }
  const scan = await h.scan()
  assert.equal(scan.status, 500)
  assert.deepEqual(await scan.json(), { error: 'permission' })
  const clean = await h.clean()
  assert.equal(clean.status, 500)
  assert.deepEqual(await clean.json(), { error: 'permission' })
  assert.deepEqual(h.warnings, ['[dsh-damping] GC scan failed', '[dsh-damping] GC clean failed'])
  assert.equal(h.warnings.join(' ').includes(home), false)
})
