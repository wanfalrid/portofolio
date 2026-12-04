import { prefersReducedMotion } from './scroll'

export type Mode = 'full' | 'lite'

interface Probe {
  renderer?: string | null
  unsupported?: boolean
}

/** GPU renderer string, read in a worker so the main thread never blocks on it. */
function probeRenderer(timeoutMs = 3000): Promise<Probe> {
  return new Promise((resolve) => {
    let worker: Worker
    try {
      worker = new Worker(new URL('./gpuProbe.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      resolve({ unsupported: true })
      return
    }
    const done = (p: Probe) => {
      window.clearTimeout(timer)
      worker.terminate()
      resolve(p)
    }
    const timer = window.setTimeout(() => done({ unsupported: true }), timeoutMs)
    worker.onmessage = (e: MessageEvent<Probe>) => done(e.data)
    worker.onerror = () => done({ unsupported: true })
    worker.postMessage(null)
  })
}

const SOFTWARE = /swiftshader|llvmpipe|software/i

/**
 * Full 3D climb or the light version (static illustration + plain content).
 *
 * Light when: reduced motion, no hardware WebGL (software rendering only),
 * or detect-gpu says tier 0-1 for a GPU it actually knows (a GPU missing from
 * its benchmarks gets the full scene).
 * `?mode=full` / `?mode=lite` override, for testing on any device.
 */
export async function detectMode(): Promise<Mode> {
  const forced = new URLSearchParams(location.search).get('mode')
  if (forced === 'full' || forced === 'lite') return forced
  if (prefersReducedMotion()) return 'lite'
  try {
    const probe = await probeRenderer()
    if (probe.renderer === null) return 'lite'
    if (probe.renderer && SOFTWARE.test(probe.renderer)) return 'lite'
    const { getGPUTier } = await import('detect-gpu')
    const gpu = await getGPUTier({
      // Self-hosted benchmark data (public/benchmarks): no third-party request.
      benchmarksURL: '/benchmarks',
      failIfMajorPerformanceCaveat: true,
      // With a renderer from the worker, detect-gpu creates no WebGL context
      // here. Browsers without WebGL in workers fall back to its own probe.
      override: probe.renderer ? { renderer: probe.renderer } : {},
    })
    if (gpu.type === 'WEBGL_UNSUPPORTED' || gpu.type === 'BLOCKLISTED') return 'lite'
    if (SOFTWARE.test(gpu.gpu ?? '')) return 'lite'
    if (gpu.type === 'BENCHMARK' && gpu.tier <= 1) return 'lite'
  } catch {
    /* detection failed: assume capable */
  }
  return 'full'
}
