export interface ModelSelectionLike {
  readonly provider?: unknown
  readonly model?: unknown
  readonly reasoningEffort?: unknown
}

export interface AgentLike {
  readonly session?: { readonly id?: string; readonly header?: { readonly cwd?: unknown } }
  readonly id?: string
  readonly model?: { current?(): ModelSelectionLike | undefined }
  readonly options?: ModelSelectionLike
}

export interface AgentsLike {
  get?(id: string): AgentLike | undefined
  list?(): readonly AgentLike[]
}

export interface AgentModelSelection {
  readonly provider: string
  readonly model: string
  readonly reasoningEffort?: string
}

export function agentOf(agents: AgentsLike, sessionId: string): AgentLike | undefined {
  if (typeof agents.get === 'function') {
    try {
      return agents.get(sessionId)
    } catch {}
  }
  if (typeof agents.list === 'function') {
    try {
      return agents.list().find(agent => agent.id === sessionId || agent.session?.id === sessionId)
    } catch {}
  }
  return undefined
}

export function selectionOf(agent: AgentLike): AgentModelSelection | null {
  let candidate: ModelSelectionLike | undefined
  try {
    candidate = agent.model?.current?.() ?? agent.options
  } catch {
    candidate = agent.options
  }
  if (candidate === undefined) return null
  if (typeof candidate.provider !== 'string' || candidate.provider === ''
    || typeof candidate.model !== 'string' || candidate.model === '') return null
  return {
    provider: candidate.provider,
    model: candidate.model,
    ...(typeof candidate.reasoningEffort === 'string' && candidate.reasoningEffort !== ''
      ? { reasoningEffort: candidate.reasoningEffort }
      : {}),
  }
}
