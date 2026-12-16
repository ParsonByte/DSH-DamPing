import type { Context } from '@deepseek-ai/cordis'
import type { Config } from './config.js'
import type { IdleCompactionThreshold, ToggleOnOff } from '../core/context-types.js'
import {
  compactionWarningDue,
  DEFAULT_AUTO_COMPACT_IDLE_THRESHOLD,
  DEFAULT_AUTO_COMPACT_TURN_END,
  idleCompactionDue,
  isIdleCompactionThreshold,
  isToggleOnOff,
} from '../core/compaction-policy.js'
import { readLiveChoice } from './live-config.js'
import { selectSessionCompactionRange } from './compaction-window.js'
import { hardTruncateRange, type HardTruncateSessionLike } from './compaction-hard-truncate.js'

const IDLE_GROWTH_FLOOR_TOKENS = 1024
const IDLE_GROWTH_WINDOW_RATIO = 0.02
const IDLE_FAILURE_COOLDOWN_MS = 60_000
const IDLE_MAX_FAILURE_COOLDOWN_MS = 15 * 60_000
const COMPACTION_TOOL_NAME = 'compress_context'
const COMPACTION_WARNING_CONTEXT = 'dsh-damping:compaction-warning'
const COMPACTION_WARNING_TEXT = [
  'Context pressure is approaching the automatic compaction threshold for this session.',
  'If you are about to add large content, you can call compress_context to schedule compaction;',
  'automatic compaction remains enabled at its configured threshold.',
].join(' ')

export interface ProactiveCompactionOptions {
  now?: () => number
}

interface LoggerLike {
  info(message: string): void
  warn(message: string): void
}

interface CompactionSession {
  readonly id: string
  readonly surface: { readonly nodes: readonly number[] }
  readEvents(): Promise<readonly unknown[]>
  append(type: string, data: unknown, opts: unknown): unknown
}

interface CompactionAgentLike {
  readonly session: CompactionSession
  readonly options?: { provider?: string; model?: string }
}

interface CompactionResultLike {
  readonly shadowedSeqs: readonly unknown[]
  readonly shadowedTokenCount: number
}

interface PruneResultLike {
  readonly pruned: readonly unknown[]
  readonly charsRemoved: number
}

interface ToolResultPrunerLike {
  pruneSession(session: CompactionSession): PruneResultLike
}

interface CompactionEngineLike {
  readonly config?: { readonly auto?: boolean }
  compactIfNeeded(
    agent: CompactionAgentLike,
    trigger: 'pressure',
    signal: AbortSignal,
  ): Promise<CompactionResultLike | null>
  compactNow(agent: CompactionAgentLike, signal: AbortSignal): Promise<CompactionResultLike | null>
  compactRegion(
    start: number,
    end: number,
    agent: CompactionAgentLike,
    signal?: AbortSignal,
  ): Promise<CompactionResultLike>
}

interface AgentPresetsLike {
  serviceFor(agent: CompactionAgentLike, name: string): unknown
}

interface TokenMeterLike {
  measure(session: CompactionSession): { totalTokens: number }
  contextPressure(session: CompactionSession): { contextWindow?: number }
}

interface TurnStoppingEvent {
  readonly agent: CompactionAgentLike
  readonly turn: number
  readonly signal: AbortSignal
}

interface AgentStatusEvent {
  readonly agent: CompactionAgentLike
  readonly status: 'idle' | 'running'
}

interface ToolContentBlock {
  readonly type: 'text'
  readonly text: string
}

interface ToolRunContextLike {
  readonly agent?: CompactionAgentLike
  readonly signal: AbortSignal
}

interface CompactionToolDefinition {
  readonly name: string
  readonly description: string
  readonly parameters: Record<string, unknown>
  readonly output: {
    readonly schema: Record<string, unknown>
    render(args: unknown, value: string): ToolContentBlock[]
  }
  execute(args: unknown, exec: ToolRunContextLike): Promise<string>
}

interface ToolsLike {
  register(tool: CompactionToolDefinition): () => void
}

interface PromptContextEntry {
  readonly name: string
  readonly order: number
  readonly text: (context: { readonly session?: CompactionSession }) => string
  readonly required?: boolean
  readonly interpolate?: boolean
}

interface SystemPromptLike {
  context(entry: PromptContextEntry): () => void
  getContextOrder(name: string): number
}

interface CompactionToolsScope {
  readonly tools: ToolsLike
  readonly systemPrompt: SystemPromptLike
}

interface CompactionToolsHostScope extends CompactionToolsScope {
  readonly tokenMeter: TokenMeterLike
  readonly agentPresets: AgentPresetsLike
}

