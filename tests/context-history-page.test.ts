import assert from 'node:assert/strict'
import { test } from 'node:test'
import { makeContentFetcher, watchHistoryFaces } from '../src/client/context-history-page'

test('history content backfill reads remote.session.events in the 0.4 page request shape', async () => {
  let deps: readonly string[] | undefined
  let deliver: ((scope: unknown) => unknown) | undefined
  watchHistoryFaces({
    inject(dependencies: readonly string[], callback: (scope: unknown) => unknown) {
      deps = dependencies
      deliver = callback
    },
  } as never)
  assert.deepEqual(deps, ['remote', 'remote:session'])
  assert.ok(deliver)

  const calls: unknown[] = []
  const session = {
    async events(request: unknown) {
      calls.push(request)
      return {
        ok: true,
        value: {
          records: [{ event: { type: 'user/message', seq: 7, data: { content: [{ type: 'text', text: 'hello' }] } } }],
          hasMore: false,
          cursor: 7,
        },
      }
    },
  }
  const dispose = deliver({ remote: { session } })
  const fetcher = makeContentFetcher(() => ({ kind: 'session', sessionId: 'main' }))
  assert.ok(fetcher)
  const node = await fetcher(7)
  assert.equal(node?.kind, 'user')
  assert.equal(node?.seq, 7)
  assert.deepEqual(calls, [{
    address: { kind: 'session', sessionId: 'main' },
    throughSeq: 7,
    beforeSeq: 8,
  }])
  if (typeof dispose === 'function') dispose()
})
