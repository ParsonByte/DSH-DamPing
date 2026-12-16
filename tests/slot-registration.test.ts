import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { apply } from '../src/client/index'
import { PANEL_ID, PANEL_ORDER } from '../src/core/panel-sections'
import { zh } from '../src/i18n/messages'
import type { ClientSlotRegistration, DshClientContext, DshRemoteScope, DirectoryStore, ModelSlotRegistration } from '../src/core/types'
import { FakeDirectory } from './support/fake-directory'

interface StoredEntry {
  component: unknown
  options: { priority?: number; name?: string }
  locale?: string
  children?: Record<string, unknown>
}

interface RealSlotCore {
  register(options: Record<string, unknown>, component: unknown): () => void
  entriesOfSlot(name: string): readonly StoredEntry[]
  entries(name: string): readonly StoredEntry[]
  spec(name: string): unknown
}

interface LoaderDefinition {
  id: string
  factory(require: (id: string) => unknown): Record<string, unknown>
}

let SlotCore: new () => RealSlotCore
let definitions: LoaderDefinition[]
let previousWindow: unknown
const globals = globalThis as unknown as Record<string, unknown>

before(async () => {
  previousWindow = globals.window
  definitions = []
  globals.window = {
    __ModuleLoader__: {
      load(definition: LoaderDefinition) { definitions.push(definition) },
    },
  }
  await import('@deepseek-ai/dsh-client-ui-slots/client')
  const definition = definitions.find(candidate => candidate.id === '@deepseek-ai/dsh-client-ui-slots')
  assert.ok(definition, 'ui-slots loader definition was captured')
  const module = definition.factory(() => { throw new Error('unexpected require') })
  assert.equal(typeof module.SlotCore, 'function')
  SlotCore = module.SlotCore as new () => RealSlotCore
})

after(() => {
  if (previousWindow === undefined) delete globals.window
  else globals.window = previousWindow
})

const noopComponent = () => null

function captureRegistration(directory: FakeDirectory, subagent: { mode?: string } | undefined = undefined) {
  const effects: (() => void)[] = []
  const registrations: { options: ClientSlotRegistration; component: unknown }[] = []
  const layoutCalls: (string | null)[] = []
  let registration: { options: ModelSlotRegistration; component: unknown } | undefined
  let dictionaries: Record<string, Record<string, string>> | undefined
  const dictionariesByNamespace: Record<string, Record<string, Record<string, string>>> = {}
  let injectCallback: ((scope: DshRemoteScope) => void) | undefined
  const store: DirectoryStore = directory
  const theme: DshClientContext['theme'] = {
    overrideTokens() { return () => {} },
  }
  const ctx: DshClientContext = {
    effect(callback) {
      const disposer = callback()
      if (typeof disposer === 'function') effects.push(disposer)
    },
    locale: {
      register(namespace, nextDictionaries) {
        assert.ok(namespace === 'damping' || namespace === 'damping-context')
        dictionariesByNamespace[namespace] = nextDictionaries
        if (namespace === 'damping') dictionaries = nextDictionaries
        return () => {}
      },
      resolveText(text) {
        if (typeof text === 'string') return text
        return text['zh'] ?? text['en'] ?? Object.values(text)[0] ?? ''
      },
      bind(namespace) {
        assert.ok(namespace === 'damping' || namespace === 'damping-context')
        return (key, params) => {
          let text = dictionariesByNamespace[namespace]?.['zh']?.[key] ?? key
          if (params !== undefined) {
            for (const [name, value] of Object.entries(params)) {
              text = text.replaceAll(`{${name}}`, String(value))
            }
          }
          return text
        }
      },
    },
    theme,
    layout: {
      selectPanel(panelId) { layoutCalls.push(panelId) },
    },
    slots: {
      inject(_name, callback) { callback() },
      register(options, component) {
        registrations.push({ options, component })
        if (options.name === 'conversation.input.model') registration = { options, component }
        return () => {}
      },
    },
    modelDirectories: {
      directoryFor() {
        return {
          store,
          load: async () => { await directory.load(); return {} },
          select: selection => directory.select(selection),
        }
      },
    },
    sessions: {
      subagentAddress: () => subagent,
    },
    inject(dependencies, callback) {
      if (dependencies.includes('remote.agentTeams')) injectCallback = callback
    },
  }
  apply(ctx)
  assert.ok(registration, 'apply registered the model seat')
  return {
    registration,
    registrations,
    effects,
    layoutCalls,
    dictionaries,
    theme,
    get injectCallback() { return injectCallback },
  }
}

function makeCore(): { core: RealSlotCore; disposeOfficial: () => void; officialComponent: () => null } {
  const core = new SlotCore()
  core.register({
    name: 'root',
    children: {
      'conversation.input.model': { kind: 'single', scope: 'session' },
    },
  }, noopComponent)
  const officialComponent = () => null
  const disposeOfficial = core.register({
    name: 'conversation.input.model',
    children: {
      'conversation.input.model.label': { kind: 'single', scope: 'session', inline: true },
      'conversation.input.model.options': { kind: 'list', scope: 'session' },
      'conversation.input.model.pane': { kind: 'keyed', scope: 'session' },
    },
  }, officialComponent)
  return { core, disposeOfficial, officialComponent }
}

