import type { Context } from '@deepseek-ai/cordis'

const BTW_SIDE_POLICY = [
  'This is a temporary read-only side conversation for a quick question about the main conversation.',
  'Tools are unavailable here: do not edit files, run commands, change settings, or alter session state.',
  'Answer only the side question using the conversation above as reference. Be concise; if the reference does not support an answer, say so.',
].join(' ')

interface SideSessionLike {
  readonly header?: { readonly origin?: unknown }
}

interface SideAgentLike {
  readonly session?: SideSessionLike
  readonly ctx?: {
    readonly tools?: {
      restrict?(filter: { readonly allow?: readonly string[]; readonly deny?: readonly string[] }): () => void
    }
  }
}

interface AgentsFace {
  list?(): readonly SideAgentLike[]
}

interface ToolsGuardExecution {
  readonly agent?: SideAgentLike
}

interface ToolsFace {
  guard?(guard: (execution: ToolsGuardExecution) => string | { readonly reason: string; readonly info?: unknown } | undefined): () => void
}

interface PromptSectionContext {
  readonly session?: SideSessionLike
}

interface SystemPromptFace {
  section(entry: {
    readonly name: string
    readonly order: number
    readonly text: (context: PromptSectionContext) => string
    readonly interpolate?: boolean
    readonly replacement?: string
  }): () => void
  getSectionOrder(name: string): number
}

interface PolicyScope {
  get?(name: string): unknown
  readonly agents?: AgentsFace
  readonly systemPrompt?: SystemPromptFace
  effect?(callback: () => void | (() => void), label?: string): void
  on?(
    name: string,
    listener: (payload: unknown) => unknown,
    options?: { readonly global?: boolean },
  ): unknown
}

function isSideAgent(agent: SideAgentLike | undefined): agent is SideAgentLike {
  return agent?.session?.header?.origin === 'side'
}

export function watchBtwSidePolicy(ctx: Context): void {
  const scopeContext = ctx as unknown as {
    inject(dependencies: readonly string[], callback: (scope: unknown) => void): void
  }
  scopeContext.inject(['agents', 'tools'], (raw) => {
    const scope = raw as PolicyScope
    const agents = (scope.get?.('agents') ?? scope.agents) as AgentsFace | undefined
    const tools = (scope.get?.('tools') ?? (raw as { tools?: ToolsFace }).tools) as ToolsFace | undefined
    if (agents === undefined || tools === undefined) return
    const masks = new Map<SideAgentLike, () => void>()
    const attach = (agent: SideAgentLike | undefined): void => {
      if (!isSideAgent(agent) || masks.has(agent)) return
      const tools = agent.ctx?.tools
      const restrict = tools?.restrict
      if (tools === undefined || typeof restrict !== 'function') return
      try {
        const dispose = restrict.call(tools, { allow: [] })
        if (typeof dispose === 'function') masks.set(agent, dispose)
      } catch {
      }
    }
    for (const agent of agents.list?.() ?? []) attach(agent)
    if (typeof scope.on === 'function') {
      scope.on('agent/created', (payload) => {
        attach((payload as { agent?: SideAgentLike } | undefined)?.agent)
        return undefined
      }, { global: true })
      scope.on('agent/disposed', (payload) => {
        const agent = (payload as { agent?: SideAgentLike } | undefined)?.agent
        if (agent === undefined) return
        const dispose = masks.get(agent)
        masks.delete(agent)
        if (typeof dispose === 'function') {
          try { dispose() } catch {
          }
        }
      }, { global: true })
    }
    let unguard: (() => void) | undefined
    if (typeof tools.guard === 'function') {
      unguard = tools.guard((execution) => isSideAgent(execution.agent)
        ? { reason: 'Side questions are read-only and cannot call tools.', info: { name: 'DampingBtwReadOnly', code: 'DAMPING_BTW_READ_ONLY' } }
        : undefined)
    }
    if (typeof scope.effect === 'function') {
      scope.effect(() => () => {
        for (const dispose of masks.values()) {
          try { dispose() } catch {
          }
        }
        masks.clear()
        if (typeof unguard === 'function') unguard()
      }, 'dsh-damping: btw side read-only')
    }
  })
  scopeContext.inject(['systemPrompt'], (raw) => {
    const scope = raw as PolicyScope
    const systemPrompt = (scope.get?.('systemPrompt') ?? scope.systemPrompt) as SystemPromptFace | undefined
    if (systemPrompt === undefined || typeof systemPrompt.section !== 'function') return
    try {
      systemPrompt.section({
        name: 'dsh-damping:btw-side-policy',
        order: systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX') - 60,
        interpolate: false,
        replacement: 'Side-question read-only policy updated.',
        text: (context) => context.session?.header?.origin === 'side' ? BTW_SIDE_POLICY : '',
      })
    } catch {
    }
  })
}
