/**
 * Procedural placeholder for Gunung Arunika (Phase 1). Replaced by the Blender
 * model in Phase 2. Units are world units, not metres.
 */

export const PEAK_HEIGHT = 70
export const MOUNTAIN_RADIUS = 105
export const TERRAIN_SIZE = 340

function hash(ix: number, iy: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967295
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy)
  const b = hash(ix + 1, iy)
  const c = hash(ix, iy + 1)
  const d = hash(ix + 1, iy + 1)
  return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1
}

export function fbm(x: number, y: number, octaves = 4): number {
  let sum = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq)
    freq *= 2.03
    amp *= 0.5
  }
  return sum
}

const smoothstep = (x: number) => x * x * (3 - 2 * x)

export function heightAt(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const s = Math.min(Math.max(1 - r / MOUNTAIN_RADIUS, 0), 1)
  const body = PEAK_HEIGHT * Math.pow(smoothstep(s), 1.25)
  // Ridges grow with the slope, fade on the summit plateau so the camp sits flat.
  const ridgeMask = Math.min(s * 2.2, 1) * (1 - Math.pow(s, 6))
  const ridges = fbm(x * 0.035 + 7.1, z * 0.035 - 3.4) * 9 * ridgeMask
  const ground = fbm(x * 0.018 - 11, z * 0.018 + 5) * 3
  return body + ridges + ground
}

/** Deterministic PRNG so placeholder vegetation does not change between reloads. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
