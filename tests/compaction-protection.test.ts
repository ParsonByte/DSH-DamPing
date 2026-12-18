import assert from 'node:assert/strict'
import test from 'node:test'
import type { Context } from '@deepseek-ai/cordis'
import { watchCompactionProtection } from '../src/host/compaction-protection'
import type { HandoffNoteStore } from '../src/host/handoff-notes'

interface TestSession {
  readonly id: string
  readonly surface: { replaceGeneration: number }
  readEvents(): Promise<readonly unknown[]>
}

interface TestTool {
  readonly name: string
  readonly description: string
  readonly parameters: Record<string, unknown>
  execute(args: unknown, exec: { agent?: { session: TestSession }; signal: AbortSignal }): Promise<string>
}

interface TestSection {
  readonly name: string
  readonly order: number
  text(context: { session?: TestSession }): string
}

function userEvent(seq: number, text: string): Record<string, unknown> {
  return {
    seq,
    type: 'user/message',
    data: { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text }] },
  }
}

async function flushMicrotasks(): Promise<void> {
  for (let index = 0; index < 8; index += 1) await Promise.resolve()
}

function harness(input: { events?: unknown[]; pruner?: { prune: () => number }; config?: Record<string, unknown>; probeReply?: string } = {}) {
  const events = input.events ?? []
  const session: TestSession = {
    id: 'session-1',
    surface: { replaceGeneration: 0 },
    readEvents: async () => events,
  }
  const agent = { session }
  const tools: TestTool[] = []
  const sections: TestSection[] = []
  const listeners = new Map<string, ((...args: unknown[]) => unknown)[]>()
  const saved = new Map<string, string[]>()
  const store = {
    dataDir: 'memory',
    load: async (id: string) => [...(saved.get(id) ?? [])],
    loadState: async (id: string) => ({ notes: [...(saved.get(id) ?? [])] }),
    save: async (id: string, notes: readonly string[]) => { saved.set(id, [...notes]) },
    saveState: async (id: string, state: { notes: readonly string[] }) => { saved.set(id, [...state.notes]) },
    appendNote: async (id: string, note: string, maxNotes: number) => {
      const current = [...(saved.get(id) ?? [])]
      if (current.includes(note)) return { state: { notes: current }, added: false }
      if (current.length >= maxNotes) throw new Error('handoff notes are limited to 20 entries')
      const next = [...current, note]
      saved.set(id, next)
      return { state: { notes: next }, added: true }
    },
    peek: (id: string) => { const notes = saved.get(id); return notes === undefined ? undefined : { notes: [...notes] } },
  } as unknown as HandoffNoteStore
  const logs = { info: [] as string[], warn: [] as string[] }
  const probeCalls: Array<Record<string, unknown>> = []
  const llmService = {
    stream: (options: Record<string, unknown>) => {
      probeCalls.push(options)
      const reply = input.probeReply ?? 'PASS'
      return (async function* () {
        yield { type: 'text-delta', index: 0, text: reply }
        yield { type: 'finish', reason: { kind: 'stop' } }
      })()
    },
  }
  const pruner = input.pruner === undefined ? undefined : {
    pruneSession: () => {
      const value = input.pruner?.prune() ?? 0
      session.surface.replaceGeneration += value
      return { pruned: value > 0 ? [1, 2] : [] }
    },
  }
  const scope = {
    llm: llmService,
    agents: { list: () => [agent] },
    agentPresets: { serviceFor: (_target: unknown, name: string) => name === 'toolResultPruner' ? pruner : undefined },
    tools: { register: (tool: TestTool) => { tools.push(tool); return () => {} } },
    systemPrompt: {
      getSectionOrder: (name: string) => name === 'PLAN_POLICY' ? 500 : name === 'DEPLOYMENT_PERSONA_SUFFIX' ? 10200 : 0,
      section: (section: TestSection) => { sections.push(section); return () => {} },
    },
    logger: {
      info: (message: string) => { logs.info.push(message) },
      warn: (message: string) => { logs.warn.push(message) },
    },
    on: (name: string, listener: (...args: unknown[]) => unknown) => {
      const list = listeners.get(name) ?? []
      list.push(listener)
      listeners.set(name, list)
      return () => {}
    },
  }
  const controller = {
    create: async (request: { cwd?: string }) => ({ sessionId: 'session-2', cwd: request.cwd }),
  }
  const ctx = {
    inject: (deps: string[], callback: (value: unknown) => void) => {
      if (deps.includes('sessionController')) callback({ ...scope, sessionController: controller })
      else callback(scope)
    },
  }
  watchCompactionProtection(ctx as unknown as Context, input.config ?? {}, { notes: store })
  const tool = (name: string): TestTool => {
    const found = tools.find(item => item.name === name)
    if (found === undefined) throw new Error(`tool ${name} missing`)
    return found
  }
  const section = (name: string): TestSection => {
    const found = sections.find(item => item.name === name)
    if (found === undefined) throw new Error(`section ${name} missing`)
    return found
  }
  const emit = async (name: string, ...args: unknown[]): Promise<unknown> => {
    const listener = listeners.get(name)?.[0]
    if (listener === undefined) throw new Error(`listener ${name} missing`)
    return await listener(...args)
  }
  const llm = (options: { purpose?: unknown; messages: Array<Record<string, unknown>> }, chunks: unknown[]) => {
    const listener = listeners.get('llm/stream')?.[0] as (
      options: { purpose?: unknown; messages: Array<Record<string, unknown>> },
      next: () => AsyncIterable<unknown>,
    ) => AsyncIterable<unknown>
    return listener(options, async function* () {
      for (const chunk of chunks) yield chunk
    })
  }
  return { session, agent, events, tools, sections, saved, logs, probeCalls, tool, section, emit, llm, listeners, store }
}

