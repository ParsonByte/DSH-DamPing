import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { HANDOFF_MAX_OUTPUT_TOKENS, HANDOFF_ROUTE, HANDOFF_TIMEOUT_MS } from '../src/core/handoff'
import { RECAP_MAX_TRANSCRIPT_CHARS } from '../src/core/recap'
import { watchHandoff } from '../src/host/handoff-command'
import {
  HandoffNoteLimitError,
  HandoffNoteStore,
  type HandoffCompletion,
  type HandoffMemo,
  type HandoffNoteState,
} from '../src/host/handoff-notes'

interface HarnessOptions {
  readonly events?: readonly unknown[]
  readonly create?: (request: { cwd?: string; workspaceId?: string }, call: number) => Promise<{ sessionId: string }>
  readonly save?: (sessionId: string, notes: readonly string[]) => Promise<void>
  readonly reply?: string
  readonly cursor?: number | (() => number)
  readonly delayMs?: number
  readonly beforeReply?: () => Promise<void>
  readonly workspaceRegistry?: { list(): readonly { id: string; sessionIds: readonly string[] }[] }
  readonly notes?: HandoffNoteStore
}

function harness(options: HarnessOptions = {}) {
  const routes: Array<{ fetch: (request: Request) => Response | Promise<Response> }> = []
  const events = options.events ?? []
  const calls: Array<Record<string, unknown>> = []
  const saved = new Map<string, string[]>()
  const saves: Array<{ sessionId: string; notes: readonly string[] }> = []
  const memos = new Map<string, HandoffMemo>()
  const completions = new Map<string, HandoffCompletion[]>()
  const persist = async (sessionId: string, notes: readonly string[]): Promise<void> => {
    if (options.save !== undefined) await options.save(sessionId, notes)
    saved.set(sessionId, [...notes])
    saves.push({ sessionId, notes: [...notes] })
  }
  const memoryNotes = {
    dataDir: 'memory',
    load: async (sessionId: string) => [...(saved.get(sessionId) ?? [])],
    loadState: async (sessionId: string): Promise<HandoffNoteState> => ({
      notes: [...(saved.get(sessionId) ?? [])],
      ...(memos.has(sessionId) ? { handoff: memos.get(sessionId) } : {}),
      ...(completions.has(sessionId) ? { completed: [...(completions.get(sessionId) ?? [])] } : {}),
    }),
    saveState: async (sessionId: string, state: HandoffNoteState) => {
      await persist(sessionId, state.notes)
      if (state.handoff === undefined) memos.delete(sessionId)
      else memos.set(sessionId, state.handoff)
      if (state.completed === undefined || state.completed.length === 0) completions.delete(sessionId)
      else completions.set(sessionId, [...state.completed])
    },
    save: async (sessionId: string, notes: readonly string[]) => { await persist(sessionId, notes) },
    appendNote: async (sessionId: string, note: string, maxNotes: number) => {
      const current = await memoryNotes.loadState(sessionId)
      if (current.notes.includes(note)) return { state: current, added: false }
      if (current.notes.length >= maxNotes) throw new HandoffNoteLimitError(maxNotes)
      const state = { ...current, notes: [...current.notes, note] }
      await memoryNotes.saveState(sessionId, state)
      return { state, added: true }
    },
    replaceAutomaticNote: async (
      sessionId: string,
      memo: { note: string; cursor: number; truncated?: boolean; language?: 'zh' | 'en' },
      maxNotes: number,
    ) => {
      const current = await memoryNotes.loadState(sessionId)
      const notes = [...current.notes]
      if (current.handoff !== undefined) {
        const previous = notes.indexOf(current.handoff.note)
        if (previous >= 0) notes.splice(previous, 1)
      }
      if (!notes.includes(memo.note)) notes.push(memo.note)
      if (notes.length > maxNotes) throw new HandoffNoteLimitError(maxNotes)
      const state: HandoffNoteState = { ...current, notes, handoff: memo }
      await memoryNotes.saveState(sessionId, state)
      return state
    },
    mergeCopiedNotes: async (
      sessionId: string,
      notes: readonly string[],
      memo: { note: string; cursor: number; truncated?: boolean; language?: 'zh' | 'en' },
      maxNotes: number,
    ) => {
      const current = await memoryNotes.loadState(sessionId)
      const merged = [...current.notes]
      if (current.handoff !== undefined) {
        const previous = merged.indexOf(current.handoff.note)
        if (previous >= 0) merged.splice(previous, 1)
      }
      for (const note of notes) {
        if (!merged.includes(note)) merged.push(note)
      }
      if (merged.length > maxNotes) throw new HandoffNoteLimitError(maxNotes)
      const state: HandoffNoteState = { ...current, notes: merged, handoff: memo }
      await memoryNotes.saveState(sessionId, state)
      return state
    },
    recordCompleted: async (sessionId: string, entries: readonly HandoffCompletion[]) => {
      const current = await memoryNotes.loadState(sessionId)
      const ids = new Set(entries.map(entry => entry.handoffId))
      const kept = (current.completed ?? []).filter(entry => !ids.has(entry.handoffId))
      await memoryNotes.saveState(sessionId, { ...current, completed: [...kept, ...entries] })
    },
  } as unknown as HandoffNoteStore
  const agent = {
    model: { current: () => ({ provider: 'provider-a', model: 'model-a', reasoningEffort: 'high' }) },
    session: { id: 'session-1', header: { cwd: 'G:\\workspace' } },
  }
  const observation = {
    get cursor(): number {
      return typeof options.cursor === 'function'
        ? options.cursor()
        : options.cursor ?? (events.length === 0 ? -1 : events.length - 1)
    },
    data: { readEvents: async () => events },
    [Symbol.dispose]() {},
  }
  const llm = {
    stream: (request: Record<string, unknown>) => {
      calls.push(request)
      return (async function* () {
        if (options.delayMs !== undefined) {
          await new Promise<void>(resolve => setTimeout(resolve, options.delayMs))
        }
        if (options.beforeReply !== undefined) await options.beforeReply()
        yield { type: 'text-delta', text: options.reply ?? '  ## Task objective and current phase\n\nShip the handoff.  ' }
        yield { type: 'finish', reason: { kind: 'stop' } }
      })()
    },
  }
  let createCalls = 0
  const createRequests: Array<{ cwd?: string; workspaceId?: string }> = []
  const sessionController = {
    create: async (request: { cwd?: string; workspaceId?: string }) => {
      createCalls += 1
      createRequests.push(request)
      const custom = options.create
      if (custom !== undefined) return custom(request, createCalls)
      return { sessionId: 'new-session-' + String(createCalls) }
    },
  }
  const connection = {
    fetch: {
      register: (route: { fetch: (request: Request) => Response | Promise<Response> }) => {
        routes.push(route)
        return () => {}
      },
    },
  }
  const sessionQuery = {
    observeSession: async () => observation,
  }
  const workspaceRegistry = options.workspaceRegistry ?? {
    list: () => [{ id: 'workspace-1', sessionIds: ['session-1'] }],
  }
  const agents = { get: (id: string) => id === 'session-1' ? agent : undefined }
  const ctx = {
    inject: (_deps: string[], callback: (scope: unknown) => unknown) => callback({
      get: (name: string) => name === 'connection' ? connection
        : name === 'agents' ? agents
          : name === 'llm' ? llm
            : name === 'sessionQuery' ? sessionQuery
              : name === 'sessionController' ? sessionController
                : name === 'workspaceRegistry' ? workspaceRegistry
                : undefined,
      effect: (callback: () => () => void) => callback(),
    }),
  }
  const noteStore = options.notes ?? memoryNotes
  watchHandoff(ctx as never, { notes: noteStore })
  const route = routes[0]
  assert.ok(route)
  return {
    route,
    calls,
    saved,
    saves,
    memos,
    createCalls: () => createCalls,
    createRequests,
    sourceEvents: events,
    notes: noteStore,
  }
}

