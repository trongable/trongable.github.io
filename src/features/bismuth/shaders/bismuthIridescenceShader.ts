import * as THREE from 'three'

export interface BismuthShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>
  uGrowthProgress: THREE.IUniform<number>
  uCameraPos: THREE.IUniform<THREE.Vector3>
  uLightPos: THREE.IUniform<THREE.Vector3>
  uIridescenceStrength: THREE.IUniform<number>
  uGoldSilverBalance: THREE.IUniform<number>
}

export function createBismuthMaterialUniforms(
  iridescenceStrength = 0.9,
  goldSilverBalance = 0.48
): BismuthShaderUniforms {
  return {
    uGrowthProgress: { value: 0 },
    uCameraPos: { value: new THREE.Vector3(0, 0.6, 4.4) },
    uLightPos: { value: new THREE.Vector3(0.6, 1.2, 6.0) },
    uIridescenceStrength: { value: iridescenceStrength },
    uGoldSilverBalance: { value: goldSilverBalance },
  }
}

export const BISMUTH_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aGrowthCenter;
  attribute float aGrowthBirth;
  attribute float aOxideThicknessNm;
  attribute float aCavityAo;

  uniform float uGrowthProgress;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying float vOxideNm;
  varying float vCavityAo;
  varying float vStepGrowth;

  void main() {
    float span = 0.14;
    float t = clamp((uGrowthProgress - aGrowthBirth) / span, 0.0, 1.0);
    // Smooth cubic ease-out per terrace bar
    float stepGrowth = 1.0 - pow(1.0 - t, 3.0);

    vec3 localOffset = position - aGrowthCenter;
    // Collapse un-nucleated bars cleanly to their anchor point
    vec3 animatedLocal = aGrowthCenter + localOffset * stepGrowth;

    vec4 worldPosition = modelMatrix * vec4(animatedLocal, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vLocalPos = animatedLocal;
    vOxideNm = aOxideThicknessNm;
    vCavityAo = aCavityAo;
    vStepGrowth = stepGrowth;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

export const BISMUTH_FRAGMENT_SHADER = /* glsl */ `
  uniform float uGrowthProgress;
  uniform vec3 uCameraPos;
  uniform vec3 uLightPos;
  uniform float uIridescenceStrength;
  uniform float uGoldSilverBalance;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying float vOxideNm;
  varying float vCavityAo;
  varying float vStepGrowth;

  // GGX / Trowbridge-Reitz normal distribution for crisp metallic crystal facets
  float distributionGGX(vec3 N, vec3 H, float roughness) {
    float a = roughness * roughness;
    float a2 = a * a;
    float NdotH = max(dot(N, H), 0.0);
    float NdotH2 = NdotH * NdotH;
    float denom = NdotH2 * (a2 - 1.0) + 1.0;
    return a2 / max(3.14159265 * denom * denom, 0.0001);
  }

  float geometrySchlickGGX(float NdotV, float roughness) {
    float r = roughness + 1.0;
    float k = (r * r) / 8.0;
    return NdotV / max(NdotV * (1.0 - k) + k, 0.0001);
  }

  vec3 fresnelSchlick(float cosTheta, vec3 F0) {
    return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
  }

  void main() {
    if (vStepGrowth <= 0.002) {
      discard;
    }

    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      N = -N;
    }

    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uLightPos - vWorldPos);
    vec3 H = normalize(V + L);

    float NdotV = clamp(dot(N, V), 0.001, 1.0);
    float NdotL = clamp(dot(N, L), 0.0, 1.0);
    float HdotV = clamp(dot(H, V), 0.0, 1.0);

    // Metallic silver <-> warm champagne gold F0 base
    vec3 silverBase = vec3(0.93, 0.92, 0.90);
    vec3 goldBase = vec3(0.98, 0.74, 0.32);
    vec3 metalF0 = mix(silverBase, goldBase, clamp(uGoldSilverBalance, 0.0, 1.0));

    // Snell's Law inside Bi2O3 oxide film (n_air = 1.0, n_film = 2.05)
    float sinThetaI2 = max(0.0, 1.0 - NdotV * NdotV);
    float sinThetaT2 = (1.0 / (2.05 * 2.05)) * sinThetaI2;
    float cosThetaT = sqrt(max(0.02, 1.0 - sinThetaT2));

    // Fresh molten/hot bismuth begins silvery-gold; oxide interference blooms during cooling
    float oxidationBloom = smoothstep(0.24, 0.96, uGrowthProgress);
    float spatialThicknessVar = sin(vLocalPos.x * 6.5 + vLocalPos.z * 5.8 + vLocalPos.y * 4.9) * 26.0;
    float effectiveFilmNm = max(42.0, vOxideNm * mix(0.28, 1.0, oxidationBloom) + spatialThicknessVar);

    // Optical Path Difference (OPD) = 2 * n_film * d * cos(theta_t)
    float opd = 2.0 * 2.05 * effectiveFilmNm * cosThetaT;

    // Multi-wavelength constructive/destructive phase across R (650nm), G (532nm), B (460nm)
    vec3 wavelengths = vec3(650.0, 532.0, 460.0);
    vec3 phase = 6.2831853 * (opd / wavelengths) + vec3(3.14159265);
    vec3 interference = 0.5 + 0.5 * cos(phase);

    // Rich metallic spectral curve: blends silver/gold metal with saturated thin-film interference
    vec3 filmCurve = mix(vec3(0.22, 0.18, 0.24), vec3(1.18, 1.06, 1.16), interference);
    vec3 iridescentTint = mix(vec3(1.0), filmCurve, clamp(uIridescenceStrength * oxidationBloom, 0.0, 1.2));
    vec3 F0 = clamp(metalF0 * iridescentTint, vec3(0.08), vec3(1.0));

    // Sharp metallic Cook-Torrance specular from key light behind camera
    float roughness = 0.13;
    float NDF = distributionGGX(N, H, roughness);
    float G = geometrySchlickGGX(NdotV, roughness) * geometrySchlickGGX(max(NdotL, 0.04), roughness);
    vec3 F = fresnelSchlick(HdotV, F0);
    vec3 specular = (NDF * G * F) / max(4.0 * NdotV * max(NdotL, 0.05), 0.001);

    // Secondary opposing studio rim light so deep recessed hopper walls stay sculptural
    vec3 rimDir = normalize(vec3(-L.x * 0.85, 0.55, -L.z * 0.7));
    float rimNdotL = clamp(dot(N, rimDir), 0.0, 1.0);
    vec3 rimColor = mix(silverBase, F0, 0.78) * pow(rimNdotL, 1.6) * 0.52;

    // High-contrast studio environment map approximation (bright softbox bands + dark contrast floor)
    vec3 R = reflect(-V, N);
    float softboxTop = smoothstep(0.18, 0.85, R.y);
    float softboxSide = pow(clamp(abs(R.x) * 0.85 + max(R.z, 0.0) * 0.45, 0.0, 1.0), 2.4);
    vec3 envDark = vec3(0.06, 0.055, 0.085);
    vec3 envBright = vec3(1.08, 1.04, 0.96);
    vec3 envReflection = mix(envDark, envBright, clamp(softboxTop * 0.75 + softboxSide * 0.55, 0.0, 1.0));

    vec3 fresnelView = fresnelSchlick(NdotV, F0);
    vec3 envMetal = envReflection * fresnelView * 0.88;

    // Direct metallic sheen from light behind camera (low diffuse so metal looks specular, not chalky)
    vec3 keyLightColor = vec3(1.28, 1.22, 1.12);
    vec3 direct = (F0 * 0.14 + specular * 1.18) * keyLightColor * (0.14 + 0.92 * NdotL);

    // Subtle molten-amber edge shimmer right as a new terrace bar nucleates
    float freshSolidGlow = (1.0 - smoothstep(0.35, 0.98, vStepGrowth)) * (1.0 - oxidationBloom);
    vec3 moltenEdge = vec3(1.0, 0.62, 0.24) * freshSolidGlow * 0.48;

    vec3 color = (direct + envMetal + rimColor) * pow(vCavityAo, 1.15) + moltenEdge;

    // Filmic tone compression for crisp specular highlights
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));

    gl_FragColor = vec4(color, 1.0);
  }
`
