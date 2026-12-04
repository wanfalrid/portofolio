import { useMemo } from 'react'
import { BufferAttribute, Color, PlaneGeometry, Vector3 } from 'three'
import { PEAK_HEIGHT, TERRAIN_SIZE, fbm, heightAt } from '../lib/terrain'

const C = {
  volcanic: new Color('#4A3F38'),
  rockDark: new Color('#6B5E54'),
  rock: new Color('#8C7D6E'),
  forestDark: new Color('#2E4A35'),
  forest: new Color('#46663F'),
  moss: new Color('#7A9358'),
  grass: new Color('#A3A86A'),
}

function faceColor(h: number, slope: number, x: number, z: number, out: Color) {
  const n = fbm(x * 0.09, z * 0.09, 2)
  const hn = h / PEAK_HEIGHT + n * 0.06
  if (hn > 0.86) return out.copy(n > 0 ? C.volcanic : C.rockDark)
  if (slope > 0.5) return out.copy(n > 0 ? C.rockDark : C.rock)
  if (hn > 0.62) return out.copy(n > 0.1 ? C.rock : C.grass)
  if (hn > 0.36) return out.copy(n > 0 ? C.grass : C.moss)
  if (hn > 0.06) return out.copy(n > 0 ? C.forest : C.forestDark)
  return out.copy(n > 0 ? C.moss : C.forest)
}

export function Terrain() {
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, 150, 150)
    plane.rotateX(-Math.PI / 2)
    const pos = plane.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)))
    }
    // Non-indexed: one colour per triangle for the flat low-poly look.
    const geo = plane.toNonIndexed()
    plane.dispose()
    geo.computeVertexNormals()

    const p = geo.attributes.position
    const colors = new Float32Array(p.count * 3)
    const a = new Vector3()
    const b = new Vector3()
    const c = new Vector3()
    const n = new Vector3()
    const col = new Color()
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i)
      b.fromBufferAttribute(p, i + 1)
      c.fromBufferAttribute(p, i + 2)
      n.subVectors(c, b).cross(a.clone().sub(b)).normalize()
      const cx = (a.x + b.x + c.x) / 3
      const cy = (a.y + b.y + c.y) / 3
      const cz = (a.z + b.z + c.z) / 3
      faceColor(cy, 1 - Math.abs(n.y), cx, cz, col)
      for (let k = 0; k < 3; k++) col.toArray(colors, (i + k) * 3)
    }
    geo.setAttribute('color', new BufferAttribute(colors, 3))
    return geo
  }, [])

  return (
    <mesh geometry={geometry} name="Terrain">
      <meshStandardMaterial vertexColors flatShading roughness={1} metalness={0} />
    </mesh>
  )
}
