import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

export function resolveHandoffNotesDir(
  env: NodeJS.ProcessEnv = process.env,
  homeDirectory: string = homedir(),
): string {
  const configured = env.DSH_HOME?.trim()
  const home = configured ? resolve(configured) : join(homeDirectory, '.dsh')
  return join(home, 'data', 'dsh-damping', 'handoff-notes')
}

export class HandoffNoteStore {
  constructor(readonly dataDir: string) {}

  private fileOf(sessionId: string): string {
    return join(this.dataDir, `${createHash('sha256').update(sessionId).digest('hex')}.json`)
  }

  async load(sessionId: string): Promise<string[]> {
    let raw: string
    try {
      raw = await readFile(this.fileOf(sessionId), 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw error
    }
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object') throw new TypeError('handoff notes store: expected an object')
    const record = parsed as { version?: unknown; notes?: unknown }
    if (record.version !== 1 || !Array.isArray(record.notes)
      || record.notes.some(note => typeof note !== 'string')) {
      throw new TypeError('handoff notes store: invalid record shape')
    }
    return [...record.notes]
  }

  async save(sessionId: string, notes: readonly string[]): Promise<void> {
    const target = this.fileOf(sessionId)
    if (notes.length === 0) {
      await unlink(target).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error
      })
      return
    }
    await mkdir(this.dataDir, { recursive: true })
    const temporary = `${target}.${randomUUID()}.tmp`
    await writeFile(temporary, JSON.stringify({ version: 1, notes: [...notes] }, null, 2), { mode: 0o600 })
    try {
      await rename(temporary, target)
    } catch (error) {
      await unlink(temporary).catch(() => {})
      throw error
    }
  }
}
