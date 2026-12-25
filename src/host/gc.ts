import { open, readdir, readFile, rm, rmdir, stat } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { homedir } from 'node:os'
import { zstdDecompressSync } from 'node:zlib'
import {
  GC_BUCKET_IDS,
  GC_CLEAN_ROUTE,
  GC_SCAN_ROUTE,
  isGcBucketId,
  type GcBucket,
  type GcBucketId,
  type GcCleanFailure,
  type GcCleanResult,
  type GcFailureReason,
  type GcGarbage,
  type GcOrphanCheck,
  type GcReport,
  type GcUsage,
  type GcUsageRow,
} from '../core/gc.js'

// Scans only $DSH_HOME and deletes only files matched by the four conservative garbage buckets below.

const CACHE_MIN_AGE_MS = 10 * 60 * 1000
const LOG_MIN_AGE_MS = 7 * 24 * 60 * 60 * 1000
const ORPHAN_MIN_AGE_MS = 30 * 24 * 60 * 60 * 1000

const HASH64 = /^[a-f0-9]{64}$/
const PARTIAL_HASH = /sha256:([a-f0-9]{64})/g
const SESSION_LOG = /\.jsonl(\.zstd)?$/
const ZSTD_MAGIC = 0xfd2fb528

const FAMILY_BY_EXT: ReadonlyMap<string, string> = new Map(Object.entries({
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image',
  heic: 'image', heif: 'image', bmp: 'image', ico: 'image', avif: 'image', tiff: 'image',
  mp4: 'video', mov: 'video', webm: 'video', mkv: 'video', avi: 'video', m4v: 'video',
  mp3: 'audio', wav: 'audio', m4a: 'audio', aac: 'audio', flac: 'audio', ogg: 'audio',
  pdf: 'document', doc: 'document', docx: 'document', xls: 'document', xlsx: 'document',
  ppt: 'document', pptx: 'document', pages: 'document', numbers: 'document', key: 'document',
  md: 'text', markdown: 'text', txt: 'text', log: 'text', rst: 'text', csv: 'text',
  json: 'data', jsonl: 'data', db: 'data', sqlite: 'data', sqlite3: 'data',
  yaml: 'config', yml: 'config', toml: 'config', ini: 'config', conf: 'config', properties: 'config',
  ts: 'code', tsx: 'code', js: 'code', jsx: 'code', mjs: 'code', cjs: 'code', py: 'code',
  rs: 'code', go: 'code', java: 'code', c: 'code', h: 'code', cc: 'code', cpp: 'code',
  hpp: 'code', sh: 'code', bash: 'code', zsh: 'code', map: 'code',
  zip: 'archive', gz: 'archive', tgz: 'archive', tar: 'archive', zst: 'archive',
  zstd: 'archive', '7z': 'archive', rar: 'archive', bz2: 'archive', xz: 'archive',
  node: 'binary', so: 'binary', dylib: 'binary', exe: 'binary', dll: 'binary',
  wasm: 'binary', bin: 'binary',
  html: 'text', htm: 'text', css: 'text', xml: 'text', lock: 'text', license: 'text',
}))

const TEMP_NAME = /^(?:\.DS_Store|Thumbs\.db|desktop\.ini)$/i
const TEMP_SUFFIX = /(?:~|\.tmp|\.temp|\.part|\.partial|\.crdownload|\.download|\.swp|\.swo)$/i

interface GcFile {
  readonly rel: string
  readonly size: number
  readonly mtimeMs: number
}

interface WalkResult {
  readonly files: GcFile[]
  readonly skipped: string[]
}

interface SessionRefs {
  readonly hashes: Set<string>
  readonly decoded: number
  readonly failed: number
  readonly ok: boolean
  readonly reason: GcOrphanCheck
}

interface MutableUsage {
  bytes: number
  files: number
}

interface FrameRange {
  readonly start: number
  readonly end: number
}

function topSegment(rel: string): string {
  const cut = rel.indexOf('/')
  return cut === -1 ? rel : rel.slice(0, cut)
}

function baseName(rel: string): string {
  const cut = rel.lastIndexOf('/')
  return cut === -1 ? rel : rel.slice(cut + 1)
}

function extensionOf(rel: string): string {
  const name = baseName(rel)
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}

function addUsage(rows: Map<string, MutableUsage>, id: string, file: GcFile): void {
  let row = rows.get(id)
  if (row === undefined) {
    row = { bytes: 0, files: 0 }
    rows.set(id, row)
  }
  row.bytes += file.size
  row.files += 1
}

function toUsageRows(rows: ReadonlyMap<string, MutableUsage>): GcUsageRow[] {
  return Array.from(rows, ([id, value]) => ({ id, ...value })).sort((a, b) => b.bytes - a.bytes)
}

