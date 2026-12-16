export const BACKGROUND_ROUTE = '/api/dsh-damping/background'
export const BACKGROUND_META_ROUTE = `${BACKGROUND_ROUTE}/meta`
export const BACKGROUND_MAX_BYTES = 25 * 1024 * 1024
export const BACKGROUND_HEAD_BYTES = 64 * 1024
export const BACKGROUND_NAME_MAX = 120

export type BackgroundKind = 'image' | 'video'
export type BackgroundMotion = 'static' | 'dynamic'
export type BackgroundErrorCode =
  | 'empty'
  | 'too-large'
  | 'unsupported'
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'unavailable'
  | 'storage'
  | 'invalid'
  | 'media'
  | 'unknown'

export interface BackgroundMetadata {
  readonly revision: string
  readonly name: string
  readonly mime: string
  readonly size: number
  readonly kind: BackgroundKind
  readonly motion: BackgroundMotion
  readonly updatedAt: string
}

export interface BackgroundFormat {
  readonly mime: string
  readonly extension: string
  readonly kind: BackgroundKind
  readonly motion: BackgroundMotion
}

interface MimeSpec {
  readonly extension: string
  readonly kind: BackgroundKind
  readonly motions: readonly BackgroundMotion[]
}

const MIME_SPECS: Readonly<Record<string, MimeSpec>> = Object.freeze({
  'image/png': { extension: 'png', kind: 'image', motions: ['static'] },
  'image/apng': { extension: 'apng', kind: 'image', motions: ['dynamic'] },
  'image/jpeg': { extension: 'jpg', kind: 'image', motions: ['static'] },
  'image/webp': { extension: 'webp', kind: 'image', motions: ['static', 'dynamic'] },
  'image/avif': { extension: 'avif', kind: 'image', motions: ['static', 'dynamic'] },
  'image/bmp': { extension: 'bmp', kind: 'image', motions: ['static'] },
  'image/svg+xml': { extension: 'svg', kind: 'image', motions: ['static'] },
  'image/x-icon': { extension: 'ico', kind: 'image', motions: ['static'] },
  'image/gif': { extension: 'gif', kind: 'image', motions: ['dynamic'] },
  'video/mp4': { extension: 'mp4', kind: 'video', motions: ['dynamic'] },
  'video/webm': { extension: 'webm', kind: 'video', motions: ['dynamic'] },
})

export const BACKGROUND_ACCEPT = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/avif',
  'image/bmp',
  'image/svg+xml',
  'image/x-icon',
  'image/gif',
  'image/apng',
  'video/mp4',
  'video/webm',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.bmp',
  '.svg',
  '.ico',
  '.gif',
  '.apng',
  '.mp4',
  '.webm',
].join(',')

const PNG: BackgroundFormat = Object.freeze({ mime: 'image/png', extension: 'png', kind: 'image', motion: 'static' })
const APNG: BackgroundFormat = Object.freeze({ mime: 'image/apng', extension: 'apng', kind: 'image', motion: 'dynamic' })
const JPEG: BackgroundFormat = Object.freeze({ mime: 'image/jpeg', extension: 'jpg', kind: 'image', motion: 'static' })
const WEBP_STATIC: BackgroundFormat = Object.freeze({ mime: 'image/webp', extension: 'webp', kind: 'image', motion: 'static' })
const WEBP_DYNAMIC: BackgroundFormat = Object.freeze({ mime: 'image/webp', extension: 'webp', kind: 'image', motion: 'dynamic' })
const AVIF_STATIC: BackgroundFormat = Object.freeze({ mime: 'image/avif', extension: 'avif', kind: 'image', motion: 'static' })
const AVIF_DYNAMIC: BackgroundFormat = Object.freeze({ mime: 'image/avif', extension: 'avif', kind: 'image', motion: 'dynamic' })
const BMP: BackgroundFormat = Object.freeze({ mime: 'image/bmp', extension: 'bmp', kind: 'image', motion: 'static' })
const SVG: BackgroundFormat = Object.freeze({ mime: 'image/svg+xml', extension: 'svg', kind: 'image', motion: 'static' })
const ICO: BackgroundFormat = Object.freeze({ mime: 'image/x-icon', extension: 'ico', kind: 'image', motion: 'static' })
const GIF: BackgroundFormat = Object.freeze({ mime: 'image/gif', extension: 'gif', kind: 'image', motion: 'dynamic' })
const MP4: BackgroundFormat = Object.freeze({ mime: 'video/mp4', extension: 'mp4', kind: 'video', motion: 'dynamic' })
const WEBM: BackgroundFormat = Object.freeze({ mime: 'video/webm', extension: 'webm', kind: 'video', motion: 'dynamic' })

