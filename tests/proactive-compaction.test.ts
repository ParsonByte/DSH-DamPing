import assert from 'node:assert/strict'
import test from 'node:test'
import type { Context } from '@deepseek-ai/cordis'
import type { Config } from '../src/host/config'
import {
  watchProactiveCompaction,
  type ProactiveCompactionOptions,
} from '../src/host/proactive-compaction'

interface TestSession {
  readonly id: string
  readonly surface: { readonly nodes: readonly number[] }
  readEvents(): Promise<readonly unknown[]>
  append(type: string, data: unknown, opts: unknown): unknown
}

interface TestAgent {
  readonly session: TestSession
  readonly options: { readonly provider: string; readonly model: string }
}

interface CompactionResult {
  readonly shadowedSeqs: readonly number[]
  readonly shadowedTokenCount: number
}

interface IfNeededCall {
  readonly agent: TestAgent
  readonly trigger: string
  readonly signal: AbortSignal
}

interface NowCall {
  readonly agent: TestAgent
  readonly signal: AbortSignal
}

interface RegisteredTool {
  readonly name: string
  readonly description: string
  readonly parameters: Record<string, unknown>
  readonly output: {
    readonly schema: Record<string, unknown>
    render(args: unknown, value: string): Array<{ type: 'text'; text: string }>
  }
  execute(args: unknown, exec: { agent?: TestAgent; signal: AbortSignal }): Promise<string>
}

interface RegisteredPromptContext {
  readonly name: string
  readonly order: number
  readonly required?: boolean
  readonly interpolate?: boolean
  text(context: { session?: TestSession }): string
}

type IfNeeded = (agent: TestAgent, trigger: string, signal: AbortSignal) => Promise<CompactionResult | null>
type NowCompact = (agent: TestAgent, signal: AbortSignal) => Promise<CompactionResult | null>

