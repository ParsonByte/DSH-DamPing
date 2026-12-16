import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { makeContextJumpButton } from '../src/components/context-jump'
import { makeViewKit } from '../src/client/context-viewkit'
import type { ClientCtx } from '../src/client/context-services'
import type { ContextSettings } from '../src/client/context-settings'
import { zh } from '../src/i18n/messages'
import { installDom, mount, translator } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

test('the assistant context jump button uses the stroke-only 星澜 ContextIcon', async () => {
  const t = translator(zh)
  const settings = {
    store: { subscribe: () => () => {} },
    defaultPlacement: () => 'all',
  } as unknown as ContextSettings
  const Jump = makeContextJumpButton({} as unknown as ClientCtx, makeViewKit(t), settings)
  const mounted = await mount(<Jump messageId="message-1" sessionId="session-1" />)
  try {
    const button = document.querySelector<HTMLButtonElement>('.damping-context-jump')
    assert.ok(button)
    const svg = button.querySelector('svg')
    assert.ok(svg)
    assert.equal(svg.getAttribute('fill'), 'none')
    assert.equal(svg.getAttribute('viewBox'), '0 0 16 16')
    assert.equal(svg.querySelectorAll('rect').length, 0, 'the old filled bars are gone')
    const paths = [...svg.querySelectorAll('path')]
    assert.equal(paths.length, 3)
    for (const path of paths) {
      assert.equal(path.getAttribute('stroke'), 'currentColor')
      assert.equal(path.getAttribute('fill'), null)
      assert.equal(path.getAttribute('stroke-width'), '1.3')
    }
  } finally {
    await mounted.unmount()
  }
})
