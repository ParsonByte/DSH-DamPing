import {
  type OverviewBucketUnit,
  type OverviewModelSummary,
  type OverviewRangeId,
  type OverviewSessionModelSummary,
  type OverviewSessionSummary,
  type OverviewSnapshot,
  type OverviewUsageTotals,
} from '../core/overview.js'
import {
  REQUESTS_HEATMAP_DAYS,
  REQUESTS_ROW_LIMIT,
  type RequestsSnapshot,
  type RequestHeatmapDay,
  type RequestLogEntry,
  type RequestModelSummary,
  type RequestPerformanceSummary,
} from '../core/requests.js'
import {
  SESSION_SHAPE_BINS,
  SESSION_TOOL_LIMIT,
  type SessionModelRef,
  type SessionModelUsage,
  type SessionProjectUsage,
  type SessionsSnapshot,
  type SessionToolUsage,
  type SessionUsageEntry,
} from '../core/sessions.js'
import {
  CONTEXT_TIMELINE_LIMIT,
  type ContextCategory,
  type ContextItem,
  type ContextRequestPoint,
  type ContextSessionOption,
  type ContextSnapshot,
  type ContextWindowSummary,
} from '../core/context.js'
import { estimateCacheSaving, estimateUsageCost } from '../core/pricing.js'

const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000
const DEFAULT_TTL_MS = 15_000
const DEFAULT_CONCURRENCY = 4

export interface OverviewSessionHeader {
  readonly id: string
  readonly createdAt: number
  readonly cwd?: string
  readonly origin?: string
}

export interface OverviewSessionRecord {
  readonly header: OverviewSessionHeader
}

export interface OverviewObservation {
  readonly header: OverviewSessionHeader
  readonly cursor: number
  readonly data: {
    readEvents(fromSeq?: number, toSeqExclusive?: number): Promise<readonly unknown[]>
  }
  [Symbol.dispose](): void
}

export interface OverviewCatalog {
  listProviders(): readonly unknown[]
  listModels(provider: string): Promise<readonly unknown[]>
}

export interface OverviewSource {
  listSessions(signal?: AbortSignal): Promise<readonly OverviewSessionRecord[]>
  observeSession(
    sessionId: string,
    options?: { readonly signal?: AbortSignal; readonly projectionMode?: 'all' | 'none' },
  ): Promise<OverviewObservation>
  readonly catalog?: OverviewCatalog
}

export interface OverviewServiceOptions {
  readonly now?: () => number
  readonly ttlMs?: number
  readonly concurrency?: number
}

interface Usage {
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  tokens: number
  estimatedCost: number
  cacheSavings: number
}

interface Point extends Usage {
  readonly time: number
  readonly id: string
  readonly provider: string
  readonly model: string
  readonly durationMs: number | null
  readonly firstTokenMs: number | null
}

interface CollectedSession {
  readonly id: string
  readonly title: string | null
  readonly workspace: string | null
  readonly createdAt: number
  readonly points: readonly Point[]
  readonly toolCalls: readonly ToolCallPoint[]
  readonly context: CollectedContext
}

interface ToolCallPoint {
  readonly time: number
  readonly name: string
}

interface CollectedContext {
  readonly contextWindow: number | null
  readonly provider: string | null
  readonly model: string | null
  readonly promptTokens: number | null
  readonly cacheHitRate: number | null
  readonly latestRequestAt: number | null
  readonly systemChars: number
  readonly toolSystemChars: number
  readonly toolDefinitionChars: number
  readonly toolResults: readonly { name: string; chars: number; calls: number }[]
  readonly turns: readonly { turn: number; chars: number }[]
}

interface ModelLabel {
  readonly providerName: string | null
  readonly modelName: string | null
}

interface CollectedOverview {
  readonly collectedAt: number
  readonly sessions: readonly CollectedSession[]
  readonly labels: ReadonlyMap<string, ModelLabel>
  readonly skippedSessions: number
}

interface RangePlan {
  readonly edges: readonly number[]
  readonly unit: OverviewBucketUnit
}

interface ModelAccumulator extends Usage {
  readonly provider: string
  readonly model: string
  readonly sessions: Set<string>
  calls: number
}

interface SessionModelAccumulator extends Usage {
  readonly provider: string
  readonly model: string
  calls: number
}

interface SessionAccumulator extends Usage {
  readonly session: CollectedSession
  calls: number
  lastUsedAt: number
  readonly models: Map<string, SessionModelAccumulator>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function modelKey(provider: string, model: string): string {
  return `${provider}\0${model}`
}

function addUsage(target: Usage, usage: Usage): void {
  target.inputTokens += usage.inputTokens
  target.outputTokens += usage.outputTokens
  target.cacheReadTokens += usage.cacheReadTokens
  target.cacheWriteTokens += usage.cacheWriteTokens
  target.tokens += usage.tokens
  target.estimatedCost += usage.estimatedCost
  target.cacheSavings += usage.cacheSavings
}

function emptyUsage(): Usage {
  return {
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    tokens: 0,
    estimatedCost: 0,
    cacheSavings: 0,
  }
}

function parseUsage(value: unknown): Usage | null {
  if (!isRecord(value)) return null
  let inputTokens = 0
  let outputTokens = 0
  let cacheReadTokens = 0
  let cacheWriteTokens = 0
  let present = false
  const fields = ['inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens'] as const
  const values: number[] = []
  for (const field of fields) {
    const raw = value[field]
    if (raw === undefined) {
      values.push(0)
      continue
    }
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) return null
    present = true
    values.push(raw)
  }
  if (!present) return null
  inputTokens = values[0] ?? 0
  outputTokens = values[1] ?? 0
  cacheReadTokens = values[2] ?? 0
  cacheWriteTokens = values[3] ?? 0
  return {
    inputTokens,
    outputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    tokens: inputTokens + outputTokens + cacheReadTokens + cacheWriteTokens,
    estimatedCost: 0,
    cacheSavings: 0,
  }
}

function readRoute(value: unknown): { provider: string; model: string } | null {
  if (!isRecord(value)) return null
  const provider = value['provider']
  const model = value['model']
  if (typeof provider !== 'string' || provider === '' || typeof model !== 'string' || model === '') return null
  return { provider, model }
}