function harness(input: {
  config?: Config
  tokens?: number
  contextWindow?: number
  measureError?: unknown
  now?: () => number
  ifNeeded?: IfNeeded
  nowCompact?: NowCompact
  officialAuto?: boolean
  presetCompaction?: boolean
  pruneToTokens?: number
  tooling?: boolean
  events?: unknown[]
  surfaceNodes?: number[]
  regionError?: unknown
} = {}) {
  const appends: Array<{ type: string; data: unknown; opts: unknown }> = []
  const session: TestSession = {
    id: 'session-1',
    surface: { nodes: input.surfaceNodes ?? [] },
    readEvents: async () => input.events ?? [],
    append: (type, data, opts) => { appends.push({ type, data, opts }); return undefined },
  }
  const agent: TestAgent = { session, options: { provider: 'provider', model: 'model' } }
  let tokens = input.tokens ?? 0
  let contextWindow = input.contextWindow
  const listeners = new Map<string, ((payload: unknown) => unknown)[]>()
  const logs = { info: [] as string[], warn: [] as string[] }
  const ifNeededCalls: IfNeededCall[] = []
  const nowCalls: NowCall[] = []
  const compactRegionCalls: Array<{ start: number; end: number; signal?: AbortSignal }> = []
  const injected: string[][] = []
  const pruneCalls: number[] = []
  const registeredTools: RegisteredTool[] = []
  const promptContexts: RegisteredPromptContext[] = []
  const contextOrderRequests: string[] = []
  const result: CompactionResult = { shadowedSeqs: [1, 2], shadowedTokenCount: 123 }
  const ifNeeded: IfNeeded = input.ifNeeded ?? (async () => result)
  const nowCompact: NowCompact = input.nowCompact ?? (async () => result)
  const pruner = input.pruneToTokens === undefined ? undefined : {
    pruneSession: () => {
      const tokensBefore = tokens
      tokens = input.pruneToTokens ?? tokens
      pruneCalls.push(tokensBefore)
      return { pruned: [1, 2], charsRemoved: 42 }
    },
  }
  const toolsService = {
    register: (tool: RegisteredTool) => {
      registeredTools.push(tool)
      return () => {}
    },
  }
  const systemPromptService = {
    getContextOrder: (name: string) => {
      contextOrderRequests.push(name)
      return 220
    },
    context: (entry: RegisteredPromptContext) => {
      promptContexts.push(entry)
      return () => {}
    },
  }
  const scope = {
    compaction: {
      config: input.officialAuto === false ? { auto: false } : { auto: true },
      compactIfNeeded: (target: TestAgent, trigger: string, signal: AbortSignal) => {
        ifNeededCalls.push({ agent: target, trigger, signal })
        return ifNeeded(target, trigger, signal)
      },
      compactNow: (target: TestAgent, signal: AbortSignal) => {
        nowCalls.push({ agent: target, signal })
        return nowCompact(target, signal)
      },
      compactRegion: async (start: number, end: number, _target: TestAgent, signal?: AbortSignal) => {
        compactRegionCalls.push({ start, end, signal })
        if (input.regionError !== undefined) throw input.regionError
        return result
      },
    },
    tokenMeter: {
      measure: () => {
        if (input.measureError !== undefined) throw input.measureError
        return { totalTokens: tokens }
      },
      contextPressure: () => (contextWindow === undefined ? {} : { contextWindow }),
    },
    logger: {
      info: (message: string) => { logs.info.push(message) },
      warn: (message: string) => { logs.warn.push(message) },
    },
    on: (name: string, listener: (payload: unknown) => unknown) => {
      const set = listeners.get(name) ?? []
      set.push(listener)
      listeners.set(name, set)
      return () => {
        const index = set.indexOf(listener)
        if (index >= 0) set.splice(index, 1)
      }
    },
    agentPresets: {
      serviceFor: (_agent: TestAgent, name: string) => {
        if (name === 'compaction') return input.presetCompaction === false ? undefined : scope.compaction
        if (name === 'toolResultPruner') return pruner
        return undefined
      },
    },
  }
  const ctx = {
    inject: (dependencies: readonly string[], callback: (value: unknown) => void) => {
      injected.push([...dependencies])
      if (dependencies.join(',') === 'agentPresets,tokenMeter') {
        callback(scope)
      } else if (input.tooling === true) {
        callback({
          tokenMeter: scope.tokenMeter,
          agentPresets: scope.agentPresets,
          tools: toolsService,
          systemPrompt: systemPromptService,
        })
      }
    },
  }
  watchProactiveCompaction(ctx as unknown as Context, input.config ?? {}, input as ProactiveCompactionOptions)
  const emit = async (name: string, payload: unknown): Promise<void> => {
    const pending: unknown[] = []
    for (const listener of [...(listeners.get(name) ?? [])]) pending.push(listener(payload))
    await Promise.all(pending)
  }
  return {
    agent,
    logs,
    ifNeededCalls,
    nowCalls,
    compactRegionCalls,
    appends,
    injected,
    pruneCalls,
    registeredTools,
    promptContexts,
    contextOrderRequests,
    setTokens: (value: number) => { tokens = value },
    setContextWindow: (value: number | undefined) => { contextWindow = value },
    emit,
  }
}

async function flushMicrotasks(): Promise<void> {
  for (let index = 0; index < 6; index += 1) await Promise.resolve()
}

async function emitIdle(h: ReturnType<typeof harness>): Promise<void> {
  await h.emit('agent/status', { agent: h.agent, status: 'idle' })
  await flushMicrotasks()
}

test('turn-end precheck delegates to the official pressure compaction with the turn signal', async () => {
  const h = harness()
  const signal = new AbortController().signal
  await h.emit('agent/turn-stopping', { agent: h.agent, turn: 1, signal })
  assert.deepEqual(h.injected, [
    ['agentPresets', 'tokenMeter'],
    ['tokenMeter', 'tools', 'systemPrompt', 'agentPresets'],
  ])
  assert.equal(h.ifNeededCalls.length, 1)
  assert.equal(h.ifNeededCalls[0]?.agent, h.agent)
  assert.equal(h.ifNeededCalls[0]?.trigger, 'pressure')
  assert.equal(h.ifNeededCalls[0]?.signal, signal)
  assert.deepEqual(h.logs, { info: ['dsh-damping: turn-end pressure compaction shadowed 2 nodes (~123 tokens)'], warn: [] })
})