function resolveHome(ctx: GcHostContext): string {
  const provided = ctx.get('dshHomePath')
  if (typeof provided === 'function') {
    try {
      const value = (provided as () => unknown)()
      if (typeof value === 'string' && value !== '') return value
    } catch {
      // A failing provider falls back to the documented DSH_HOME convention.
    }
  }
  const env = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return env === '' ? join(homedir(), '.dsh') : resolve(env)
}

function displayHome(home: string): string {
  const userHome = homedir()
  return home.startsWith(`${userHome}/`) ? `~${home.slice(userHome.length)}` : home
}

async function walkFiles(root: string): Promise<WalkResult> {
  const files: GcFile[] = []
  const skipped: string[] = []
  const queue: string[] = ['']
  while (queue.length > 0) {
    const rel = queue.pop()
    if (rel === undefined) break
    const abs = rel === '' ? root : join(root, rel)
    let entries
    try {
      entries = await readdir(abs, { withFileTypes: true })
    } catch {
      skipped.push(rel)
      continue
    }
    for (const entry of entries) {
      const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`
      if (entry.isSymbolicLink()) {
        skipped.push(childRel)
        continue
      }
      if (entry.isDirectory()) {
        queue.push(childRel)
        continue
      }
      if (!entry.isFile()) continue
      let info
      try {
        info = await stat(join(root, childRel))
      } catch {
        skipped.push(childRel)
        continue
      }
      files.push({ rel: childRel, size: info.size, mtimeMs: info.mtimeMs })
    }
  }
  return { files, skipped }
}

async function sniffFamily(abs: string): Promise<string | undefined> {
  let handle
  try {
    handle = await open(abs, 'r')
    const buffer = Buffer.alloc(12)
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0)
    if (bytesRead >= 8) {
      const b = buffer
      if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image'
      if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image'
      if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image'
      if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image'
      if (b.toString('latin1', 0, 4) === '%PDF') return 'document'
      if (b.toString('latin1', 4, 8) === 'ftyp') return 'video'
      if (b.toString('latin1', 0, 4) === 'PK\u0003\u0004') return 'archive'
      if (b.readUInt32LE(0) === ZSTD_MAGIC) return 'archive'
      if (b.toString('latin1', 0, 6) === 'SQLite') return 'data'
      if (b.toString('latin1', 0, 3) === 'ID3') return 'audio'
    }
  } catch {
    // A file that disappears or cannot be read during sniffing stays unknown.
  } finally {
    if (handle !== undefined) await handle.close().catch(() => undefined)
  }
  return undefined
}

async function familyOf(file: GcFile, home: string): Promise<string> {
  const name = baseName(file.rel)
  if (name.includes('.jsonl')) return 'session'
  const ext = extensionOf(file.rel)
  if (ext !== '') {
    const known = FAMILY_BY_EXT.get(ext)
    return known !== undefined ? known : 'other'
  }
  return (await sniffFamily(join(home, file.rel))) ?? 'other'
}

function attachmentHashOf(rel: string): string | undefined {
  const name = baseName(rel)
  if (HASH64.test(name)) return name
  const parts = rel.split('/')
  const parent = parts[parts.length - 2]
  return parent !== undefined && HASH64.test(parent) ? parent : undefined
}

function scanFrames(buffer: Buffer): FrameRange[] {
  const frames: FrameRange[] = []
  let offset = 0
  while (offset < buffer.length) {
    const start = offset
    if (buffer.length - offset < 4) break
    if (buffer.readUInt32LE(offset) !== ZSTD_MAGIC) {
      throw new Error('corrupt session log: bad frame magic')
    }
    offset += 4
    if (offset === buffer.length) break
    const descriptor = buffer.readUInt8(offset)
    offset += 1
    if ((descriptor & 0x18) !== 0) throw new Error('corrupt session log: reserved frame header bit')
    const contentSizeFlag = descriptor >>> 6
    const singleSegment = (descriptor & 0x20) !== 0
    const checksum = (descriptor & 0x04) !== 0
    const dictionaryFlag = descriptor & 0x03
    const dictionaryBytes = dictionaryFlag === 3 ? 4 : dictionaryFlag
    const contentSizeBytes = contentSizeFlag === 0 ? (singleSegment ? 1 : 0) : 1 << contentSizeFlag
    offset += (singleSegment ? 0 : 1) + dictionaryBytes + contentSizeBytes
    if (offset > buffer.length) break
    let complete = true
    for (;;) {
      if (buffer.length - offset < 3) { complete = false; break }
      const header = buffer.readUIntLE(offset, 3)
      offset += 3
      const lastBlock = (header & 1) !== 0
      const blockType = (header >>> 1) & 0x03
      const blockSize = header >>> 3
      if (blockType === 0x03) throw new Error('corrupt session log: reserved block type')
      offset += blockType === 0x01 ? 1 : blockSize
      if (offset > buffer.length) { complete = false; break }
      if (lastBlock) break
    }
    if (!complete) break
    if (checksum) offset += 4
    if (offset > buffer.length) break
    frames.push({ start, end: offset })
  }
  return frames
}

async function readSessionRefs(home: string, files: readonly GcFile[], skipped: readonly string[]): Promise<SessionRefs> {
  const hashes = new Set<string>()
  const logs = files.filter(file => topSegment(file.rel) === 'sessions' && SESSION_LOG.test(file.rel))
  let sessionsLocal = false
  try {
    sessionsLocal = (await stat(join(home, 'sessions'))).isDirectory()
  } catch {
    sessionsLocal = false
  }
  const walkFailed = skipped.some(rel => rel === 'sessions' || rel.startsWith('sessions/'))
  let decoded = 0
  let failed = 0
  for (const log of logs) {
    let buffer: Buffer
    try {
      buffer = await readFile(join(home, log.rel))
    } catch {
      failed += 1
      continue
    }
    try {
      if (log.rel.endsWith('.zstd')) {
        for (const frame of scanFrames(buffer)) {
          const text = zstdDecompressSync(buffer.subarray(frame.start, frame.end)).toString('utf8')
          for (const match of text.matchAll(PARTIAL_HASH)) {
            if (match[1] !== undefined) hashes.add(match[1])
          }
        }
      } else {
        for (const match of buffer.toString('utf8').matchAll(PARTIAL_HASH)) {
          if (match[1] !== undefined) hashes.add(match[1])
        }
      }
      decoded += 1
    } catch {
      failed += 1
    }
  }
  if (!sessionsLocal) return { hashes, decoded, failed, ok: false, reason: 'no-sessions' }
  if (walkFailed || failed > 0) return { hashes, decoded, failed, ok: false, reason: 'unreadable' }
  if (decoded === 0) return { hashes, decoded, failed, ok: false, reason: 'no-sessions' }
  return { hashes, decoded, failed, ok: true, reason: 'ok' }
}

async function referencesFor(home: string, files: readonly GcFile[], skipped: readonly string[]): Promise<SessionRefs> {
  if (!files.some(file => topSegment(file.rel) === 'attachments')) {
    return { hashes: new Set(), decoded: 0, failed: 0, ok: true, reason: 'ok' }
  }
  return readSessionRefs(home, files, skipped)
}

function bucketOf(file: GcFile, refs: SessionRefs, now: number): GcBucketId | undefined {
  const top = topSegment(file.rel)
  const name = baseName(file.rel)
  const age = now - file.mtimeMs
  if (top === 'cache' && age > CACHE_MIN_AGE_MS) return 'cache'
  if (top === 'logs' && /\.log$/i.test(name) && age > LOG_MIN_AGE_MS) return 'logs'
  if ((TEMP_NAME.test(name) || TEMP_SUFFIX.test(name)) && age > CACHE_MIN_AGE_MS) return 'temp'
  if (top === 'attachments' && refs.ok && age > ORPHAN_MIN_AGE_MS) {
    const hash = attachmentHashOf(file.rel)
    if (hash !== undefined && !refs.hashes.has(hash)) return 'orphans'
  }
  return undefined
}

async function buildReport(home: string): Promise<GcReport> {
  const { files, skipped } = await walkFiles(home)
  const categories = new Map<string, MutableUsage>()
  const types = new Map<string, MutableUsage>()
  let totalBytes = 0
  for (const file of files) {
    totalBytes += file.size
    addUsage(categories, file.rel.includes('/') ? topSegment(file.rel) : 'root', file)
    addUsage(types, await familyOf(file, home), file)
  }

  const refs = await referencesFor(home, files, skipped)
  const now = Date.now()
  const buckets: Record<GcBucketId, MutableUsage> = {
    cache: { bytes: 0, files: 0 },
    logs: { bytes: 0, files: 0 },
    temp: { bytes: 0, files: 0 },
    orphans: { bytes: 0, files: 0 },
  }
  let garbageBytes = 0
  let garbageFiles = 0
  for (const file of files) {
    const id = bucketOf(file, refs, now)
    if (id === undefined) continue
    buckets[id].bytes += file.size
    buckets[id].files += 1
    garbageBytes += file.size
    garbageFiles += 1
  }

  const garbage: GcGarbage = {
    bytes: garbageBytes,
    files: garbageFiles,
    orphanCheck: refs.ok ? 'ok' : refs.reason,
    buckets: GC_BUCKET_IDS.map((id): GcBucket => ({ id, ...buckets[id] })),
  }
  const total: GcUsage = { bytes: totalBytes, files: files.length }
  return {
    home: displayHome(home),
    generatedAt: now,
    total,
    categories: toUsageRows(categories),
    types: toUsageRows(types),
    garbage,
  }
}

function insideHome(home: string, abs: string): boolean {
  const rel = relative(home, abs)
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)
}

async function pruneEmptyDirs(home: string, directories: ReadonlySet<string>): Promise<void> {
  const ordered = [...directories].sort((a, b) => b.length - a.length)
  for (const directory of ordered) {
    let current = directory
    for (;;) {
      const parent = dirname(current)
      if (parent === current) break
      const rel = relative(home, parent)
      if (rel === '' || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) break
      try {
        await rmdir(current)
      } catch {
        break
      }
      current = parent
    }
  }
}

function failureReason(error: unknown): GcFailureReason {
  const code = error !== null && typeof error === 'object' ? (error as { code?: unknown }).code : undefined
  if (code === 'EACCES' || code === 'EPERM') return 'permission'
  if (code === 'ENOENT') return 'missing'
  if (code === 'ENOSPC') return 'space'
  return 'failed'
}

async function cleanBuckets(home: string, wanted: readonly GcBucketId[]): Promise<GcCleanResult> {
  const { files, skipped } = await walkFiles(home)
  const refs = await referencesFor(home, files, skipped)
  const now = Date.now()
  const selected = new Set(wanted)
  const directories = new Set<string>()
  const failed: GcCleanFailure[] = []
  let freedBytes = 0
  let freedFiles = 0
  for (const file of files) {
    const id = bucketOf(file, refs, now)
    if (id === undefined || !selected.has(id)) continue
    const abs = join(home, file.rel)
    if (!insideHome(home, abs)) continue
    try {
      await rm(abs, { force: true })
      freedBytes += file.size
      freedFiles += 1
      directories.add(dirname(abs))
    } catch (error) {
      failed.push({ reason: failureReason(error) })
    }
  }
  await pruneEmptyDirs(home, directories)
  return {
    freed: { bytes: freedBytes, files: freedFiles },
    failed,
    scan: await buildReport(home),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function wantedBuckets(body: unknown): readonly GcBucketId[] | null {
  if (!isRecord(body)) return null
  const raw = body.buckets
  if (raw === undefined) return GC_BUCKET_IDS
  if (!Array.isArray(raw) || raw.length === 0) return null
  const wanted: GcBucketId[] = []
  for (const value of raw) {
    if (isGcBucketId(value) && !wanted.includes(value)) wanted.push(value)
  }
  return wanted.length === 0 ? null : wanted
}

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
}

function errorResponse(error: string, status: number): Response {
  return jsonResponse({ error }, status)
}

export interface GcHostContext {
  get(name: string): unknown
  effect(callback: () => unknown, hint?: string): unknown
  inject(dependencies: readonly string[], callback: (scope: GcHostContext) => void): unknown
  logger?: { warn(message: string): void }
}

interface GcConnectionRoute {
  readonly path: string
  readonly methods: readonly string[]
  readonly requestBody: 'buffered'
  readonly fetch: (request: Request) => Response | Promise<Response>
}

interface GcConnectionFace {
  readonly fetch?: {
    register?(route: GcConnectionRoute): unknown
  }
}

export function applyGcHost(ctx: GcHostContext): void {
  if (ctx === null || typeof ctx !== 'object' || typeof ctx.get !== 'function'
    || typeof ctx.effect !== 'function' || typeof ctx.inject !== 'function') return
  ctx.inject(['connection'], (scope) => {
    const connection = scope.get('connection') as GcConnectionFace | undefined
    const fetch = connection?.fetch
    const register = fetch?.register
    if (fetch === undefined || typeof register !== 'function') return
    scope.effect(() => register.call(fetch, {
      path: GC_SCAN_ROUTE,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          return jsonResponse(await buildReport(resolveHome(ctx)))
        } catch (error) {
          ctx.logger?.warn('[dsh-damping] GC scan failed')
          return errorResponse(failureReason(error), 500)
        }
      },
    }), 'dsh-damping: gc scan route')
    scope.effect(() => register.call(fetch, {
      path: GC_CLEAN_ROUTE,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return errorResponse('bad-request', 400)
        }
        const wanted = wantedBuckets(body)
        if (wanted === null) return errorResponse('bad-request', 400)
        try {
          return jsonResponse(await cleanBuckets(resolveHome(ctx), wanted))
        } catch (error) {
          ctx.logger?.warn('[dsh-damping] GC clean failed')
          return errorResponse(failureReason(error), 500)
        }
      },
    }), 'dsh-damping: gc clean route')
  })
}