function workspaceName(cwd: string | undefined): string | null {
  if (cwd === undefined) return null
  const parts = cwd.replace(/[\\/]+$/u, '').split(/[\\/]+/u).filter(Boolean)
  return parts.at(-1) ?? null
}

function collapseText(text: string): string {
  return text.replace(/\s+/gu, ' ').trim()
}

function firstUserText(content: unknown): string | null {
  if (!Array.isArray(content)) return null
  const parts: string[] = []
  for (const block of content) {
    if (!isRecord(block) || block['type'] !== 'text') continue
    const text = block['text']
    if (typeof text !== 'string') continue
    if (text.trim() !== '') parts.push(text)
  }
  const compact = collapseText(parts.join(' '))
  return compact === '' ? null : compact.slice(0, 120)
}

function firstStreamTime(value: unknown): number | null {
  if (!Array.isArray(value)) return null
  let earliest: number | null = null
  for (const item of value) {
    if (!isRecord(item)) continue
    const time = item['time']
    if (typeof time !== 'number' || !Number.isFinite(time) || time < 0) continue
    if (earliest === null || time < earliest) earliest = time
  }
  return earliest
}

function contentLength(content: unknown): number {
  if (!Array.isArray(content)) return 0
  let total = 0
  for (const block of content) {
    if (!isRecord(block)) continue
    for (const field of ['text', 'reasoning', 'thinking', 'arguments'] as const) {
      const value = block[field]
      if (typeof value === 'string') total += value.length
    }
  }
  return total
}

function stepKey(turn: unknown, step: unknown): string | null {
  if (typeof turn !== 'number' || !Number.isFinite(turn)) return null
  if (typeof step !== 'number' || !Number.isFinite(step)) return null
  return `${turn}\0${step}`
}

async function collectSession(
  source: OverviewSource,
  record: OverviewSessionRecord,
): Promise<CollectedSession> {
  const observation = await source.observeSession(record.header.id, { projectionMode: 'none' })
  try {
    const end = Math.max(0, observation.cursor + 1)
    const events = await observation.data.readEvents(0, end)
    let title: string | null = null
    let firstPrompt: string | null = null
    let lastRoute: { provider: string; model: string } | null = null
    const stepStarts = new Map<string, number>()
    const points: Point[] = []
    const toolCalls: ToolCallPoint[] = []
    const toolCallNames = new Map<string, string>()
    const toolResultStats = new Map<string, { chars: number; calls: number }>()
    const turnChars = new Map<number, number>()
    let currentTurn = 0
    let contextWindow: number | null = null
    let contextProvider: string | null = null
    let contextModel: string | null = null
    let promptTokens: number | null = null
    let latestCacheHitRate: number | null = null
    let latestRequestAt: number | null = null
    let systemChars = 0
    let toolSystemChars = 0
    let toolDefinitionChars = 0
    for (const raw of events) {
      if (!isRecord(raw)) continue
      const type = raw['type']
      const data = isRecord(raw['data']) ? raw['data'] : null
      if (type === 'request/header' && data !== null) {
        const header = isRecord(data['header']) ? data['header'] : null
        const config = header !== null && isRecord(header['config']) ? header['config'] : null
        const route = readRoute(config)
        if (route !== null) lastRoute = route
        if (header !== null && Array.isArray(header['tools'])) {
          try {
            toolDefinitionChars = JSON.stringify(header['tools']).length
          } catch {
            toolDefinitionChars = 0
          }
        }
        continue
      }
      if (type === 'request/context' && data !== null) {
        const route = readRoute(data)
        if (route !== null) lastRoute = route
        const windowValue = data['contextWindow']
        if (typeof windowValue === 'number' && Number.isFinite(windowValue) && windowValue > 0) {
          contextWindow = windowValue
        }
        const provider = data['provider']
        const model = data['model']
        if (typeof provider === 'string' && provider !== '') contextProvider = provider
        if (typeof model === 'string' && model !== '') contextModel = model
        continue
      }
      if (type === 'turn/start' && data !== null) {
        const turn = data['turn']
        if (typeof turn === 'number' && Number.isFinite(turn)) currentTurn = turn
        continue
      }
      if (type === 'system/message' && data !== null) {
        const message = isRecord(data['message']) ? data['message'] : null
        const content = message !== null && Array.isArray(message['content']) ? message['content'] : []
        const source = message !== null && isRecord(message['source']) ? message['source'] : null
        const sections = source !== null && Array.isArray(source['sections']) ? source['sections'] : []
        let sys = 0
        let tools = 0
        if (sections.length > 0) {
          for (const section of sections) {
            if (!isRecord(section)) continue
            const index = section['contentIndex']
            const name = section['name']
            const block = typeof index === 'number' ? content[index] : undefined
            const length = isRecord(block) && typeof block['text'] === 'string' ? block['text'].length : 0
            if (typeof name === 'string' && /^(?:tool:|tools:|mcp|computer-use)/u.test(name)) tools += length
            else sys += length
          }
        } else {
          sys = contentLength(content)
        }
        systemChars = sys
        toolSystemChars = tools
        continue
      }
      if (type === 'session/title' && data !== null) {
        const value = data['title']
        if (typeof value === 'string' && value.trim() !== '') title = value.trim()
        continue
      }
      if (type === 'user/message' && data !== null) {
        if (firstPrompt === null) firstPrompt = firstUserText(data['content'])
        turnChars.set(currentTurn, (turnChars.get(currentTurn) ?? 0) + contentLength(data['content']))
        continue
      }
      if (type === 'step/start' && data !== null) {
        const key = stepKey(data['turn'], data['step'])
        const time = raw['time']
        if (key !== null && typeof time === 'number' && Number.isFinite(time)) stepStarts.set(key, time)
        continue
      }
      if (type === 'tool/call' && data !== null) {
        const name = data['name']
        const time = raw['time']
        if (typeof name === 'string' && name.trim() !== ''
          && typeof time === 'number' && Number.isFinite(time)) {
          const trimmed = name.trim().slice(0, 80)
          toolCalls.push({ time, name: trimmed })
          const callId = data['callId']
          if (typeof callId === 'string' && callId !== '') toolCallNames.set(callId, trimmed)
        }
        continue
      }
      if (type === 'tool/result' && data !== null) {
        const message = isRecord(data['message']) ? data['message'] : null
        const source = message !== null && isRecord(message['source']) ? message['source'] : null
        const callId = message !== null && typeof message['toolCallId'] === 'string'
          ? message['toolCallId']
          : source !== null && typeof source['callId'] === 'string'
            ? source['callId']
            : null
        const name = callId !== null ? toolCallNames.get(callId) ?? 'unknown' : 'unknown'
        const stats = toolResultStats.get(name) ?? { chars: 0, calls: 0 }
        stats.chars += message !== null ? contentLength(message['content']) : 0
        stats.calls += 1
        toolResultStats.set(name, stats)
        continue
      }
      if (type !== 'assistant/message' || data === null) continue
      const time = raw['time']
      if (typeof time !== 'number' || !Number.isFinite(time)) continue
      const usage = parseUsage(data['usage'])
      if (usage === null) continue
      const message = isRecord(data['message']) ? data['message'] : null
      const route = (message !== null ? readRoute(message['source']) : null) ?? lastRoute
      const turnValue = data['turn']
      if (typeof turnValue === 'number' && Number.isFinite(turnValue)) currentTurn = turnValue
      turnChars.set(currentTurn, (turnChars.get(currentTurn) ?? 0) + contentLength(message !== null ? message['content'] : null))
      promptTokens = usage.inputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
      latestCacheHitRate = cacheHitRate(usage)
      latestRequestAt = time
      if (route !== null) {
        contextProvider = route.provider
        contextModel = route.model
      }
      const key = stepKey(data['turn'], data['step'])
      const stepStart = key === null ? null : stepStarts.get(key) ?? null
      const streamStart = firstStreamTime(data['stream'])
      const startAt = stepStart ?? streamStart
      const durationMs = startAt !== null && time >= startAt ? time - startAt : null
      const firstTokenMs = stepStart !== null && streamStart !== null && streamStart >= stepStart
        ? streamStart - stepStart
        : null
      const sequence = raw['seq']
      const id = typeof sequence === 'number' && Number.isFinite(sequence)
        ? `${record.header.id}:${sequence}`
        : `${record.header.id}:${points.length}`
      points.push({
        ...usage,
        time,
        id,
        provider: route?.provider ?? 'unknown',
        model: route?.model ?? 'unknown',
        durationMs,
        firstTokenMs,
        estimatedCost: estimateUsageCost(time, route?.model ?? 'unknown', usage),
        cacheSavings: estimateCacheSaving(time, route?.model ?? 'unknown', usage.cacheReadTokens),
      })
    }
    return {
      id: record.header.id,
      title: title ?? firstPrompt,
      workspace: workspaceName(observation.header.cwd),
      createdAt: observation.header.createdAt,
      points,
      toolCalls,
      context: {
        contextWindow,
        provider: contextProvider,
        model: contextModel,
        promptTokens,
        cacheHitRate: latestCacheHitRate,
        latestRequestAt,
        systemChars,
        toolSystemChars,
        toolDefinitionChars,
        toolResults: [...toolResultStats.entries()].map(([name, stat]) => ({ name, ...stat })),
        turns: [...turnChars.entries()].map(([turn, chars]) => ({ turn, chars })),
      },
    }
  } finally {
    observation[Symbol.dispose]()
  }
}

