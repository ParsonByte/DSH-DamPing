import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { HandoffNoteStore } from '../src/host/handoff-notes'
import { watchHandoffNotesPrompt } from '../src/host/handoff-notes-prompt'

interface PromptSectionEntry {
  readonly name: string
  readonly order: number
  readonly text: (context: { readonly session?: { readonly id: string } }) => string
}

interface PromptHarnessOptions {
  readonly sessions?: readonly { readonly id: string }[]
}

interface Deferred<T> {
  readonly promise: Promise<T>
  resolve(value: T): void
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => { resolve = done })
  return { promise, resolve }
}

async function flushMicrotasks(): Promise<void> {
  for (let turn = 0; turn < 6; turn += 1) await Promise.resolve()
}

function harness(store: HandoffNoteStore, options: PromptHarnessOptions = {}) {
  const sections = new Map<string, PromptSectionEntry>()
  const listeners = new Map<string, (session: { id: string }) => void>()
  const warnings: string[] = []
  const ctx = {
    logger: { warn(message: string) { warnings.push(message) } },
    inject(dependencies: readonly string[], callback: (scope: object) => void) {
      assert.deepEqual([...dependencies], ['agents', 'systemPrompt'])
      callback({
        agents: { list: () => (options.sessions ?? []).map(session => ({ session })) },
        systemPrompt: {
          section(entry: PromptSectionEntry) { sections.set(entry.name, entry); return () => {} },
          getSectionOrder: () => 100,
        },
        on(name: string, listener: (session: { id: string }) => void) {
          listeners.set(name, listener)
          return () => {}
        },
      })
    },
  }
  watchHandoffNotesPrompt(ctx as never, store)
  const section = sections.get('dsh-damping:handoff-notes')
  assert.ok(section, 'handoff notes prompt section registered')
  return { section, listeners, warnings }
}

test('saved handoff notes are re-injected into the system prompt for the session', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-prompt-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = new HandoffNoteStore(dir)
  const h = harness(store)
  const session = { id: 'session-a' }
  assert.equal(h.section.order, 50)
  assert.equal(h.section.text({}), '')
  assert.equal(h.section.text({ session }), '')
  await store.save(session.id, ['Resume from step 7.', 'Keep the API stable.'])
  assert.equal(
    h.section.text({ session }),
    'Handoff notes saved for this session:\n- Resume from step 7.\n- Keep the API stable.',
  )
})

test('existing and newly created sessions load persisted handoff notes on seed', async () => {
  const existing = { id: 'existing' }
  const fresh = { id: 'fresh' }
  const loaded = new Map<string, Deferred<string[]>>([
    [existing.id, deferred<string[]>()],
    [fresh.id, deferred<string[]>()],
  ])
  const store = {
    load: (sessionId: string) => loaded.get(sessionId)?.promise ?? Promise.resolve([]),
    peek: () => undefined,
  } as unknown as HandoffNoteStore
  const h = harness(store, { sessions: [existing] })
  assert.equal(h.section.text({ session: existing }), '')
  loaded.get(existing.id)?.resolve(['Persisted note.'])
  await flushMicrotasks()
  assert.equal(
    h.section.text({ session: existing }),
    'Handoff notes saved for this session:\n- Persisted note.',
  )
  h.listeners.get('session/created')?.(fresh)
  assert.equal(h.section.text({ session: fresh }), '')
  loaded.get(fresh.id)?.resolve(['Fresh note.'])
  await flushMicrotasks()
  assert.equal(
    h.section.text({ session: fresh }),
    'Handoff notes saved for this session:\n- Fresh note.',
  )
  assert.deepEqual(h.warnings, [])
})

test('handoff note load failures warn and keep the prompt section empty', async () => {
  const session = { id: 'broken' }
  const store = {
    load: () => Promise.reject(new Error('disk unavailable')),
    peek: () => undefined,
  } as unknown as HandoffNoteStore
  const h = harness(store, { sessions: [session] })
  await flushMicrotasks()
  assert.equal(h.warnings.length, 1)
  assert.match(h.warnings[0] ?? '', /handoff note load failed \(Error\)/)
  assert.equal(h.section.text({ session }), '')
})
