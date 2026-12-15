import type {
  CatalogModel, DirectorySnapshot, DirectoryStore, ModelSelection, ProviderGroup, SelectResult,
} from '../../src/client/core/types'

export const flashModel: CatalogModel = {
  id: 'deepseek-v4.1-flash',
  name: 'DeepSeek-V4.1-Flash',
  badge: { text: '1214' },
  reasoning: {
    defaultEffort: 'max',
    efforts: [
      { id: 'low', name: 'Low' },
      { id: 'high', name: 'High' },
      { id: 'max', name: 'Max' },
    ],
  },
}

export const proModel: CatalogModel = {
  id: 'deepseek-v4-pro',
  name: 'DeepSeek-V4-Pro',
  reasoning: {
    defaultEffort: 'medium',
    efforts: [
      { id: 'low', name: 'Low' },
      { id: 'medium', name: 'Medium' },
      { id: 'high', name: 'High' },
    ],
  },
}

export const plainModel: CatalogModel = {
  id: 'deepseek-v4-lite',
  name: 'DeepSeek-V4-Lite',
}

export const accountGroups: ProviderGroup[] = [{
  id: 'deepseek-account',
  name: 'raw account name',
  models: [flashModel, proModel, plainModel],
}]

export const readySnapshot: DirectorySnapshot = {
  current: { provider: 'deepseek-account', model: 'deepseek-v4.1-flash', reasoningEffort: 'max' },
  retainedEffort: 'Max',
  routable: true,
  groups: accountGroups,
  failures: [],
  status: 'ready',
  pending: null,
  error: null,
}

export class FakeDirectory implements DirectoryStore {
  private snapshot: DirectorySnapshot
  private readonly listeners = new Set<() => void>()
  readonly selections: ModelSelection[] = []
  nextResult: SelectResult = { ok: true }
  hold: (() => Promise<void>) | null = null
  loads = 0

  constructor(initial: DirectorySnapshot = readySnapshot) {
    this.snapshot = initial
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  getSnapshot = (): DirectorySnapshot => this.snapshot

  emit(patch: Partial<DirectorySnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch }
    for (const listener of [...this.listeners]) listener()
  }

  load = (): void => { this.loads += 1 }

  select = async (selection: ModelSelection): Promise<SelectResult> => {
    this.selections.push(selection)
    this.emit({ status: 'selecting', pending: selection, error: null })
    if (this.hold !== null) await this.hold()
    const result = this.nextResult
    if (result.ok) {
      const group = this.snapshot.groups.find(candidate => candidate.id === selection.provider)
      const model = group?.models.find(candidate => candidate.id === selection.model)
      const effort = selection.reasoningEffort ?? model?.reasoning?.defaultEffort
      const current: ModelSelection = effort === undefined
        ? { provider: selection.provider, model: selection.model }
        : { provider: selection.provider, model: selection.model, reasoningEffort: effort }
      const label = model?.reasoning?.efforts.find(candidate => candidate.id === effort)?.name
      this.emit({
        status: 'ready',
        pending: null,
        error: null,
        current,
        routable: true,
        retainedEffort: label,
      })
    } else {
      this.emit({
        status: 'error',
        pending: null,
        error: `${result.error.code}: ${result.error.message}`,
      })
    }
    return result
  }
}
