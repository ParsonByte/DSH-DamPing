import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import { useEscapeClose } from '../src/components/escape-close'
import { installDom, mount } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

function EscapeHarness(props: { readonly onClose: () => void }) {
  useEscapeClose(true, props.onClose)
  return <button type="button">target</button>
}

test('Escape dismissal ignores an IME composition but still closes after it ends', async () => {
  let closes = 0
  const mounted = await mount(<EscapeHarness onClose={() => { closes += 1 }} />)
  try {
    const target = document.querySelector('button')
    assert.ok(target)
    target.focus()
    await act(async () => {
      target.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, isComposing: true }))
    })
    assert.equal(closes, 0)
    await act(async () => {
      target.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    })
    assert.equal(closes, 1)
  } finally {
    await mounted.unmount()
  }
})
