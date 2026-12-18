
import assert from 'node:assert/strict'
import test from 'node:test'
import { RECAP_MAX_TRANSCRIPT_CHARS } from '../src/core/recap'
import { buildRecapTranscript } from '../src/host/recap-transcript'

function event(type: string, data: unknown, time = 1): Record<string, unknown> {
  return { type, data, time, seq: time }
}

function user(turn: number, text: string): Record<string, unknown>[] {
  return [
    event('turn/start', { turn }, turn),
    event('user/message', { content: [{ type: 'text', text }], source: { kind: 'user' } }, turn),
  ]
}

test('recap transcript selects the last user turns and keeps tool actions', () => {
  const events = [
    ...user(1, 'First question'),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'First answer' }] } }, 2),
    ...user(2, 'Second question'),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'Second answer' }] } }, 4),
    event('tool/call', { callId: 'call-1', name: 'read', arguments: '{"path":"src/main.ts","limit":20}' }, 5),
    event('tool/result', { message: { isError: true, toolCallId: 'call-1', content: [] } }, 6),
    event('command/run', { name: 'compact', args: '--keep 2' }, 7),
  ]

  const all = buildRecapTranscript(events, 'all')
  assert.equal(all.userTurns, 2)
  assert.equal(all.selectedUserTurns, 2)
  assert.equal(all.truncated, false)
  assert.match(all.text, /First question/)
  assert.match(all.text, /Second answer/)
  assert.ok(all.text.includes('Tool read [error]'))
  assert.equal(all.text.includes('src/main.ts'), false)
  assert.ok(all.text.includes('Command /compact'))
  assert.equal(all.text.includes('--keep 2'), false)

  const last = buildRecapTranscript(events, 1)
  assert.equal(last.userTurns, 2)
  assert.equal(last.selectedUserTurns, 1)
  assert.doesNotMatch(last.text, /First question/)
  assert.match(last.text, /Second question/)
  assert.match(last.text, /Tool read/)
})

test('recap transcript ignores injected user messages and reports empty sessions', () => {
  const events = [
    event('turn/start', { turn: 1 }),
    event('user/message', { content: [{ type: 'text', text: 'injected context' }], source: { kind: 'agent-instructions' } }),
    event('user/message', { content: [{ type: 'text', text: 'real prompt' }], source: { kind: 'user' } }),
  ]
  const result = buildRecapTranscript(events, 'all')
  assert.equal(result.userTurns, 1)
  assert.match(result.text, /real prompt/)
  assert.doesNotMatch(result.text, /injected context/)

  const empty = buildRecapTranscript([event('turn/start', { turn: 1 })], 'all')
  assert.deepEqual(empty, { text: '', userTurns: 0, selectedUserTurns: 0, truncated: false })
})

test('recap transcript keeps the latest content when one long user line forces truncation', () => {
  const result = buildRecapTranscript([
    ...user(1, 'a'.repeat(RECAP_MAX_TRANSCRIPT_CHARS)),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'Done' }] } }, 2),
  ], 'all')
  assert.equal(result.truncated, true)
  assert.equal(result.selectedUserTurns, 1)
  assert.ok(result.text.length <= RECAP_MAX_TRANSCRIPT_CHARS)
  assert.ok(result.text.includes('a'.repeat(1_000)))
  assert.ok(result.text.includes('Assistant: Done'))
})

test('recap transcript counts only the turns kept after trimming older oversized turns', () => {
  const result = buildRecapTranscript([
    ...user(1, 'Old question that must not be reported as included'),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'x'.repeat(RECAP_MAX_TRANSCRIPT_CHARS + 1_000) }] } }, 2),
    ...user(2, 'Latest question about the release'),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'Latest answer' }] } }, 4),
  ], 'all')
  assert.equal(result.truncated, true)
  assert.equal(result.userTurns, 2)
  assert.equal(result.selectedUserTurns, 1)
  assert.match(result.text, /Latest question about the release/)
  assert.match(result.text, /Latest answer/)
  assert.doesNotMatch(result.text, /Old question that must not be reported as included/)
  assert.ok(result.text.length <= RECAP_MAX_TRANSCRIPT_CHARS)
})

