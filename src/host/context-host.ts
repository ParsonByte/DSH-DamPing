import type { Context } from '@deepseek-ai/cordis'
import { createContextActivityDefinition } from './activity.js'
import { createCatalogService } from './catalog.js'
import { createCostSource } from './cost.js'
import { watchAttachmentChannel } from './attachment.js'
import { createToolAttribution } from './attribution.js'
import { watchActivityBackfill } from './backfill.js'
import { makeColdReadGate } from './cold-read.js'
import { watchCommandPageChannel } from './command-pages.js'
import { historyBounds, RECENT_SHADOW_BYTES, recentBounds, resolveBounds, type Config } from './config.js'
import { createColdTimelineStates } from './cold-timeline.js'
import { watchDetailChannel, createDetailGate, type DetailChannelGate } from './detail.js'
import { watchDeltaChannel } from './delta.js'
import { DetailShadow } from './detail-shadow.js'
import { observeOf, type ObserveSession } from './post-route.js'
import { createFallbackActivityDefinition, createFallbackHeadersDefinition, createFallbackTimelineDefinition } from './fallback.js'
import { watchFactsChannel } from './facts.js'
import { watchHistoryChannel } from './history.js'
import { watchHeadsChannel } from './heads-route.js'
import { watchFleetChannel } from './fleet.js'
import { createContextHeadersDefinition } from './headers.js'
import { watchOverviewRoute } from './insight-overview.js'
import { watchPromptInjection } from './prompt-injection.js'
import { watchProactiveCompaction } from './proactive-compaction.js'
import { watchCompactionProtection } from './compaction-protection.js'
import { watchPromptOptimize } from './prompt-optimize.js'
import { watchRecap } from './recap.js'
import { watchHandoff } from './handoff-command.js'
import { HandoffNoteStore, resolveHandoffNotesDir } from './handoff-notes.js'
import { watchBtwSidePolicy } from './btw-side-policy.js'
import { watchBtwFork } from './btw-fork.js'
import { watchStepIdentity } from './step-identity.js'
import { watchSkillCatalog } from './skills.js'
import { watchSnapshotRoute } from './snapshot-route.js'
import { watchTimelineRowSweep } from './sweep.js'
import { createContextTimelineDefinition } from './timeline.js'
import { detectHarnessVersion } from './version.js'
import { meetsBaseline } from '../core/context-version.js'
import { createOverviewCache } from './overview-cache.js'
import { startFoldWorkerChannel } from './fold-worker.js'

export const name = 'dsh-damping'

const OVERVIEW_WARM_DELAY_MS = 100

export const inject = ['sessionProjections']

export function applyContextHost(ctx: Context, config: Config = {}): void {
  const coldReads = makeColdReadGate()
  const catalog = createCatalogService()
  const pricing = createCostSource(catalog)
  const harnessVersion = detectHarnessVersion(ctx)
  ctx.effect(() => () => { catalog.dispose() }, 'dsh-damping: catalog cache')
  watchSkillCatalog(ctx)
  watchFleetChannel(ctx, coldReads)
  watchAttachmentChannel(ctx, coldReads)
  if (harnessVersion !== undefined && !meetsBaseline(harnessVersion)) {
    ctx.sessionProjections.register(createFallbackTimelineDefinition(harnessVersion) as never)
    ctx.sessionProjections.register(createFallbackHeadersDefinition() as never)
    ctx.sessionProjections.register(createFallbackActivityDefinition() as never)
    return
  }
  const attribution = createToolAttribution(ctx, harnessVersion)
  watchStepIdentity(ctx)
  const gate = createDetailGate(ctx)
  const bounds = resolveBounds(config)
  const observe = (): ObserveSession | undefined => observeOf(ctx)
  const shadow = new DetailShadow(ctx, historyBounds(bounds), coldReads, observe)
  const recentShadow = new DetailShadow(ctx, recentBounds(bounds), coldReads, observe, undefined, RECENT_SHADOW_BYTES)
  watchDetailChannel(ctx, bounds, coldReads, gate, shadow, pricing)
  const deltaGate: DetailChannelGate = { ...gate, live: false }
  const ownerOf = attribution.ownerOf.bind(attribution)
  const coldStates = createColdTimelineStates(ctx, bounds, { coldReads, resolve: ownerOf })
  watchDeltaChannel(ctx, bounds, coldReads, deltaGate, shadow, ownerOf, coldStates)
  const detailStateOf = shadow.stateOf.bind(shadow)
  const recentStateOf = recentShadow.stateOf.bind(recentShadow)
  watchFactsChannel(ctx, bounds, { gates: gate, coldStates, detailState: detailStateOf, recentState: recentStateOf, cost: pricing })
  watchHistoryChannel(ctx, bounds, { coldReads, detailState: detailStateOf })
  watchCommandPageChannel(ctx, resolveBounds(config), coldReads)
  const cache = createOverviewCache({ config })
  watchHeadsChannel(ctx, { bounds, coldReads, cost: pricing, cache })
  gate.retain('dampingContextTimeline', ctx.sessionProjections.register(createContextTimelineDefinition(config, () => gate.live, pricing) as never))
  gate.retain('dampingContextHeaders', ctx.sessionProjections.register(createContextHeadersDefinition(name => attribution.ownerOf(name)) as never))
  gate.retain('dampingContextActivity', ctx.sessionProjections.register(createContextActivityDefinition() as never))
  watchTimelineRowSweep(ctx)
  let overview: ReturnType<typeof watchOverviewRoute> | null = null
  let warmTimer: ReturnType<typeof setTimeout> | null = null
  ctx.effect(() => () => {
    if (warmTimer !== null) clearTimeout(warmTimer)
    warmTimer = null
  }, 'dsh-damping: overview warm schedule')
  const backfill = watchActivityBackfill(ctx, coldReads, undefined, {
    ownCache: cache,
    config,
    autoStart: true,
    onStart: () => { catalog.ensure() },
    onChange: () => {
      if (warmTimer !== null) return
      warmTimer = setTimeout(() => {
        warmTimer = null
        void overview?.warm()
      }, OVERVIEW_WARM_DELAY_MS)
      ;(warmTimer as { unref?: () => void }).unref?.()
    },
  })
  watchSnapshotRoute(ctx, backfill, cache, pricing)
  overview = watchOverviewRoute(ctx, pricing, backfill, { cache })
  watchPromptInjection(ctx, config)
  watchProactiveCompaction(ctx, config)
  const handoffNotes = new HandoffNoteStore(resolveHandoffNotesDir())
  watchCompactionProtection(ctx, config, { notes: handoffNotes })
  watchPromptOptimize(ctx)
  watchRecap(ctx)
  watchHandoff(ctx, { notes: handoffNotes })
  watchBtwSidePolicy(ctx)
  watchBtwFork(ctx)
}

export { startFoldWorkerChannel }

export type { Category, ContextEventRecord, RequestRecord, Snapshot, ContextTimeline, SurfaceNode } from '../core/context-types.js'
export type { ActivityDay, ContextActivity, ContextHeaders, HeaderRecord, HeaderTool, ContextTimelineDetail, TimelineCounts, TimelineLast } from '../core/context-types.js'
export type { PlatformBalance, PlatformBalanceEntry, SkillInfo } from '../core/context-types.js'
export type { ActivityState } from './activity.js'
export type { TimelineState } from './fold-state.js'
export type { HeadersState } from './headers.js'
