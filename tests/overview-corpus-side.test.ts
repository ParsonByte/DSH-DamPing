import assert from 'node:assert/strict'
import test from 'node:test'
import { scanEntriesOf } from '../src/host/overview-corpus'

test('the insight corpus omits DSH side-conversation children', () => {
  const listed = [
    { header: { id: 'main', createdAt: 1, cwd: '/work/alpha' } },
    { header: { id: 'side-1', createdAt: 2, cwd: '/work/alpha', origin: 'side', parentSession: 'main' } },
  ]
  const entries = scanEntriesOf(listed, undefined)
  assert.deepEqual(entries.map(entry => entry.id), ['main'])
})
