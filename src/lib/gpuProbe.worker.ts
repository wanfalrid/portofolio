/// <reference lib="webworker" />
/**
 * Reads the GPU renderer string off the main thread. Creating a WebGL context
 * can block for seconds on machines without a GPU; in a worker it blocks
 * nothing the visitor sees.
 *
 * Replies { renderer } (null when only software rendering is available), or
 * { unsupported: true } when this browser has no WebGL in workers.
 */
self.onmessage = () => {
  if (typeof OffscreenCanvas === 'undefined') {
    self.postMessage({ unsupported: true })
    return
  }
  try {
    const canvas = new OffscreenCanvas(1, 1)
    const gl = canvas.getContext('webgl', {
      failIfMajorPerformanceCaveat: true,
      antialias: false,
      depth: false,
      stencil: false,
    }) as WebGLRenderingContext | null
    if (!gl) {
      // Either software-only or no WebGL in workers: tell them apart.
      const any = new OffscreenCanvas(1, 1).getContext('webgl')
      self.postMessage(any ? { renderer: null } : { unsupported: true })
      return
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    self.postMessage({ renderer })
  } catch {
    self.postMessage({ unsupported: true })
  }
}
