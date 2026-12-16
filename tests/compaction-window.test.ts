import assert from 'node:assert/strict'
import test from 'node:test'
import { selectPreservedTurnRange } from '../src/core/compaction-window'
import { selectSessionCompactionRange } from '../src/host/compaction-window'

test('sliding-window selection preserves the last N turns and skips the system head', () => {
  const nodes = [
    { seq: 1, turn: 0, type: 'system/message' },
    { seq: 2, turn: 1, type: 'user/message' },
    { seq: 3, turn: 1, type: 'assistant/message' },
    { seq: 5, turn: 2, type: 'user/message' },
    { seq: 6, turn: 2, type: 'assistant/message' },
    { seq: 8, turn: 3, type: 'user/message' },
    { seq: 9, turn: 3, type: 'assistant/message' },
  ]
  assert.deepEqual(selectPreservedTurnRange(nodes), { start: 2, end: 3 })
  assert.deepEqual(selectPreservedTurnRange(nodes, 1), { start: 2, end: 6 })
  assert.equal(selectPreservedTurnRange(nodes, 3), null)
  assert.equal(selectPreservedTurnRange(nodes.slice(0, 2), 1), null)
})

test('session range selection maps surface seqs to their turn ids from the log', async () => {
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
  const session = {
    surface: { nodes: [2, 3, 5, 6, 8, 9] },
    readEvents: async () => events,
  }
  assert.deepEqual(await selectSessionCompactionRange(session), { start: 2, end: 3 })
})
