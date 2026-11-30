export const ORNAMENT_MARBLE_VERTEX_SHADER = `
varying vec3 vWorldNormal;
varying vec3 vViewNormal;
varying vec3 vViewDir;
varying vec3 vLocalPos;

void main() {
  vLocalPos = normalize(position);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewNormal = normalize(normalMatrix * normal);

  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vViewDir = normalize(cameraPosition - worldPos.xyz);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

export const ORNAMENT_MARBLE_FRAGMENT_SHADER = `
uniform sampler2D uMap;
uniform bool uHasMap;
uniform float uImageAspect;
uniform float uSwirlPhase;
uniform vec3 uThemeColor;

// Tunable photo wrapping & ornament surface parameters
uniform int uWrapMode; // 0 = reflection, 1 = surface, 2 = equirect
uniform float uWrapZoom;
uniform float uFisheye;
uniform float uSwirlIntensity;
uniform float uGloss;

// Glitch full-sphere chromatic aberration, scanlines, and corruption uniforms
uniform vec2 uGlitchOffset;
uniform float uGlitchIntensity;
uniform vec3 uGlitchTint;
uniform vec3 uGlitchSecondaryTint;
uniform float uGlitchSeed;
uniform sampler2D uGlitchMap;
uniform bool uHasGlitchMap;

varying vec3 vWorldNormal;
varying vec3 vViewNormal;
varying vec3 vViewDir;
varying vec3 vLocalPos;

const float PI = 3.14159265359;

float glitchHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7)) + uGlitchSeed * 19.37) * 43758.5453123);
}

vec2 mirrorRepeatUv(vec2 uv) {
  return abs(mod(uv - 1.0, 2.0) - 1.0);
}

vec2 computeWrappedUv(vec3 N, vec3 Nv, vec3 V, vec3 lp) {
  float safeAspect = max(0.4, uImageAspect);
  float zoom = max(0.25, uWrapZoom);

  if (uWrapMode == 1) {
    // Surface-locked spherical wrap: photo rotates & tumbles physically with the marble
    float lon = atan(lp.x, lp.z);
    float lat = asin(clamp(lp.y, -1.0, 1.0));
    vec2 sUv = vec2(
      0.5 + (lon / PI) * (1.0 / zoom),
      0.5 + (lat / (PI * 0.5)) * (0.5 * safeAspect / zoom)
    );
    return mirrorRepeatUv(sUv);
  }

  if (uWrapMode == 2) {
    // 360 equirectangular environment reflection
    vec3 R = reflect(-V, N);
    float lon = atan(R.x, -R.z);
    float lat = asin(clamp(R.y, -1.0, 1.0));
    vec2 eUv = vec2(
      0.5 + (lon / PI) * (1.0 / zoom),
      0.5 + (lat / (PI * 0.5)) * (0.5 * safeAspect / zoom)
    );
    return mirrorRepeatUv(eUv);
  }

  // Default (0): curved view-space Christmas ornament fisheye reflection
  vec3 R = reflect(-V, N);
  vec2 reflVec = normalize(vec3(Nv.xy + R.xy * 0.12, max(0.25, Nv.z))).xy;
  float r = length(reflVec);
  vec2 fisheye = reflVec * (0.56 + uFisheye * r * r) / zoom;
  vec2 reflUv = vec2(
    fisheye.x * 0.5 + 0.5,
    fisheye.y * 0.5 * safeAspect + 0.5
  );
  return mirrorRepeatUv(reflUv);
}