test('the client plugin registers a dictionary and the model seat at priority -1', () => {
  const directory = new FakeDirectory()
  const captured = captureRegistration(directory)
  assert.equal(captured.registration.options.name, 'conversation.input.model')
  assert.equal(captured.registration.options.priority, -1)
  assert.equal(captured.registration.options.locale, 'damping')
  assert.equal(Object.hasOwn(captured.registration.options, 'children'), false)
  assert.equal(captured.dictionaries?.['zh']?.['trigger.fallback'], zh['trigger.fallback'])
  assert.ok(captured.dictionaries?.['en']?.['trigger.fallback'] !== undefined)
  assert.ok(captured.effects.length >= 2)
  assert.equal(typeof captured.registration.component, 'function')
})

test('the client plugin registers the teamwork status entry in the composer-left slot', () => {
  const captured = captureRegistration(new FakeDirectory())
  const entry = captured.registrations.find(candidate => candidate.options.name === 'conversation.input.left')
  assert.ok(entry, 'apply registered the composer-left teamwork status entry')
  if (entry.options.name !== 'conversation.input.left') throw new Error('unexpected registration')
  assert.equal(entry.options.id, 'damping-team')
  assert.equal(entry.options.locale, 'damping')
  assert.equal(Object.hasOwn(entry.options, 'priority'), false)
  assert.equal(Object.hasOwn(entry.options, 'inject'), false)
  assert.equal(typeof entry.component, 'function')
  assert.equal(captured.registrations.filter(candidate => candidate.options.name === 'conversation.input.model').length, 1)
})

test('the client plugin registers the panel page and its sidebar entry', () => {
  const captured = captureRegistration(new FakeDirectory())
  const page = captured.registrations.find(candidate => candidate.options.name === 'main')
  assert.ok(page, 'apply registered the main panel page')
  if (page.options.name !== 'main') throw new Error('unexpected registration')
  assert.equal(page.options.key, PANEL_ID)
  assert.equal(page.options.locale, 'damping')
  assert.equal(typeof page.component, 'function')
  assert.equal(typeof page.options.inject, 'function')

  const entry = captured.registrations.find(candidate => candidate.options.name === 'sidebar.panellist')
  assert.ok(entry, 'apply registered the sidebar panel entry')
  if (entry.options.name !== 'sidebar.panellist') throw new Error('unexpected registration')
  assert.equal(entry.options.id, PANEL_ID)
  assert.equal(entry.options.order, PANEL_ORDER)
  assert.equal(entry.options.locale, 'damping')
  assert.equal(entry.options.label(), zh['panel.title'])
  assert.equal(typeof entry.component, 'function')
  assert.equal(typeof entry.options.inject, 'function')
  const pageFace = page.options.inject()
  const entryFace = entry.options.inject()
  assert.equal(pageFace['panel'], entryFace['panel'])
  assert.equal(typeof entryFace['openPanel'], 'function')
  ;(entryFace['openPanel'] as () => void)()
  assert.deepEqual(captured.layoutCalls, [PANEL_ID])
})

test('the injected face reads the shared directory and respects session selectability', async () => {
  const directory = new FakeDirectory()
  const captured = captureRegistration(directory)
  const injected = captured.registration.options.inject('session-1')
  assert.equal(injected.available, true)
  assert.equal(injected.directory, directory)
  injected.load()
  assert.equal(directory.loads, 1)
  const selection = { provider: 'deepseek-account', model: 'deepseek-v4.1-flash', reasoningEffort: 'high' }
  assert.deepEqual(await injected.select(selection), { ok: true })
  assert.deepEqual(directory.selections, [selection])
  assert.equal(injected.resolveText({ zh: '中文', en: 'English' }), '中文')

  const blockedDirectory = new FakeDirectory()
  const blocked = captureRegistration(blockedDirectory, { mode: 'external' })
  const blockedInjected = blocked.registration.options.inject('session-2')
  assert.equal(blockedInjected.available, false)
  blockedInjected.load()
  assert.equal(blockedDirectory.loads, 0)
  assert.equal(await blockedInjected.select(selection), undefined)
})

