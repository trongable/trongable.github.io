import type React from 'react'
import { useCallback, useEffect, useRef } from 'react'
import * as THREE from 'three'
import {
  MarbleSpec,
  pickDistinctMarbleIndex,
  pickGlitchingMarbleIndices,
} from '@/features/marbles/data/marblesData'
import {
  MarbleBodyPose,
  pickNextSwapSpecIndex,
} from '@/features/marbles/math/marbleGlitchMath'
import {
  MARBLE_GLITCH_SCALE_POP,
  MARBLE_GLITCH_STEP_SECONDS,
  resetMarbleGlitchUniforms,
  stepMarbleGlitchOffset,
  syncMarbleTextureUniforms,
} from '@/features/marbles/shaders/ornamentMarbleShader'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'

interface UseMarbleCascadeGlitchOptions {
  isGlitching: boolean
  isPaused: boolean
  specs: MarbleSpec[]
  matRefs: React.RefObject<(THREE.ShaderMaterial | null)[]>
  slotTexturesRef: React.RefObject<(THREE.Texture | null)[]>
}

/**
 * Coordinates periodic marble glitch bursts: selects a random subset of marbles to
 * flicker with swapped textures, jittered poses, `1.12x` scale pop, and chromatic aberration,
 * then restores every marble's original texture on burst end.
 */
export function useMarbleCascadeGlitch({
  isGlitching,
  isPaused,
  specs,
  matRefs,
  slotTexturesRef,
}: UseMarbleCascadeGlitchOptions) {
  const activeGlitchMaskRef = useRef<boolean[]>([])
  const glitchSwapIndicesRef = useRef<number[]>([])
  const jitterEulerRef = useRef(new THREE.Euler())
  const jitterQuatRef = useRef(new THREE.Quaternion())
  const prevGlitchingRef = useRef<boolean>(false)
  const glitchFrameElapsedRef = useRef<number>(0)

  useEffect(() => {
    const activeBurst = isGlitching && !isPaused && !isReducedMotionEnabled()
    if (activeBurst && !prevGlitchingRef.current) {
      const chosen = pickGlitchingMarbleIndices(specs.length)
      activeGlitchMaskRef.current.length = specs.length
      glitchSwapIndicesRef.current.length = specs.length
      for (let i = 0; i < specs.length; i++) {
        activeGlitchMaskRef.current[i] = false
        glitchSwapIndicesRef.current[i] = i
      }
      chosen.forEach((idx) => {
        activeGlitchMaskRef.current[idx] = true
        glitchSwapIndicesRef.current[idx] = pickDistinctMarbleIndex(idx, specs.length)
      })
      glitchFrameElapsedRef.current = 1.0
    } else if (!activeBurst && prevGlitchingRef.current) {
      for (let i = 0; i < activeGlitchMaskRef.current.length; i++) {
        activeGlitchMaskRef.current[i] = false
        glitchSwapIndicesRef.current[i] = i
        const mat = matRefs.current[i]
        const spec = specs[i]
        if (mat?.uniforms && spec) {
          const ownTex = slotTexturesRef.current[i] ?? null
          syncMarbleTextureUniforms(null, mat, spec, ownTex, true)
          resetMarbleGlitchUniforms(mat)
        }
      }
    }
    prevGlitchingRef.current = activeBurst
  }, [isGlitching, isPaused, specs, matRefs, slotTexturesRef])

  const syncFramePosesAndGlitch = useCallback(
    (
      bodies: MarbleBodyPose[],
      meshRefs: (THREE.Mesh | null)[],
      mats: (THREE.ShaderMaterial | null)[],
      slotTextures: (THREE.Texture | null)[],
      delta: number,
      chromaticStrength: number,
      glitchBurstActive: boolean
    ) => {
      glitchFrameElapsedRef.current += delta
      const shouldStepGlitchFrame =
        glitchBurstActive && glitchFrameElapsedRef.current >= MARBLE_GLITCH_STEP_SECONDS
      if (shouldStepGlitchFrame) {
        glitchFrameElapsedRef.current = 0
      }

      for (let i = 0; i < bodies.length; i++) {
        const mesh = meshRefs[i]
        const mat = mats[i]
        const b = bodies[i]
        const spec = specs[i]
        const isMarbleGlitching = glitchBurstActive && Boolean(activeGlitchMaskRef.current[i])

        if (mesh) {
          if (isMarbleGlitching) {
            mesh.position.set(
              b.x + THREE.MathUtils.randFloatSpread(0.14),
              b.y + THREE.MathUtils.randFloatSpread(0.06),
              b.z
            )
            const spinJitter = THREE.MathUtils.randFloatSpread(0.14)
            if (mesh.quaternion) {
              jitterEulerRef.current.set(spinJitter * 0.5, spinJitter, 0)
              jitterQuatRef.current.setFromEuler(jitterEulerRef.current)
              mesh.quaternion.set(b.qx, b.qy, b.qz, b.qw)
              mesh.quaternion.multiply(jitterQuatRef.current)
            } else {
              mesh.rotation.set(b.rotX + spinJitter * 0.5, b.rotY + spinJitter, b.rotZ)
            }
            mesh.scale.setScalar(b.radius * MARBLE_GLITCH_SCALE_POP)
          } else {
            mesh.position.set(b.x, b.y, b.z)
            if (mesh.quaternion) {
              mesh.quaternion.set(b.qx, b.qy, b.qz, b.qw)
            } else {
              mesh.rotation.set(b.rotX, b.rotY, b.rotZ)
            }
            mesh.scale.setScalar(b.radius)
          }
        }

        if (mat?.uniforms) {
          if (isMarbleGlitching) {
            if (shouldStepGlitchFrame || mat.uniforms.uGlitchIntensity.value === 0) {
              if (specs.length > 1) {
                const nextSwapIdx = pickNextSwapSpecIndex(
                  glitchSwapIndicesRef.current[i] ?? i,
                  i,
                  specs.length
                )
                glitchSwapIndicesRef.current[i] = nextSwapIdx
                const swapSpec = specs[nextSwapIdx]
                const swapTex = slotTextures[nextSwapIdx] ?? null
                if (swapTex && swapSpec) {
                  syncMarbleTextureUniforms(null, mat, swapSpec, swapTex)
                }
              }
              stepMarbleGlitchOffset(mat, chromaticStrength)
            }
          } else if (mat.uniforms.uGlitchIntensity.value !== 0) {
            // Always restore each marble back onto its own original texture/spec when glitch ends
            if (spec) {
              const ownTex = slotTextures[i] ?? null
              syncMarbleTextureUniforms(null, mat, spec, ownTex, true)
            }
            resetMarbleGlitchUniforms(mat)
          }
        }
      }
    },
    [specs]
  )

  return { syncFramePosesAndGlitch }
}
