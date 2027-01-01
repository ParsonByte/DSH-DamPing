import type { Context } from '@deepseek-ai/cordis'
import type { HandoffNoteStore } from './handoff-notes.js'

interface LoggerLike {
  warn(message: string): void
}

interface SessionLike {
  readonly id: string
}

interface AgentLike {
  readonly session: SessionLike
}

interface AgentsLike {
  list(): readonly AgentLike[]
}

interface PromptSectionEntry {
  readonly name: string
  readonly order: number
  readonly text: (context: { readonly session?: SessionLike }) => string
  readonly interpolate?: boolean
  readonly replacement?: string
}

interface SystemPromptLike {
  section(entry: PromptSectionEntry): () => void
  getSectionOrder(name: string): number
}

interface HandoffPromptScope {
  readonly agents: AgentsLike
  readonly systemPrompt: SystemPromptLike
  readonly logger?: LoggerLike
  on(
    name: 'session/event',
    listener: (session: SessionLike, event: unknown) => void,
    options?: { readonly global?: boolean },
  ): () => void
  on(
    name: 'session/created',
    listener: (session: SessionLike) => void,
    options?: { readonly global?: boolean },
  ): () => void
}

interface HandoffPromptHost {
  readonly logger?: LoggerLike
  inject(dependencies: readonly string[], callback: (scope: object) => void): void
}

function failureCodeOf(error: unknown): string {
  if (error !== null && typeof error === 'object') {
    const code = (error as { code?: unknown }).code
    if (typeof code === 'string' && code.length > 0) return code
    const name = (error as { name?: unknown }).name
    if (typeof name === 'string' && name.length > 0) return name
  }
  return 'unknown'
}

export function watchHandoffNotesPrompt(ctx: Context, store: HandoffNoteStore): void {
  const host = ctx as unknown as HandoffPromptHost
  host.inject(['agents', 'systemPrompt'], (raw) => {
    const scope = raw as HandoffPromptScope
    const logger = scope.logger ?? host.logger
    const notes = new WeakMap<SessionLike, string[]>()
    const notesLoading = new WeakMap<SessionLike, Promise<void>>()
    const seeded = new WeakSet<SessionLike>()

    const ensureNotes = (session: SessionLike): Promise<void> => {
      const existing = notesLoading.get(session)
      if (existing !== undefined) return existing
      const loading = store.load(session.id).then((loaded) => {
        notes.set(session, loaded)
      }).catch((error: unknown) => {
        notes.set(session, [])
        logger?.warn(`dsh-damping: handoff note load failed (${failureCodeOf(error)})`)
      }).finally(() => {
        notesLoading.delete(session)
      })
      notesLoading.set(session, loading)
      return loading
    }

    const seedSession = (session: SessionLike): void => {
      if (seeded.has(session)) return
      seeded.add(session)
      void ensureNotes(session)
    }

    for (const agent of scope.agents.list()) seedSession(agent.session)

    // Session-scoped event carriers do not reach a root plugin without the global option.
    scope.on('session/created', (session) => { seedSession(session) }, { global: true })
    scope.on('session/event', (session) => { seedSession(session) }, { global: true })

    scope.systemPrompt.section({
      name: 'dsh-damping:handoff-notes',
      order: scope.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX') - 50,
      interpolate: false,
      replacement: 'Handoff notes updated.',
      text: ({ session }) => {
        if (session === undefined) return ''
        const items = store.peek?.(session.id)?.notes ?? notes.get(session) ?? []
        if (items.length === 0) return ''
        return ['Handoff notes saved for this session:', ...items.map(item => `- ${item}`)].join('\n')
      },
    })
  })
}
