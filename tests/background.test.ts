import assert from 'node:assert/strict'
import test from 'node:test'
import {
  backgroundMediaUrl,
  detectBackgroundFormat,
  extensionForMime,
  parseBackgroundMetadata,
  type BackgroundMetadata,
} from '../src/core/background'

function concat(...parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((total, part) => total + part.length, 0)
  const result = new Uint8Array(length)
  let offset = 0
  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }
  return result
}

function ascii(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

function u32be(value: number): Uint8Array {
  return Uint8Array.from([(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff])
}

function u32le(value: number): Uint8Array {
  return Uint8Array.from([value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff])
}

function pngBytes(animated = false): Uint8Array {
  const chunk = (type: string, length: number) => concat(u32be(length), ascii(type), new Uint8Array(length), new Uint8Array(4))
  return concat(
    Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', 13),
    ...(animated ? [chunk('acTL', 8)] : []),
    chunk('IDAT', 1),
    chunk('IEND', 0),
  )
}

function webpChunk(type: string, data: Uint8Array): Uint8Array {
  return concat(ascii(type), u32le(data.length), data, ...(data.length % 2 === 0 ? [] : [new Uint8Array(1)]))
}

function webpBytes(animated: boolean): Uint8Array {
  const chunks = animated
    ? [
        webpChunk('VP8X', Uint8Array.from([0x02, 0, 0, 0, 0, 0, 0, 0, 0, 0])),
        webpChunk('ANIM', new Uint8Array(6)),
        webpChunk('VP8 ', new Uint8Array(4)),
      ]
    : [webpChunk('VP8 ', new Uint8Array(4))]
  const payload = concat(...chunks)
  return concat(ascii('RIFF'), u32le(payload.length + 4), ascii('WEBP'), payload)
}

function ftyp(major: string, compatible: string[]): Uint8Array {
  const size = 8 + 4 + 4 + compatible.length * 4
  return concat(u32be(size), ascii('ftyp'), ascii(major), new Uint8Array(4), ...compatible.map(ascii))
}

const validMetadata: BackgroundMetadata = {
  revision: 'a'.repeat(32),
  name: 'wallpaper.png',
  mime: 'image/png',
  size: 120,
  kind: 'image',
  motion: 'static',
  updatedAt: '2026-12-16T00:00:00.000Z',
}

test('detectBackgroundFormat recognizes static image formats', () => {
  assert.deepEqual(detectBackgroundFormat(ascii('GIF89a')), { mime: 'image/gif', extension: 'gif', kind: 'image', motion: 'dynamic' })
  assert.deepEqual(detectBackgroundFormat(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), {
    mime: 'image/jpeg', extension: 'jpg', kind: 'image', motion: 'static',
  })
  assert.deepEqual(detectBackgroundFormat(ascii('BM1234')), { mime: 'image/bmp', extension: 'bmp', kind: 'image', motion: 'static' })
  assert.deepEqual(detectBackgroundFormat(Uint8Array.from([0, 0, 1, 0, 1, 2])), {
    mime: 'image/x-icon', extension: 'ico', kind: 'image', motion: 'static',
  })
  assert.deepEqual(detectBackgroundFormat(pngBytes()), { mime: 'image/png', extension: 'png', kind: 'image', motion: 'static' })
  assert.deepEqual(detectBackgroundFormat(webpBytes(false)), { mime: 'image/webp', extension: 'webp', kind: 'image', motion: 'static' })
  assert.deepEqual(detectBackgroundFormat(ftyp('avif', ['mif1'])), { mime: 'image/avif', extension: 'avif', kind: 'image', motion: 'static' })
  const svg = ascii('<?xml version="1.0"?>\n<!-- wallpaper -->\n<svg xmlns="http://www.w3.org/2000/svg"></svg>')
  assert.deepEqual(detectBackgroundFormat(svg), { mime: 'image/svg+xml', extension: 'svg', kind: 'image', motion: 'static' })
})

test('detectBackgroundFormat recognizes dynamic images and videos', () => {
  assert.deepEqual(detectBackgroundFormat(pngBytes(true)), { mime: 'image/apng', extension: 'apng', kind: 'image', motion: 'dynamic' })
  assert.deepEqual(detectBackgroundFormat(webpBytes(true)), { mime: 'image/webp', extension: 'webp', kind: 'image', motion: 'dynamic' })
  assert.deepEqual(detectBackgroundFormat(ftyp('avis', ['avif'])), { mime: 'image/avif', extension: 'avif', kind: 'image', motion: 'dynamic' })
  assert.deepEqual(detectBackgroundFormat(ftyp('isom', ['mp41'])), { mime: 'video/mp4', extension: 'mp4', kind: 'video', motion: 'dynamic' })
  assert.deepEqual(detectBackgroundFormat(concat(Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3]), ascii('webm'))), {
    mime: 'video/webm', extension: 'webm', kind: 'video', motion: 'dynamic',
  })
})

test('detectBackgroundFormat rejects unknown or malformed payloads', () => {
  assert.equal(detectBackgroundFormat(new Uint8Array()), null)
  assert.equal(detectBackgroundFormat(ascii('not an image')), null)
  assert.equal(detectBackgroundFormat(ftyp('heic', ['mif1'])), null)
  assert.equal(detectBackgroundFormat(concat(Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3]), ascii('matroska'))), null)
  assert.equal(detectBackgroundFormat(ascii('<html><svg></svg></html>')), null)
})

test('background metadata validation checks type, MIME, motion, and limits', () => {
  const parsed = parseBackgroundMetadata({ ...validMetadata })
  assert.deepEqual(parsed, validMetadata)
  assert.equal(Object.isFrozen(parsed), true)
  const invalid: unknown[] = [
    null,
    { ...validMetadata, revision: 'xyz' },
    { ...validMetadata, mime: 'image/heic' },
    { ...validMetadata, kind: 'video' },
    { ...validMetadata, motion: 'dynamic' },
    { ...validMetadata, size: 0 },
    { ...validMetadata, name: '' },
    { ...validMetadata, updatedAt: 'not-a-date' },
  ]
  for (const value of invalid) {
    assert.throws(() => parseBackgroundMetadata(value), TypeError)
  }
  assert.equal(extensionForMime('video/mp4'), 'mp4')
  assert.throws(() => extensionForMime('video/quicktime'), TypeError)
})

test('background media URLs carry the content revision', () => {
  assert.equal(backgroundMediaUrl(validMetadata), `/api/dsh-damping/background?v=${'a'.repeat(32)}`)
})