test('turn-end precheck respects disabled live config and aborted turns', async () => {
  let setting = 'on'
  const live = { get: () => setting }
  const h = harness({ config: { autoCompactTurnEnd: live as never } })
  const signal = new AbortController().signal
  await h.emit('agent/turn-stopping', { agent: h.agent, turn: 1, signal })
  setting = 'off'
  await h.emit('agent/turn-stopping', { agent: h.agent, turn: 2, signal })
  assert.equal(h.ifNeededCalls.length, 1)

  const off = harness({ config: { autoCompactTurnEnd: 'off' } })
  await off.emit('agent/turn-stopping', { agent: off.agent, turn: 1, signal })
  assert.equal(off.ifNeededCalls.length, 0)

  const aborted = new AbortController()
  aborted.abort()
  const enabled = harness()
  await enabled.emit('agent/turn-stopping', { agent: enabled.agent, turn: 1, signal: aborted.signal })
  assert.equal(enabled.ifNeededCalls.length, 0)
})

test('both automatic triggers defer to an official backend configured for manual-only operation', async () => {
  const h = harness({ tokens: 1000, contextWindow: 1000, officialAuto: false })
  const signal = new AbortController().signal
  await h.emit('agent/turn-stopping', { agent: h.agent, turn: 1, signal })
  await emitIdle(h)
  assert.equal(h.ifNeededCalls.length, 0)
  assert.equal(h.nowCalls.length, 0)
})

test('agents whose preset has no compaction service are skipped without measurement or warnings', async () => {
  const h = harness({ tokens: 1000, contextWindow: 1000, presetCompaction: false })
  const signal = new AbortController().signal
  await h.emit('agent/turn-stopping', { agent: h.agent, turn: 1, signal })
  await emitIdle(h)
  assert.equal(h.ifNeededCalls.length, 0)
  assert.equal(h.nowCalls.length, 0)
  assert.deepEqual(h.logs, { info: [], warn: [] })
})

test('turn-end precheck catches failures without failing the turn and warns once per session', async () => {
  const failure = Object.assign(new Error('provider unavailable'), { code: 'PROVIDER_FAILURE' })
  const h = harness({ ifNeeded: async () => { throw failure } })
  const signal = new AbortController().signal
  await assert.doesNotReject(h.emit('agent/turn-stopping', { agent: h.agent, turn: 1, signal }))
  await assert.doesNotReject(h.emit('agent/turn-stopping', { agent: h.agent, turn: 2, signal }))
  assert.equal(h.ifNeededCalls.length, 2)
  assert.equal(h.logs.warn.length, 1)
  assert.match(h.logs.warn[0] ?? '', /PROVIDER_FAILURE/)
})

test('idle fallback uses the official compactNow path at the default 90 percent window threshold', async () => {
  const h = harness({ tokens: 899, contextWindow: 1000 })
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 0)
  h.setTokens(900)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 1)
  assert.equal(h.nowCalls[0]?.agent, h.agent)
  assert.equal(h.nowCalls[0]?.signal.aborted, false)
  assert.deepEqual(h.logs, { info: ['dsh-damping: idle fallback compaction shadowed 2 nodes (~123 tokens)'], warn: [] })
})

test('idle fallback skips when disabled or when no context window is known', async () => {
  const disabled = harness({ tokens: 1000, contextWindow: 1000, config: { autoCompactIdleThreshold: 'off' } })
  await emitIdle(disabled)
  assert.equal(disabled.nowCalls.length, 0)

  const unknown = harness({ tokens: 1000, config: { autoCompactIdleThreshold: '80' } })
  await emitIdle(unknown)
  assert.equal(unknown.nowCalls.length, 0)
})

test('idle fallback reads its threshold live and ignores running status', async () => {
  let threshold = '90'
  const live = { get: () => threshold }
  const h = harness({
    tokens: 860,
    contextWindow: 1000,
    config: { autoCompactIdleThreshold: live as never },
  })
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 0)
  threshold = '85'
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 1)
  await h.emit('agent/status', { agent: h.agent, status: 'running' })
  assert.equal(h.nowCalls.length, 1)
})

test('idle fallback invokes compactNow synchronously inside the idle event', async () => {
  let resolveOperation: ((value: CompactionResult | null) => void) | undefined
  const h = harness({
    tokens: 900,
    contextWindow: 1000,
    nowCompact: () => new Promise<CompactionResult | null>((resolve) => { resolveOperation = resolve }),
  })
  await h.emit('agent/status', { agent: h.agent, status: 'idle' })
  assert.equal(h.nowCalls.length, 1)
  resolveOperation?.({ shadowedSeqs: [1], shadowedTokenCount: 20 })
  await flushMicrotasks()
  assert.equal(h.logs.warn.length, 0)
})

