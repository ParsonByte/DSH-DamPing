import { RECAP_MAX_TRANSCRIPT_CHARS, type RecapScope } from '../core/recap.js'
import { isInjection, type ContentBlock, type MessageSource } from './pricing.js'

interface RecapEntry {
  readonly turn: number
  readonly kind: 'user' | 'assistant' | 'tool' | 'command'
  readonly text: string
  readonly name?: string
  error?: true
}

export interface RecapTranscript {
  readonly text: string
  readonly userTurns: number
  readonly selectedUserTurns: number
  readonly truncated: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function contentText(content: unknown): string {
  if (!Array.isArray(content)) return ''
  const parts: string[] = []
  for (const item of content) {
    if (!isRecord(item)) continue
    const block = item as unknown as ContentBlock
    if (block.type === 'text' && typeof block.text === 'string' && block.text.trim() !== '') {
      parts.push(block.text.trim())
    } else if (block.type === 'image') {
      parts.push('[image]')
    } else if (block.type === 'file') {
      parts.push('[file]')
    }
  }
  return parts.join('\n')
}

function messageOfData(type: unknown, data: Record<string, unknown> | null): Record<string, unknown> | null {
  if (data === null) return null
  if (type === 'user/message') return data
  const message = data.message
  return isRecord(message) ? message : null
}

function sourceOf(message: Record<string, unknown> | null): MessageSource | null {
  const source = message?.source
  return isRecord(source) ? source as MessageSource : null
}

function collectEntries(events: readonly unknown[]): RecapEntry[] {
  const entries: RecapEntry[] = []
  const toolEntries = new Map<string, number>()
  let turn = 0
  for (const raw of events) {
    if (!isRecord(raw)) continue
    const type = raw.type
    const data = isRecord(raw.data) ? raw.data : null
    if (type === 'turn/start' && data !== null) {
      if (typeof data.turn === 'number' && Number.isFinite(data.turn)) turn = data.turn
      continue
    }
    if (type === 'user/message') {
      const message = messageOfData(type, data)
      if (message === null || isInjection(sourceOf(message))) continue
      const text = contentText(message.content)
      if (text !== '') entries.push({ turn, kind: 'user', text })
      continue
    }
    if (type === 'assistant/message') {
      const message = messageOfData(type, data)
      if (message === null) continue
      const text = contentText(message.content)
      if (text !== '') entries.push({ turn, kind: 'assistant', text })
      continue
    }
    if (type === 'tool/call' && data !== null) {
      const name = typeof data.name === 'string' ? data.name.trim().slice(0, 80) : ''
      if (name === '') continue
      const index = entries.length
      entries.push({ turn, kind: 'tool', text: '', name })
      if (typeof data.callId === 'string' && data.callId !== '') toolEntries.set(data.callId, index)
      continue
    }
    if (type === 'tool/result') {
      const message = messageOfData(type, data)
      if (message === null || message.isError !== true) continue
      const source = sourceOf(message)
      const sourceCallId = source !== null && typeof (source as { callId?: unknown }).callId === 'string'
        ? (source as { callId: string }).callId
        : ''
      const callId = typeof message.toolCallId === 'string'
        ? message.toolCallId
        : sourceCallId
      const index = callId === '' ? undefined : toolEntries.get(callId)
      const entry = index === undefined ? undefined : entries[index]
      if (index !== undefined && entry !== undefined) {
        entries[index] = { ...entry, error: true }
      } else {
        entries.push({ turn, kind: 'tool', text: '', name: 'unknown', error: true })
      }
      continue
    }
    if (type === 'command/run' && data !== null) {
      const name = typeof data.name === 'string' ? data.name.trim() : ''
      if (name === '') continue
      entries.push({ turn, kind: 'command', text: '', name })
    }
  }
  return entries
}

interface TranscriptGroup {
  readonly turn: number
  readonly prefix: string
  readonly remainder: string
  readonly text: string
  readonly userTurns: number
}

function formatEntries(entries: readonly RecapEntry[]): TranscriptGroup[] {
  const groups = new Map<number, RecapEntry[]>()
  for (const entry of entries) {
    const group = groups.get(entry.turn)
    if (group === undefined) groups.set(entry.turn, [entry])
    else group.push(entry)
  }
  const chunks: TranscriptGroup[] = []
  for (const [turn, group] of [...groups.entries()].sort((left, right) => left[0] - right[0])) {
    const lines = [`[Turn ${String(turn)}]`]
    const userLines: string[] = []
    const otherLines: string[] = []
    for (const entry of group) {
      if (entry.kind === 'user') {
        const line = `User: ${entry.text}`
        lines.push(line)
        userLines.push(line)
      } else if (entry.kind === 'assistant') {
        const line = `Assistant: ${entry.text}`
        lines.push(line)
        otherLines.push(line)
      } else if (entry.kind === 'command') {
        const line = `Command /${entry.name}`
        lines.push(line)
        otherLines.push(line)
      } else {
        const line = `Tool ${entry.name}${entry.error === true ? ' [error]' : ''}`
        lines.push(line)
        otherLines.push(line)
      }
    }
    chunks.push({
      turn,
      prefix: [`[Turn ${String(turn)}]`, ...userLines].join('\n'),
      remainder: otherLines.join('\n'),
      text: lines.join('\n'),
      userTurns: userLines.length > 0 ? 1 : 0,
    })
  }
  return chunks
}

function truncateGroup(group: TranscriptGroup, budget: number): TranscriptGroup {
  if (group.text.length <= budget) return group
  if (group.prefix.length >= budget) {
    const tailBudget = group.remainder === '' || budget < 3
      ? 0
      : Math.min(group.remainder.length, Math.floor(budget / 3))
    const headBudget = Math.max(0, budget - tailBudget - (tailBudget > 0 ? 1 : 0))
    const text = tailBudget > 0
      ? `${group.prefix.slice(0, headBudget)}\n${group.remainder.slice(-tailBudget)}`
      : group.prefix.slice(0, budget)
    return { ...group, text }
  }
  const remaining = budget - group.prefix.length - 1
  if (remaining <= 0 || group.remainder === '') {
    return { ...group, text: group.prefix.slice(0, budget) }
  }
  return { ...group, text: `${group.prefix}\n${group.remainder.slice(-remaining)}` }
}

export function buildRecapTranscript(events: readonly unknown[], scope: RecapScope): RecapTranscript {
  const entries = collectEntries(events)
  const userTurns = [...new Set(entries.filter(entry => entry.kind === 'user').map(entry => entry.turn))]
  if (userTurns.length === 0) {
    return { text: '', userTurns: 0, selectedUserTurns: 0, truncated: false }
  }
  const selectedTurns = scope === 'all' ? userTurns : userTurns.slice(-scope)
  const cutoff = selectedTurns[0] ?? 0
  const selected = scope === 'all' ? entries : entries.filter(entry => entry.turn >= cutoff)
  const groups = formatEntries(selected)
  const fullText = groups.map(group => group.text).join('\n\n')
  const selectedUserTurns = groups.reduce((total, group) => total + group.userTurns, 0)
  if (fullText.length <= RECAP_MAX_TRANSCRIPT_CHARS) {
    return { text: fullText, userTurns: userTurns.length, selectedUserTurns, truncated: false }
  }
  const omission = '[Earlier conversation omitted because the session is very large.]\n'
  const budget = Math.max(0, RECAP_MAX_TRANSCRIPT_CHARS - omission.length)
  const kept: TranscriptGroup[] = []
  let used = 0
  let truncated = false
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index]
    if (group === undefined) continue
    const separator = kept.length === 0 ? 0 : 2
    if (used + separator + group.text.length <= budget) {
      kept.unshift(group)
      used += separator + group.text.length
      continue
    }
    truncated = true
    if (kept.length === 0) {
      const limited = truncateGroup(group, budget)
      kept.push(limited)
      used = limited.text.length
    }
    break
  }
  const text = `${truncated ? omission : ''}${kept.map(group => group.text).join('\n\n')}`
  return {
    text,
    userTurns: userTurns.length,
    selectedUserTurns: kept.reduce((total, group) => total + group.userTurns, 0),
    truncated,
  }
}
