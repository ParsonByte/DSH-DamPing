import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))
const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/client/index.ts'],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  external: [
    'react',
    'react/jsx-runtime',
    'react-dom',
    '@deepseek-ai/dsh-client-ui-primitives',
  ],
  define: {
    __DSH_CTX_VERSION__: JSON.stringify(pkg.version),
    __DSH_CTX_REPO__: JSON.stringify(pkg.repository?.url?.replace(/^git\+/, '').replace(/\.git$/, '') ?? ''),
  },
  legalComments: 'none',
  minify: false,
  logLevel: 'warning',
})

const output = result.outputFiles[0]
if (output === undefined) throw new Error('Client build produced no output')

const wrapped = [
  'window.__ModuleLoader__.load({',
  `  id: ${JSON.stringify(pkg.name)},`,
  '  factory(require) {',
  '    var module = { exports: {} };',
  '    var exports = module.exports;',
  output.text,
  '    return module.exports;',
  '  },',
  '});',
  '',
].join('\n')

const outFile = resolve(root, 'dist/client.js')
await mkdir(dirname(outFile), { recursive: true })
await writeFile(outFile, wrapped, 'utf8')
console.log(`built dist/client.js (${Buffer.byteLength(wrapped)} bytes)`)
