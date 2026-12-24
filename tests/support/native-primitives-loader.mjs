import { registerHooks } from 'node:module'

// The npm package exports its browser registration bundle under ./client: it
// calls window.__ModuleLoader__.load(...) instead of exposing ESM bindings.
// Tests load that same published bundle through the shim below, so they never
// replace the native components with a second local implementation.
const shim = new URL('./native-primitives-shim.mjs', import.meta.url).href
const packageNames = new Set([
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-primitives/client',
])

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (packageNames.has(specifier)) return { url: shim, shortCircuit: true }
    return nextResolve(specifier, context)
  },
})
