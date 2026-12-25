// Live Sessions are archived, released, and detached before disk deletion so they cannot resume mid-purge.

import type { IncomingMessage, ServerResponse } from 'node:http'
import { readdir, rm, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { SESSION_KIT_DELETE_ROUTE, type SessionPurgeResult, type SessionPurgeFailureCode } from '../core/session-kit.js'
import {
  installRequestRecovery,
  type RequestFinishPayloadLike,
  type RequestFinishAction,
} from './session-recovery.js'

const MAX_BODY_BYTES = 4096
const SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const DISPOSE_TIMEOUT_MS = 30_000
const HANDLE_STASH = Symbol.for('dsh-session-kit.handles')

interface LoggerLike {
  warn(message: string): void
}

interface AgentLike {
  readonly id: string
}

interface AgentHandleLike {
  readonly agent?: AgentLike
  dispose(): Promise<void>
}

interface AgentsServiceLike {
  get(id: string): AgentLike | undefined
  create(...args: unknown[]): Promise<unknown>
  resume(...args: unknown[]): Promise<unknown>
}

interface SessionsServiceLike {
  get(sessionId: string): unknown
}

interface WorkspaceLike {
  readonly sessionIds: readonly string[]
  detachSession(sessionId: string): Promise<void>
}

interface WorkspaceRegistryLike {
  list(): readonly WorkspaceLike[]
  archiveSession(sessionId: string, options?: { readonly stopActivity?: boolean }): Promise<void>
  unarchiveSession(sessionId: string): Promise<void>
  unpinSession(sessionId: string): Promise<void>
}

interface WebServerRoute {
  readonly kind: 'exact'
  readonly path: string
  readonly auth: 'required'
  readonly handler: (req: IncomingMessage, res: ServerResponse) => void
}

interface WebServerLike {
  register(route: WebServerRoute): () => void
}

type RequestFinishListener = (
  payload: RequestFinishPayloadLike,
  next: () => Promise<RequestFinishAction>,
) => Promise<RequestFinishAction> | RequestFinishAction
type StatusListener = (payload: { readonly agent: unknown; readonly status?: unknown }) => void

// Minimal Cordis Host context used by this feature (the real Context is structurally compatible).
export interface SessionKitHostContext {
  get(name: string): unknown
  effect(callback: () => void | (() => void)): void
  provide(name: string, value: unknown): () => void
  on(name: 'agent/request-finish', listener: RequestFinishListener): unknown
  on(name: 'agent/status', listener: StatusListener): unknown
  on(name: 'agent/disposed', listener: (payload: { readonly agent: AgentLike }) => void): unknown
  inject(dependencies: readonly string[], callback: (scope: SessionKitHostContext) => void): void
  logger?: LoggerLike
}

// Stable failure codes for callers of `purgeSession` / `sessionPurge.purge`.
export class SessionPurgeError extends Error {
  readonly code: SessionPurgeFailureCode

  constructor(code: SessionPurgeFailureCode, message: string) {
    super(message)
    this.name = 'SessionPurgeError'
    this.code = code
  }
}

export interface SessionReleaseOutcome {
  readonly released: boolean
  readonly reason?: string
  readonly message?: string
}

interface ReleaseLiveFailure {
  readonly ok: false
  readonly error: string
}

function asAgents(value: unknown): AgentsServiceLike | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const candidate = value as Partial<AgentsServiceLike>
  return typeof candidate.get === 'function' ? candidate as AgentsServiceLike : undefined
}

function asSessions(value: unknown): SessionsServiceLike | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const candidate = value as Partial<SessionsServiceLike>
  return typeof candidate.get === 'function' ? candidate as SessionsServiceLike : undefined
}

function asWorkspaceRegistry(value: unknown): WorkspaceRegistryLike | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const candidate = value as Partial<WorkspaceRegistryLike>
  return typeof candidate.list === 'function' ? candidate as WorkspaceRegistryLike : undefined
}

function asWebServer(value: unknown): WebServerLike | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const candidate = value as Partial<WebServerLike>
  return typeof candidate.register === 'function' ? candidate as WebServerLike : undefined
}

function isAgentHandle(value: unknown): value is AgentHandleLike & { readonly agent: AgentLike } {
  if (value === null || typeof value !== 'object') return false
  const candidate = value as Partial<AgentHandleLike>
  return candidate.agent !== undefined && candidate.agent !== null
    && typeof candidate.agent.id === 'string' && typeof candidate.dispose === 'function'
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  try {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    res.end(JSON.stringify(body))
  } catch {
    // The socket may already be closed.
  }
}

