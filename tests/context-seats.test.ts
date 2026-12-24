import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conversationBySeqOf, conversationNodesOf } from '../src/client/context-seats'

test('conversationNodesOf derives finalized legacy nodes from the 0.4 keyed Chat snapshot', () => {
  const finalAssistant = {
    kind: 'assistant',
    seq: 4,
    messageId: 'assistant-message-1',
    time: 10,
    turn: 1,
    step: 1,
    blocks: [{ kind: 'text', text: 'Answer' }],
  }
  const nodes: unknown[] = [
    { key: 'user-1', kind: 'user', visibility: 'visible', anchorSeq: 1, data: { kind: 'user', seq: 1, content: [{ type: 'text', text: 'Question' }] } },
    { key: 'assistant-1', kind: 'assistant-step', visibility: 'hidden', anchorSeq: 3, data: { status: 'settled', turn: 1, step: 1, blocks: [{ kind: 'text', text: 'Answer' }], finalNode: finalAssistant } },
    { key: 'stream-1', kind: 'assistant-step', visibility: 'visible', anchorSeq: 5, data: { status: 'running', turn: 1, step: 2, blocks: [] } },
    { key: 'tool-1', kind: 'tool-call', visibility: 'visible', anchorSeq: 6, data: { root: { kind: 'tool-result', seq: 6, name: 'read' } } },
    { key: 'tool-running', kind: 'tool-call', visibility: 'visible', anchorSeq: 7, data: { root: { kind: 'start', seq: 7, name: 'read' } } },
    { key: 'compaction-progress', kind: 'compaction', visibility: 'visible', anchorSeq: 8, data: { kind: 'compaction-progress', status: 'running' } },
    { key: 'compaction-1', kind: 'compaction', visibility: 'visible', anchorSeq: 9, data: { kind: 'compaction', seq: 9 } },
    { key: 'tail-1', kind: 'turn-tail', visibility: 'visible', anchorSeq: 10, data: { turn: 1 } },
    { key: 'prompt-1', kind: 'system-prompt', visibility: 'visible', anchorSeq: 11, data: { text: 'system' } },
    { key: 'manual-1', kind: 'manual-compaction', visibility: 'visible', anchorSeq: 12, data: { command: { kind: 'command', seq: 12 }, compaction: { kind: 'compaction', seq: 13 } } },
    { key: 'retry-1', kind: 'model-retry', visibility: 'visible', anchorSeq: 14, data: { attempts: [{ kind: 'model-retry', seq: 14 }], current: {} } },
  ]
  let currentNodes = nodes
  const sharedStore = { values: () => currentNodes }
  const snapshot = { order: [], nodes: sharedStore }
  const useChat = <T,>(selector: (value: unknown) => T): T => selector(snapshot)

  const derived = conversationNodesOf({ useChat })
  assert.deepEqual(derived?.map(node => [node.kind, node.seq]), [
    ['user', 1],
    ['assistant', 4],
    ['tool-result', 6],
    ['compaction', 9],
    ['command', 12],
    ['compaction', 13],
    ['model-retry', 14],
  ])
  assert.equal(conversationBySeqOf(derived ?? []).get(4)?.messageId, 'assistant-message-1')
  assert.equal(conversationNodesOf({ useChat }), derived, 'the derived node list is cached for snapshot identity')

  currentNodes = [...nodes, { key: 'assistant-2', kind: 'assistant-step', visibility: 'visible', anchorSeq: 15, data: { status: 'settled', turn: 2, step: 1, blocks: [], finalNode: { kind: 'assistant', seq: 15, blocks: [] } } }]
  const laterSnapshot = { order: [], nodes: sharedStore }
  const later = conversationNodesOf({ useChat: <T,>(selector: (value: unknown) => T): T => selector(laterSnapshot) })
  assert.equal(later?.length, 8, 'a new immutable snapshot recomputes even when its node store is shared')
  assert.equal(later?.at(-1)?.seq, 15)
})

test('conversationNodesOf keeps reading the legacy node list when a snapshot still exposes it', () => {
  const legacyNodes = [{ kind: 'assistant', seq: 2, blocks: [] }]
  const snapshot = { legacy: { nodes: legacyNodes }, nodes: { values: () => [] } }
  const useChat = <T,>(selector: (value: unknown) => T): T => selector(snapshot)
  assert.equal(conversationNodesOf({ useChat }), legacyNodes)
})