function request(body: unknown, signal?: AbortSignal): Request {
  return new Request('http://localhost' + HANDOFF_ROUTE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
}

function userEvents(): Record<string, unknown>[] {
  return [
    { type: 'session/title', data: { title: 'Recap workspace' }, time: 1, seq: 1 },
    { type: 'turn/start', data: { turn: 1 }, time: 2, seq: 2 },
    { type: 'user/message', data: { content: [{ type: 'text', text: 'Build handoff' }], source: { kind: 'user' } }, time: 2, seq: 3 },
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Handoff feature implemented.' }] } }, time: 3, seq: 4 },
  ]
}

test('handoff route creates a note and new session, then reuses the completed result', async () => {
  const h = harness({ events: userEvents() })
  const first = await h.route.fetch(request({ sessionId: 'session-1', extra: 'Keep the PTC note.', handoffId: 'handoff-request-1', language: 'zh' }))
  const body = await first.json() as { ok?: boolean; result?: { sessionId?: string; copiedNotes?: number; title?: string; reusedNote?: boolean; coveredThroughSeq?: number; transcriptTruncated?: boolean } }
  assert.equal(body.ok, true)
  assert.equal(body.result?.sessionId, 'new-session-1')
  assert.equal(body.result?.copiedNotes, 1)
  assert.equal(body.result?.title, 'Recap workspace')
  assert.equal(body.result?.coveredThroughSeq, 3)
  assert.equal(body.result?.reusedNote, undefined)
  assert.equal(body.result?.transcriptTruncated, undefined)
  assert.equal(h.calls.length, 1)
  assert.equal(h.calls[0]?.maxTokens, HANDOFF_MAX_OUTPUT_TOKENS)
  assert.equal(h.calls[0]?.reasoningEffort, 'high')
  assert.equal(h.createCalls(), 1)
  assert.equal(h.createRequests[0]?.workspaceId, 'workspace-1')
  assert.equal(h.createRequests[0]?.cwd, undefined)
  assert.equal(h.memos.get('session-1')?.cursor, 3)
  assert.equal(h.memos.get('new-session-1')?.cursor, -1)
  const source = h.saved.get('session-1') ?? []
  assert.equal(source.length, 1)
  assert.match(source[0] ?? '', /Ship the handoff/)
  assert.match(source[0] ?? '', /Keep the PTC note\./)
  assert.equal((source[0] ?? '').split('Keep the PTC note.').length - 1, 1)
  assert.deepEqual(h.saved.get('new-session-1'), source)

  const retried = await h.route.fetch(request({ sessionId: 'session-1', extra: 'Keep the PTC note.', handoffId: 'handoff-request-1', language: 'zh' }))
  const retryBody = await retried.json() as { ok?: boolean; result?: { sessionId?: string; alreadyExisted?: boolean } }
  assert.equal(retryBody.ok, true)
  assert.equal(retryBody.result?.sessionId, 'new-session-1')
  assert.equal(retryBody.result?.alreadyExisted, true)
  assert.equal(h.createCalls(), 1)
  assert.equal(h.calls.length, 1)
})

test('a completed handoff result survives a host restart', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'damping-handoff-restart-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const notes = new HandoffNoteStore(dir)
  const events = userEvents()
  const body = {
    sessionId: 'session-1',
    handoffId: 'handoff-restart-1',
    extra: 'Keep this constraint.',
    language: 'en',
  }

  const first = harness({ events, notes })
  const firstResponse = await first.route.fetch(request(body))
  const firstBody = await firstResponse.json() as {
    ok?: boolean
    result?: { sessionId?: string; alreadyExisted?: boolean }
  }
  assert.equal(firstBody.ok, true)
  assert.equal(firstBody.result?.sessionId, 'new-session-1')
  assert.equal(firstBody.result?.alreadyExisted, undefined)
  assert.equal(first.createCalls(), 1)
  assert.equal(first.calls.length, 1)

  const restarted = harness({ events, notes: new HandoffNoteStore(dir) })
  const retryResponse = await restarted.route.fetch(request(body))
  const retryBody = await retryResponse.json() as {
    ok?: boolean
    result?: { sessionId?: string; alreadyExisted?: boolean }
  }
  assert.equal(retryBody.ok, true)
  assert.equal(retryBody.result?.sessionId, firstBody.result?.sessionId)
  assert.equal(retryBody.result?.alreadyExisted, true)
  assert.equal(restarted.calls.length, 0, 'the restarted host must not call the model again')
  assert.equal(restarted.createCalls(), 0, 'the restarted host must not create a second session')
})

