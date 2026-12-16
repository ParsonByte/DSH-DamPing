export function readLiveChoice<T>(
  value: unknown,
  accept: (candidate: unknown) => candidate is T,
  fallback: T,
): () => T {
  if (value !== null && typeof value === 'object' && typeof (value as { get?: unknown }).get === 'function') {
    const get = (value as { get: () => unknown }).get
    return () => {
      const current = get()
      return accept(current) ? current : fallback
    }
  }
  return () => accept(value) ? value : fallback
}
