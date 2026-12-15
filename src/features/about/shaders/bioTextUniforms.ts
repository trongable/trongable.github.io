/**
 * Bio shader uniform bag factory and in-place uniform sync helpers.
 */
import * as THREE from 'three'
import { AboutBioParams, DEFAULT_ABOUT_BIO_PARAMS } from '@/features/about/data/aboutTunerConfig'
import type { SocialUvRegion } from '@/features/about/data/bioLayoutMetrics'

export interface BioUniformBag {
  [uniform: string]: THREE.IUniform<unknown>
  uMap: { value: THREE.Texture | null }
  uPrimaryColor: { value: THREE.Color }
  uHighlightColor: { value: THREE.Color }
  uSwellCenter: { value: THREE.Vector2 }
  uSwellStrength: { value: number }
  uSwellRadius: { value: number }
  uMaxBulge: { value: number }
  uRadialLensing: { value: number }
  uSwellRingOpacity: { value: number }
  uSwellGlowOpacity: { value: number }
  uTextSharpness: { value: number }
  uFlyProgress: { value: number }
  uGlobalOpacity: { value: number }
  uAspect: { value: number }
  uLinkUvRect: { value: THREE.Vector4 }
  uContentUvRect: { value: THREE.Vector4 }
  uBackdropStrength: { value: number }
  uSocialUvRect0: { value: THREE.Vector4 }
  uSocialUvRect1: { value: THREE.Vector4 }
  uSocialUvRect2: { value: THREE.Vector4 }
  uLinkHovered: { value: number }
  uHoveredSocialIndex: { value: number }
}

export function createBioUniforms(): BioUniformBag {
  return {
    uMap: { value: null },
    uPrimaryColor: { value: new THREE.Color('#e2f872') },
    uHighlightColor: { value: new THREE.Color('#ffffff') },
    uSwellCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uSwellStrength: { value: 0 },
    uSwellRadius: { value: DEFAULT_ABOUT_BIO_PARAMS.swellRadius },
    uMaxBulge: { value: DEFAULT_ABOUT_BIO_PARAMS.swellBulge },
    uRadialLensing: { value: DEFAULT_ABOUT_BIO_PARAMS.swellLensing },
    uSwellRingOpacity: { value: DEFAULT_ABOUT_BIO_PARAMS.swellRingOpacity },
    uSwellGlowOpacity: { value: DEFAULT_ABOUT_BIO_PARAMS.swellGlowOpacity },
    uTextSharpness: { value: DEFAULT_ABOUT_BIO_PARAMS.textSharpness },
    uFlyProgress: { value: 0 },
    uGlobalOpacity: { value: 1 },
    uAspect: { value: 1 },
    uLinkUvRect: { value: new THREE.Vector4(0, 0, 0, 0) },
    uContentUvRect: { value: new THREE.Vector4(0, 0, 0, 0) },
    uBackdropStrength: { value: 0 },
    uSocialUvRect0: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSocialUvRect1: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSocialUvRect2: { value: new THREE.Vector4(0, 0, 0, 0) },
    uLinkHovered: { value: 0 },
    uHoveredSocialIndex: { value: -1 },
  }
}

function setUniformVec4(
  uniform: THREE.IUniform<unknown> | undefined,
  rect: [number, number, number, number]
): void {
  const vec = uniform?.value
  if (vec instanceof THREE.Vector4) {
    vec.set(rect[0], rect[1], rect[2], rect[3])
  }
}

/** Syncs texture and UV hit-rect uniforms onto a bio shader uniform bag. */
export function syncBioTextureUniforms(
  targetUniforms: BioUniformBag | THREE.ShaderMaterial['uniforms'],
  texture: THREE.Texture | null,
  linkUvRect: [number, number, number, number],
  contentUvRect: [number, number, number, number],
  socialRegions: SocialUvRegion[]
): void {
  targetUniforms.uMap.value = texture
  setUniformVec4(targetUniforms.uLinkUvRect, linkUvRect)
  setUniformVec4(targetUniforms.uContentUvRect, contentUvRect)
  setUniformVec4(targetUniforms.uSocialUvRect0, socialRegions[0]?.uvRect ?? [0, 0, 0, 0])
  setUniformVec4(targetUniforms.uSocialUvRect1, socialRegions[1]?.uvRect ?? [0, 0, 0, 0])
  setUniformVec4(targetUniforms.uSocialUvRect2, socialRegions[2]?.uvRect ?? [0, 0, 0, 0])
}

/** Syncs theme colors, plane aspect, and tuner bio parameters onto a bio shader uniform bag. */
export function syncBioParamUniforms(
  targetUniforms: BioUniformBag | THREE.ShaderMaterial['uniforms'],
  primaryHex: string,
  highlightHex: string,
  aspect: number,
  params: AboutBioParams
): void {
  if (targetUniforms.uPrimaryColor?.value instanceof THREE.Color) {
    targetUniforms.uPrimaryColor.value.set(primaryHex)
  }
  if (targetUniforms.uHighlightColor?.value instanceof THREE.Color) {
    targetUniforms.uHighlightColor.value.set(highlightHex)
  }
  targetUniforms.uAspect.value = aspect
  targetUniforms.uSwellRadius.value = params.swellRadius
  targetUniforms.uMaxBulge.value = params.swellBulge
  targetUniforms.uRadialLensing.value = params.swellLensing
  targetUniforms.uSwellRingOpacity.value = params.swellRingOpacity
  targetUniforms.uSwellGlowOpacity.value = params.swellGlowOpacity
  targetUniforms.uTextSharpness.value = params.textSharpness
}