interface CompactionScope {
  readonly agentPresets: AgentPresetsLike
  readonly tokenMeter: TokenMeterLike
  readonly logger?: LoggerLike
  on(name: 'agent/turn-stopping', listener: (payload: TurnStoppingEvent) => Promise<void> | void): () => void
  on(name: 'agent/status', listener: (payload: AgentStatusEvent) => void): () => void
}

interface ProactiveCompactionHost {
  readonly logger?: LoggerLike
  inject(dependencies: readonly string[], callback: (scope: object) => void): void
}

interface IdleAttemptState {
  readonly anchorTokens: number
  readonly failures: number
  readonly nextAttemptAt: number
}

function failureCodeOf(error: unknown): string {
  if (error !== null && typeof error === 'object') {
    const code = (error as { code?: unknown }).code
    if (typeof code === 'string' && code.length > 0) return code
    const name = (error as { name?: unknown }).name
    if (typeof name === 'string' && name.length > 0) return name
  }
  return 'unknown'
}

function isExpectedSkip(error: unknown): boolean {
  const code = failureCodeOf(error)
  return code === 'busy' || code === 'cancelled'
}

function hasNoArguments(args: unknown): boolean {
  if (args === undefined) return true
  return args !== null && typeof args === 'object' && !Array.isArray(args) && Object.keys(args).length === 0
}

