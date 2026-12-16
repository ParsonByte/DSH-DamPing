import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyTimeline } from '../src/host/fold'
import { buildTimelineHead } from '../src/host/fold-wire'
import { createTimelineState, type TimelineState } from '../src/host/fold-state'
import { resolveBounds } from '../src/host/config'
import type { RequestRecord } from '../src/core/context-types'

const bounds = resolveBounds({})

let clock = 0

function at(): number {
  clock += 1000
  return clock
}

type FoldEvent = Parameters<typeof applyTimeline>[1]

function event(value: Record<string, unknown>): FoldEvent {
  return value as unknown as FoldEvent
}

function drive(events: FoldEvent[]): TimelineState {
  let state = createTimelineState()
  for (const entry of events) {
    const next = applyTimeline(state, entry, bounds)
    assert.notEqual(next, undefined)
    state = next
  }
  return state
}

function text(value: string): unknown[] {
  return [{ type: 'text', text: value }]
}

function userMessage(seq: number, content: unknown[], source?: unknown, surfaceOp: unknown = 'append'): FoldEvent {
  return event({ type: 'user/message', seq, time: at(), data: { content, ...(source === undefined ? {} : { source }) }, surfaceOp })
}

function assistantMessage(seq: number, options: { turn?: number; step?: number } = {}): FoldEvent {
  return event({
    type: 'assistant/message',
    seq,
    time: at(),
    surfaceOp: 'append',
    data: {
      ...(options.turn === undefined ? {} : { turn: options.turn }),
      ...(options.step === undefined ? {} : { step: options.step }),
      message: { content: text('reply') },
    },
  })
}

function developerMessage(seq: number, options: { content?: unknown; surfaceOp?: unknown } = {}): FoldEvent {
  return event({
    type: 'developer/message',
    seq,
    time: at(),
    surfaceOp: options.surfaceOp ?? 'append',
    data: {
      turn: 1,
      step: 1,
      headerSeq: 0,
      message: {
        role: 'developer',
        source: { kind: 'tool-registry' },
        content: options.content ?? [
          { type: 'tool-addition', toolName: 'read_file' },
          { type: 'tool-removal', toolName: 'shell' },
        ],
      },
    },
  })
}

function compaction(seq: number, kind: 'summary' | 'prune', data?: Record<string, unknown>): FoldEvent {
  return event({ type: `compaction/${kind}`, seq, time: at(), ...(data === undefined ? {} : { data }) })
}

test('compaction summary records its count and arms the claimed shadowed sequences', () => {
  const state = drive([compaction(1, 'summary', { shadowedTokenCount: 500, shadowedSeqs: [3, 4] })])
  assert.deepEqual(state.pendingShadowedSeqs, [3, 4])
  assert.equal(state.pendingShadowEventSeq, 1)
  assert.equal(state.events[0]?.kind, 'compaction')
  assert.equal(state.events[0]?.tokens, 500)
  assert.equal(state.events[0]?.count, 2)
  const uncounted = drive([compaction(1, 'summary', { shadowedSeqs: [1] })])
  assert.equal(uncounted.events[0]?.tokens, 0)
  const filtered = drive([compaction(1, 'summary', { shadowedTokenCount: 1, shadowedSeqs: [1, 'x', null, 2] })])
  assert.deepEqual(filtered.pendingShadowedSeqs, [1, 2])
  assert.equal(filtered.events[0]?.count, 4)
})

test('compaction prune arms its claim without recording a count', () => {
  const state = drive([compaction(1, 'prune', { shadowedTokenCount: 5, shadowedSeqs: [9] })])
  assert.deepEqual(state.pendingShadowedSeqs, [9])
  assert.equal(state.events[0]?.kind, 'prune')
  assert.equal(state.events[0]?.tokens, 5)
  assert.equal(Object.hasOwn(state.events[0] ?? {}, 'count'), false)
  const noSeqs = drive([compaction(1, 'summary', { shadowedTokenCount: 7 })])
  assert.equal(Object.hasOwn(noSeqs, 'pendingShadowedSeqs'), false)
  assert.equal(noSeqs.events[0]?.tokens, 7)
  assert.equal(Object.hasOwn(noSeqs.events[0] ?? {}, 'count'), false)
  const absent = drive([compaction(1, 'prune')])
  assert.equal(absent.events[0]?.kind, 'prune')
  assert.equal(absent.events[0]?.tokens, 0)
})

test('compaction archives shadowed registry nodes and keeps historical request composition', () => {
  const state = drive([
    userMessage(1, text('hello')),
    developerMessage(2),
    assistantMessage(3, { turn: 1, step: 1 }),
    compaction(4, 'summary', { shadowedSeqs: [1, 2, 3], shadowedTokenCount: 55 }),
    userMessage(5, text('summary'), { kind: 'plugin', form: 'summary' }, { op: 'replace', startSeq: 1, endSeq: 3 }),
    assistantMessage(6, { turn: 2, step: 1 }),
  ])
  assert.equal(state.surface.some(node => node.seq === 2), false)
  const archived = state.archived.find(node => node.seq === 2)
  assert.equal(archived?.tokens, 35)
  assert.equal(archived?.gone, 5)
  const requests = state.requests.filter((record): record is RequestRecord => typeof (record as { system?: unknown }).system === 'number')
  assert.equal(requests[0]?.inject, 35)
  assert.equal(requests[1]?.inject, 10)
  const head = buildTimelineHead(state)
  assert.equal(head.counts?.compactions, 1)
  assert.equal(head.counts?.prunes, 0)
})

test('a developer replacement archives the replaced injection and advances the detail revision', () => {
  const state = drive([
    developerMessage(1),
    developerMessage(2, {
      content: [{ type: 'tool-removal', toolName: 'read_file' }],
      surfaceOp: { op: 'replace', startSeq: 1, endSeq: 1 },
    }),
  ])
  assert.deepEqual(state.surface.map(node => node.seq), [2])
  assert.equal(state.archived[0]?.seq, 1)
  assert.equal(state.archived[0]?.gone, 2)
  assert.equal(state.sums.inject, state.surface[0]?.tokens)
  assert.equal(state.detailRev, 2)
  assert.equal(state.humanInputs, undefined)
})