function fromOwnPage(req: IncomingMessage): boolean {
  const site = req.headers['sec-fetch-site']
  return site === undefined || site === 'same-origin'
}

function isJsonRequest(req: IncomingMessage): boolean {
  const raw = req.headers['content-type']
  if (typeof raw !== 'string') return false
  return raw.split(';', 1)[0]?.trim().toLowerCase() === 'application/json'
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
    size += bytes.length
    if (size > MAX_BODY_BYTES) throw new Error('request body too large')
    chunks.push(bytes)
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  return text === '' ? {} : JSON.parse(text) as unknown
}

async function detachFromWorkspaces(registry: WorkspaceRegistryLike, sessionId: string): Promise<number> {
  let detached = 0
  for (const workspace of registry.list()) {
    if (!workspace.sessionIds.includes(sessionId)) continue
    await workspace.detachSession(sessionId)
    detached += 1
  }
  try {
    await registry.unarchiveSession(sessionId)
  } catch {
    // Not archived, or an older registry has no such API.
  }
  try {
    await registry.unpinSession(sessionId)
  } catch {
    // Not pinned, or an older registry has no such API.
  }
  return detached
}

async function removeSessionDirs(sessionsRoot: string, sessionId: string): Promise<boolean> {
  let projects: string[]
  try {
    projects = await readdir(sessionsRoot)
  } catch {
    return false
  }
  let removed = false
  for (const project of projects) {
    const dir = join(sessionsRoot, project, sessionId)
    try {
      if (!(await stat(dir)).isDirectory()) continue
      await rm(dir, { recursive: true, force: true })
      removed = true
    } catch {
      // ENOENT: this project has no such Session; leave other errors for a retry.
    }
  }
  return removed
}

async function removeProjectionCache(cacheDir: string, sessionId: string): Promise<void> {
  let entries: string[]
  try {
    entries = await readdir(cacheDir)
  } catch {
    return
  }
  for (const entry of entries) {
    if (entry !== `${sessionId}.json` && !entry.startsWith(`${sessionId}.json.bak.`)) continue
    try {
      await rm(join(cacheDir, entry), { force: true })
    } catch {
      // Projection cache is derived data; a missed cleanup does not affect correctness.
    }
  }
}

function resolveDshHome(ctx: SessionKitHostContext): string {
  const dshHomePath = ctx.get('dshHomePath')
  return typeof dshHomePath === 'function'
    ? String((dshHomePath as () => string)())
    : (process.env.DSH_HOME || join(homedir(), '.dsh'))
}

const inFlightPurges = new Map<string, Promise<SessionPurgeResult>>()

// The live handle table is process-wide and bucketed by the agents service so hot reloads keep it.
function handleTableFor(agents: AgentsServiceLike): Map<string, AgentHandleLike> {
  const root = globalThis as unknown as Record<PropertyKey, unknown>
  let stash = root[HANDLE_STASH] as WeakMap<object, Map<string, AgentHandleLike>> | undefined
  if (stash === undefined) {
    stash = new WeakMap()
    root[HANDLE_STASH] = stash
  }
  let table = stash.get(agents)
  if (table === undefined) {
    table = new Map()
    stash.set(agents, table)
  }
  return table
}

function pruneHandles(handles: Map<string, AgentHandleLike>, agents: AgentsServiceLike): void {
  for (const id of handles.keys()) {
    if (agents.get(id) === undefined) handles.delete(id)
  }
}

// Capture AgentHandles from ctx.agents.create/resume while this plugin is active.
function captureHandles(ctx: SessionKitHostContext, agents: AgentsServiceLike, handles: Map<string, AgentHandleLike>): void {
  pruneHandles(handles, agents)
  const undo: Array<() => void> = []
  const mutableAgents = agents as unknown as Record<string, unknown>
  for (const method of ['create', 'resume'] as const) {
    const original = mutableAgents[method]
    if (typeof original !== 'function') continue
    const wrapped = async function (this: unknown, ...args: unknown[]): Promise<unknown> {
      const handle = await (original as (...callArgs: unknown[]) => Promise<unknown>).apply(this, args)
      if (isAgentHandle(handle)) handles.set(handle.agent.id, handle)
      return handle
    }
    mutableAgents[method] = wrapped
    undo.push(() => {
      if (mutableAgents[method] === wrapped) mutableAgents[method] = original
    })
  }
  ctx.effect(() => {
    const offDisposed = ctx.on('agent/disposed', ({ agent }) => {
      const handle = handles.get(agent.id)
      if (handle !== undefined && handle.agent === agent) handles.delete(agent.id)
    })
    return () => {
      try {
        if (typeof offDisposed === 'function') offDisposed()
      } catch {
        // Listener cleanup does not block restoring methods.
      }
      for (const restore of undo) {
        try {
          restore()
        } catch {
          // A restored method is best effort during disposal.
        }
      }
      pruneHandles(handles, agents)
    }
  })
}