test('handoff retries after session creation failure without regenerating or duplicating notes', async () => {
  const events = userEvents()
  const h = harness({
    events,
    create: async (_request, call) => {
      if (call === 1) throw new Error('session store unavailable')
      return { sessionId: 'new-session-retry' }
    },
  })
  const first = await h.route.fetch(request({ sessionId: 'session-1', extra: 'Keep this once.', handoffId: 'handoff-retry-1', language: 'en' }))
  const body = await first.json() as { ok?: boolean; error?: { code?: string; noteSaved?: boolean } }
  assert.equal(body.ok, false)
  assert.equal(body.error?.code, 'dsh-damping/handoff-session-failed')
  assert.equal(body.error?.noteSaved, true)
  assert.equal(h.calls.length, 1)
  assert.equal((h.saved.get('session-1') ?? []).length, 1)

  const second = await h.route.fetch(request({ sessionId: 'session-1', extra: 'Keep this once.', handoffId: 'handoff-retry-2', language: 'en' }))
  const secondBody = await second.json() as { ok?: boolean; result?: { sessionId?: string } }
  assert.equal(secondBody.ok, true)
  assert.equal(secondBody.result?.sessionId, 'new-session-retry')
  assert.equal(h.calls.length, 1)
  assert.equal(h.createCalls(), 2)
  assert.equal((h.saved.get('session-1') ?? []).length, 1)
  assert.equal((h.saved.get('new-session-retry') ?? []).length, 1)
  assert.equal((h.saved.get('new-session-retry')?.[0] ?? '').split('Keep this once.').length - 1, 1)
})

