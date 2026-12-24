import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import type { ReactElement } from 'react'
import { useCodeHighlighter } from '@deepseek-ai/dsh-client-ui-primitives'
import { installDom, mount, waitFor } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

function Harness(): ReactElement {
  const highlight = useCodeHighlighter('bash')
  const runs = highlight('echo hello')
  return <output>{runs === undefined ? 'loading' : 'ready'}</output>
}

test('native highlighter loads a lazy grammar chunk', async () => {
  const view = await mount(<Harness />)
  try {
    await waitFor(() => (view.container.textContent ?? '') === 'ready', 3000)
    assert.equal(view.container.textContent, 'ready')
  } finally { await view.unmount() }
})