test('idle fallback treats a synchronous busy throw as an expected skip', async () => {
  const h = harness({
    tokens: 900,
    contextWindow: 1000,
    nowCompact: (() => { throw Object.assign(new Error('busy'), { code: 'busy' }) }) as NowCompact,
  })
  await emitIdle(h)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 2)
  assert.equal(h.logs.warn.length, 0)
})

test('idle fallback waits for meaningful context growth after an attempt', async () => {
  const h = harness({ tokens: 81_000, contextWindow: 100_000, config: { autoCompactIdleThreshold: '80' } })
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 1)
  h.setTokens(82_999)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 1)
  h.setTokens(83_000)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 2)
})

test('idle fallback applies exponential failure backoff and still requires token growth', async () => {
  let nowMs = 0
  const h = harness({
    tokens: 81_000,
    contextWindow: 100_000,
    config: { autoCompactIdleThreshold: '80' },
    now: () => nowMs,
    nowCompact: async () => { throw Object.assign(new Error('failed'), { code: 'SUMMARY_FAILED' }) },
  })
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 1)
  assert.equal(h.logs.warn.length, 1)

  nowMs = 59_999
  h.setTokens(90_000)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 1)

  nowMs = 60_000
  h.setTokens(82_000)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 1)

  h.setTokens(83_000)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 2)
  assert.equal(h.logs.warn.length, 2)

  nowMs = 179_999
  h.setTokens(95_000)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 2)

  nowMs = 180_000
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 3)
})

test('idle fallback ignores busy or cancelled compactions and isolates measurement failures', async () => {
  for (const code of ['busy', 'cancelled']) {
    const h = harness({
      tokens: 900,
      contextWindow: 1000,
      nowCompact: async () => { throw Object.assign(new Error(code), { code }) },
    })
    await emitIdle(h)
    await emitIdle(h)
    assert.equal(h.nowCalls.length, 2)
    assert.equal(h.logs.warn.length, 0)
  }

  const broken = harness({
    tokens: 900,
    contextWindow: 1000,
    measureError: Object.assign(new Error('bad fold'), { code: 'FOLD_FAILED' }),
  })
  await emitIdle(broken)
  assert.equal(broken.nowCalls.length, 0)
  assert.equal(broken.logs.warn.length, 1)
  assert.match(broken.logs.warn[0] ?? '', /FOLD_FAILED/)
})

test('idle fallback prunes tool results first and skips summarization when that relieves pressure', async () => {
  const relieved = harness({
    tokens: 81_000,
    contextWindow: 100_000,
    config: { autoCompactIdleThreshold: '80' },
    pruneToTokens: 70_000,
  })
  await emitIdle(relieved)
  assert.equal(relieved.pruneCalls.length, 1)
  assert.equal(relieved.nowCalls.length, 0)
  assert.match(relieved.logs.info[0] ?? '', /pruned 2 tool results/)

  const stillHigh = harness({
    tokens: 90_000,
    contextWindow: 100_000,
    config: { autoCompactIdleThreshold: '80' },
    pruneToTokens: 85_000,
  })
  await emitIdle(stillHigh)
  assert.equal(stillHigh.pruneCalls.length, 1)
  assert.equal(stillHigh.nowCalls.length, 1)
  assert.match(stillHigh.logs.info[0] ?? '', /pruned 2 tool results/)
  assert.match(stillHigh.logs.info[1] ?? '', /idle fallback compaction shadowed 2 nodes/)
})

test('the compress_context tool schedules a manual idle compaction even when automatic modes are off', async () => {
  const h = harness({
    tooling: true,
    officialAuto: false,
    config: { autoCompactIdleThreshold: 'off' },
    tokens: 1000,
    contextWindow: 1000,
  })
  assert.equal(h.registeredTools.length, 1)
  const tool = h.registeredTools[0]
  assert.ok(tool)
  assert.equal(tool.name, 'compress_context')
  assert.deepEqual(h.contextOrderRequests, ['PLUGIN_CLIS'])
  const signal = new AbortController().signal
  await assert.rejects(tool.execute({ unexpected: true }, { agent: h.agent, signal }), /takes no arguments/)
  await assert.rejects(tool.execute({}, { signal }), /requires an active agent/)
  const response = await tool.execute({}, { agent: h.agent, signal })
  assert.match(response, /scheduled/)
  await emitIdle(h)
  assert.equal(h.nowCalls.length, 1)
  assert.match(h.logs.info[0] ?? '', /requested compaction shadowed 2 nodes/)

  const automaticOff = harness({
    tooling: true,
    officialAuto: false,
    config: { autoCompactIdleThreshold: 'off' },
    tokens: 1000,
    contextWindow: 1000,
  })
  await emitIdle(automaticOff)
  assert.equal(automaticOff.nowCalls.length, 0)
})

