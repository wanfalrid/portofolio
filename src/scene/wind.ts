import { MeshStandardMaterial } from 'three'

/** Shared clock for every swaying material. */
export const WIND_TIME = { value: 0 }

/**
 * Palette material whose vertices sway by their `_wind` weight (0 at the base,
 * up to 1 at the tip, baked in Blender). `amp` is the sway in metres at weight 1.
 * Programs are shared: only the uniforms differ per material.
 */
export function windMaterial(base: MeshStandardMaterial, amp: number) {
  const mat = base.clone()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND_TIME
    shader.uniforms.uWindAmp = { value: amp }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float _wind;
        uniform float uWindTime;
        uniform float uWindAmp;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // Positions are quantised (KHR_mesh_quantization): object space is a
        // unit box scaled up by the node. Work in world metres, then divide
        // the offset back by the node scale.
        vec3 wScale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        vec4 wPos = modelMatrix * vec4(position, 1.0);
        // Two slow waves across the slope plus a quicker flutter: gusts, not a metronome.
        float phase = wPos.x * 0.045 + wPos.z * 0.06;
        float gust = sin(uWindTime * 0.9 + phase) * 0.7 + sin(uWindTime * 2.3 + phase * 2.7) * 0.3;
        float sway = _wind * uWindAmp;
        transformed.x += gust * sway / wScale.x;
        transformed.z += sin(uWindTime * 1.4 + phase * 1.3) * sway * 0.5 / wScale.z;`,
      )
  }
  mat.customProgramCacheKey = () => 'wind'
  return mat
}
