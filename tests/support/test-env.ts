import { JSDOM } from 'jsdom'
import { act, type ReactElement } from 'react'
import type { Root } from 'react-dom/client'
import type { Translate } from '../../src/core/types'

const domGlobals = [
  'window', 'document', 'Node', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement', 'HTMLTextAreaElement',
  'HTMLDivElement', 'SVGElement', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent',
  'MutationObserver', 'ResizeObserver',
  'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame',
] as const

export function installDom(): () => void {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/',
    pretendToBeVisual: true,
  })
  Object.defineProperty(dom.window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  })
  Object.defineProperty(dom.window.HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => ({ measureText: (text: string) => ({ width: String(text).length * 7 }) }),
  })
  const globals = globalThis as unknown as Record<string, unknown>
  const saved = new Map<string, unknown>()
  for (const key of domGlobals) {
    saved.set(key, globals[key])
    const value = (dom.window as unknown as Record<string, unknown>)[key]
    if (value !== undefined) globals[key] = value
  }
  saved.set('IS_REACT_ACT_ENVIRONMENT', globals['IS_REACT_ACT_ENVIRONMENT'])
  globals['IS_REACT_ACT_ENVIRONMENT'] = true
  return () => {
    for (const [key, value] of saved) {
      if (value === undefined) delete globals[key]
      else globals[key] = value
    }
    dom.window.close()
  }
}

export function translator(dictionary: Record<string, string>): Translate {
  return (key, params) => {
    let text = dictionary[key] ?? key
    if (params !== undefined) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replaceAll(`{${name}}`, String(value))
      }
    }
    return text
  }
}

export function stubMatchMedia(matches: boolean): () => void {
  const original = window.matchMedia
  window.matchMedia = ((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
  return () => { window.matchMedia = original }
}

export interface Mounted {
  container: HTMLDivElement
  root: Root
  unmount: () => Promise<void>
}

export async function mount(element: ReactElement): Promise<Mounted> {
  const container = document.createElement('div')
  document.body.append(container)
  const { createRoot } = await import('react-dom/client')
  const root = createRoot(container)
  await act(async () => { root.render(element) })
  return {
    container,
    root,
    unmount: async () => {
      await act(async () => { root.unmount() })
      container.remove()
    },
  }
}

export async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

export async function waitFor(check: () => boolean, timeoutMs = 800): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (!check()) {
    if (Date.now() > deadline) throw new Error('observable UI condition did not arrive')
    await act(async () => {
      await new Promise<void>((resolve) => { setTimeout(resolve, 10) })
    })
  }
}