test('the real SlotCore shadows the official seat, keeps the ledger, and restores it on dispose', () => {
  const captured = captureRegistration(new FakeDirectory())
  const { core, disposeOfficial, officialComponent } = makeCore()
  try {
    assert.throws(
      () => core.register({ name: 'conversation.input.model' }, noopComponent),
      /already has a registration.*priority 0/,
    )

    const disposeDamPing = core.register(
      captured.registration.options as unknown as Record<string, unknown>,
      captured.registration.component,
    )
    const winners = core.entriesOfSlot('conversation.input.model')
    assert.equal(winners.length, 1)
    assert.equal(winners[0]?.component, captured.registration.component)
    assert.equal(winners[0]?.options.priority, -1)
    assert.equal(winners[0]?.locale, 'damping')

    const ledger = core.entries('conversation.input.model')
    assert.equal(ledger.length, 2)
    assert.ok(ledger.some(entry => entry.component === officialComponent && (entry.options.priority ?? 0) === 0))
    assert.notEqual(core.spec('conversation.input.model.label'), undefined)

    assert.throws(
      () => core.register({
        name: 'conversation.input.model',
        priority: -2,
        children: { 'conversation.input.model.label': { kind: 'single', scope: 'session', inline: true } },
      }, noopComponent),
      /already declared/,
    )

    disposeDamPing()
    const restored = core.entriesOfSlot('conversation.input.model')
    assert.equal(restored.length, 1)
    assert.equal(restored[0]?.component, officialComponent)
    assert.equal(core.entries('conversation.input.model').length, 1)
  } finally {
    disposeOfficial()
  }
  assert.equal(core.entriesOfSlot('conversation.input.model').length, 0)
  assert.equal(core.spec('conversation.input.model.label'), undefined)
})

test('the optional agent teamwork remote is wired into the injected selector face', async () => {
  const directory = new FakeDirectory()
  const captured = captureRegistration(directory)
  const injected = captured.registration.options.inject('session-1')
  assert.equal(await injected.selectTeamMode(true), undefined)

  const callback = captured.injectCallback
  assert.ok(callback !== undefined, 'client plugin installed the optional remote injection')
  const calls: [string, boolean][] = []
  const cleanups: (() => void)[] = []
  callback(({
    effect(register: () => void | (() => void)) {
      const cleanup = register()
      if (typeof cleanup === 'function') cleanups.push(cleanup)
    },
    remote: {
      agentTeams: {
        setEnabled: async (sessionId: string, enabled: boolean) => {
          calls.push([sessionId, enabled])
          return { ok: true as const }
        },
      },
    },
  }) as unknown as DshRemoteScope)
  assert.deepEqual(await injected.selectTeamMode(true), { ok: true })
  assert.deepEqual(calls, [['session-1', true]])
  for (const cleanup of cleanups) cleanup()
  assert.equal(await injected.selectTeamMode(false), undefined)

  const blocked = captureRegistration(new FakeDirectory(), { mode: 'external' })
  const blockedInjected = blocked.registration.options.inject('session-2')
  assert.equal(typeof blockedInjected.selectTeamMode, 'function')
  assert.equal(await blockedInjected.selectTeamMode(true), undefined)
})

test('the client plugin registers the background settings row and overlay layer', () => {
  const captured = captureRegistration(new FakeDirectory())
  assert.ok(captured.registrations.some(entry => entry.options.name === 'conversation.input.model'))
  assert.ok(captured.registrations.some(entry => entry.options.name === 'conversation.input.left'))

  const settings = captured.registrations.find(entry => entry.options.name === 'settings.general.item')
  assert.ok(settings, 'apply registered the General settings background row')
  if (settings.options.name !== 'settings.general.item') throw new Error('unexpected registration')
  assert.equal(settings.options.id, 'damping-background')
  assert.equal(settings.options.order, 12)
  assert.equal(settings.options.locale, 'damping')
  assert.equal(typeof settings.component, 'function')
  const settingsFace = settings.options.inject()
  assert.equal(typeof (settingsFace['background'] as { apply?: unknown } | undefined)?.apply, 'function')

  const layer = captured.registrations.find(entry =>
    entry.options.name === 'shell.overlay'
    && (entry.options as { id?: string }).id === 'damping-background')
  assert.ok(layer, 'apply registered the background overlay layer')
  if (layer.options.name !== 'shell.overlay') throw new Error('unexpected registration')
  assert.equal(layer.options.id, 'damping-background')
  assert.equal(typeof layer.component, 'function')
  const layerFace = layer.options.inject()
  assert.equal(layerFace['background'], settingsFace['background'])
  assert.equal(layerFace['theme'], captured.theme)

  const btwWindow = captured.registrations.find(entry =>
    (entry.options as { name?: string; id?: string }).name === 'shell.overlay'
    && (entry.options as { id?: string }).id === 'damping-btw-window')
  assert.ok(btwWindow, 'apply registered the btw floating overlay window')
  const windowOptions = btwWindow.options as unknown as Record<string, unknown>
  assert.equal(typeof btwWindow.component, 'function')
  assert.deepEqual(windowOptions['children'], { 'damping-btw.conversation': { kind: 'single', scope: 'session' } })
  const windowInjected = (windowOptions['inject'] as () => Record<string, unknown>)()
  assert.equal(typeof windowInjected['minimize'], 'function')
  assert.equal(typeof windowInjected['clear'], 'function')
  const btwConversation = captured.registrations.find(entry =>
    (entry.options as { name?: string }).name === 'damping-btw.conversation')
  assert.ok(btwConversation, 'apply registered the embedded btw conversation slot')
  assert.equal(typeof btwConversation.component, 'function')
  assert.equal(captured.registrations.some(entry =>
    (entry.options as { name?: string }).name === 'sidebar.right.pane.tab'), false)
})
