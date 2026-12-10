/**
 * GLSL vertex and fragment shaders for `GravitationalBioText`.
 */

export const BIO_TEXT_VERTEX_SHADER = `
uniform vec2 uSwellCenter;
uniform float uSwellStrength;
uniform float uSwellRadius;
uniform float uMaxBulge;
uniform float uRadialLensing;
uniform float uAspect;
uniform float uFlyProgress;

varying vec2 vUv;
varying float vSwell;
varying float vDist;

void main() {
  vUv = uv;

  vec2 delta = uv - uSwellCenter;
  vec2 scaledDelta = vec2(delta.x * uAspect, delta.y);
  float dist = length(scaledDelta);
  vDist = dist;

  // Smooth Gaussian bell mimicking an invisible black hole pushing from behind the plane
  float r = max(0.05, uSwellRadius);
  float gaussian = exp(-(dist * dist) / (2.0 * r * r));
  float swell = gaussian * uSwellStrength;
  vSwell = swell;

  vec3 displaced = position;
  // Bulge outward toward the camera
  displaced.z += swell * uMaxBulge;

  // Radial lensing expansion over the apex of the bulge
  if (dist > 0.0001 && uRadialLensing > 0.0001) {
    vec2 dir = scaledDelta / dist;
    float radialLensing = swell * (1.0 - smoothstep(0.0, r * 1.85, dist)) * uRadialLensing;
    displaced.x += dir.x * radialLensing;
    displaced.y += dir.y * radialLensing;
  }

  // Radial scatter expansion when flying out of view
  if (uFlyProgress > 0.0001) {
    vec2 centerDelta = uv - vec2(0.5, 0.5);
    displaced.x += centerDelta.x * uFlyProgress * 2.8 * uAspect;
    displaced.y += centerDelta.y * uFlyProgress * 2.2;
    displaced.z += uFlyProgress * 0.45;
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`

export const BIO_TEXT_FRAGMENT_SHADER = `
uniform sampler2D uMap;
uniform vec3 uPrimaryColor;
uniform vec3 uHighlightColor;
uniform vec4 uLinkUvRect; // (uMin, vMin, uMax, vMax)
uniform vec4 uSocialUvRect0;
uniform vec4 uSocialUvRect1;
uniform vec4 uSocialUvRect2;
uniform float uLinkHovered;
uniform int uHoveredSocialIndex;
uniform float uSwellStrength;
uniform float uSwellRadius;
uniform float uSwellRingOpacity;
uniform float uSwellGlowOpacity;
uniform float uTextSharpness;
uniform float uGlobalOpacity;
uniform float uAspect;
uniform vec4 uContentUvRect; // (uMin, vMin, uMax, vMax)
uniform float uBackdropStrength;

varying vec2 vUv;
varying float vSwell;
varying float vDist;

bool uvInRect(vec2 uv, vec4 rect) {
  return uv.x >= rect.x && uv.x <= rect.z && uv.y >= rect.y && uv.y <= rect.w;
}

void main() {
  vec4 texel = texture2D(uMap, vUv, -0.75);
  float rawA = texel.a;

  // Adaptive sharpening: only sharpen text under active gravitational warp
  float edge = clamp(fwidth(rawA) * 0.65, 0.015, 0.22);
  float sharpA = smoothstep(0.45 - edge, 0.50 + edge, rawA);
  float swellSharpness = clamp(vSwell * 2.5, 0.0, 1.0) * clamp(uTextSharpness, 0.0, 1.0);
  float contentAlpha = mix(rawA, sharpA, swellSharpness);

  bool inLink = uvInRect(vUv, uLinkUvRect);
  bool inSocial0 = uvInRect(vUv, uSocialUvRect0);
  bool inSocial1 = uvInRect(vUv, uSocialUvRect1);
  bool inSocial2 = uvInRect(vUv, uSocialUvRect2);

  bool isHoveredSocial =
    (uHoveredSocialIndex == 0 && inSocial0) ||
    (uHoveredSocialIndex == 1 && inSocial1) ||
    (uHoveredSocialIndex == 2 && inSocial2);

  vec3 baseColor = uPrimaryColor;
  if (inLink) {
    baseColor = mix(uHighlightColor, vec3(1.0), uLinkHovered * 0.45);
  } else if (isHoveredSocial) {
    baseColor = mix(uHighlightColor, vec3(1.0), 0.35);
  }

  // Brighten subtly along the gravitational crest
  vec3 crestColor = mix(baseColor, uHighlightColor, clamp(vSwell * 0.65, 0.0, 1.0));
  if (vSwell > 0.48) {
    crestColor = mix(crestColor, vec3(1.0), (vSwell - 0.48) * 0.22);
  }

  // Optional tunable gravitational ring & core backdrop glow
  float ringDist = abs(vDist - uSwellRadius * 0.78);
  float eventRim = exp(-(ringDist * ringDist) / (2.0 * 0.045 * 0.045)) * uSwellStrength * uSwellRingOpacity;
  float coreGlow = clamp(vSwell, 0.0, 1.0) * uSwellGlowOpacity;
  float glowAlpha = clamp(eventRim + coreGlow, 0.0, 1.0);

  // Feathered translucent dark backdrop behind text & social icons (deforms with radial lensing via vUv)
  float backdropAlpha = 0.0;
  if (uBackdropStrength > 0.001 && uContentUvRect.z > uContentUvRect.x) {
    vec2 rectCenter = 0.5 * (uContentUvRect.xy + uContentUvRect.zw);
    vec2 rectHalf = 0.5 * (uContentUvRect.zw - uContentUvRect.xy);
    vec2 p = vec2((vUv.x - rectCenter.x) * uAspect, vUv.y - rectCenter.y);
    vec2 b = vec2(rectHalf.x * uAspect, rectHalf.y) + vec2(0.005, 0.005);
    vec2 q = abs(p) - b;
    float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.08;
    float linearFeather = 1.0 - smoothstep(-0.07, 0.25, sdf);
    float feather = pow(linearFeather, 1.55);
    float edgeGuard =
      smoothstep(0.0, 0.07, vUv.x) *
      smoothstep(1.0, 0.93, vUv.x) *
      smoothstep(0.0, 0.07, vUv.y) *
      smoothstep(1.0, 0.93, vUv.y);
    backdropAlpha = feather * edgeGuard * 0.76 * clamp(uBackdropStrength, 0.0, 1.0);
  }

  vec3 bgColor = mix(uPrimaryColor, uHighlightColor, 0.5) * 0.75;
  vec3 darkColor = vec3(0.011, 0.010, 0.015);
  float underAlpha = clamp(glowAlpha + backdropAlpha * (1.0 - glowAlpha), 0.0, 1.0);
  vec3 underRgb = underAlpha > 0.0001
    ? (bgColor * glowAlpha + darkColor * backdropAlpha * (1.0 - glowAlpha)) / underAlpha
    : darkColor;

  float outAlpha = clamp(contentAlpha + underAlpha * (1.0 - contentAlpha), 0.0, 1.0);
  float finalAlpha = outAlpha * clamp(uGlobalOpacity, 0.0, 1.0);

  if (finalAlpha < 0.004) discard;

  vec3 finalRgb = outAlpha > 0.0001
    ? (crestColor * contentAlpha + underRgb * underAlpha * (1.0 - contentAlpha)) / outAlpha
    : crestColor;

  gl_FragColor = vec4(finalRgb, finalAlpha);
  #include <colorspace_fragment>
}
`