const MP4_BRANDS = new Set([
  'isom',
  'iso2',
  'iso3',
  'iso4',
  'iso5',
  'iso6',
  'mp41',
  'mp42',
  'avc1',
  'M4V ',
  'dash',
  'msnv',
  'MSNV',
  'NDAS',
  'f4v ',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function matches(bytes: Uint8Array, offset: number, signature: readonly number[]): boolean {
  if (offset < 0 || offset + signature.length > bytes.length) return false
  for (let index = 0; index < signature.length; index += 1) {
    if (bytes[offset + index] !== signature[index]) return false
  }
  return true
}

function ascii(bytes: Uint8Array, offset: number, length: number): string {
  let text = ''
  const end = Math.min(bytes.length, offset + length)
  for (let index = offset; index < end; index += 1) {
    text += String.fromCharCode(bytes[index] ?? 0)
  }
  return text
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  if (offset < 0 || offset + 4 > bytes.length) return 0
  return (
    ((bytes[offset] ?? 0) * 0x1000000)
    + ((bytes[offset + 1] ?? 0) << 16)
    + ((bytes[offset + 2] ?? 0) << 8)
    + (bytes[offset + 3] ?? 0)
  ) >>> 0
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  if (offset < 0 || offset + 4 > bytes.length) return 0
  return (
    (bytes[offset] ?? 0)
    + ((bytes[offset + 1] ?? 0) << 8)
    + ((bytes[offset + 2] ?? 0) << 16)
    + ((bytes[offset + 3] ?? 0) * 0x1000000)
  ) >>> 0
}

function isAnimatedPng(bytes: Uint8Array): boolean {
  let offset = 8
  while (offset + 8 <= bytes.length) {
    const length = readUint32BE(bytes, offset)
    const type = ascii(bytes, offset + 4, 4)
    if (type === 'acTL') return true
    if (type === 'IDAT' || type === 'IEND') return false
    const next = offset + 12 + length
    if (next <= offset || next > bytes.length) return false
    offset = next
  }
  return false
}

function isAnimatedWebp(bytes: Uint8Array): boolean {
  let offset = 12
  while (offset + 8 <= bytes.length) {
    const type = ascii(bytes, offset, 4)
    const size = readUint32LE(bytes, offset + 4)
    if (type === 'ANIM') return true
    if (type === 'VP8X' && offset + 8 < bytes.length && ((bytes[offset + 8] ?? 0) & 0x02) !== 0) return true
    const next = offset + 8 + size + (size & 1)
    if (next <= offset || next > bytes.length) return false
    offset = next
  }
  return false
}

function detectIsoBmff(bytes: Uint8Array): BackgroundFormat | null {
  if (bytes.length < 12 || ascii(bytes, 4, 4) !== 'ftyp') return null
  const boxSize = readUint32BE(bytes, 0)
  const end = Math.min(bytes.length, boxSize >= 16 ? boxSize : 32, 256)
  const brands = [ascii(bytes, 8, 4)]
  for (let offset = 16; offset + 4 <= end; offset += 4) brands.push(ascii(bytes, offset, 4))
  if (brands.includes('avis')) return AVIF_DYNAMIC
  if (brands.includes('avif')) return AVIF_STATIC
  if (brands.some(brand => MP4_BRANDS.has(brand))) return MP4
  return null
}

function detectSvg(bytes: Uint8Array): BackgroundFormat | null {
  const head = bytes.subarray(0, Math.min(bytes.length, 64 * 1024))
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: false }).decode(head)
  } catch {
    return null
  }
  const body = text.replace(/^\uFEFF/, '').trimStart()
  const root = /^(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE\s+svg[^>]*>\s*)?<svg(?=[\s/>])/iu
  return root.test(body) ? SVG : null
}