test('recap transcript does not truncate a full transcript that fits the limit', () => {
  for (const rawLength of [RECAP_MAX_TRANSCRIPT_CHARS - 40, RECAP_MAX_TRANSCRIPT_CHARS - 31]) {
    const result = buildRecapTranscript([
      ...user(1, 'a'.repeat(rawLength)),
      event('assistant/message', { message: { content: [{ type: 'text', text: 'Done' }] } }, 2),
    ], 'all')
    assert.equal(result.truncated, false)
    assert.equal(result.text.length, rawLength + 31)
    assert.ok(result.text.includes('User: '))
    assert.ok(result.text.includes('Assistant: Done'))
  }
})

test('recap transcript preserves the user question and the latest tail of one oversized turn', () => {
  const result = buildRecapTranscript([
    ...user(1, 'Short user question that sets the goal'),
    event('assistant/message', {
      message: { content: [{ type: 'text', text: 'x'.repeat(90_000) + 'FINAL-MARKER' }] },
    }, 2),
  ], 'all')
  assert.equal(result.truncated, true)
  assert.equal(result.selectedUserTurns, 1)
  assert.ok(result.text.length <= RECAP_MAX_TRANSCRIPT_CHARS)
  assert.ok(result.text.includes('User: Short user question that sets the goal'))
  assert.ok(result.text.includes('FINAL-MARKER'))
})

test('recap transcript counts multiple user messages in one turn as one user turn', () => {
  const result = buildRecapTranscript([
    event('turn/start', { turn: 1 }, 1),
    event('user/message', { content: [{ type: 'text', text: 'First message in the turn' }], source: { kind: 'user' } }, 1),
    event('user/message', { content: [{ type: 'text', text: 'Follow-up in the same turn' }], source: { kind: 'user' } }, 1),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'Combined answer' }] } }, 2),
  ], 'all')
  assert.equal(result.userTurns, 1)
  assert.equal(result.selectedUserTurns, 1)
  assert.match(result.text, /First message in the turn/)
  assert.match(result.text, /Follow-up in the same turn/)
})

test('recap transcript records file-only user turns with a placeholder', () => {
  const file = { type: 'file', attachment: { attachmentId: 'att-file', name: 'spec.md', bytes: 12 } }
  const result = buildRecapTranscript([
    event('turn/start', { turn: 1 }, 1),
    event('user/message', { content: [file], source: { kind: 'user' } }, 1),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'Read the attached file.' }] } }, 2),
  ], 'all')
  assert.equal(result.userTurns, 1)
  assert.equal(result.selectedUserTurns, 1)
  assert.equal(result.truncated, false)
  assert.match(result.text, /User: \[file\]/)
  assert.match(result.text, /Assistant: Read the attached file\./)
})

test('recap transcript counts mixed file turns when selecting the latest user turns', () => {
  const file = { type: 'file', attachment: { attachmentId: 'att-file-2', name: 'spec.md', bytes: 24 } }
  const result = buildRecapTranscript([
    ...user(1, 'First question'),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'First answer' }] } }, 2),
    event('turn/start', { turn: 2 }, 3),
    event('user/message', { content: [file], source: { kind: 'user' } }, 3),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'Second answer' }] } }, 4),
    ...user(3, 'Third question'),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'Third answer' }] } }, 6),
  ], 'all')
  assert.equal(result.userTurns, 3)
  assert.equal(result.selectedUserTurns, 3)
  assert.match(result.text, /User: \[file\]/)

  const latestTwo = buildRecapTranscript([
    ...user(1, 'First question'),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'First answer' }] } }, 2),
    event('turn/start', { turn: 2 }, 3),
    event('user/message', { content: [file], source: { kind: 'user' } }, 3),
    event('assistant/message', { message: { content: [{ type: 'text', text: 'Second answer' }] } }, 4),
    ...user(3, 'Third question'),
  ], 2)
  assert.equal(latestTwo.userTurns, 3)
  assert.equal(latestTwo.selectedUserTurns, 2)
  assert.doesNotMatch(latestTwo.text, /First question/)
  assert.match(latestTwo.text, /User: \[file\]/)
  assert.match(latestTwo.text, /Third question/)
})
