export const HANDOFF_ROUTE = '/api/dsh-damping/handoff'

export const HANDOFF_MAX_EXTRA = 2_000

export const HANDOFF_MAX_OUTPUT = 12_000

// Reasoning models count hidden reasoning tokens against maxTokens. The 6k
// ceiling used to end a handoff summary with finish reason max-tokens before
// it could emit the note; use the provider-scale budget for auxiliary calls.
export const HANDOFF_MAX_OUTPUT_TOKENS = 32_768

// A max-effort handoff can reason for more than 90 seconds before its first
// text delta. Keep the request alive well beyond that; the browser client
// waits ten seconds longer so the Host's own timeout response always wins.
export const HANDOFF_TIMEOUT_MS = 300_000

export const HANDOFF_CLIENT_TIMEOUT_MS = HANDOFF_TIMEOUT_MS + 10_000

export const HANDOFF_MAX_SESSION_ID = 256

export const HANDOFF_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/u

export type HandoffLanguage = 'zh' | 'en'

export interface HandoffResult {
  readonly sessionId: string
  readonly title: string
  readonly noteSaved: true
  readonly copiedNotes: number
  readonly alreadyExisted?: true
  /** True when the source cursor matched the stored memo, so no model call ran. */
  readonly reusedNote?: true
  /** Highest source event seq covered by the stored note. */
  readonly coveredThroughSeq?: number
  /** True when the note was based on the bounded tail of a very long session. */
  readonly transcriptTruncated?: true
}

export interface HandoffMessage {
  readonly role: 'system' | 'user'
  readonly content: readonly unknown[]
}

const HANDOFF_SYSTEM_EN = [
  'You write a structured handoff note for an AI coding session so another session can continue the work with a clean context window.',
  'Use only the supplied conversation extract. Do not invent actions, files, commands, outcomes, constraints, or decisions.',
  'Write entirely in English. Return GitHub-flavored Markdown with exactly these H2 sections in this order:',
  '## Task objective and current phase',
  '## Completed work and key changes',
  '## Important findings, constraints, and open questions',
  '## Next steps',
  '## Context that must be preserved',
  'Keep it concise, specific, and actionable. Name a file, command, identifier, decision, or constraint only when the extract contains it; otherwise write "None" for that section.',
  'Do not include a preamble, a closing sentence, or a note about being an AI. Do not summarize this instruction.',
].join('\n')

const HANDOFF_SYSTEM_ZH = [
  '你为一这段 AI 编程会话撰写结构化交接笔记，让另一个会话可以在干净上下文中继续工作。',
  '只使用提供的会话摘录，不要编造动作、文件、命令、结论、约束或决定。',
  '请全程使用简体中文，并严格按以下 Markdown 二级标题顺序输出：',
  '## 任务目标与当前阶段',
  '## 已完成的工作与关键改动',
  '## 重要发现、约束与未决问题',
  '## 下一步',
  '## 必须保留的上下文',
  '保持简洁、具体、可执行。只有摘录中确实出现时才写具体文件、命令、标识符、决定或约束，否则该节写“无”。',
  '不要写开场白、结束语或关于你是 AI 的说明，也不要复述本指令。',
].join('\n')

export function handoffLanguageOf(value: unknown): HandoffLanguage {
  return value === 'zh' ? 'zh' : 'en'
}

export function buildHandoffMessages(
  transcript: string,
  language: HandoffLanguage,
): readonly HandoffMessage[] {
  const user = [`<session_extract>`, transcript, `</session_extract>`].join('\n')
  return [
    { role: 'system', content: [{ type: 'text', text: language === 'zh' ? HANDOFF_SYSTEM_ZH : HANDOFF_SYSTEM_EN }] },
    { role: 'user', content: [{ type: 'text', text: user }] },
  ]
}

export function handoffNoteWithExtra(note: string, extra: string): string {
  let base = note.trim()
  const marker = '\n\n## Additional user notes\n'
  for (;;) {
    const index = base.lastIndexOf(marker)
    if (index < 0) break
    base = base.slice(0, index).trimEnd()
  }
  const cleanExtra = extra.trim()
  if (cleanExtra === '') return base
  return `${base}${marker}${cleanExtra}`
}

export function parseHandoffExtra(args: string): string | null {
  const trimmed = args.trim()
  return trimmed.length > HANDOFF_MAX_EXTRA ? null : trimmed
}