async function collect(iterable: AsyncIterable<unknown>): Promise<unknown[]> {
  const chunks: unknown[] = []
  for await (const chunk of iterable) chunks.push(chunk)
  return chunks
}

test('seeded user constraints are injected verbatim and can be disabled live', async () => {
  let enabled = 'on'
  const live = { get: () => enabled }
  const events = [userEvent(1, 'You must keep all original data.')]
  const h = harness({ events, config: { protectConstraints: live } })
  await flushMicrotasks()
  const constraints = h.section('dsh-damping:protected-constraints')
  assert.match(constraints.text({ session: h.session }), /You must keep all original data/)
  enabled = 'off'
  assert.equal(constraints.text({ session: h.session }), '')
})

test('session events add new user constraints and structured summary validation guards compaction', async () => {
  const h = harness()
  await flushMicrotasks()
  const constraints = h.section('dsh-damping:protected-constraints')
  assert.equal(constraints.text({ session: h.session }), '')
  await h.emit('session/event', h.session, userEvent(2, '禁止删除历史记录。'))
  assert.match(constraints.text({ session: h.session }), /禁止删除历史记录/)

  const options = () => ({
    purpose: 'compaction',
    provider: 'provider',
    model: 'model',
    messages: [
      { role: 'system', content: [{ type: 'text', text: 'system' }] },
      { role: 'user', content: [{ type: 'text', text: 'Summarize.' }] },
    ],
  })
  const firstOptions = options()
  const goodSummary = [
    '## task_overview\nwork',
    '## current_state\ndone',
    '## important_discoveries\nfound',
    '## next_steps\ncontinue',
    '## context_to_preserve\nkeep',
  ].join('\n')
  const chunks = [
    { type: 'text-delta', index: 0, text: goodSummary },
    { type: 'finish', reason: { kind: 'stop' } },
  ]
  const result = await collect(h.llm(firstOptions, chunks))
  assert.equal(result.length, 2)
  const lastMessage = firstOptions.messages.at(-1) as { content: Array<{ text?: string }> }
  assert.match(lastMessage.content.at(-1)?.text ?? '', /ADDITIONAL OUTPUT CONTRACT/)

  const bad = [{ type: 'text-delta', index: 0, text: 'plain summary' }, { type: 'finish', reason: { kind: 'stop' } }]
  await assert.rejects(collect(h.llm(options(), bad)), /missing sections/)
  const toolCall = [{ type: 'tool-call-delta', index: 0, id: 'c', name: 'x', argumentsDelta: '{}' }]
  await assert.rejects(collect(h.llm(options(), toolCall)), /tool-call/)
  assert.equal(h.probeCalls.length, 1)
  assert.equal(h.probeCalls[0]?.purpose, 'compaction-probe')
})

