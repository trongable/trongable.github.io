import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, MARBLE_WRAP_MODE_INDEX } from '@/features/marbles/data/marblesTunerConfig'
import {
  ORNAMENT_MARBLE_FRAGMENT_SHADER,
  ORNAMENT_MARBLE_VERTEX_SHADER,
} from '@/features/marbles/shaders/ornamentMarbleShader'

const _raySphere = new THREE.Sphere()
const _rayScale = new THREE.Vector3()
const _rayHit = new THREE.Vector3()
const _rayNormal = new THREE.Vector3()

/**
 * O(1) analytical ray-sphere intersection replacing per-triangle raycasting
 * across high-tessellation marble spheres during pointer sweeps.
 */
export const analyticalMarbleRaycast: THREE.Object3D['raycast'] = function (
  this: THREE.Object3D,
  raycaster,
  intersects
) {
  _raySphere.center.setFromMatrixPosition(this.matrixWorld)
  _rayScale.setFromMatrixScale(this.matrixWorld)
  _raySphere.radius = Math.max(_rayScale.x, _rayScale.y, _rayScale.z)

  const hit = raycaster.ray.intersectSphere(_raySphere, _rayHit)
  if (!hit) return

  const distance = raycaster.ray.origin.distanceTo(_rayHit)
  if (distance < raycaster.near || distance > raycaster.far) return

  _rayNormal.subVectors(_rayHit, _raySphere.center).normalize()
  intersects.push({
    distance,
    point: _rayHit.clone(),
    normal: _rayNormal.clone(),
    object: this,
  })
}

export interface MarbleMeshSlotProps {
  slotIndex: number
  spec: MarbleSpec
  sharedGeo: THREE.SphereGeometry
  theme: ThemeColor
  params: MarblesSceneParams
  maxAnisotropy: number
  onMeshMount: (idx: number, el: THREE.Mesh | null) => void
  onMatMount: (idx: number, el: THREE.ShaderMaterial | null) => void
  onTexMount?: (idx: number, tex: THREE.Texture | null) => void
  onKnockSlot: (idx: number, e: ThreeEvent<PointerEvent>) => void
}

/**
 * Renders a single ornament marble sphere with sRGB photo texture wrapping,
 * glitch shader uniforms, and explicit WebGL texture/material disposal.
 */
export const MarbleMeshSlot: React.FC<MarbleMeshSlotProps> = React.memo(({
  slotIndex,
  spec,
  sharedGeo,
  theme,
  params,
  maxAnisotropy,
  onMeshMount,
  onMatMount,
  onTexMount,
  onKnockSlot,
}) => {
  const localMatRef = useRef<THREE.ShaderMaterial | null>(null)
  const texRef = useRef<THREE.Texture | null>(null)
  const onTexMountRef = useRef(onTexMount)
  onTexMountRef.current = onTexMount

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
      uOpacity: { value: 1.0 },
      uGlitchOffset: { value: new THREE.Vector2(0, 0) },
      uGlitchIntensity: { value: 0 },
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
          onTexMountRef.current?.(slotIndex, loadedTex)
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
      onTexMountRef.current?.(slotIndex, null)
      texRef.current?.dispose()
      texRef.current = null
    }
  }, [spec.imageUrl, maxAnisotropy, uniforms, slotIndex])

  useEffect(() => {
    return () => {
      localMatRef.current?.dispose()
    }
  }, [])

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

  const setMeshRef = useCallback(
    (el: THREE.Mesh | null) => {
      onMeshMount(slotIndex, el)
    },
    [onMeshMount, slotIndex]
  )

  const setMatRef = useCallback(
    (el: THREE.ShaderMaterial | null) => {
      localMatRef.current = el
      onMatMount(slotIndex, el)
    },
    [onMatMount, slotIndex]
  )

  const handlePointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      onKnockSlot(slotIndex, e)
    },
    [onKnockSlot, slotIndex]
  )

  const handlePointerOver = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'
  }, [])

  const handlePointerOut = useCallback(() => {
    if (typeof document !== 'undefined') document.body.style.cursor = 'default'
  }, [])

  return (
    <mesh
      ref={setMeshRef}
      geometry={sharedGeo}
      raycast={analyticalMarbleRaycast}
      position={[spec.spawnX, spec.spawnY, spec.spawnZ]}
      scale={[spec.radius, spec.radius, spec.radius]}
      renderOrder={2}
      data-testid={`marbles-marble-${spec.id}`}
      onPointerDown={handlePointerDown}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <shaderMaterial
        ref={setMatRef}
        vertexShader={ORNAMENT_MARBLE_VERTEX_SHADER}
        fragmentShader={ORNAMENT_MARBLE_FRAGMENT_SHADER}
        uniforms={uniforms}
        toneMapped={false}
      />
    </mesh>
  )
})
