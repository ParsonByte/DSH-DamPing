import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

// Load the official browser bundle rather than the package root, whose Node
// entry is the Host-side empty plugin. This mirrors the DSH module table:
// React comes from the shell and the published ui-primitives bundle resolves
// its own package-local asynchronous grammar chunks.
const requireFromPackage = createRequire(import.meta.url)
const packageJson = requireFromPackage.resolve('@deepseek-ai/dsh-client-ui-primitives/package.json')
const clientEntry = join(dirname(packageJson), 'lib', 'client.js')
const bundleDirectory = dirname(clientEntry)
const hostRequire = createRequire(join(fileURLToPath(new URL('../..', import.meta.url)), 'package.json'))
const registrations = []
const chunks = new Map()
const cache = new Map()
const temporaryGlobals = [
  'window', 'document', 'navigator', 'HTMLElement', 'Node', 'SVGElement', 'Event',
  'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'requestAnimationFrame', 'cancelAnimationFrame',
  'getComputedStyle', 'MutationObserver',
]

function snapshotGlobals() {
  return new Map(temporaryGlobals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
}

function restoreGlobals(saved) {
  for (const [name, descriptor] of saved) {
    if (descriptor === undefined) delete globalThis[name]
    else Object.defineProperty(globalThis, name, descriptor)
  }
}

function captureRegistrations(evaluate) {
  const saved = snapshotGlobals()
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/',
    pretendToBeVisual: true,
  })
  const captured = []
  try {
    for (const name of temporaryGlobals) {
      const value = dom.window[name]
      if (value !== undefined) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
    }
    dom.window.__ModuleLoader__ = { load(registration) { captured.push(registration) } }
    evaluate()
  } finally {
    dom.window.close()
    restoreGlobals(saved)
  }
  return captured
}

// Only the store's `createSnapshotStore` is touched by ui-primitives. The
// browser shell owns the full store; tests need its tiny snapshot contract,
// not the optional Zustand/Immer engine that is not published as a dependency.
function createSnapshotStore(initial) {
  let value = initial
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    set(next) {
      value = next
      for (const listener of listeners) listener()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

function makeRequire() {
  const req = (specifier) => {
    const chunk = chunks.get(specifier)
    if (chunk !== undefined) return execute(chunk)
    if (specifier === '@deepseek-ai/dsh-client-store') return { createSnapshotStore }
    return hostRequire(specifier)
  }
  req.async = async (specifier) => {
    let chunk = chunks.get(specifier)
    if (chunk === undefined) {
      const path = join(bundleDirectory, specifier.replace(/^\.\//u, ''))
      const source = await readFile(path, 'utf8')
      const captured = captureRegistrations(() => { new Function(source)() })
      for (const registration of captured) {
        if (registration.chunk !== undefined) chunks.set('./' + registration.chunk, registration)
        else chunks.set(specifier, registration)
      }
      chunk = chunks.get(specifier)
      if (chunk === undefined) throw new Error(`native ui-primitives: ${specifier} registered no chunk`)
    }
    return execute(chunk)
  }
  return req
}

function execute(registration) {
  let entry = cache.get(registration)
  if (entry !== undefined) return entry
  const req = makeRequire()
  const exported = registration.factory(req)
  entry = exported
  cache.set(registration, entry)
  return entry
}

const source = await readFile(clientEntry, 'utf8')
const savedGlobals = snapshotGlobals()
const bootstrapDom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
})
let native
try {
  for (const name of temporaryGlobals) {
    const value = bootstrapDom.window[name]
    if (value !== undefined) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
  }
  bootstrapDom.window.__ModuleLoader__ = { load(registration) { registrations.push(registration) } }
  // Free `window`/`document` lookups must keep reading the current globals:
  // each test later installs its own jsdom instead of inheriting this
  // bootstrap document. The module factory itself is synchronous and needs
  // these globals while it evaluates its module-level artwork helpers.
  new Function(source)()
  for (const registration of registrations) {
    if (registration.chunk !== undefined) chunks.set('./' + registration.chunk, registration)
  }
  const root = registrations.find(registration => registration.chunk === undefined)
  if (root === undefined) throw new Error('native ui-primitives: root registration missing')
  native = execute(root)
} finally {
  bootstrapDom.window.close()
  restoreGlobals(savedGlobals)
}

export default native
export const {
  Button,
  FileTypeIcon,
  IconAgentPresetOutlineRegular,
  IconAgentsOutlineRegular,
  IconArchiveOutlineRegular,
  IconCheckCircleOutlineRegular,
  IconChecklistOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconCodeOutlineRegular,
  IconCopyOutlineRegular,
  IconCordisPluginOutlineRegular,
  IconCubeOutlineRegular,
  IconDatabaseOutlineRegular,
  IconDeliverDocRegular,
  IconFilesDiffOutlineRegular,
  IconFolderOpenRegular,
  IconGaugeOutlineRegular,
  IconInfoOutlineRegular,
  IconLayersOutlineRegular,
  IconListPenOutlineRegular,
  IconPanelLeftOutlineRegular,
  IconPaperclipOutlineRegular,
  IconPlayOutlineRegular,
  IconQueueOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconScreenshotOutlineRegular,
  IconSkillOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconSpeakerOutlineRegular,
  IconTrashOutlineRegular,
  IconUsersOutlineRegular,
  IconWarningTriangleOutlineRegular,
  JsonTree,
  MarkdownText,
  Menu,
  MenuItemButton,
  StateDot,
  Tag,
  Tooltip,
  isBehindModal,
  observeComposition,
  useCodeHighlighter,
  useDismissOnOutsidePointer,
  writeClipboard,
} = native
