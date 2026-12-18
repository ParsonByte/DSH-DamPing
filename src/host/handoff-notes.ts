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

/**
 * The latest active automatic handoff summary. `cursor` is the source event
 * position it covered; -1 marks a note copied into a brand-new session.
 */
export interface HandoffMemo {
  readonly note: string
  readonly cursor: number
  readonly truncated?: boolean
}

export interface HandoffNoteState {
  readonly notes: readonly string[]
  readonly handoff?: HandoffMemo
}

export class HandoffNoteLimitError extends Error {
  constructor(readonly maxNotes: number) {
    super(`handoff notes are limited to ${String(maxNotes)} entries`)
    this.name = 'HandoffNoteLimitError'
  }
}

export class HandoffNoteStore {
  constructor(readonly dataDir: string) {}

  /** Last loaded/saved state, for synchronous prompt-section reads after a handoff write. */
  private readonly cached = new Map<string, HandoffNoteState>()
  private readonly chains = new Map<string, Promise<void>>()

  private fileOf(sessionId: string): string {
    return join(this.dataDir, `${createHash('sha256').update(sessionId).digest('hex')}.json`)
  }

  private async runExclusive<T>(sessionId: string, task: () => Promise<T>): Promise<T> {
    const previous = this.chains.get(sessionId) ?? Promise.resolve()
    const next = previous.catch(() => undefined).then(task)
    const settled = next.then(() => undefined, () => undefined)
    this.chains.set(sessionId, settled)
    void settled.finally(() => {
      if (this.chains.get(sessionId) === settled) this.chains.delete(sessionId)
    })
    return next
  }

  private async readState(sessionId: string): Promise<HandoffNoteState> {
    let raw: string
    try {
      raw = await readFile(this.fileOf(sessionId), 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        const empty: HandoffNoteState = { notes: [] }
        this.cached.set(sessionId, empty)
        return empty
      }
      throw error
    }
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object') throw new TypeError('handoff notes store: expected an object')
    const record = parsed as { version?: unknown; notes?: unknown }
    if (record.version !== 1 || !Array.isArray(record.notes)
      || record.notes.some(note => typeof note !== 'string')) {
      throw new TypeError('handoff notes store: invalid record shape')
    }
    let handoff: HandoffMemo | undefined
    const candidate = (record as { handoff?: unknown }).handoff
    if (candidate !== undefined) {
      if (candidate === null || typeof candidate !== 'object') {
        throw new TypeError('handoff notes store: invalid handoff memo')
      }
      const memo = candidate as { note?: unknown; cursor?: unknown }
      if (typeof memo.note !== 'string' || memo.note.trim() === ''
        || typeof memo.cursor !== 'number' || !Number.isFinite(memo.cursor) || memo.cursor < -1) {
        throw new TypeError('handoff notes store: invalid handoff memo')
      }
      const truncated = (candidate as { truncated?: unknown }).truncated
      if (truncated !== undefined && typeof truncated !== 'boolean') {
        throw new TypeError('handoff notes store: invalid handoff memo')
      }
      handoff = { note: memo.note, cursor: memo.cursor, ...(truncated === true ? { truncated: true } : {}) }
    }
    const state: HandoffNoteState = { notes: [...record.notes], ...(handoff === undefined ? {} : { handoff }) }
    this.cached.set(sessionId, state)
    return state
  }

  async loadState(sessionId: string): Promise<HandoffNoteState> {
    return this.runExclusive(sessionId, () => this.readState(sessionId))
  }

  /** The last state observed by this store without another disk read, when one exists. */
  peek(sessionId: string): HandoffNoteState | undefined {
    return this.cached.get(sessionId)
  }

  async load(sessionId: string): Promise<string[]> {
    return [...(await this.loadState(sessionId)).notes]
  }

  private async writeState(sessionId: string, state: HandoffNoteState): Promise<HandoffNoteState> {
    const target = this.fileOf(sessionId)
    if (state.notes.length === 0 && state.handoff === undefined) {
      await unlink(target).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error
      })
      const empty: HandoffNoteState = { notes: [] }
      this.cached.set(sessionId, empty)
      return empty
    }
    await mkdir(this.dataDir, { recursive: true })
    const temporary = `${target}.${randomUUID()}.tmp`
    await writeFile(temporary, JSON.stringify({
      version: 1,
      notes: [...state.notes],
      ...(state.handoff === undefined ? {} : { handoff: state.handoff }),
    }, null, 2), { mode: 0o600 })
    try {
      await rename(temporary, target)
    } catch (error) {
      await unlink(temporary).catch(() => {})
      throw error
    }
    const stored: HandoffNoteState = {
      notes: [...state.notes],
      ...(state.handoff === undefined ? {} : { handoff: { ...state.handoff } }),
    }
    this.cached.set(sessionId, stored)
    return stored
  }

  async saveState(sessionId: string, state: HandoffNoteState): Promise<void> {
    await this.runExclusive(sessionId, async () => { await this.writeState(sessionId, state) })
  }

  async save(sessionId: string, notes: readonly string[]): Promise<void> {
    await this.runExclusive(sessionId, async () => {
      const prior = await this.readState(sessionId).catch(() => undefined)
      await this.writeState(sessionId, prior?.handoff === undefined ? { notes } : { notes, handoff: prior.handoff })
    })
  }

  /**
   * Append one manual note without dropping the current automatic memo or
   * losing a concurrent append from another writer.
   */
  async appendNote(
    sessionId: string,
    note: string,
    maxNotes: number,
  ): Promise<{ readonly state: HandoffNoteState; readonly added: boolean }> {
    return this.runExclusive(sessionId, async () => {
      const current = await this.readState(sessionId)
      if (current.notes.includes(note)) return { state: current, added: false }
      if (current.notes.length >= maxNotes) throw new HandoffNoteLimitError(maxNotes)
      const state = await this.writeState(sessionId, { ...current, notes: [...current.notes, note] })
      return { state, added: true }
    })
  }

  /**
   * Replace only the previous automatic note. Manual notes written while the
   * model was generating are merged from the latest on-disk state.
   */
  async replaceAutomaticNote(
    sessionId: string,
    memo: HandoffMemo,
    maxNotes: number,
  ): Promise<HandoffNoteState> {
    return this.runExclusive(sessionId, async () => {
      const current = await this.readState(sessionId)
      const notes = [...current.notes]
      if (current.handoff !== undefined) {
        const previous = notes.indexOf(current.handoff.note)
        if (previous >= 0) notes.splice(previous, 1)
      }
      if (!notes.includes(memo.note)) notes.push(memo.note)
      if (notes.length > maxNotes) throw new HandoffNoteLimitError(maxNotes)
      return this.writeState(sessionId, { notes, handoff: memo })
    })
  }

  /**
   * Copy notes into a freshly created session without discarding manual notes
   * that were already saved there before a retry could finish the copy.
   */
  async mergeCopiedNotes(
    sessionId: string,
    notes: readonly string[],
    memo: HandoffMemo,
    maxNotes: number,
  ): Promise<HandoffNoteState> {
    return this.runExclusive(sessionId, async () => {
      const current = await this.readState(sessionId)
      const merged = [...current.notes]
      if (current.handoff !== undefined) {
        const previous = merged.indexOf(current.handoff.note)
        if (previous >= 0) merged.splice(previous, 1)
      }
      for (const note of notes) {
        if (!merged.includes(note)) merged.push(note)
      }
      if (merged.length > maxNotes) throw new HandoffNoteLimitError(maxNotes)
      return this.writeState(sessionId, { notes: merged, handoff: memo })
    })
  }
}
