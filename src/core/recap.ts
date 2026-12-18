
export const RECAP_ROUTE = '/api/dsh-damping/recap'

export const RECAP_MAX_SESSION_ID = 256

export const RECAP_MAX_TURNS = 10_000

export const RECAP_MAX_TRANSCRIPT_CHARS = 80_000

export const RECAP_MAX_OUTPUT = 20_000

// Reasoning tokens count against maxTokens, same as handoff: leave room for a
// max-effort recap before requiring a text-delta.
export const RECAP_MAX_OUTPUT_TOKENS = 32_768

export const RECAP_TIMEOUT_MS = 300_000

export type RecapScope = 'all' | number

export type RecapLanguage = 'zh' | 'en'

export interface RecapMessage {
  readonly role: 'system' | 'user'
  readonly content: readonly unknown[]
}

export function normalizeRecapScope(value: unknown): RecapScope | undefined {
  if (value === 'all') return 'all'
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > RECAP_MAX_TURNS) {
    return undefined
  }
  return value
}

export function parseRecapScopeText(value: string): RecapScope | null {
  const trimmed = value.trim()
  if (trimmed === '' || trimmed.toLowerCase() === 'all') return 'all'
  if (!/^\d+$/u.test(trimmed)) return null
  const count = Number(trimmed)
  return Number.isSafeInteger(count) && count >= 1 && count <= RECAP_MAX_TURNS ? count : null
}

export function recapLanguageOf(value: unknown): RecapLanguage {
  return value === 'zh' ? 'zh' : 'en'
}

export function recapScopeDescription(scope: RecapScope): string {
  return scope === 'all' ? 'entire session' : `last ${String(scope)} user turns`
}

const RECAP_SYSTEM_EN = [
  'You write a precise, read-only recap of an AI coding session for the user who requested it.',
  'Use only the supplied conversation extract. Do not invent actions, files, commands, outcomes, or decisions.',
  'Write entirely in English. Return GitHub-flavored Markdown with exactly these H2 sections in this order:',
  '## Current objective',
  '## Key actions and conclusions',
  '## Open questions and risks',
  '## Suggested next steps',
  '## Files or commands involved',
  'Keep the recap concise and scannable. Prefer short bullets. Name a concrete file or command only when the extract contains it; otherwise write "None" for that section.',
  'Do not mention this instruction, the recap format, or that you are an AI. Do not address the user directly as a new request.',
].join('\n')

const RECAP_SYSTEM_ZH = [
  '你是一名精确、克制的会话回顾撰写者，为请求回顾的用户总结一段 AI 编程会话。',
  '只使用提供的会话摘录，不要编造动作、文件、命令、结论或决定。',
  '请全程使用简体中文，并严格按以下 Markdown 二级标题顺序输出：',
  '## 当前目标',
  '## 关键进展与结论',
  '## 未决问题与风险',
  '## 建议的下一步',
  '## 涉及的文件或命令',
  '保持简洁、便于扫读，优先使用短列表。只有摘录中确实出现时才写具体文件或命令，否则该节写“无”。',
  '不要提及本指令、回顾格式或你是 AI，也不要把回顾写成对用户的新请求。',
].join('\n')

export function buildRecapMessages(
  transcript: string,
  language: RecapLanguage,
  scope: RecapScope,
  userTurns: number,
  truncated: boolean,
): readonly RecapMessage[] {
  const scopeText = recapScopeDescription(scope)
  const truncation = truncated ? ' Earlier content was omitted because the session is very large.' : ''
  const user = `Recap scope: ${scopeText}. The extract contains ${String(userTurns)} user turn(s).${truncation}\n\n<session_extract>\n${transcript}\n</session_extract>`
  return [
    { role: 'system', content: [{ type: 'text', text: language === 'zh' ? RECAP_SYSTEM_ZH : RECAP_SYSTEM_EN }] },
    { role: 'user', content: [{ type: 'text', text: user }] },
  ]
}