// Permanently delete logs, workspace records, archive/pin entries, and projection cache only after release.
export function purgeSession(ctx: SessionKitHostContext, sessionId: unknown): Promise<SessionPurgeResult> {
  if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) {
    return Promise.reject(new SessionPurgeError('session/invalid-id', 'invalid sessionId'))
  }
  const running = inFlightPurges.get(sessionId)
  if (running !== undefined) return running
  const task = purgeNow(ctx, sessionId).finally(() => {
    inFlightPurges.delete(sessionId)
  })
  inFlightPurges.set(sessionId, task)
  return task
}

async function purgeNow(ctx: SessionKitHostContext, sessionId: string): Promise<SessionPurgeResult> {
  const sessions = asSessions(ctx.get('sessions'))
  let released = false
  if (sessions !== undefined && sessions.get(sessionId) !== undefined) {
    const outcome = await releaseLiveSession(ctx, sessionId)
    if (outcome.ok !== true || sessions.get(sessionId) !== undefined) {
      throw new SessionPurgeError(
        'session/live',
        outcome.ok === true ? '会话刚被重新打开，稍后再删' : outcome.error,
      )
    }
    released = true
  }

  const home = resolveDshHome(ctx)
  let detached = 0
  const registry = asWorkspaceRegistry(ctx.get('workspaceRegistry'))
  if (registry !== undefined) {
    try {
      detached = await detachFromWorkspaces(registry, sessionId)
    } catch {
      ctx.logger?.warn('[dsh-damping] detaching a deleted session from its workspace failed')
    }
  }

  const removed = await removeSessionDirs(join(home, 'sessions'), sessionId)
  await removeProjectionCache(join(home, 'storages', 'session_projcache', 'sessions'), sessionId)
  return { removed, detached, released }
}

async function releaseLiveSession(ctx: SessionKitHostContext, sessionId: string): Promise<ReleaseLiveFailure | { ok: true }> {
  const release = ctx.get('sessionRelease') as {
    ready?(id: string): boolean
    release?(id: string): Promise<SessionReleaseOutcome>
  } | undefined
  if (release === undefined || typeof release.release !== 'function') {
    return { ok: false, error: '会话还在 dsh 进程里，重启 dsh 后再删' }
  }
  let canRelease = false
  try {
    canRelease = typeof release.ready === 'function' && release.ready(sessionId) === true
  } catch {
    canRelease = false
  }
  if (!canRelease) return { ok: false, error: '会话还在 dsh 进程里，重启 dsh 后再删' }

  const registry = asWorkspaceRegistry(ctx.get('workspaceRegistry'))
  let archived = false
  if (registry !== undefined) {
    try {
      await registry.archiveSession(sessionId, { stopActivity: true })
      archived = true
    } catch {
      ctx.logger?.warn('[dsh-damping] archiving a session before release failed')
    }
  }
  let outcome: SessionReleaseOutcome
  try {
    outcome = await release.release(sessionId)
  } catch (error) {
    outcome = {
      released: false,
      reason: 'release-error',
      message: error instanceof Error ? error.message : String(error),
    }
  }
  if (outcome !== undefined && outcome !== null && outcome.released === true) return { ok: true }
  if (archived && registry !== undefined) {
    try {
      await registry.unarchiveSession(sessionId)
    } catch {
      // Failed rollback only affects sidebar visibility; the delete is abandoned.
    }
  }
  const reason = outcome?.reason === undefined ? 'unknown' : String(outcome.reason)
  return { ok: false, error: `删除前没能从 dsh 进程里释放这条会话（${reason}），重启 dsh 后再删` }
}

// Whether `sessionId` is valid and can currently be purged by this Host.
export function canPurgeSession(ctx: SessionKitHostContext, sessionId: unknown): boolean {
  if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) return false
  const sessions = asSessions(ctx.get('sessions'))
  if (sessions === undefined || sessions.get(sessionId) === undefined) return true
  const release = ctx.get('sessionRelease') as { ready?(id: string): boolean } | undefined
  if (release === undefined || typeof release.ready !== 'function') return false
  try {
    return release.ready(sessionId) === true
  } catch {
    return false
  }
}