test('compress_context runs an in-turn sliding-window compaction when preserved turns exist', async () => {
  const events = [
    { seq: 1, type: 'turn/start', data: { turn: 1 } },
    { seq: 2, type: 'user/message', data: {} },
    { seq: 3, type: 'assistant/message', data: { message: {} } },
    { seq: 4, type: 'turn/start', data: { turn: 2 } },
    { seq: 5, type: 'user/message', data: {} },
    { seq: 6, type: 'assistant/message', data: { message: {} } },
    { seq: 7, type: 'turn/start', data: { turn: 3 } },
    { seq: 8, type: 'user/message', data: {} },
    { seq: 9, type: 'assistant/message', data: { message: {} } },
  ]
  const h = harness({ tooling: true, events, surfaceNodes: [2, 3, 5, 6, 8, 9] })
  const tool = h.registeredTools[0]
  assert.ok(tool)
  const signal = new AbortController().signal
  const message = await tool.execute({}, { agent: h.agent, signal })
  assert.match(message, /Compacted 2 history items/)
  assert.deepEqual(h.compactRegionCalls.map(call => ({ start: call.start, end: call.end })), [{ start: 2, end: 3 }])
  assert.equal(h.nowCalls.length, 0)
})

test('compress_context falls back to hard truncation when the official summary transaction fails', async () => {
  const events = [
    { seq: 1, type: 'turn/start', data: { turn: 1 } },
    { seq: 2, type: 'user/message', data: {} },
    { seq: 3, type: 'assistant/message', data: { message: {} } },
    { seq: 4, type: 'turn/start', data: { turn: 2 } },
    { seq: 5, type: 'user/message', data: {} },
    { seq: 6, type: 'assistant/message', data: { message: {} } },
    { seq: 7, type: 'turn/start', data: { turn: 3 } },
    { seq: 8, type: 'user/message', data: {} },
    { seq: 9, type: 'assistant/message', data: { message: {} } },
  ]
  const h = harness({
    tooling: true,
    events,
    surfaceNodes: [2, 3, 5, 6, 8, 9],
    regionError: new Error('compaction summary failed'),
  })
  const tool = h.registeredTools[0]
  assert.ok(tool)
  const message = await tool.execute({}, { agent: h.agent, signal: new AbortController().signal })
  assert.match(message, /hard-truncated 2 older context items/)
  assert.equal(h.appends.length, 1)
  const append = h.appends[0]
  assert.equal(append?.type, 'user/message')
  assert.deepEqual((append?.opts as { surfaceOp?: unknown }).surfaceOp, { op: 'replace', startSeq: 2, endSeq: 3 })
  assert.deepEqual((append?.opts as { sourceEventSeqs?: unknown }).sourceEventSeqs, [2, 3])
  assert.equal(h.nowCalls.length, 0)
})

test('the compaction warning context activates at trigger minus the buffer and respects its live switch', async () => {
  const h = harness({ tooling: true, tokens: 799, contextWindow: 1000 })
  assert.equal(h.promptContexts.length, 1)
  const warning = h.promptContexts[0]
  assert.ok(warning)
  assert.equal(warning.name, 'dsh-damping:compaction-warning')
  assert.equal(warning.order, 230)
  assert.equal(warning.required, true)
  assert.equal(warning.interpolate, false)
  assert.equal(warning.text({ session: h.agent.session }), '')
  h.setTokens(800)
  const text = warning.text({ session: h.agent.session })
  assert.match(text, /compress_context/)

  const switchedOff = harness({
    tooling: true,
    tokens: 950,
    contextWindow: 1000,
    config: { autoCompactWarning: 'off' },
  })
  assert.equal(switchedOff.promptContexts[0]?.text({ session: switchedOff.agent.session }), '')
})
