import { TOKEN_PART_KEYS, type Category, type ContextBreakdown, type RequestRecord, type Snapshot, type TokenPartKey, type TokenUsage } from './context-types.js'

export interface PartsPart {
  key: string
  color: string
  value: number
  raw?: number
  label?: string
  group?: string
}

export const CATS: { key: Category | 'system' | 'tools'; color: string }[] = [
  { key: 'system', color: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 60%, var(--dsw-alias-chart-tools))' },
  { key: 'tools', color: 'var(--dsw-alias-state-warn-primary)' },
  { key: 'user', color: 'var(--dsw-alias-state-success-primary)' },
  { key: 'inject', color: 'color-mix(in srgb, var(--dsw-alias-chart-tools) 60%, var(--dsw-alias-state-business-primary))' },
  { key: 'skill', color: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary) 72%, var(--dsw-alias-state-error-primary))' },
  { key: 'assistant', color: 'var(--dsw-alias-state-business-primary)' },
  { key: 'tool', color: 'color-mix(in srgb, var(--dsw-alias-chart-messages) 55%, var(--dsw-alias-state-success-primary))' },
]

export const CAT_COLOR = Object.fromEntries(CATS.map(c => [c.key, c.color])) as Record<Category | 'system' | 'tools', string>

export const MESSAGE_CATS: readonly (Category | 'system' | 'tools')[] = ['user', 'inject', 'skill', 'assistant', 'tool']

export function partsOf(breakdown: Snapshot['current'] | RequestRecord): PartsPart[] {
  return CATS.map(c => (
    { key: c.key, color: c.color, value: breakdown[c.key] || 0 }
  ))
}

export function officialParts(
  current: Snapshot['current'],
  breakdown: ContextBreakdown | null,
): PartsPart[] {
  const foldSurface = current.user + current.inject + current.skill + current.assistant + current.tool
  let system = breakdown?.systemTokens ?? current.system
  let messages = breakdown?.messageTokens ?? foldSurface
  if (breakdown?.messageTokens !== undefined && current.system > system) {
    messages = Math.max(0, messages - (current.system - system))
    system = current.system
  }
  const tools = breakdown?.toolsTokens ?? current.tools
  const shares: Record<string, number> = { system, tools }
  if (foldSurface > 0) {
    let assigned = 0
    let largest: Category = 'user'
    for (const cat of MESSAGE_CATS) {
      const count = Math.round(messages * (current[cat as Category] / foldSurface))
      shares[cat] = count
      assigned += count
      if (current[cat as Category] > current[largest]) largest = cat as Category
    }
    shares[largest] = Math.max(0, shares[largest] + messages - assigned)
  } else {
    for (const cat of MESSAGE_CATS) shares[cat] = 0
  }
  return CATS.map(c => ({
    key: c.key,
    color: c.color,
    /* v8 ignore next 1 */
    value: shares[c.key] ?? 0,
  }))
}

export function anchoredParts(parts: PartsPart[], target: number | null): PartsPart[] {
  const sourced = parts.map(p => ({ ...p, raw: p.raw ?? p.value }))
  if (target === null || target <= 0) return sourced
  let total = 0
  for (const p of sourced) total += p.raw
  if (total <= 0) return sourced
  if (total === target) return sourced.map(p => ({ ...p, value: p.raw }))
  const scale = target / total
  return sourced.map(p => ({ ...p, value: Math.round(p.raw * scale) }))
}

const THINKING_COLOR = 'var(--dsw-alias-chart-tools)'

const ANSWERS_COLOR = 'color-mix(in srgb, var(--dsw-alias-state-error-primary) 55%, var(--dsw-alias-state-business-primary))'

const countOf = (value: number | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0

export const RING_ORDER: readonly TokenPartKey[] = TOKEN_PART_KEYS

export const RING_COLOR: Record<string, string> = {
  ...CAT_COLOR,
  toolCalls: CAT_COLOR.tool,
  thinking: THINKING_COLOR,
  answers: ANSWERS_COLOR,
  unattributed: 'var(--dsw-alias-label-secondary)',
}

export interface GeneratedTokens {
  reasoning?: number
  answers?: number
  calls?: number
}

export interface BilledLedger {
  parts: PartsPart[]
  prompt: PartsPart[]
  promptAssistant: { thinking: number; answers: number; calls: number }
  output: { thinking: number; answers: number; calls: number }
}

export function billedLedger(
  current: Snapshot['current'],
  breakdown: ContextBreakdown | null,
  usage: TokenUsage,
  generated: GeneratedTokens = {},
): BilledLedger {
  const input = usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
  const output = countOf(usage.outputTokens)
  const estimated = officialParts(current, breakdown)
  const prompt = input > 0
    ? anchoredParts(estimated, input)
    : estimated.map(p => ({ ...p, value: 0 }))
  const liveAssistant = countOf(current.assistant)
  const liveReasoning = Math.min(countOf(current.assistantReasoning), liveAssistant)
  const liveAnswers = Math.min(countOf(current.assistantAnswerTokens), liveAssistant - liveReasoning)
  const liveCalls = Math.min(countOf(current.assistantCallTokens), liveAssistant - liveReasoning - liveAnswers)
  const liveContent = liveReasoning + liveAnswers + liveCalls
  const genReasoning = countOf(generated.reasoning)
  const genAnswers = countOf(generated.answers)
  const genCalls = countOf(generated.calls)
  let promptThinking = 0
  let promptAnswers = 0
  let promptCalls = 0
  let promptToolResults = 0
  const promptParts: PartsPart[] = []
  for (const p of prompt) {
    if (p.key === 'assistant') {
      const nonCall = liveContent > 0
        ? Math.round(p.value * (liveReasoning + liveAnswers) / liveContent)
        : 0
      promptThinking = liveContent > 0 ? Math.round(p.value * liveReasoning / liveContent) : 0
      promptAnswers = nonCall - promptThinking
      promptCalls = Math.max(0, liveContent > 0 ? p.value - nonCall : p.value)
      continue
    }
    if (p.key === 'tool') promptToolResults = p.value
    promptParts.push(p)
  }
  const genThinking = Math.min(genReasoning, output)
  const nonThinking = output - genThinking
  const genNonThinking = genAnswers + genCalls
  let outThinking = genThinking
  let outAnswers = 0
  let outCalls = 0
  if (genNonThinking > 0) {
    outAnswers = Math.round(nonThinking * genAnswers / genNonThinking)
    outCalls = nonThinking - outAnswers
  } else if (genThinking > 0) {
    outThinking = output
  } else {
    outCalls = nonThinking
  }
  const parts: PartsPart[] = [
    ...promptParts.map(p => p.key === 'tool' ? { ...p, key: 'toolCalls', value: promptToolResults + promptCalls + outCalls } : p),
    { key: 'thinking', color: THINKING_COLOR, value: promptThinking + outThinking },
    { key: 'answers', color: ANSWERS_COLOR, value: promptAnswers + outAnswers },
  ]
  return {
    parts,
    prompt,
    promptAssistant: { thinking: promptThinking, answers: promptAnswers, calls: promptCalls },
    output: { thinking: outThinking, answers: outAnswers, calls: outCalls },
  }
}

export function billedParts(
  current: Snapshot['current'],
  breakdown: ContextBreakdown | null,
  usage: TokenUsage,
  generated: GeneratedTokens = {},
): PartsPart[] {
  return billedLedger(current, breakdown, usage, generated).parts
}
