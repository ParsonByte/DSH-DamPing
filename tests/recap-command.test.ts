
import assert from 'node:assert/strict'
import test from 'node:test'
import { registerContextCommand } from '../src/client/context-command'
import { recapLanguageFor } from '../src/client/recap-command'
import type { ClientCtx } from '../src/client/context-services'
import type { ViewKit } from '../src/client/context-viewkit'
import { zh } from '../src/i18n/messages'
import { translator } from './support/test-env'

const t = translator(zh)

interface Candidate {
  name: string
  label?: string
  description?: string
  section?: string
}

interface Claim {
  name: string
  token: string
  hint?: string
  submit(args: string, actx: unknown, attachments: readonly unknown[]): Promise<{ kind: string; text?: string }>
}

interface CapturedSource {
  trigger: string
  name: string
  candidates(session: { sessionId: string }, req: { query: string; position: string; signal: AbortSignal }): Promise<readonly Candidate[]>
  onPick(pick: unknown): unknown
  matchEnter(session: { sessionId: string }, line: string, signal: AbortSignal, envelope: { attachments: number }): Promise<unknown>
}

function commandHarness() {
  let source: CapturedSource | undefined
  const ctx = {
    inject: (deps: string[], callback: (scope: unknown) => unknown) => {
      assert.deepEqual(deps, ['inputTriggers'])
      callback({
        get: (name: string) => name === 'inputTriggers'
          ? { registerSource: (next: CapturedSource) => { source = next; return () => {} } }
          : undefined,
        effect: (effect: () => void | (() => void)) => effect(),
      })
    },
  }
  registerContextCommand(ctx as unknown as ClientCtx, { t } as unknown as ViewKit)
  assert.ok(source)
  return source
}

test('the recap candidate shares the 星澜 slash source and claims its argument token', async () => {
  const source = commandHarness()
  const signal = new AbortController().signal
  const candidates = await source.candidates({ sessionId: 'session-1' }, { query: 're', position: 'leading', signal })
  const recap = candidates.find(candidate => candidate.name === 'recap')
  assert.ok(recap)
  assert.equal(recap.label, '会话回顾')
  assert.equal(recap.section, '星澜')

  const pick = source.onPick({
    candidate: recap,
    session: { sessionId: 'session-1' },
    position: 'leading',
    via: 'menu',
    action: 'pick',
    span: { start: 0, end: 3, draftRev: 1 },
  }) as { claim: Claim }
  assert.equal(pick.claim.name, 'recap')
  assert.equal(pick.claim.token, '/recap ')
  assert.equal(pick.claim.hint, '输入轮次数，或输入 all 回顾全部')
})

test('recap language falls back safely after the client context is inactive', () => {
  const locale = Object.defineProperty({}, 'getLocale', {
    get() { throw new Error('cannot get required service "locale" in inactive context') },
  })
  assert.equal(recapLanguageFor({ locale, get: () => undefined } as unknown as ClientCtx), 'en')
})

test('recap enter adjudication accepts counts and all, and rejects invalid input', async () => {
  const source = commandHarness()
  const signal = new AbortController().signal
  const outcome = await source.matchEnter({ sessionId: 'session-1' }, '/recap 10', signal, { attachments: 0 }) as { claim: Claim }
  assert.equal(outcome.claim.name, 'recap')
  assert.equal(outcome.claim.token, '/recap ')

  const all = await source.matchEnter({ sessionId: 'session-1' }, '/recap all', signal, { attachments: 0 }) as { claim: Claim }
  assert.equal(all.claim.name, 'recap')

  const invalid = await source.matchEnter({ sessionId: 'session-1' }, '/recap 0', signal, { attachments: 0 }) as { claim: Claim }
  const result = await invalid.claim.submit('0', {}, [])
  assert.equal(result.kind, 'error')
  assert.equal(result.text, '请输入正整数轮次数，或使用 all。')

  assert.equal(await source.matchEnter({ sessionId: 'session-1' }, '/recapx', signal, { attachments: 0 }), undefined)
  await assert.rejects(
    () => source.matchEnter({ sessionId: 'session-1' }, '/recap 10', signal, { attachments: 1 }),
    /会话回顾不支持附件/,
  )
})
