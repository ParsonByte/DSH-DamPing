import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act } from 'react'
import { useReducedMotion } from '../src/client/hooks/use-reduced-motion'
import { installDom, mount } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

test('useReducedMotion follows matchMedia changes and removes its listener', async () => {
  const original = window.matchMedia
  const media = {
    listener: null as ((event: MediaQueryListEvent) => void) | null,
    removed: false,
  }
  window.matchMedia = ((query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: (type: string, callback: EventListenerOrEventListenerObject | null) => {
      if (type === 'change' && typeof callback === 'function') {
        media.listener = callback as (event: MediaQueryListEvent) => void
      }
    },
    removeEventListener: () => { media.removed = true },
    dispatchEvent: () => false,
  })) as typeof window.matchMedia

  function Probe() {
    return <output>{String(useReducedMotion())}</output>
  }

  const view = await mount(<Probe />)
  try {
    assert.equal(view.container.textContent, 'true')
    await act(async () => {
      media.listener?.({ matches: false } as MediaQueryListEvent)
    })
    assert.equal(view.container.textContent, 'false')
  } finally {
    await view.unmount()
    window.matchMedia = original
  }
  assert.equal(media.removed, true)
})
