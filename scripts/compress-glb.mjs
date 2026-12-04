// Compresses the raw Blender exports into public/models with gltf-transform:
// dedup -> weld -> prune -> meshopt (high), 8-bit texcoords and custom
// attributes (the swatch UVs sit on a 16-step grid; `_wind` is a 0..1 weight).
// Run: npm run compress:glb
import { execFileSync } from 'node:child_process'
import { mkdtempSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const MODELS = ['arunika', 'hiker', 'companion']
const tmp = mkdtempSync(join(tmpdir(), 'glb-'))
const cli = (...args) =>
  execFileSync(process.execPath, ['node_modules/@gltf-transform/cli/bin/cli.js', ...args], { stdio: 'pipe' })

for (const name of MODELS) {
  const raw = `blender/export/${name}_raw.glb`
  const out = `public/models/${name}.glb`
  const a = join(tmp, `${name}-a.glb`)
  const b = join(tmp, `${name}-b.glb`)
  const c = join(tmp, `${name}-c.glb`)
  cli('dedup', raw, a)
  cli('weld', a, b)
  cli('prune', b, c)
  cli('meshopt', c, out, '--level', 'high', '--quantize-generic', '8', '--quantize-texcoord', '8')
  const kb = (f) => Math.round(statSync(f).size / 1024)
  console.log(`${name}: ${kb(raw)} KB -> ${kb(out)} KB`)
}