async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  const runners = Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
    for (;;) {
      const index = next
      next += 1
      if (index >= items.length) return
      results[index] = await worker(items[index], index)
    }
  })
  await Promise.all(runners)
  return results
}

async function resolveLabels(
  catalog: OverviewCatalog | undefined,
  pairs: readonly { provider: string; model: string }[],
): Promise<Map<string, ModelLabel>> {
  const labels = new Map<string, ModelLabel>()
  for (const pair of pairs) labels.set(modelKey(pair.provider, pair.model), { providerName: null, modelName: null })
  if (catalog === undefined || pairs.length === 0) return labels
  const providerNames = new Map<string, string>()
  try {
    for (const entry of catalog.listProviders()) {
      if (!isRecord(entry)) continue
      const id = entry['id']
      const name = entry['name']
      if (typeof id === 'string' && typeof name === 'string' && name !== '') providerNames.set(id, name)
    }
  } catch {
    // Model display names are optional; token usage must still render from raw ids.
  }
  const providers = [...new Set(pairs.map(pair => pair.provider))]
  const modelNames = new Map<string, string>()
  await Promise.all(providers.map(async (provider) => {
    try {
      for (const entry of await catalog.listModels(provider)) {
        if (!isRecord(entry)) continue
        const id = entry['id']
        const name = entry['name']
        if (typeof id === 'string' && typeof name === 'string' && name !== '') {
          modelNames.set(modelKey(provider, id), name)
        }
      }
    } catch {
      // Model display names are optional; token usage must still render from raw ids.
    }
  }))
  for (const pair of pairs) {
    const key = modelKey(pair.provider, pair.model)
    labels.set(key, {
      providerName: providerNames.get(pair.provider) ?? null,
      modelName: modelNames.get(key) ?? null,
    })
  }
  return labels
}

