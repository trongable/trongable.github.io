/**
 * Lightweight flat-image shader with RGB chromatic aberration splitting (`uGlitchOffset`)
 * and max-channel alpha preservation for transparent PNG sprites.
 */

export const SWAP_IMAGE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const SWAP_IMAGE_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform vec2 uGlitchOffset;
  uniform float uGlitchIntensity;

  varying vec2 vUv;

  void main() {
    vec4 texG = texture2D(uMap, vUv);
    vec3 rgb = texG.rgb;
    float outAlpha = texG.a;

    if (uGlitchIntensity > 0.001) {
      vec2 offset = uGlitchOffset * uGlitchIntensity;
      vec4 texR = texture2D(uMap, clamp(vUv + offset, 0.0, 1.0));
      vec4 texB = texture2D(uMap, clamp(vUv - offset, 0.0, 1.0));
      rgb = vec3(texR.r, texG.g, texB.b);
      outAlpha = max(max(texR.a, texG.a), texB.a);
    }

    float finalAlpha = outAlpha * uOpacity;
    if (finalAlpha < 0.02) discard;

    gl_FragColor = vec4(rgb * uColor, finalAlpha);
    #include <colorspace_fragment>
  }
`
