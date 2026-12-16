import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  BACKGROUND_MAX_BYTES,
  BACKGROUND_NAME_MAX,
  detectBackgroundFormat,
  extensionForMime,
  parseBackgroundMetadata,
  type BackgroundErrorCode,
  type BackgroundMetadata,
} from '../core/background.js'

interface StoredBackground {
  readonly version: 1
  readonly metadata: BackgroundMetadata
}

export interface BackgroundMedia {
  readonly metadata: BackgroundMetadata
  readonly bytes: Buffer
}

export class BackgroundStoreError extends Error {
  readonly code: BackgroundErrorCode
  readonly status: number

  constructor(code: BackgroundErrorCode, status: number, message: string) {
    super(message)
    this.name = 'BackgroundStoreError'
    this.code = code
    this.status = status
  }
}

function isErrno(error: unknown, code: string): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === code
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sanitizeName(raw: string, extension: string): string {
  const basename = raw.replaceAll('\\', '/').split('/').at(-1) ?? ''
  const cleaned = basename
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, '')
    .trim()
  const clipped = cleaned.slice(0, BACKGROUND_NAME_MAX).trim()
  return clipped.length > 0 ? clipped : `background.${extension}`
}

export function resolveBackgroundDataDir(
  env: NodeJS.ProcessEnv = process.env,
  homeDirectory: string = homedir(),
): string {
  const configured = env.DSH_HOME?.trim()
  const home = configured ? resolve(configured) : join(homeDirectory, '.dsh')
  return join(home, 'data', 'dsh-damping', 'background')
}

export class BackgroundStore {
  private readonly metaFile: string
  private readonly assetsDir: string
  private tail: Promise<void> = Promise.resolve()

  constructor(
    readonly dataDir: string,
    private readonly maxBytes: number = BACKGROUND_MAX_BYTES,
  ) {
    this.metaFile = join(dataDir, 'meta.json')
    this.assetsDir = join(dataDir, 'assets')
  }

  readMetadata(): Promise<BackgroundMetadata | null> {
    return this.enqueue(async () => this.readMeta())
  }

  readMedia(): Promise<BackgroundMedia | null> {
    return this.enqueue(async () => {
      const metadata = await this.readMeta()
      if (metadata === null) return null
      try {
        const bytes = await readFile(this.assetPath(metadata))
        return { metadata, bytes }
      } catch (error) {
        if (isErrno(error, 'ENOENT')) {
          throw new BackgroundStoreError('invalid', 500, 'stored background asset is missing')
        }
        throw error
      }
    })
  }

  async save(bytes: Uint8Array, rawName: string): Promise<BackgroundMetadata> {
    if (bytes.length === 0) throw new BackgroundStoreError('empty', 400, 'background file is empty')
    if (bytes.length > this.maxBytes) throw new BackgroundStoreError('too-large', 413, 'background file is too large')
    const format = detectBackgroundFormat(bytes)
    if (format === null) throw new BackgroundStoreError('unsupported', 415, 'background format is unsupported')
    const revision = createHash('sha256').update(bytes).digest('hex').slice(0, 32)
    const metadata: BackgroundMetadata = Object.freeze({
      revision,
      name: sanitizeName(rawName, format.extension),
      mime: format.mime,
      size: bytes.length,
      kind: format.kind,
      motion: format.motion,
      updatedAt: new Date().toISOString(),
    })
    return this.enqueue(async () => {
      await mkdir(this.assetsDir, { recursive: true, mode: 0o700 })
      await this.writeAtomic(this.assetPath(metadata), bytes)
      const document: StoredBackground = { version: 1, metadata }
      await this.writeAtomic(this.metaFile, JSON.stringify(document))
      // Cleanup runs after the commit and must not turn a saved background into a failed request.
      await this.cleanupAssets(`${metadata.revision}.${format.extension}`).catch(() => undefined)
      return metadata
    })
  }

  clear(): Promise<void> {
    return this.enqueue(async () => {
      try {
        await unlink(this.metaFile)
      } catch (error) {
        if (!isErrno(error, 'ENOENT')) throw error
      }
      await this.cleanupAssets(null).catch(() => undefined)
    })
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation, operation)
    this.tail = result.then(() => undefined, () => undefined)
    return result
  }

  private async readMeta(): Promise<BackgroundMetadata | null> {
    let raw: string
    try {
      raw = await readFile(this.metaFile, 'utf8')
    } catch (error) {
      if (isErrno(error, 'ENOENT')) return null
      throw error
    }
    let document: unknown
    try {
      document = JSON.parse(raw)
    } catch {
      throw new BackgroundStoreError('invalid', 500, 'stored background metadata is not valid JSON')
    }
    if (!isRecord(document) || document.version !== 1) {
      throw new BackgroundStoreError('invalid', 500, 'stored background metadata has an unsupported version')
    }
    try {
      return parseBackgroundMetadata(document.metadata)
    } catch {
      throw new BackgroundStoreError('invalid', 500, 'stored background metadata is invalid')
    }
  }

  private assetPath(metadata: BackgroundMetadata): string {
    return join(this.assetsDir, `${metadata.revision}.${extensionForMime(metadata.mime)}`)
  }

  private async writeAtomic(target: string, data: string | Uint8Array): Promise<void> {
    const temporary = `${target}.${randomUUID()}.tmp`
    await writeFile(temporary, data, { mode: 0o600 })
    try {
      await rename(temporary, target)
    } catch (error) {
      await unlink(temporary).catch(() => undefined)
      throw error
    }
  }

  private async cleanupAssets(keep: string | null): Promise<void> {
    let names: string[]
    try {
      names = await readdir(this.assetsDir)
    } catch (error) {
      if (isErrno(error, 'ENOENT')) return
      throw error
    }
    await Promise.all(names.map(async (name) => {
      if (name === keep) return
      const isAsset = /^[0-9a-f]{16,64}\.[a-z0-9]+$/u.test(name)
      if (!isAsset && !name.endsWith('.tmp')) return
      await unlink(join(this.assetsDir, name)).catch((error: unknown) => {
        if (!isErrno(error, 'ENOENT')) throw error
      })
    }))
  }
}