test('handoff retries a failed note copy without creating another session', async () => {
  let copyCalls = 0
  const h = harness({
    events: userEvents(),
    create: async () => ({ sessionId: 'new-session-2' }),
    save: async (sessionId) => {
      if (sessionId === 'new-session-2' && copyCalls++ === 0) throw new Error('copy failed')
    },
  })
  const first = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-copy-1', language: 'en' }))
  const body = await first.json() as { ok?: boolean; error?: { code?: string; noteSaved?: boolean } }
  assert.equal(body.error?.code, 'dsh-damping/handoff-note-copy-failed')
  assert.equal(body.error?.noteSaved, true)
  assert.equal(h.createCalls(), 1)

  const second = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-copy-1', language: 'en' }))
  const secondBody = await second.json() as { ok?: boolean; result?: { sessionId?: string } }
  assert.equal(secondBody.ok, true)
  assert.equal(secondBody.result?.sessionId, 'new-session-2')
  assert.equal(h.createCalls(), 1)
  assert.equal(h.calls.length, 1)
})

test('handoff rejects empty sessions and invalid request ids before creating a session', async () => {
  const h = harness({ events: [{ type: 'turn/start', data: { turn: 1 }, time: 1, seq: 1 }] })
  let response = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-empty-1' }))
  let body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/handoff-empty')
  assert.equal(h.calls.length, 0)
  assert.equal(h.createCalls(), 0)

  response = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'bad' }))
  body = await response.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(body.error?.code, 'dsh-damping/bad-request')
  assert.equal(h.createCalls(), 0)
})

test('handoff waits for reasoning that runs past the old 90 second limit', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const h = harness({ events: userEvents(), delayMs: 95_000 })
    const pending = h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-slow-1', language: 'en' }))
    await new Promise<void>(resolve => setImmediate(resolve))
    t.mock.timers.tick(95_000)
    const response = await pending
    const body = await response.json() as { ok?: boolean; result?: { copiedNotes?: number } }
    assert.equal(body.ok, true)
    assert.equal(body.result?.copiedNotes, 1)
    assert.equal(h.calls.length, 1)
    assert.equal(h.calls[0]?.maxTokens, HANDOFF_MAX_OUTPUT_TOKENS)
    assert.ok(HANDOFF_TIMEOUT_MS > 95_000)
    assert.ok(HANDOFF_MAX_OUTPUT_TOKENS >= 12_000)
  } finally {
    t.mock.timers.reset()
  }
})

test('handoff falls back to the source cwd when no workspace owns the session', async () => {
  const h = harness({ events: userEvents(), workspaceRegistry: { list: () => [] } })
  const response = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-cwd-1', language: 'en' }))
  const body = await response.json() as { ok?: boolean }
  assert.equal(body.ok, true)
  assert.equal(h.createRequests[0]?.workspaceId, undefined)
  assert.equal(h.createRequests[0]?.cwd, 'G:\\workspace')
})