export function watchProactiveCompaction(
  ctx: Context,
  config: Config,
  options: ProactiveCompactionOptions = {},
): void {
  const host = ctx as unknown as ProactiveCompactionHost
  const readTurnEnd = readLiveChoice<ToggleOnOff>(
    config.autoCompactTurnEnd,
    isToggleOnOff,
    DEFAULT_AUTO_COMPACT_TURN_END,
  )
  const readIdleThreshold = readLiveChoice<IdleCompactionThreshold>(
    config.autoCompactIdleThreshold,
    isIdleCompactionThreshold,
    DEFAULT_AUTO_COMPACT_IDLE_THRESHOLD,
  )
  const readWarning = readLiveChoice<ToggleOnOff>(
    config.autoCompactWarning,
    isToggleOnOff,
    'on',
  )
  const now = options.now ?? (() => Date.now())
  const pendingManual = new WeakSet<CompactionSession>()

  host.inject(['agentPresets', 'tokenMeter'], (raw) => {
    const scope = raw as CompactionScope
    const logger = scope.logger ?? host.logger
    const idleStates = new WeakMap<CompactionSession, IdleAttemptState>()
    const warnedTurnEnd = new WeakSet<CompactionSession>()
    const compactionFor = (agent: CompactionAgentLike): CompactionEngineLike | undefined =>
      scope.agentPresets.serviceFor(agent, 'compaction') as CompactionEngineLike | undefined
    const officialAutoEnabled = (engine: CompactionEngineLike): boolean => engine.config?.auto !== false

    const maybePreservedCompaction = async (
      agent: CompactionAgentLike,
      engine: CompactionEngineLike,
      signal: AbortSignal,
    ): Promise<void> => {
      if (signal.aborted || !officialAutoEnabled(engine)) return
      const threshold = readIdleThreshold()
      if (threshold === 'off') return
      let tokens: number
      let contextWindow: number | undefined
      try {
        tokens = scope.tokenMeter.measure(agent.session).totalTokens
        contextWindow = scope.tokenMeter.contextPressure(agent.session).contextWindow
      } catch (error) {
        logger?.warn(`dsh-damping: sliding-window token measurement failed (${failureCodeOf(error)})`)
        return
      }
      if (contextWindow === undefined || !idleCompactionDue(tokens, contextWindow, threshold)) return
      const pruner = scope.agentPresets.serviceFor(agent, 'toolResultPruner') as ToolResultPrunerLike | undefined
      if (pruner !== undefined) {
        try {
          const pruned = pruner.pruneSession(agent.session)
          if (pruned.pruned.length > 0) {
            tokens = scope.tokenMeter.measure(agent.session).totalTokens
            contextWindow = scope.tokenMeter.contextPressure(agent.session).contextWindow ?? contextWindow
            logger?.info(`dsh-damping: sliding-window pre-pass pruned ${pruned.pruned.length} tool results`)
          }
        } catch (error) {
          logger?.warn(`dsh-damping: sliding-window pre-pass failed (${failureCodeOf(error)})`)
          return
        }
        if (contextWindow === undefined || !idleCompactionDue(tokens, contextWindow, threshold)) return
      }
      let range: { readonly start: number; readonly end: number } | null
      try {
        range = await selectSessionCompactionRange(agent.session)
      } catch (error) {
        logger?.warn(`dsh-damping: sliding-window range selection failed (${failureCodeOf(error)})`)
        return
      }
      if (range === null || signal.aborted) return
      try {
        const result = await engine.compactRegion(range.start, range.end, agent, signal)
        logger?.info(
          `dsh-damping: sliding-window compaction shadowed ${result.shadowedSeqs.length} `
          + `nodes (~${result.shadowedTokenCount} tokens)`,
        )
      } catch (error) {
        if (signal.aborted || isExpectedSkip(error)) return
        logger?.warn(`dsh-damping: sliding-window compaction failed (${failureCodeOf(error)})`)
        try {
          const truncated = hardTruncateRange(agent.session as unknown as HardTruncateSessionLike, range)
          if (truncated > 0) logger?.info(`dsh-damping: hard-truncation fallback removed ${truncated} context items`)
        } catch (fallbackError) {
          logger?.warn(`dsh-damping: hard-truncation fallback failed (${failureCodeOf(fallbackError)})`)
        }
      }
    }

    const recordIdleFailure = (
      session: CompactionSession,
      tokens: number,
      failuresBefore: number,
      failedAt: number,
      error: unknown,
    ): void => {
      if (isExpectedSkip(error)) return
      const failures = failuresBefore + 1
      const cooldown = Math.min(
        IDLE_MAX_FAILURE_COOLDOWN_MS,
        IDLE_FAILURE_COOLDOWN_MS * 2 ** (failures - 1),
      )
      idleStates.set(session, { anchorTokens: tokens, failures, nextAttemptAt: failedAt + cooldown })
      logger?.warn(`dsh-damping: idle fallback compaction failed (${failureCodeOf(error)})`)
    }

    const startIdleCompaction = (
      agent: CompactionAgentLike,
      engine: CompactionEngineLike,
      tokens: number,
      reason: 'manual' | 'fallback',
      failuresBefore: number,
    ): void => {
      const session = agent.session
      let operation: Promise<CompactionResultLike | null>
      try {
        operation = engine.compactNow(agent, new AbortController().signal)
      } catch (error) {
        if (reason === 'manual') {
          if (!isExpectedSkip(error)) logger?.warn(`dsh-damping: requested compaction failed (${failureCodeOf(error)})`)
        } else {
          recordIdleFailure(session, tokens, failuresBefore, now(), error)
        }
        return
      }
      void operation.then(
        (result) => {
          if (reason === 'fallback') {
            idleStates.set(session, { anchorTokens: tokens, failures: 0, nextAttemptAt: 0 })
          }
          if (result !== null) {
            logger?.info(
              `dsh-damping: ${reason === 'manual' ? 'requested' : 'idle fallback'} compaction shadowed `
              + `${result.shadowedSeqs.length} nodes (~${result.shadowedTokenCount} tokens)`,
            )
          }
        },
        (error: unknown) => {
          if (reason === 'manual') {
            if (!isExpectedSkip(error)) logger?.warn(`dsh-damping: requested compaction failed (${failureCodeOf(error)})`)
          } else {
            recordIdleFailure(session, tokens, failuresBefore, now(), error)
          }
        },
      )
    }

    scope.on('agent/turn-stopping', async ({ agent, signal }) => {
      const engine = compactionFor(agent)
      if (engine === undefined || signal.aborted || !officialAutoEnabled(engine) || readTurnEnd() !== 'on') return
      try {
        const result = await engine.compactIfNeeded(agent, 'pressure', signal)
        warnedTurnEnd.delete(agent.session)
        if (result !== null) {
          logger?.info(
            `dsh-damping: turn-end pressure compaction shadowed ${result.shadowedSeqs.length} `
            + `nodes (~${result.shadowedTokenCount} tokens)`,
          )
        } else {
          await maybePreservedCompaction(agent, engine, signal)
        }
      } catch (error) {
        if (signal.aborted || isExpectedSkip(error) || warnedTurnEnd.has(agent.session)) return
        warnedTurnEnd.add(agent.session)
        logger?.warn(`dsh-damping: turn-end pressure compaction failed (${failureCodeOf(error)})`)
      }
    })

    scope.on('agent/status', ({ agent, status }) => {
      if (status !== 'idle') return
      const session = agent.session
      const engine = compactionFor(agent)
      if (engine === undefined) return
      if (pendingManual.delete(session)) {
        startIdleCompaction(agent, engine, 0, 'manual', 0)
        return
      }
      if (!officialAutoEnabled(engine)) return
      const threshold = readIdleThreshold()
      if (threshold === 'off') return

      let tokens: number
      let contextWindow: number | undefined
      try {
        tokens = scope.tokenMeter.measure(agent.session).totalTokens
        contextWindow = scope.tokenMeter.contextPressure(agent.session).contextWindow
      } catch (error) {
        logger?.warn(`dsh-damping: idle compaction token measurement failed (${failureCodeOf(error)})`)
        return
      }
      if (contextWindow === undefined || !idleCompactionDue(tokens, contextWindow, threshold)) return

      const startedAt = now()
      const growth = Math.max(IDLE_GROWTH_FLOOR_TOKENS, Math.floor(contextWindow * IDLE_GROWTH_WINDOW_RATIO))
      const previous = idleStates.get(session)
      if (previous !== undefined && (startedAt < previous.nextAttemptAt || tokens < previous.anchorTokens + growth)) return

      const failuresBefore = previous?.failures ?? 0
      const pruner = scope.agentPresets.serviceFor(agent, 'toolResultPruner') as ToolResultPrunerLike | undefined
      if (pruner !== undefined) {
        try {
          const pruned = pruner.pruneSession(session)
          if (pruned.pruned.length > 0) {
            tokens = scope.tokenMeter.measure(session).totalTokens
            contextWindow = scope.tokenMeter.contextPressure(session).contextWindow ?? contextWindow
            idleStates.set(session, { anchorTokens: tokens, failures: failuresBefore, nextAttemptAt: startedAt })
            logger?.info(`dsh-damping: idle fallback pruned ${pruned.pruned.length} tool results before summarization`)
          }
        } catch (error) {
          recordIdleFailure(session, tokens, failuresBefore, now(), error)
          return
        }
        if (contextWindow === undefined || !idleCompactionDue(tokens, contextWindow, threshold)) return
      }
      startIdleCompaction(agent, engine, tokens, 'fallback', failuresBefore)
    })
  })

  host.inject(['tokenMeter', 'tools', 'systemPrompt', 'agentPresets'], (raw) => {
    const scope = raw as CompactionToolsHostScope
    scope.tools.register({
      name: COMPACTION_TOOL_NAME,
      description: 'Condense older conversation history to free context. Use when context usage is near the compaction threshold or before adding a large amount of content. Compaction uses the official DSH compaction policy and takes effect when the current turn reaches idle; system instructions and recent context remain protected by that policy.',
      parameters: { type: 'object', properties: {} },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args, exec) {
        if (!hasNoArguments(args)) throw new Error('compress_context takes no arguments')
        const agent = exec.agent
        if (agent === undefined) throw new Error('compress_context requires an active agent session')
        exec.signal.throwIfAborted()
        const engine = scope.agentPresets.serviceFor(agent, 'compaction') as CompactionEngineLike | undefined
        if (engine === undefined) throw new Error('compress_context is unavailable: this agent preset has no compaction service')
        let range: { readonly start: number; readonly end: number } | null = null
        try {
          range = await selectSessionCompactionRange(agent.session)
          if (range !== null) {
            const result = await engine.compactRegion(range.start, range.end, agent, exec.signal)
            return `Compacted ${result.shadowedSeqs.length} history items (~${result.shadowedTokenCount} tokens) while preserving the recent turns.`
          }
        } catch (error) {
          if (exec.signal.aborted) throw error
          if (range !== null) {
            try {
              const truncated = hardTruncateRange(agent.session as unknown as HardTruncateSessionLike, range)
              if (truncated > 0) return `Compaction could not produce a valid summary; hard-truncated ${truncated} older context items while preserving recent turns. Full history remains searchable via search_session_history.`
            } catch {
              // Scheduling below remains the final fallback when the surface cannot be replaced.
            }
          }
        }
        pendingManual.add(agent.session)
        return 'A sliding-window compaction range is not available yet (or the attempt could not complete). Context compaction is scheduled for this session after the current turn ends. Older history will be condensed by the official DSH compaction backend; recent history and system instructions are preserved according to its policy.'
      },
    })
    scope.systemPrompt.context({
      name: COMPACTION_WARNING_CONTEXT,
      order: scope.systemPrompt.getContextOrder('PLUGIN_CLIS') + 10,
      required: true,
      interpolate: false,
      text: ({ session }) => {
        if (session === undefined || readWarning() !== 'on') return ''
        try {
          const tokens = scope.tokenMeter.measure(session).totalTokens
          const contextWindow = scope.tokenMeter.contextPressure(session).contextWindow
          return compactionWarningDue(tokens, contextWindow, readIdleThreshold()) ? COMPACTION_WARNING_TEXT : ''
        } catch {
          return ''
        }
      },
    })
  })
}