export function detectBackgroundFormat(bytes: Uint8Array): BackgroundFormat | null {
  if (bytes.length === 0) return null
  if (matches(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return isAnimatedPng(bytes) ? APNG : PNG
  }
  if (matches(bytes, 0, [0xff, 0xd8, 0xff])) return JPEG
  if (ascii(bytes, 0, 6) === 'GIF87a' || ascii(bytes, 0, 6) === 'GIF89a') return GIF
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    return isAnimatedWebp(bytes) ? WEBP_DYNAMIC : WEBP_STATIC
  }
  if (matches(bytes, 0, [0x42, 0x4d])) return BMP
  if (matches(bytes, 0, [0x00, 0x00, 0x01, 0x00])) return ICO
  const bmff = detectIsoBmff(bytes)
  if (bmff !== null) return bmff
  if (matches(bytes, 0, [0x1a, 0x45, 0xdf, 0xa3])) {
    const signature = ascii(bytes, 0, Math.min(bytes.length, 4096)).toLowerCase()
    if (signature.includes('webm')) return WEBM
  }
  return detectSvg(bytes)
}

export function extensionForMime(mime: string): string {
  const spec = Object.hasOwn(MIME_SPECS, mime) ? MIME_SPECS[mime] : undefined
  if (spec === undefined) throw new TypeError(`unsupported background MIME: ${mime}`)
  return spec.extension
}

export function parseBackgroundMetadata(value: unknown): BackgroundMetadata {
  if (!isRecord(value)) throw new TypeError('background metadata must be an object')
  const { revision, name, mime, size, kind, motion, updatedAt } = value
  if (typeof revision !== 'string' || !/^[0-9a-f]{16,64}$/u.test(revision)) {
    throw new TypeError('background metadata revision is invalid')
  }
  if (typeof mime !== 'string' || !Object.hasOwn(MIME_SPECS, mime)) {
    throw new TypeError('background metadata MIME is unsupported')
  }
  const spec = MIME_SPECS[mime]
  if (spec === undefined) throw new TypeError('background metadata MIME is unsupported')
  if (kind !== 'image' && kind !== 'video') throw new TypeError('background metadata kind is invalid')
  if (kind !== spec.kind) throw new TypeError('background metadata kind does not match its MIME')
  if (motion !== 'static' && motion !== 'dynamic') throw new TypeError('background metadata motion is invalid')
  if (!spec.motions.includes(motion)) throw new TypeError('background metadata motion does not match its MIME')
  if (typeof name !== 'string' || name.length === 0 || name.length > BACKGROUND_NAME_MAX) {
    throw new TypeError('background metadata name is invalid')
  }
  if (typeof size !== 'number' || !Number.isInteger(size) || size < 1 || size > BACKGROUND_MAX_BYTES) {
    throw new TypeError('background metadata size is invalid')
  }
  if (typeof updatedAt !== 'string' || Number.isNaN(Date.parse(updatedAt))) {
    throw new TypeError('background metadata timestamp is invalid')
  }
  return Object.freeze({ revision, name, mime, size, kind, motion, updatedAt })
}

export function backgroundMediaUrl(metadata: BackgroundMetadata): string {
  return `${BACKGROUND_ROUTE}?v=${encodeURIComponent(metadata.revision)}`
}