test('an unchanged source reuses the handoff memo without calling the model again', async () => {
  const h = harness({ events: userEvents() })
  const first = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-reuse-1', language: 'en' }))
  const firstBody = await first.json() as { ok?: boolean }
  assert.equal(firstBody.ok, true)
  assert.equal(h.calls.length, 1)
  assert.equal(h.createCalls(), 1)

  const second = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-reuse-2', language: 'en' }))
  const secondBody = await second.json() as { ok?: boolean; result?: { sessionId?: string; copiedNotes?: number; reusedNote?: boolean; coveredThroughSeq?: number } }
  assert.equal(secondBody.ok, true)
  assert.equal(secondBody.result?.sessionId, 'new-session-2')
  assert.equal(secondBody.result?.copiedNotes, 1)
  assert.equal(secondBody.result?.reusedNote, true)
  assert.equal(secondBody.result?.coveredThroughSeq, 3)
  assert.equal(h.calls.length, 1, 'unchanged source must not invoke the model again')
  assert.equal(h.createCalls(), 2)
  assert.equal((h.saved.get('session-1') ?? []).length, 1, 'only the current automatic note remains')
  assert.equal(h.memos.get('session-1')?.cursor, 3)
})

test('a language switch regenerates the handoff memo instead of reusing the other language', async () => {
  const h = harness({ events: userEvents() })
  const first = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-language-1',
    language: 'en',
  }))
  assert.equal((await first.json() as { ok?: boolean }).ok, true)
  assert.equal(h.calls.length, 1)
  assert.equal(h.memos.get('session-1')?.language, 'en')

  const second = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-language-2',
    language: 'zh',
  }))
  const secondBody = await second.json() as {
    ok?: boolean
    result?: { sessionId?: string; reusedNote?: boolean }
  }
  assert.equal(secondBody.ok, true)
  assert.equal(secondBody.result?.reusedNote, undefined)
  assert.equal(secondBody.result?.sessionId, 'new-session-2')
  assert.equal(h.calls.length, 2)
  assert.equal(h.memos.get('session-1')?.language, 'zh')
  const secondPrompt = h.calls[1]?.messages as Array<{ content: Array<{ text: string }> }>
  assert.match(secondPrompt[0]?.content[0]?.text ?? '', /请全程使用简体中文/)

  const third = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-language-3',
    language: 'zh',
  }))
  const thirdBody = await third.json() as { ok?: boolean; result?: { reusedNote?: boolean } }
  assert.equal(thirdBody.ok, true)
  assert.equal(thirdBody.result?.reusedNote, true)
  assert.equal(h.calls.length, 2)
  assert.equal(h.createCalls(), 3)
})

test('handoff marks whole-session excerpt truncation in its result and memo', async () => {
  const events = userEvents()
  events.push({
    type: 'user/message',
    data: {
      content: [{ type: 'text', text: 'x'.repeat(RECAP_MAX_TRANSCRIPT_CHARS + 1_000) }],
      source: { kind: 'user' },
    },
    time: 4,
    seq: 5,
  })
  const h = harness({ events })
  const response = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-truncated-1', language: 'en' }))
  const body = await response.json() as { ok?: boolean; result?: { transcriptTruncated?: boolean; coveredThroughSeq?: number } }
  assert.equal(body.ok, true)
  assert.equal(body.result?.transcriptTruncated, true)
  assert.equal(body.result?.coveredThroughSeq, 4)
  assert.equal(h.memos.get('session-1')?.truncated, true)
})

test('handoff preserves a manual note appended while the model is generating', async () => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => { release = resolve })
  const h = harness({ events: userEvents(), beforeReply: () => gate })
  const pending = h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-concurrent-1', language: 'en' }))
  while (h.calls.length === 0) await new Promise<void>(resolve => setImmediate(resolve))
  const appended = await h.notes.appendNote('session-1', 'Manual decision written during generation.', 20)
  assert.equal(appended.added, true)
  release()
  const response = await pending
  const body = await response.json() as { ok?: boolean; result?: { copiedNotes?: number } }
  assert.equal(body.ok, true)
  assert.equal(body.result?.copiedNotes, 2)
  const notes = await h.notes.load('session-1')
  assert.equal(notes.length, 2)
  assert.ok(notes.some(note => note.includes('Manual decision written during generation.')))
  assert.ok(notes.some(note => note.includes('Ship the handoff')))
  assert.deepEqual(await h.notes.load('new-session-1'), notes)
})