vec3 samplePhotoWithAberration(vec2 baseUv) {
  if (!uHasMap) {
    return vec3(0.14, 0.13, 0.18);
  }
  if (uGlitchIntensity <= 0.001) {
    return texture2D(uMap, baseUv, -0.35).rgb;
  }
  // RGB chromatic split matching home-screen badge glitch aesthetics
  vec2 uvR = mirrorRepeatUv(baseUv + uGlitchOffset);
  vec2 uvB = mirrorRepeatUv(baseUv - uGlitchOffset);
  float r = texture2D(uMap, uvR, -0.35).r;
  float g = texture2D(uMap, baseUv, -0.35).g;
  float b = texture2D(uMap, uvB, -0.35).b;
  return vec3(r, g, b);
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 Nv = normalize(vViewNormal);
  vec3 V = normalize(vViewDir);
  vec3 lp = normalize(vLocalPos);

  float sphereLon = atan(lp.x, lp.z);
  float sphereLat = asin(clamp(lp.y, -1.0, 1.0));
  vec2 sphereUv = vec2(sphereLon / (2.0 * PI) + 0.5, sphereLat / PI + 0.5);

  vec2 photoUv = computeWrappedUv(N, Nv, V, lp);
  float sliceShift = 0.0;
  float bandIdx = floor(sphereUv.y * 16.0);
  if (uGlitchIntensity > 0.001) {
    float bandRoll = glitchHash(vec2(bandIdx, floor(uGlitchSeed * 10.0)));
    if (bandRoll > 0.52) {
      sliceShift = (bandRoll - 0.72) * 0.65 * uGlitchIntensity;
      photoUv = mirrorRepeatUv(photoUv + vec2(sliceShift, 0.0));
    }
  }

  vec3 reflectedPhoto = samplePhotoWithAberration(photoUv);

  float ndotv = max(dot(N, V), 0.0);
  float centerFacing = smoothstep(0.0, 0.85, ndotv);
  vec3 baseOrnament = reflectedPhoto * (0.52 + 0.56 * centerFacing);

  // Rotating glass cat's-eye swirl ribbons tied to vLocalPos so rolling motion is clear
  float phi = atan(lp.z, lp.x);
  float theta = asin(clamp(lp.y, -1.0, 1.0));
  float bandA = smoothstep(0.86, 0.99, sin(phi * 3.0 + theta * 5.0 + uSwirlPhase));
  float bandB = smoothstep(0.91, 0.995, cos(phi * 5.0 - theta * 4.0 - uSwirlPhase * 0.7));
  float equatorGlint = smoothstep(0.92, 1.0, 1.0 - abs(lp.y)) * 0.12;
  float swirlMask = (bandA * 0.95 + bandB * 0.65 + equatorGlint) * uSwirlIntensity;

  vec3 swirlTint = mix(vec3(0.95), uThemeColor, 0.45);
  baseOrnament += swirlTint * swirlMask * (0.35 + 0.65 * ndotv);

  // Studio clearcoat specular hotspots & Schlick Fresnel rim reflection
  vec3 L1 = normalize(vec3(-0.55, 0.85, 0.75));
  vec3 H1 = normalize(L1 + V);
  float specPrimary = pow(max(dot(N, H1), 0.0), 128.0) * 0.95 * uGloss;

  vec3 L2 = normalize(vec3(0.7, 0.45, 0.55));
  vec3 H2 = normalize(L2 + V);
  float specSecondary = pow(max(dot(N, H2), 0.0), 42.0) * 0.30 * uGloss;

  float fresnel = pow(1.0 - ndotv, 3.3);
  vec3 rimColor = mix(vec3(0.85, 0.88, 0.96), uThemeColor, 0.45);

  vec3 finalColor = baseOrnament + vec3(specPrimary) + rimColor * (specSecondary + fresnel * 0.52 * uGloss);

  if (uGlitchIntensity > 0.001) {
    // Full-sphere cyber glitch wrap across all 360 deg of longitude and latitude
    vec2 tileCoord = vec2(mod(floor(sphereUv.x * 12.0 + sliceShift * 4.0), 12.0), floor(sphereUv.y * 8.0));
    float tileRoll = glitchHash(tileCoord);
    float scanline = step(0.55, fract(sphereUv.y * 42.0 + uGlitchSeed * 3.0));

    if (uHasGlitchMap) {
      vec2 memUv = mirrorRepeatUv(vec2(sphereUv.x * 2.0 + sliceShift, sphereUv.y * 1.4));
      vec3 mem = texture2D(uGlitchMap, memUv).rgb;
      float memLuma = dot(mem, vec3(0.299, 0.587, 0.114));
      float memContrast = clamp((memLuma - 0.5) * 1.65 + 0.5, 0.0, 1.0);
      finalColor = mix(finalColor, vec3(memContrast) * uGlitchTint, 0.52 * uGlitchIntensity);
    }

    if (tileRoll > 0.78) {
      finalColor = mix(finalColor, uGlitchTint * 1.15, 0.75 * uGlitchIntensity);
    } else if (tileRoll > 0.56) {
      finalColor = mix(finalColor, 1.0 - finalColor, 0.8 * uGlitchIntensity);
    } else if (tileRoll > 0.38) {
      finalColor = mix(finalColor, finalColor * uGlitchSecondaryTint, 0.65 * uGlitchIntensity);
    }

    finalColor = mix(finalColor, finalColor * (0.65 + 0.55 * uGlitchTint), scanline * 0.35 * uGlitchIntensity);
  }

  gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
}
`
