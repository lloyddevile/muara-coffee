// Generates the PWA PNG icons (192, 512, apple-touch-icon) without external deps.
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'public')
mkdirSync(outDir, { recursive: true })

const COFFEE = [0x6f, 0x4e, 0x37]
const CREAM = [0xfa, 0xf6, 0xf1]
const BG_LIGHT = [0x8e, 0x68, 0x48]

const crcTable = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}

function encodePNG(width, height, rgba) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function dist(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2)
}

// Returns [r,g,b] for a normalized point (u,v) in [0,1].
function colorAt(u, v) {
  const bgMix = 1 - Math.min(1, Math.hypot(u - 0.25, v - 0.2) / 1.1)
  const bg = [
    Math.round(COFFEE[0] + (BG_LIGHT[0] - COFFEE[0]) * bgMix * 0.6),
    Math.round(COFFEE[1] + (BG_LIGHT[1] - COFFEE[1]) * bgMix * 0.6),
    Math.round(COFFEE[2] + (BG_LIGHT[2] - COFFEE[2]) * bgMix * 0.6),
  ]

  // Cream plate
  if (dist(u, v, 0.5, 0.5) <= 0.37) {
    // Steam
    for (const cx of [0.42, 0.485, 0.55]) {
      if (v >= 0.295 && v <= 0.405) {
        const phase = (cx * 40) % (Math.PI * 2)
        const x = cx + 0.014 * Math.sin(((v - 0.295) / 0.11) * Math.PI * 2 + phase)
        if (Math.abs(u - x) <= 0.0115) return COFFEE
      }
    }
    // Cup body (rounded bottom corners)
    if (u >= 0.335 && u <= 0.625 && v >= 0.425 && v <= 0.635) {
      const r = 0.055
      let ok = true
      if (v > 0.635 - r) {
        if (u < 0.335 + r) ok = dist(u, v, 0.335 + r, 0.635 - r) <= r
        else if (u > 0.625 - r) ok = dist(u, v, 0.625 - r, 0.635 - r) <= r
      }
      if (ok) return COFFEE
    }
    // Cup rim
    if (u >= 0.315 && u <= 0.645 && v >= 0.412 && v <= 0.44) return COFFEE
    // Handle ring
    if (u >= 0.60) {
      const d = dist(u, v, 0.645, 0.51)
      if (d <= 0.062 && d >= 0.036) return COFFEE
    }
    // Saucer
    const sx = (u - 0.48) / 0.21
    const sy = (v - 0.67) / 0.026
    if (sx * sx + sy * sy <= 1) return COFFEE
    return CREAM
  }
  return bg
}

function render(size) {
  const scale = 2
  const big = size * scale
  const buf = Buffer.alloc(big * big * 4)
  for (let y = 0; y < big; y++) {
    for (let x = 0; x < big; x++) {
      const u = (x + 0.5) / big
      const v = (y + 0.5) / big
      const [r, g, b] = colorAt(u, v)
      const i = (y * big + x) * 4
      buf[i] = r
      buf[i + 1] = g
      buf[i + 2] = b
      buf[i + 3] = 255
    }
  }
  const out = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const i = ((y * scale + dy) * big + (x * scale + dx)) * 4
          r += buf[i]
          g += buf[i + 1]
          b += buf[i + 2]
        }
      }
      const n = scale * scale
      const o = (y * size + x) * 4
      out[o] = Math.round(r / n)
      out[o + 1] = Math.round(g / n)
      out[o + 2] = Math.round(b / n)
      out[o + 3] = 255
    }
  }
  return encodePNG(size, size, out)
}

for (const [name, size] of [
  ['pwa-192.png', 192],
  ['pwa-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  writeFileSync(join(outDir, name), render(size))
  console.log('generated', name)
}