function startOfLocalDay(time: number): number {
  const date = new Date(time)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function addLocalDays(time: number, days: number): number {
  const date = new Date(time)
  date.setDate(date.getDate() + days)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function addLocalHours(time: number, hours: number): number {
  const date = new Date(time)
  date.setHours(date.getHours() + hours)
  return date.getTime()
}

function hourEdges(start: number, count: number): number[] {
  const edges = [start]
  for (let index = 0; index < count; index += 1) {
    edges.push(addLocalHours(edges[index], 1))
  }
  return edges
}

function dayEdges(start: number, count: number): number[] {
  const edges = [start]
  for (let index = 0; index < count; index += 1) {
    edges.push(addLocalDays(start, index + 1))
  }
  return edges
}

function rangePlan(rangeId: OverviewRangeId, now: number, sessions: readonly CollectedSession[]): RangePlan {
  if (rangeId === 'today') {
    const start = startOfLocalDay(now)
    const end = addLocalDays(start, 1)
    const count = Math.max(1, Math.round((end - start) / HOUR_MS))
    return { edges: hourEdges(start, count), unit: 'hour' }
  }
  if (rangeId === '24h') {
    const current = new Date(now)
    current.setMinutes(0, 0, 0)
    const next = addLocalHours(current.getTime(), 1)
    const start = addLocalHours(next, -24)
    return { edges: hourEdges(start, 24), unit: 'hour' }
  }
  if (rangeId === '7d' || rangeId === '30d') {
    const days = rangeId === '7d' ? 7 : 30
    const start = addLocalDays(startOfLocalDay(now), -(days - 1))
    return { edges: dayEdges(start, days), unit: 'day' }
  }
  let earliest: number | null = null
  for (const session of sessions) {
    for (const point of session.points) {
      if (earliest === null || point.time < earliest) earliest = point.time
    }
  }
  const today = startOfLocalDay(now)
  const startDay = startOfLocalDay(earliest ?? now)
  let cursor = startDay
  let days = 0
  while (cursor <= today) {
    days += 1
    cursor = addLocalDays(startDay, days)
  }
  if (days <= 60) return { edges: dayEdges(startDay, Math.max(1, days)), unit: 'day' }
  const edges = [startDay]
  let weeks = 0
  while (edges[edges.length - 1] <= today) {
    weeks += 1
    edges.push(addLocalDays(startDay, weeks * 7))
  }
  return { edges, unit: 'week' }
}

function bucketIndex(edges: readonly number[], time: number): number {
  let low = 0
  let high = edges.length - 2
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    if (time < edges[mid]) high = mid - 1
    else if (time >= edges[mid + 1]) low = mid + 1
    else return mid
  }
  return -1
}

function cacheHitRate(totals: Usage): number | null {
  const context = totals.inputTokens + totals.cacheReadTokens + totals.cacheWriteTokens
  return context > 0 ? Math.min(1, totals.cacheReadTokens / context) : null
}

function summarize(
  collected: CollectedOverview,
  rangeId: OverviewRangeId,
  now: number,
): OverviewSnapshot {
  const plan = rangePlan(rangeId, now, collected.sessions)
  const first = plan.edges[0]
  const last = plan.edges[plan.edges.length - 1]
  const series: { start: number; end: number; tokens: number; calls: number; cost: number }[] = []
  for (let index = 0; index < plan.edges.length - 1; index += 1) {
    series.push({
      start: plan.edges[index],
      end: plan.edges[index + 1],
      tokens: 0,
      calls: 0,
      cost: 0,
    })
  }
  const models = new Map<string, ModelAccumulator>()
  const sessions = new Map<string, SessionAccumulator>()
  for (const session of collected.sessions) {
    let sessionAccumulator: SessionAccumulator | null = null
    for (const point of session.points) {
      if (point.time < first || point.time > now || point.time >= last) continue
      const index = bucketIndex(plan.edges, point.time)
      if (index < 0) continue
      const bucket = series[index]
      bucket.tokens += point.tokens
      bucket.calls += 1
      bucket.cost += point.estimatedCost
      if (sessionAccumulator === null) {
        sessionAccumulator = {
          ...emptyUsage(),
          session,
          calls: 0,
          lastUsedAt: point.time,
          models: new Map(),
        }
        sessions.set(session.id, sessionAccumulator)
      }
      sessionAccumulator.calls += 1
      if (point.time > sessionAccumulator.lastUsedAt) sessionAccumulator.lastUsedAt = point.time
      addUsage(sessionAccumulator, point)
      const key = modelKey(point.provider, point.model)
      let model = models.get(key)
      if (model === undefined) {
        model = { ...emptyUsage(), provider: point.provider, model: point.model, sessions: new Set(), calls: 0 }
        models.set(key, model)
      }
      model.calls += 1
      model.sessions.add(session.id)
      addUsage(model, point)
      let sessionModel = sessionAccumulator.models.get(key)
      if (sessionModel === undefined) {
        sessionModel = { ...emptyUsage(), provider: point.provider, model: point.model, calls: 0 }
        sessionAccumulator.models.set(key, sessionModel)
      }
      sessionModel.calls += 1
      addUsage(sessionModel, point)
    }
  }
  const totalsBase = emptyUsage()
  let totalCalls = 0
  for (const model of models.values()) {
    addUsage(totalsBase, model)
    totalCalls += model.calls
  }
  const totalsWithoutRate: Omit<OverviewUsageTotals, 'cacheHitRate'> = {
    ...totalsBase,
    calls: totalCalls,
    sessions: sessions.size,
    models: models.size,
  }
  const totals: OverviewUsageTotals = {
    ...totalsWithoutRate,
    cacheHitRate: cacheHitRate(totalsBase),
  }
  const modelSummaries: OverviewModelSummary[] = [...models.values()]
    .map((model) => {
      const label = collected.labels.get(modelKey(model.provider, model.model))
      return {
        provider: model.provider,
        providerName: label?.providerName ?? null,
        model: model.model,
        modelName: label?.modelName ?? null,
        calls: model.calls,
        tokens: model.tokens,
        inputTokens: model.inputTokens,
        outputTokens: model.outputTokens,
        cacheReadTokens: model.cacheReadTokens,
        cacheWriteTokens: model.cacheWriteTokens,
        sessions: model.sessions.size,
        estimatedCost: model.estimatedCost,
      }
    })
    .sort((left, right) => right.tokens - left.tokens || right.calls - left.calls
      || (left.modelName ?? left.model).localeCompare(right.modelName ?? right.model))
  const sessionSummaries: OverviewSessionSummary[] = [...sessions.values()]
    .map((saved) => {
      const sessionModels: OverviewSessionModelSummary[] = [...saved.models.values()]
        .map((model) => ({
          provider: model.provider,
          model: model.model,
          modelName: collected.labels.get(modelKey(model.provider, model.model))?.modelName ?? null,
          calls: model.calls,
          tokens: model.tokens,
        }))
        .sort((left, right) => right.tokens - left.tokens || right.calls - left.calls)
      return {
        id: saved.session.id,
        title: saved.session.title,
        workspace: saved.session.workspace,
        createdAt: saved.session.createdAt,
        lastUsedAt: saved.lastUsedAt,
        calls: saved.calls,
        tokens: saved.tokens,
        inputTokens: saved.inputTokens,
        outputTokens: saved.outputTokens,
        cacheReadTokens: saved.cacheReadTokens,
        cacheWriteTokens: saved.cacheWriteTokens,
        estimatedCost: saved.estimatedCost,
        models: sessionModels,
      }
    })
    .sort((left, right) => right.lastUsedAt - left.lastUsedAt || right.tokens - left.tokens)
  let previous: OverviewUsageTotals | undefined
  if (rangeId !== 'all') {
    const span = last - first
    const previousEnd = first
    const previousStart = rangeId === 'today' ? first - (now - first) : first - span
    const previousBase = emptyUsage()
    const previousSessions = new Set<string>()
    const previousModels = new Set<string>()
    let previousCalls = 0
    for (const session of collected.sessions) {
      for (const point of session.points) {
        if (point.time < previousStart || point.time >= previousEnd || point.time > now) continue
        previousCalls += 1
        previousSessions.add(session.id)
        previousModels.add(modelKey(point.provider, point.model))
        addUsage(previousBase, point)
      }
    }
    previous = {
      ...previousBase,
      calls: previousCalls,
      sessions: previousSessions.size,
      models: previousModels.size,
      cacheHitRate: cacheHitRate(previousBase),
    }
  }
  return {
    generatedAt: now,
    range: {
      id: rangeId,
      from: rangeId === 'all' ? null : first,
      to: now,
      unit: plan.unit,
    },
    totals,
    series,
    models: modelSummaries,
    sessions: sessionSummaries,
    skippedSessions: collected.skippedSessions,
    ...(previous === undefined ? {} : { previous }),
  }
}

interface PerformanceAccumulator {
  measuredCalls: number
  durationSumMs: number
  firstTokenCalls: number
  firstTokenSumMs: number
  speedOutputTokens: number
  speedDurationMs: number
}

function emptyPerformanceAccumulator(): PerformanceAccumulator {
  return {
    measuredCalls: 0,
    durationSumMs: 0,
    firstTokenCalls: 0,
    firstTokenSumMs: 0,
    speedOutputTokens: 0,
    speedDurationMs: 0,
  }
}

function addPerformance(accumulator: PerformanceAccumulator, point: Point): void {
  if (point.durationMs !== null) {
    accumulator.measuredCalls += 1
    accumulator.durationSumMs += point.durationMs
    if (point.durationMs > 0) {
      accumulator.speedDurationMs += point.durationMs
      accumulator.speedOutputTokens += point.outputTokens
    }
  }
  if (point.firstTokenMs !== null) {
    accumulator.firstTokenCalls += 1
    accumulator.firstTokenSumMs += point.firstTokenMs
  }
}

function averageOf(sum: number, count: number): number | null {
  return count > 0 ? sum / count : null
}

function requestSpeed(outputTokens: number, durationMs: number | null): number | null {
  return durationMs !== null && durationMs > 0 ? outputTokens / (durationMs / 1000) : null
}

function performanceSummary(accumulator: PerformanceAccumulator): RequestPerformanceSummary {
  return {
    measuredCalls: accumulator.measuredCalls,
    firstTokenCalls: accumulator.firstTokenCalls,
    averageDurationMs: averageOf(accumulator.durationSumMs, accumulator.measuredCalls),
    averageFirstTokenMs: averageOf(accumulator.firstTokenSumMs, accumulator.firstTokenCalls),
    averageSpeed: accumulator.speedDurationMs > 0
      ? accumulator.speedOutputTokens / (accumulator.speedDurationMs / 1000)
      : null,
  }
}

function buildDailyHeatmap(collected: CollectedOverview, now: number): RequestHeatmapDay[] {
  const today = startOfLocalDay(now)
  const mondayOffset = (new Date(today).getDay() + 6) % 7
  const weekStart = addLocalDays(today, -mondayOffset)
  const weeks = Math.ceil(REQUESTS_HEATMAP_DAYS / 7)
  const start = addLocalDays(weekStart, -(weeks - 1) * 7)
  const end = addLocalDays(start, weeks * 7)
  const byDay = new Map<number, { tokens: number; calls: number; estimatedCost: number }>()
  for (const session of collected.sessions) {
    for (const point of session.points) {
      if (point.time < start || point.time >= end || point.time > now) continue
      const day = startOfLocalDay(point.time)
      const entry = byDay.get(day) ?? { tokens: 0, calls: 0, estimatedCost: 0 }
      entry.tokens += point.tokens
      entry.calls += 1
      entry.estimatedCost += point.estimatedCost
      byDay.set(day, entry)
    }
  }
  const cells: RequestHeatmapDay[] = []
  for (let index = 0; index < weeks * 7; index += 1) {
    const day = addLocalDays(start, index)
    const entry = byDay.get(day)
    cells.push({
      day,
      tokens: entry?.tokens ?? 0,
      calls: entry?.calls ?? 0,
      estimatedCost: entry?.estimatedCost ?? 0,
    })
  }
  return cells
}

function summarizeRequests(
  collected: CollectedOverview,
  rangeId: OverviewRangeId,
  now: number,
): RequestsSnapshot {
  const overview = summarize(collected, rangeId, now)
  const plan = rangePlan(rangeId, now, collected.sessions)
  const first = plan.edges[0]
  const last = plan.edges[plan.edges.length - 1]
  const requests: RequestLogEntry[] = []
  const overallPerformance = emptyPerformanceAccumulator()
  const modelPerformance = new Map<string, PerformanceAccumulator>()
  for (const session of collected.sessions) {
    for (const point of session.points) {
      if (point.time < first || point.time > now || point.time >= last) continue
      const label = collected.labels.get(modelKey(point.provider, point.model))
      const speed = requestSpeed(point.outputTokens, point.durationMs)
      addPerformance(overallPerformance, point)
      const key = modelKey(point.provider, point.model)
      let performance = modelPerformance.get(key)
      if (performance === undefined) {
        performance = emptyPerformanceAccumulator()
        modelPerformance.set(key, performance)
      }
      addPerformance(performance, point)
      requests.push({
        id: point.id,
        time: point.time,
        sessionId: session.id,
        sessionTitle: session.title,
        workspace: session.workspace,
        provider: point.provider,
        providerName: label?.providerName ?? null,
        model: point.model,
        modelName: label?.modelName ?? null,
        tokens: point.tokens,
        inputTokens: point.inputTokens,
        outputTokens: point.outputTokens,
        cacheReadTokens: point.cacheReadTokens,
        cacheWriteTokens: point.cacheWriteTokens,
        cacheHitRate: cacheHitRate(point),
        durationMs: point.durationMs,
        firstTokenMs: point.firstTokenMs,
        speed,
        estimatedCost: point.estimatedCost,
      })
    }
  }
  requests.sort((left, right) => right.time - left.time || right.tokens - left.tokens
    || left.id.localeCompare(right.id))
  const models: RequestModelSummary[] = overview.models.map((model) => {
    const performance = modelPerformance.get(modelKey(model.provider, model.model))
    const summary = performance === undefined
      ? performanceSummary(emptyPerformanceAccumulator())
      : performanceSummary(performance)
    return {
      ...model,
      averageDurationMs: summary.averageDurationMs,
      averageFirstTokenMs: summary.averageFirstTokenMs,
      speed: summary.averageSpeed,
    }
  })
  return {
    generatedAt: now,
    range: overview.range,
    totals: overview.totals,
    performance: performanceSummary(overallPerformance),
    series: overview.series,
    models,
    requests: requests.slice(0, REQUESTS_ROW_LIMIT),
    heatmap: buildDailyHeatmap(collected, now),
    skippedSessions: overview.skippedSessions,
  }
}

function shapeBin(count: number): number {
  const limits = [5, 15, 30, 60, 120]
  for (let index = 0; index < limits.length; index += 1) {
    if (count <= limits[index]!) return index
  }
  return limits.length
}

function summarizeSessions(
  collected: CollectedOverview,
  rangeId: OverviewRangeId,
  now: number,
): SessionsSnapshot {
  const overview = summarize(collected, rangeId, now)
  const plan = rangePlan(rangeId, now, collected.sessions)
  const first = plan.edges[0]
  const last = plan.edges[plan.edges.length - 1]
  const inRange = (time: number): boolean => time >= first && time <= now && time < last
  const hourly: { weekday: number; hour: number; calls: number; tokens: number; estimatedCost: number }[] = Array.from({ length: 168 }, (_, index) => ({
    weekday: Math.floor(index / 24),
    hour: index % 24,
    calls: 0,
    tokens: 0,
    estimatedCost: 0,
  }))
  const projects = new Map<string, { workspace: string | null; sessions: number; calls: number; tokens: number; estimatedCost: number }>()
  const tools = new Map<string, { calls: number; sessions: number }>()
  const shapeMessages = Array.from({ length: SESSION_SHAPE_BINS }, () => 0)
  const shapeToolCalls = Array.from({ length: SESSION_SHAPE_BINS }, () => 0)
  const activeDays = new Set<number>()
  const sessions: SessionUsageEntry[] = []
  let activeMs = 0
  let toolCallsTotal = 0
  let toolSessions = 0

  for (const session of collected.sessions) {
    const sessionUsage = emptyUsage()
    const sessionModels = new Map<string, {
      provider: string
      providerName: string | null
      model: string
      modelName: string | null
      calls: number
      tokens: number
      estimatedCost: number
    }>()
    const sessionTools = new Map<string, number>()
    let calls = 0
    let firstUsedAt: number | null = null
    let lastUsedAt: number | null = null
    for (const point of session.points) {
      if (!inRange(point.time)) continue
      calls += 1
      addUsage(sessionUsage, point)
      if (firstUsedAt === null || point.time < firstUsedAt) firstUsedAt = point.time
      if (lastUsedAt === null || point.time > lastUsedAt) lastUsedAt = point.time
      activeDays.add(startOfLocalDay(point.time))
      const date = new Date(point.time)
      const weekday = (date.getDay() + 6) % 7
      const cell = hourly[weekday * 24 + date.getHours()]
      if (cell !== undefined) {
        cell.calls += 1
        cell.tokens += point.tokens
        cell.estimatedCost += point.estimatedCost
      }
      const key = modelKey(point.provider, point.model)
      const label = collected.labels.get(key)
      let sessionModel = sessionModels.get(key)
      if (sessionModel === undefined) {
        sessionModel = {
          provider: point.provider,
          providerName: label?.providerName ?? null,
          model: point.model,
          modelName: label?.modelName ?? null,
          calls: 0,
          tokens: 0,
          estimatedCost: 0,
        }
        sessionModels.set(key, sessionModel)
      }
      sessionModel.calls += 1
      sessionModel.tokens += point.tokens
      sessionModel.estimatedCost += point.estimatedCost
    }
    if (calls === 0 || firstUsedAt === null || lastUsedAt === null) continue

    let sessionToolCalls = 0
    for (const toolCall of session.toolCalls) {
      if (!inRange(toolCall.time)) continue
      sessionToolCalls += 1
      toolCallsTotal += 1
      sessionTools.set(toolCall.name, (sessionTools.get(toolCall.name) ?? 0) + 1)
    }
    if (sessionToolCalls > 0) {
      toolSessions += 1
      shapeToolCalls[shapeBin(sessionToolCalls)]! += 1
    }
    shapeMessages[shapeBin(calls)]! += 1
    for (const [name, count] of sessionTools) {
      const entry = tools.get(name) ?? { calls: 0, sessions: 0 }
      entry.calls += count
      entry.sessions += 1
      tools.set(name, entry)
    }
    const projectKey = session.workspace ?? ''
    const project = projects.get(projectKey) ?? {
      workspace: session.workspace,
      sessions: 0,
      calls: 0,
      tokens: 0,
      estimatedCost: 0,
    }
    project.sessions += 1
    project.calls += calls
    project.tokens += sessionUsage.tokens
    project.estimatedCost += sessionUsage.estimatedCost
    projects.set(projectKey, project)
    activeMs += lastUsedAt - firstUsedAt
    sessions.push({
      id: session.id,
      title: session.title,
      workspace: session.workspace,
      firstUsedAt,
      lastUsedAt,
      activeMs: lastUsedAt - firstUsedAt,
      calls,
      toolCalls: sessionToolCalls,
      tokens: sessionUsage.tokens,
      estimatedCost: sessionUsage.estimatedCost,
      inputTokens: sessionUsage.inputTokens,
      outputTokens: sessionUsage.outputTokens,
      cacheReadTokens: sessionUsage.cacheReadTokens,
      cacheWriteTokens: sessionUsage.cacheWriteTokens,
      cacheHitRate: cacheHitRate(sessionUsage),
      models: [...sessionModels.values()].sort((left, right) =>
        right.tokens - left.tokens || right.calls - left.calls
        || (left.modelName ?? left.model).localeCompare(right.modelName ?? right.model)),
    })
  }

  const recent = [...sessions].sort((left, right) =>
    right.lastUsedAt - left.lastUsedAt || right.tokens - left.tokens)
  const topSessions = [...sessions].sort((left, right) =>
    right.tokens - left.tokens || right.calls - left.calls || left.id.localeCompare(right.id)).slice(0, 3)
  const tokenList = sessions.map(session => session.tokens).sort((left, right) => left - right)
  const count = tokenList.length
  const median = count === 0
    ? 0
    : count % 2 === 1
      ? tokenList[(count - 1) / 2]!
      : Math.round((tokenList[count / 2 - 1]! + tokenList[count / 2]!) / 2)
  const p90 = count === 0 ? 0 : tokenList[Math.min(count - 1, Math.ceil(count * 0.9) - 1)]!
  const toolList: SessionToolUsage[] = [...tools.entries()]
    .map(([name, value]) => ({ name, calls: value.calls, sessions: value.sessions }))
    .sort((left, right) => right.calls - left.calls || right.sessions - left.sessions
      || left.name.localeCompare(right.name))
  const limitedTools = toolList.slice(0, SESSION_TOOL_LIMIT)
  const otherToolCalls = toolList
    .slice(SESSION_TOOL_LIMIT)
    .reduce((sum, tool) => sum + tool.calls, 0)
  const projectList: SessionProjectUsage[] = [...projects.values()].sort((left, right) =>
    right.tokens - left.tokens || right.sessions - left.sessions
    || (left.workspace ?? '').localeCompare(right.workspace ?? ''))
  const modelList: SessionModelUsage[] = overview.models.map(model => ({
    provider: model.provider,
    providerName: model.providerName,
    model: model.model,
    modelName: model.modelName,
    calls: model.calls,
    sessions: model.sessions,
    tokens: model.tokens,
    estimatedCost: model.estimatedCost,
  }))
  return {
    generatedAt: now,
    range: overview.range,
    totals: overview.totals,
    duration: { activeMs, activeDays: activeDays.size },
    tokenDistribution: { median, p90 },
    projects: projectList,
    models: modelList,
    tools: limitedTools,
    toolCalls: toolCallsTotal,
    toolSessions,
    otherToolCalls,
    hourly,
    shape: { messages: shapeMessages, toolCalls: shapeToolCalls },
    topSessions,
    sessions: recent,
    skippedSessions: overview.skippedSessions,
  }
}

function summarizeContext(
  collected: CollectedOverview,
  requestedSession: string | null,
  now: number,
): ContextSnapshot {
  const eligible = collected.sessions
    .filter((session) => {
      const context = session.context
      return session.points.length > 0
        && context.contextWindow !== null
        && context.contextWindow > 0
        && context.promptTokens !== null
    })
    .map((session) => {
      const lastUsedAt = session.points.reduce((max, point) => Math.max(max, point.time), 0)
      const contextWindow = session.context.contextWindow as number
      const usedTokens = Math.min(contextWindow, Math.max(0, session.context.promptTokens ?? 0))
      return { session, lastUsedAt, contextWindow, usedTokens }
    })
    .sort((left, right) => right.lastUsedAt - left.lastUsedAt
      || left.session.id.localeCompare(right.session.id))
  const sessions: ContextSessionOption[] = eligible.map(entry => ({
    id: entry.session.id,
    title: entry.session.title,
    workspace: entry.session.workspace,
    lastUsedAt: entry.lastUsedAt,
    contextWindow: entry.contextWindow,
    usedTokens: entry.usedTokens,
  }))
  const selected = requestedSession === null
    ? eligible[0]
    : eligible.find(entry => entry.session.id === requestedSession)
  if (selected === undefined) {
    return { generatedAt: now, sessions, current: null, skippedSessions: collected.skippedSessions }
  }
  const { session, contextWindow, usedTokens } = selected
  const context = session.context
  const latestPoint = session.points.reduce((latest, point) => point.time > latest.time ? point : latest)
  const remainingTokens = Math.max(0, contextWindow - usedTokens)
  const toolResultsChars = context.toolResults.reduce((sum, tool) => sum + tool.chars, 0)
  const conversationChars = context.turns.reduce((sum, turn) => sum + turn.chars, 0)
  let systemWeight = context.systemChars
  let toolsWeight = context.toolSystemChars + context.toolDefinitionChars
  let toolResultsWeight = toolResultsChars
  let conversationWeight = conversationChars
  let totalWeight = systemWeight + toolsWeight + toolResultsWeight + conversationWeight
  if (totalWeight <= 0) {
    systemWeight = 0
    toolsWeight = 0
    toolResultsWeight = 0
    conversationWeight = 1
    totalWeight = 1
  }
  const allocate = (weight: number): number =>
    totalWeight > 0 ? Math.floor((usedTokens * weight) / totalWeight) : 0
  const systemTokens = allocate(systemWeight)
  const toolsTokens = allocate(toolsWeight)
  const toolResultTokens = allocate(toolResultsWeight)
  const conversationTokens = Math.max(0, usedTokens - systemTokens - toolsTokens - toolResultTokens)
  const items: ContextItem[] = []
  if (systemTokens > 0) {
    items.push({ id: 'system', kind: 'system', name: null, turn: null, tokens: systemTokens, calls: null })
  }
  if (toolsTokens > 0) {
    items.push({ id: 'tools', kind: 'tools', name: null, turn: null, tokens: toolsTokens, calls: null })
  }
  if (toolResultTokens > 0 && toolResultsChars > 0) {
    const groups = [...context.toolResults].sort((left, right) => right.chars - left.chars)
    let assigned = 0
    for (let index = 0; index < groups.length; index += 1) {
      const group = groups[index]!
      const tokens = index === groups.length - 1
        ? Math.max(0, toolResultTokens - assigned)
        : Math.floor((toolResultTokens * group.chars) / toolResultsChars)
      assigned += tokens
      if (tokens > 0) {
        items.push({
          id: `toolResult:${group.name}`,
          kind: 'toolResult',
          name: group.name,
          turn: null,
          tokens,
          calls: group.calls,
        })
      }
    }
  }
  if (conversationTokens > 0 && conversationChars > 0) {
    const turns = [...context.turns].sort((left, right) => left.turn - right.turn)
    let assigned = 0
    for (let index = 0; index < turns.length; index += 1) {
      const turn = turns[index]!
      const tokens = index === turns.length - 1
        ? Math.max(0, conversationTokens - assigned)
        : Math.floor((conversationTokens * turn.chars) / conversationChars)
      assigned += tokens
      if (tokens > 0) {
        items.push({
          id: `turn:${turn.turn}`,
          kind: 'conversation',
          name: null,
          turn: turn.turn,
          tokens,
          calls: null,
        })
      }
    }
  }
  items.sort((left, right) => right.tokens - left.tokens || left.id.localeCompare(right.id))
  const categories: ContextCategory[] = [
    { id: 'system', tokens: systemTokens },
    { id: 'tools', tokens: toolsTokens },
    { id: 'toolResults', tokens: toolResultTokens },
    { id: 'conversation', tokens: conversationTokens },
    { id: 'remaining', tokens: remainingTokens },
  ]
  const allRequests: ContextRequestPoint[] = session.points
    .map(point => ({
      id: point.id,
      time: point.time,
      promptTokens: point.inputTokens + point.cacheReadTokens + point.cacheWriteTokens,
      outputTokens: point.outputTokens,
      cacheHitRate: cacheHitRate(point),
      estimatedCost: point.estimatedCost,
    }))
    .sort((left, right) => left.time - right.time || left.id.localeCompare(right.id))
  const provider = context.provider ?? latestPoint.provider
  const model = context.model ?? latestPoint.model
  const label = collected.labels.get(modelKey(provider, model))
  const current: ContextWindowSummary = {
    sessionId: session.id,
    title: session.title,
    workspace: session.workspace,
    provider,
    providerName: label?.providerName ?? null,
    model,
    modelName: label?.modelName ?? null,
    contextWindow,
    usedTokens,
    remainingTokens,
    usedShare: contextWindow > 0 ? Math.min(1, usedTokens / contextWindow) : 0,
    cacheHitRate: context.cacheHitRate ?? cacheHitRate(latestPoint),
    latestRequestAt: context.latestRequestAt ?? latestPoint.time,
    requestCount: session.points.length,
    estimatedCost: session.points.reduce((sum, point) => sum + point.estimatedCost, 0),
    categories,
    items,
    requests: allRequests.slice(-CONTEXT_TIMELINE_LIMIT),
  }
  return { generatedAt: now, sessions, current, skippedSessions: collected.skippedSessions }
}

export class OverviewService {
  private cached: CollectedOverview | null = null
  private inflight: Promise<CollectedOverview> | null = null
  private readonly now: () => number
  private readonly ttlMs: number
  private readonly concurrency: number

  constructor(
    private readonly source: OverviewSource,
    options: OverviewServiceOptions = {},
  ) {
    this.now = options.now ?? Date.now
    this.ttlMs = options.ttlMs ?? DEFAULT_TTL_MS
    this.concurrency = options.concurrency ?? DEFAULT_CONCURRENCY
  }

  async snapshot(rangeId: OverviewRangeId, options: { readonly refresh?: boolean } = {}): Promise<OverviewSnapshot> {
    const now = this.now()
    const collected = await this.collect(options.refresh === true, now)
    return summarize(collected, rangeId, now)
  }

  async requestsSnapshot(
    rangeId: OverviewRangeId,
    options: { readonly refresh?: boolean } = {},
  ): Promise<RequestsSnapshot> {
    const now = this.now()
    const collected = await this.collect(options.refresh === true, now)
    return summarizeRequests(collected, rangeId, now)
  }

  async sessionsSnapshot(
    rangeId: OverviewRangeId,
    options: { readonly refresh?: boolean } = {},
  ): Promise<SessionsSnapshot> {
    const now = this.now()
    const collected = await this.collect(options.refresh === true, now)
    return summarizeSessions(collected, rangeId, now)
  }

  async contextSnapshot(
    sessionId: string | null,
    options: { readonly refresh?: boolean } = {},
  ): Promise<ContextSnapshot> {
    const now = this.now()
    const collected = await this.collect(options.refresh === true, now)
    return summarizeContext(collected, sessionId, now)
  }

  private async collect(refresh: boolean, now: number): Promise<CollectedOverview> {
    if (!refresh && this.cached !== null && now - this.cached.collectedAt < this.ttlMs) return this.cached
    if (this.inflight !== null) return this.inflight
    const run = this.readAll(now)
    this.inflight = run
    try {
      const collected = await run
      this.cached = collected
      return collected
    } finally {
      if (this.inflight === run) this.inflight = null
    }
  }

  private async readAll(now: number): Promise<CollectedOverview> {
    const records = (await this.source.listSessions())
      .filter(record => record.header.origin !== 'side')
    const outcomes = await mapLimit(records, this.concurrency, async (record) => {
      try {
        const session = await collectSession(this.source, record)
        return { ok: true as const, session }
      } catch {
        return { ok: false as const }
      }
    })
    const sessions: CollectedSession[] = []
    let skippedSessions = 0
    for (const outcome of outcomes) {
      if (!outcome.ok) {
        skippedSessions += 1
        continue
      }
      if (outcome.session.points.length > 0) sessions.push(outcome.session)
    }
    const pairMap = new Map<string, { provider: string; model: string }>()
    for (const session of sessions) {
      for (const point of session.points) {
        const key = modelKey(point.provider, point.model)
        if (!pairMap.has(key)) pairMap.set(key, { provider: point.provider, model: point.model })
      }
    }
    const labels = await resolveLabels(this.source.catalog, [...pairMap.values()])
    return { collectedAt: now, sessions, labels, skippedSessions }
  }
}