test('a failed handoff retry regenerates when the source gained new events', async () => {
  const events = userEvents()
  const h = harness({
    events,
    create: async (_request, call) => {
      if (call === 1) throw new Error('session store unavailable')
      return { sessionId: 'new-session-after-growth' }
    },
  })
  const first = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-growth-1', language: 'en' }))
  const firstBody = await first.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(firstBody.error?.code, 'dsh-damping/handoff-session-failed')
  events.push(
    { type: 'turn/start', data: { turn: 2 }, time: 3, seq: 4 },
    { type: 'user/message', data: { content: [{ type: 'text', text: 'New work after the failed handoff' }], source: { kind: 'user' } }, time: 4, seq: 5 },
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Handled the new work.' }] } }, time: 5, seq: 6 },
  )
  const second = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-growth-2', language: 'en' }))
  const secondBody = await second.json() as { ok?: boolean; result?: { copiedNotes?: number } }
  assert.equal(secondBody.ok, true)
  assert.equal(h.calls.length, 2)
  const secondPrompt = h.calls[1]?.messages as Array<{ content: Array<{ text: string }> }>
  assert.match(secondPrompt[1]?.content[0]?.text ?? '', /New work after the failed handoff/)
  assert.equal((await h.notes.load('session-1')).length, 1)
  assert.equal((await h.notes.load('new-session-after-growth')).length, 1)
  assert.equal(h.memos.get('session-1')?.cursor, 6)
})

test('all handoff ids that led to the same partial attempt remain idempotent', async () => {
  const h = harness({
    events: userEvents(),
    create: async (_request, call) => {
      if (call === 1) throw new Error('session store unavailable')
      return { sessionId: 'new-session-alias' }
    },
  })
  const first = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-alias-1', language: 'en' }))
  assert.equal((await first.json() as { ok?: boolean }).ok, false)
  const second = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-alias-2', language: 'en' }))
  const secondBody = await second.json() as { ok?: boolean; result?: { sessionId?: string } }
  assert.equal(secondBody.ok, true)
  assert.equal(secondBody.result?.sessionId, 'new-session-alias')
  assert.equal(h.calls.length, 1)

  const replay = await h.route.fetch(request({ sessionId: 'session-1', handoffId: 'handoff-alias-1', language: 'en' }))
  const replayBody = await replay.json() as { ok?: boolean; result?: { sessionId?: string; alreadyExisted?: boolean } }
  assert.equal(replayBody.ok, true)
  assert.equal(replayBody.result?.sessionId, 'new-session-alias')
  assert.equal(replayBody.result?.alreadyExisted, true)
  assert.equal(h.createCalls(), 2)
  assert.equal(h.calls.length, 1)
})

test('an abort after the new session exists still finishes copying notes and records success', async () => {
  let markStarted!: () => void
  const started = new Promise<void>((resolve) => { markStarted = resolve })
  let resolveCreate!: (value: { sessionId: string }) => void
  const h = harness({
    events: userEvents(),
    create: () => new Promise((resolve) => {
      resolveCreate = resolve
      markStarted()
    }),
  })
  const controller = new AbortController()
  const pending = h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-cancel-after-create',
    language: 'en',
  }, controller.signal))
  await started
  controller.abort()
  resolveCreate({ sessionId: 'new-session-after-cancel' })
  const response = await pending
  const body = await response.json() as { ok?: boolean; result?: { sessionId?: string } }
  assert.equal(body.ok, true)
  assert.equal(body.result?.sessionId, 'new-session-after-cancel')
  assert.deepEqual(await h.notes.load('new-session-after-cancel'), await h.notes.load('session-1'))
  assert.equal((await h.notes.load('new-session-after-cancel')).length, 1)

  const retried = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-cancel-after-create',
    language: 'en',
  }))
  const retryBody = await retried.json() as { ok?: boolean; result?: { sessionId?: string; alreadyExisted?: boolean } }
  assert.equal(retryBody.ok, true)
  assert.equal(retryBody.result?.sessionId, 'new-session-after-cancel')
  assert.equal(retryBody.result?.alreadyExisted, true)
  assert.equal(h.createCalls(), 1)
})

