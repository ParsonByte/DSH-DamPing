import type { PanelSectionId } from './panel-sections'

export interface PanelSnapshot {
  readonly section: PanelSectionId
}

export interface PanelService {
  getSnapshot(): PanelSnapshot
  subscribe(listener: () => void): () => void
  setSection(section: PanelSectionId): void
}

export function createPanelService(): PanelService {
  let snapshot: PanelSnapshot = { section: 'overview' }
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    setSection(section) {
      if (snapshot.section === section) return
      snapshot = { section }
      for (const listener of [...listeners]) listener()
    },
  }
}
