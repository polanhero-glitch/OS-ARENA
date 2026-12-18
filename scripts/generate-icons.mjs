// Gera os ícones PWA (PNG) a partir de formas simples, sem dependências externas.
// Uso: npm run icons  →  grava em public/icons/
import { writeFileSync, mkdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const GREEN = [11, 110, 79]
const WHITE = [255, 255, 255]
const YELLOW = [242, 194, 48]

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
const encodePng = (size, rgba) => {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const inRoundRect = (x, y, x0, y0, x1, y1, r) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const cx = Math.min(Math.max(x, x0 + r), x1 - r)
  const cy = Math.min(Math.max(y, y0 + r), y1 - r)
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}
const inCircle = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r

// Cor de um ponto no espaço 512×512. Retorna [r,g,b,a] ou null (transparente).
const sample = (x, y, { rounded, scale }) => {
  if (rounded && !inRoundRect(x, y, 0, 0, 512, 512, 112)) return null
  // aplica escala ao conteúdo em torno do centro (zona segura do maskable)
  const u = 256 + (x - 256) / scale
  const v = 256 + (y - 256) / scale
  let color = GREEN
  const inTicket = inRoundRect(u, v, 136, 104, 376, 408, 24)
  const notch = inCircle(u, v, 136, 296, 24) || inCircle(u, v, 376, 296, 24)
  if (inTicket && !notch) {
    color = WHITE
    let perforation = false
    for (let px = 178; px <= 334; px += 26) if (inCircle(u, v, px, 296, 6)) perforation = true
    if (perforation) color = GREEN
    if (inRoundRect(u, v, 176, 152, 336, 174, 11)) color = GREEN
    if (inRoundRect(u, v, 176, 200, 296, 222, 11)) color = GREEN
    if (inRoundRect(u, v, 176, 336, 336, 368, 16)) color = YELLOW
  }
  return color
}

const render = (size, opts) => {
  const buf = Buffer.alloc(size * size * 4)
  const ss = 4
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const x = ((px + (sx + 0.5) / ss) / size) * 512
          const y = ((py + (sy + 0.5) / ss) / size) * 512
          const c = sample(x, y, opts)
          if (c) { r += c[0]; g += c[1]; b += c[2]; a += 255 }
        }
      }
      const n = ss * ss
      const i = (py * size + px) * 4
      const cov = a / 255 || 1
      buf[i] = Math.round(r / cov)
      buf[i + 1] = Math.round(g / cov)
      buf[i + 2] = Math.round(b / cov)
      buf[i + 3] = Math.round(a / n)
    }
  }
  return encodePng(size, buf)
}

mkdirSync('public/icons', { recursive: true })
const targets = [
  ['icon-192.png', 192, { rounded: true, scale: 1 }],
  ['icon-512.png', 512, { rounded: true, scale: 1 }],
  ['icon-maskable-512.png', 512, { rounded: false, scale: 0.78 }],
  ['apple-touch-icon-180.png', 180, { rounded: false, scale: 0.86 }],
]
for (const [name, size, opts] of targets) {
  writeFileSync(`public/icons/${name}`, render(size, opts))
  console.log('ok', name)
}