test('a completed handoff id starts a new handoff when the source gained new events', async () => {
  const events = userEvents()
  const h = harness({ events })
  const first = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-stale-completed',
    extra: 'Keep the original constraint.',
    language: 'en',
  }))
  const firstBody = await first.json() as { ok?: boolean; result?: { sessionId?: string } }
  assert.equal(firstBody.ok, true)
  assert.equal(firstBody.result?.sessionId, 'new-session-1')

  events.push(
    { type: 'turn/start', data: { turn: 2 }, time: 3, seq: 4 },
    { type: 'user/message', data: { content: [{ type: 'text', text: 'Work completed after the first handoff' }], source: { kind: 'user' } }, time: 4, seq: 5 },
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Finished the follow-up.' }] } }, time: 5, seq: 6 },
  )
  const second = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-stale-completed',
    extra: 'Keep the original constraint.',
    language: 'en',
  }))
  const secondBody = await second.json() as { ok?: boolean; result?: { sessionId?: string; alreadyExisted?: boolean; coveredThroughSeq?: number } }
  assert.equal(secondBody.ok, true)
  assert.equal(secondBody.result?.sessionId, 'new-session-2')
  assert.equal(secondBody.result?.alreadyExisted, undefined)
  assert.equal(secondBody.result?.coveredThroughSeq, 6)
  assert.equal(h.calls.length, 2)
  assert.equal(h.createCalls(), 2)
  const secondPrompt = h.calls[1]?.messages as Array<{ content: Array<{ text: string }> }>
  assert.match(secondPrompt[1]?.content[0]?.text ?? '', /Work completed after the first handoff/)
})

test('a completed handoff id with different extra notes runs as a new request', async () => {
  const h = harness({ events: userEvents() })
  const first = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-changed-extra',
    extra: 'First requirement',
    language: 'en',
  }))
  assert.equal((await first.json() as { ok?: boolean }).ok, true)
  const second = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-changed-extra',
    extra: 'Second requirement',
    language: 'en',
  }))
  const secondBody = await second.json() as { ok?: boolean; result?: { sessionId?: string; alreadyExisted?: boolean } }
  assert.equal(secondBody.ok, true)
  assert.equal(secondBody.result?.sessionId, 'new-session-2')
  assert.equal(secondBody.result?.alreadyExisted, undefined)
  assert.equal(h.createCalls(), 2)
  assert.equal(h.calls.length, 1)
  const sourceNotes = await h.notes.load('session-1')
  assert.equal(sourceNotes.length, 1)
  assert.doesNotMatch(sourceNotes[0] ?? '', /First requirement/)
  assert.match(sourceNotes[0] ?? '', /Second requirement/)
  assert.equal((sourceNotes[0] ?? '').split('## Additional user notes').length - 1, 1)
})

test('a retried note copy preserves manual notes already written in the new session', async () => {
  let failCopy = true
  const h = harness({
    events: userEvents(),
    create: async () => ({ sessionId: 'new-session-merge' }),
    save: async (sessionId) => {
      if (sessionId === 'new-session-merge' && failCopy) {
        failCopy = false
        throw new Error('copy failed')
      }
    },
  })
  const first = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-copy-merge',
    language: 'en',
  }))
  const firstBody = await first.json() as { ok?: boolean; error?: { code?: string } }
  assert.equal(firstBody.error?.code, 'dsh-damping/handoff-note-copy-failed')
  const appended = await h.notes.appendNote('new-session-merge', 'Manual note written in the new session.', 20)
  assert.equal(appended.added, true)

  const retried = await h.route.fetch(request({
    sessionId: 'session-1',
    handoffId: 'handoff-copy-merge',
    language: 'en',
  }))
  const retryBody = await retried.json() as { ok?: boolean; result?: { copiedNotes?: number } }
  assert.equal(retryBody.ok, true)
  assert.equal(retryBody.result?.copiedNotes, 2)
  const notes = await h.notes.load('new-session-merge')
  assert.equal(notes.length, 2)
  assert.ok(notes.includes('Manual note written in the new session.'))
  assert.ok(notes.some(note => note.includes('Ship the handoff')))
  assert.equal(h.memos.get('new-session-merge')?.cursor, -1)
  assert.equal(h.createCalls(), 1)
})
