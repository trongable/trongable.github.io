import React, { useEffect, useMemo, useRef } from 'react'
import { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { AboutMarbleSpec } from '@/features/about/data/aboutData'
import { AboutSceneParams, MARBLE_WRAP_MODE_INDEX } from '@/features/about/data/aboutTunerConfig'
import {
  ORNAMENT_MARBLE_FRAGMENT_SHADER,
  ORNAMENT_MARBLE_VERTEX_SHADER,
} from '@/features/about/shaders/ornamentMarbleShader'

export const CYAN_GLITCH = '#00f0ff'
export const MAGENTA_GLITCH = '#ff0055'
export const WHITE_GLITCH = '#ffffff'

export interface MarbleMeshSlotProps {
  spec: AboutMarbleSpec
  sharedGeo: THREE.SphereGeometry
  theme: ThemeColor
  params: AboutSceneParams
  maxAnisotropy: number
  meshRef: (el: THREE.Mesh | null) => void
  matRef: (el: THREE.ShaderMaterial | null) => void
  onKnock: (e: ThreeEvent<PointerEvent>) => void
}

/**
 * Renders a single ornament marble sphere with sRGB photo texture wrapping,
 * glitch shader uniforms, and explicit WebGL texture/material disposal.
 */
export const MarbleMeshSlot: React.FC<MarbleMeshSlotProps> = ({
  spec,
  sharedGeo,
  theme,
  params,
  maxAnisotropy,
  meshRef,
  matRef,
  onKnock,
}) => {
  const localMatRef = useRef<THREE.ShaderMaterial | null>(null)
  const texRef = useRef<THREE.Texture | null>(null)

  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uHasMap: { value: false },
      uImageAspect: { value: spec.imageAspect },
      uSwirlPhase: { value: spec.swirlPhase },
      uThemeColor: { value: new THREE.Color(theme.primary).convertLinearToSRGB() },
      uWrapMode: { value: MARBLE_WRAP_MODE_INDEX[params.marbleWrapMode] },
      uWrapZoom: { value: params.marbleWrapZoom },
      uFisheye: { value: params.marbleFisheye },
      uSwirlIntensity: { value: params.marbleSwirlIntensity },
      uGloss: { value: params.marbleGloss },
      uGlitchOffset: { value: new THREE.Vector2(0, 0) },
      uGlitchIntensity: { value: 0 },
      uGlitchTint: { value: new THREE.Color(WHITE_GLITCH) },
      uGlitchSecondaryTint: { value: new THREE.Color(CYAN_GLITCH) },
      uGlitchSeed: { value: 0 },
      uGlitchMap: { value: null as THREE.Texture | null },
      uHasGlitchMap: { value: false },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec.imageAspect, spec.swirlPhase]
  )

  useEffect(() => {
    let active = true

    if (typeof Image !== 'undefined') {
      const loader = new THREE.TextureLoader()
      loader.setCrossOrigin('anonymous')
      loader.load(
        spec.imageUrl,
        (loadedTex) => {
          if (!active) {
            loadedTex.dispose()
            return
          }
          loadedTex.colorSpace = THREE.NoColorSpace
          loadedTex.generateMipmaps = true
          loadedTex.minFilter = THREE.LinearMipmapLinearFilter
          loadedTex.magFilter = THREE.LinearFilter
          loadedTex.anisotropy = maxAnisotropy

          texRef.current = loadedTex
          uniforms.uMap.value = loadedTex
          uniforms.uHasMap.value = true
          if (localMatRef.current?.uniforms) {
            localMatRef.current.uniforms.uMap.value = loadedTex
            localMatRef.current.uniforms.uHasMap.value = true
          }
        },
        undefined,
        () => {}
      )
    }

    return () => {
      active = false
      texRef.current?.dispose()
      texRef.current = null
      localMatRef.current?.dispose()
    }
  }, [spec.imageUrl, maxAnisotropy, uniforms])

  useEffect(() => {
    const wrapIdx = MARBLE_WRAP_MODE_INDEX[params.marbleWrapMode]
    uniforms.uThemeColor.value.set(theme.primary).convertLinearToSRGB()
    uniforms.uWrapMode.value = wrapIdx
    uniforms.uWrapZoom.value = params.marbleWrapZoom
    uniforms.uFisheye.value = params.marbleFisheye
    uniforms.uSwirlIntensity.value = params.marbleSwirlIntensity
    uniforms.uGloss.value = params.marbleGloss

    if (localMatRef.current?.uniforms) {
      localMatRef.current.uniforms.uThemeColor.value.set(theme.primary).convertLinearToSRGB()
      localMatRef.current.uniforms.uWrapMode.value = wrapIdx
      localMatRef.current.uniforms.uWrapZoom.value = params.marbleWrapZoom
      localMatRef.current.uniforms.uFisheye.value = params.marbleFisheye
      localMatRef.current.uniforms.uSwirlIntensity.value = params.marbleSwirlIntensity
      localMatRef.current.uniforms.uGloss.value = params.marbleGloss
    }
  }, [theme.primary, params, uniforms])

  return (
    <mesh
      ref={meshRef}
      geometry={sharedGeo}
      position={[spec.spawnX, spec.spawnY, spec.spawnZ]}
      scale={[spec.radius, spec.radius, spec.radius]}
      renderOrder={2}
      data-testid={`about-marble-${spec.id}`}
      onPointerDown={onKnock}
      onPointerOver={(e) => {
        e.stopPropagation()
        if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        if (typeof document !== 'undefined') document.body.style.cursor = 'default'
      }}
    >
      <shaderMaterial
        ref={(el) => {
          localMatRef.current = el
          matRef(el)
        }}
        vertexShader={ORNAMENT_MARBLE_VERTEX_SHADER}
        fragmentShader={ORNAMENT_MARBLE_FRAGMENT_SHADER}
        uniforms={uniforms}
        toneMapped={false}
      />
    </mesh>
  )
}