test('semantic probe rejection fails the summary attempt', async () => {
  const h = harness({ probeReply: 'FAIL: missing a key constraint' })
  const options = {
    purpose: 'compaction',
    provider: 'provider',
    model: 'model',
    messages: [
      { role: 'system', content: [{ type: 'text', text: 'system' }] },
      { role: 'user', content: [{ type: 'text', text: 'Summarize.' }] },
    ],
  }
  const good = [
    '## task_overview\nwork',
    '## current_state\ndone',
    '## important_discoveries\nfound',
    '## next_steps\ncontinue',
    '## context_to_preserve\nkeep',
  ].join('\n')
  const chunks = [
    { type: 'text-delta', index: 0, text: good },
    { type: 'finish', reason: { kind: 'stop' } },
  ]
  await assert.rejects(collect(h.llm(options, chunks)), /semantic probe rejected/)
})

test('summary-error recovery prunes tool results and reports progress to the official engine', async () => {
  let changed = 1
  const h = harness({ pruner: { prune: () => { const value = changed; changed = 0; return value ? 1 : 0 } } })
  const result = await h.emit('compaction/summary-error', { session: h.session, error: new Error('probe') }, () => false)
  assert.equal(result, true)
  assert.equal(h.session.surface.replaceGeneration, 1)
  assert.match(h.logs.info[0] ?? '', /pruned 2 tool results/)
  let nextCalled = false
  const second = await h.emit('compaction/summary-error', { session: h.session, error: new Error('again') }, () => {
    nextCalled = true
    return false
  })
  assert.equal(second, false)
  assert.equal(nextCalled, true)
})

test('history search finds shadowed records and handoff notes persist through the session tools', async () => {
  const h = harness({
    events: [
      userEvent(1, 'Keep the exact identifier alpha-42.'),
      { seq: 2, type: 'tool/result', data: { message: { content: [{ type: 'text', text: 'alpha-42 result body' }] } } },
    ],
  })
  const signal = new AbortController().signal
  const search = await h.tool('search_session_history').execute({ query: 'ALPHA-42', limit: 1 }, { agent: h.agent, signal })
  assert.match(search, /seq 1/)
  assert.match(search, /alpha-42/)
  assert.doesNotMatch(search, /seq 2/)
  await assert.rejects(h.tool('search_session_history').execute({ query: '' }, { agent: h.agent, signal }), /query/)

  const write = await h.tool('write_handoff_note').execute({ note: 'Resume from step 7.' }, { agent: h.agent, signal })
  assert.match(write, /saved/)
  assert.deepEqual(h.saved.get('session-1'), ['Resume from step 7.'])
  assert.match(await h.tool('read_handoff_notes').execute({}, { agent: h.agent, signal }), /Resume from step 7/)
  assert.match(h.section('dsh-damping:handoff-notes').text({ session: h.session }), /Resume from step 7/)
  await assert.rejects(h.tool('write_handoff_note').execute({ note: 'x', extra: 1 }, { agent: h.agent, signal }), /only "note"/)

  const created = await h.tool('new_context').execute({ handoff_note: 'Continue in fresh window.' }, { agent: h.agent, signal })
  assert.match(created, /session-2/)
  assert.deepEqual(h.saved.get('session-2'), ['Resume from step 7.', 'Continue in fresh window.'])
})

test('a note saved for a fresh session reaches its prompt section without a reload', async () => {
  const h = harness()
  await flushMicrotasks()
  const fresh: TestSession = { id: 'session-2', surface: { replaceGeneration: 0 }, readEvents: async () => [] }
  assert.equal(h.section('dsh-damping:handoff-notes').text({ session: fresh }), '')
  await h.store.saveState('session-2', {
    notes: ['Handoff from the other session'],
    handoff: { note: 'Handoff from the other session', cursor: 7 },
  })
  assert.match(h.section('dsh-damping:handoff-notes').text({ session: fresh }), /Handoff from the other session/)
})

test('the note tools read the shared handoff store instead of a stale session cache', async () => {
  const h = harness()
  await flushMicrotasks()
  await h.store.saveState('session-1', {
    notes: ['Auto note from the handoff route'],
    handoff: { note: 'Auto note from the handoff route', cursor: 7 },
  })
  const signal = new AbortController().signal
  const read = await h.tool('read_handoff_notes').execute({}, { agent: h.agent, signal })
  assert.match(read, /Auto note from the handoff route/)
  const written = await h.tool('write_handoff_note').execute(
    { note: 'Manual note written afterwards' },
    { agent: h.agent, signal },
  )
  assert.match(written, /saved \(2 total\)/)
  assert.deepEqual(h.saved.get('session-1'), [
    'Auto note from the handoff route',
    'Manual note written afterwards',
  ])
})
