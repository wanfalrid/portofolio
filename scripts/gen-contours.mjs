// Generates the static topographic contour patterns used behind the panels.
// Run: npm run gen:contours  (output: public/textures/contours-*.svg)
import { contours } from 'd3-contour'
import { writeFileSync } from 'node:fs'

const W = 64
const H = 64
const SCALE = 10 // px per grid cell -> 640x640 tile

function hash(ix, iy) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967295
}
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = x - ix, fy = y - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  // wrap so the tile repeats seamlessly
  const P = 6
  const w = (v) => ((v % P) + P) % P
  const a = hash(w(ix), w(iy)), b = hash(w(ix + 1), w(iy))
  const c = hash(w(ix), w(iy + 1)), d = hash(w(ix + 1), w(iy + 1))
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

const values = new Float64Array(W * H)
for (let j = 0; j < H; j++) {
  for (let i = 0; i < W; i++) {
    const x = (i / W) * 6
    const y = (j / H) * 6
    values[j * W + i] = noise(x, y) * 0.75 + noise(x * 2, y * 2) * 0.25
  }
}

const thresholds = Array.from({ length: 14 }, (_, k) => 0.12 + k * 0.055)
const rings = contours().size([W, H]).smooth(true).thresholds(thresholds)(values)

const d = rings
  .flatMap((m) => m.coordinates)
  .flatMap((poly) => poly)
  .filter((ring) => ring.length > 5)
  .map(
    (ring) =>
      'M' + ring.map(([x, y]) => `${(x * SCALE).toFixed(0)} ${(y * SCALE).toFixed(0)}`).join('L') + 'Z',
  )
  .join('')

const svg = (stroke, opacity) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SCALE}" height="${H * SCALE}" viewBox="0 0 ${W * SCALE} ${H * SCALE}"><path d="${d}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="1"/></svg>\n`

writeFileSync('public/textures/contours-day.svg', svg('#6B5E54', 0.16))
writeFileSync('public/textures/contours-night.svg', svg('#9FB4D9', 0.1))
console.log('contours written,', d.length, 'chars of path data')