async function handleDelete(req: IncomingMessage, res: ServerResponse, ctx: SessionKitHostContext): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { code: 'session/method-not-allowed', error: 'POST only' })
    return
  }
  if (!fromOwnPage(req)) {
    sendJson(res, 403, { code: 'session/cross-origin', error: 'cross-origin request refused' })
    return
  }
  if (!isJsonRequest(req)) {
    sendJson(res, 415, { code: 'session/json-required', error: 'Content-Type must be application/json' })
    return
  }
  let body: unknown
  try {
    body = await readJsonBody(req)
  } catch {
    sendJson(res, 400, { code: 'session/invalid-body', error: 'malformed JSON body' })
    return
  }
  const sessionId = body !== null && typeof body === 'object' ? (body as { sessionId?: unknown }).sessionId : undefined
  try {
    const result = await purgeSession(ctx, sessionId)
    sendJson(res, 200, result)
  } catch (error) {
    if (error instanceof SessionPurgeError && error.code === 'session/invalid-id') {
      sendJson(res, 400, { code: 'session/invalid-id', error: 'invalid sessionId' })
      return
    }
    if (error instanceof SessionPurgeError && error.code === 'session/live') {
      sendJson(res, 409, { code: 'session/live', error: 'session is live' })
      return
    }
    sendJson(res, 500, { code: 'session/delete-failed', error: 'delete failed' })
  }
}

// Mount the release/purge services, the delete route, and request recovery.
export function applySessionKitHost(ctx: SessionKitHostContext): void {
  // Slim Host test/embedding contexts may expose only the background-route surface.
  if (ctx === null || ctx === undefined || typeof ctx.effect !== 'function' || typeof ctx.get !== 'function'
    || typeof ctx.on !== 'function' || typeof ctx.provide !== 'function' || typeof ctx.inject !== 'function') {
    return
  }
  ctx.effect(() => installRequestRecovery(ctx))

  const agents = asAgents(ctx.get('agents'))
  const sessions = asSessions(ctx.get('sessions'))
  if (agents !== undefined && sessions !== undefined) {
    const handles = handleTableFor(agents)
    captureHandles(ctx, agents, handles)

    const ready = (sessionId: unknown): boolean => {
      if (typeof sessionId !== 'string' || sessionId === '') return false
      if (sessions.get(sessionId) === undefined) return false
      const handle = handles.get(sessionId)
      if (handle === undefined) return false
      const agent = agents.get(sessionId)
      return agent !== undefined && agent === handle.agent
    }

    const release = async (sessionId: unknown): Promise<SessionReleaseOutcome> => {
      if (typeof sessionId !== 'string' || sessionId === '') return { released: false, reason: 'invalid-id' }
      if (sessions.get(sessionId) === undefined) return { released: false, reason: 'not-live' }
      const handle = handles.get(sessionId)
      if (handle === undefined) return { released: false, reason: 'no-handle' }
      const agent = agents.get(sessionId)
      if (agent !== undefined && agent !== handle.agent) {
        handles.delete(sessionId)
        return { released: false, reason: 'stale-handle' }
      }
      handles.delete(sessionId)

      let timer: ReturnType<typeof setTimeout> | undefined
      const timedOut = new Promise<'timeout'>((resolve) => {
        timer = setTimeout(() => { resolve('timeout') }, DISPOSE_TIMEOUT_MS)
        timer.unref()
      })
      try {
        const outcome = await Promise.race([
          handle.dispose().then(() => 'done' as const),
          timedOut,
        ])
        if (outcome === 'timeout') return { released: false, reason: 'timeout' }
      } catch (error) {
        return {
          released: false,
          reason: 'dispose-failed',
          message: error instanceof Error ? error.message : String(error),
        }
      } finally {
        if (timer !== undefined) clearTimeout(timer)
      }
      if (sessions.get(sessionId) !== undefined) return { released: false, reason: 'still-live' }
      return { released: true }
    }

    ctx.effect(() => ctx.provide('sessionRelease', { ready, release }))
    ctx.effect(() => ctx.provide('sessionPurge', {
      canPurge: (sessionId: unknown): boolean => canPurgeSession(ctx, sessionId),
      purge: (sessionId: unknown): Promise<SessionPurgeResult> => purgeSession(ctx, sessionId),
    }))
  }

  ctx.inject(['webServer'], (scope) => {
    const webServer = asWebServer(scope.get('webServer'))
    if (webServer === undefined) return
    scope.effect(() => webServer.register({
      kind: 'exact',
      path: SESSION_KIT_DELETE_ROUTE,
      auth: 'required',
      handler: (req, res) => {
        void handleDelete(req, res, ctx).catch(() => {
          ctx.logger?.warn('[dsh-damping] session delete route failed')
          sendJson(res, 500, { code: 'session/delete-failed', error: 'delete failed' })
        })
      },
    }))
  })
}
