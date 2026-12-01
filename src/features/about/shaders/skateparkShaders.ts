import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'

export const PAD_VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const PAD_FRAGMENT_SHADER = `
uniform vec3 uPrimaryColor;
uniform vec3 uHighlightColor;
uniform float uTime;
uniform float uRepeatX;
varying vec2 vUv;

void main() {
  // vUv.y runs 0 (tail) -> 1 (boost arrow tip). +centeredX shifts sides backward so ^ points +vUv.y
  float localX = fract(vUv.x * max(1.0, uRepeatX));
  float centeredX = abs(localX - 0.5) * 2.0;
  float borderDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float border = 1.0 - smoothstep(0.025, 0.065, borderDist);

  float chevronCoord = vUv.y * 3.0 + centeredX * 1.15 - uTime * 3.6;
  float chevronBand = abs(fract(chevronCoord) - 0.5) * 2.0;
  float chevron =
    (1.0 - smoothstep(0.22, 0.40, chevronBand)) *
    (1.0 - smoothstep(0.68, 0.94, centeredX));

  vec3 baseCol = mix(uPrimaryColor, uHighlightColor, chevron * 0.85 + border * 0.55);
  float alpha = clamp(0.22 + border * 0.65 + chevron * 0.78, 0.0, 0.96);

  gl_FragColor = vec4(baseCol, alpha);
  #include <colorspace_fragment>
}
`

/**
 * Creates a transparent animated chevron pad `ShaderMaterial` for skatepark
 * accelerator pads and ramp boost strips.
 */
export function createPadMaterial(theme: ThemeColor, repeatX: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: PAD_VERTEX_SHADER,
    fragmentShader: PAD_FRAGMENT_SHADER,
    uniforms: {
      uPrimaryColor: { value: new THREE.Color(theme.primary) },
      uHighlightColor: { value: new THREE.Color(theme.highlight) },
      uTime: { value: 0 },
      uRepeatX: { value: repeatX },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
}
