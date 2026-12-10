import React, { useCallback, useEffect, useRef } from 'react'
import { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, MARBLE_WRAP_MODE_INDEX } from '@/features/marbles/data/marblesTunerConfig'
import {
  MARBLE_TEXTURE_MAX_DIM,
  MarbleTextureUploadQueue,
  MarbleUploadQueueItem,
  disposeMarbleTexture,
  loadMarbleTexture,
} from '@/features/marbles/loaders/marbleTextureLoader'
import {
  ORNAMENT_MARBLE_FRAGMENT_SHADER,
  ORNAMENT_MARBLE_VERTEX_SHADER,
  configureMarbleTexture,
  syncMarbleThemeUniform,
} from '@/features/marbles/shaders/ornamentMarbleShader'
import { useOrnamentMarbleMaterial } from '@/features/marbles/shaders/useOrnamentMarbleMaterial'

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
  uploadQueue?: MarbleTextureUploadQueue
  onTextureQueued?: () => void
  onMeshMount: (idx: number, el: THREE.Mesh | null) => void
  onMatMount: (idx: number, el: THREE.ShaderMaterial | null) => void
  onTexMount?: (idx: number, tex: THREE.Texture | null) => void
  onKnockSlot: (idx: number, e: ThreeEvent<PointerEvent>) => void
  onSelectSlot?: (idx: number, e: ThreeEvent<MouseEvent>) => void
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
  uploadQueue,
  onTextureQueued,
  onMeshMount,
  onMatMount,
  onTexMount,
  onKnockSlot,
  onSelectSlot,
}) => {
  const { matRef: localMatRef, uniforms } = useOrnamentMarbleMaterial(spec, theme.primary, params)
  const texRef = useRef<THREE.Texture | null>(null)
  const onTexMountRef = useRef(onTexMount)
  onTexMountRef.current = onTexMount
  const onTextureQueuedRef = useRef(onTextureQueued)
  onTextureQueuedRef.current = onTextureQueued
  const slotIndexRef = useRef(slotIndex)
  slotIndexRef.current = slotIndex

  useEffect(() => {
    onTexMountRef.current?.(slotIndex, texRef.current)
  }, [slotIndex])

  useEffect(() => {
    let active = true
    let queuedItem: MarbleUploadQueueItem | null = null
    const maxDimension =
      params.marbleTextureQuality === 'full' ? null : MARBLE_TEXTURE_MAX_DIM

    const commitTexture = (loadedTex: THREE.Texture) => {
      if (!active) {
        disposeMarbleTexture(loadedTex)
        return
      }
      const prevTex = texRef.current
      texRef.current = loadedTex
      onTexMountRef.current?.(slotIndexRef.current, loadedTex)
      uniforms.uMap.value = loadedTex
      uniforms.uHasMap.value = true
      if (localMatRef.current?.uniforms) {
        localMatRef.current.uniforms.uMap.value = loadedTex
        localMatRef.current.uniforms.uHasMap.value = true
      }
      if (prevTex && prevTex !== loadedTex) {
        disposeMarbleTexture(prevTex)
      }
    }

    const cancelLoad = loadMarbleTexture(spec.imageUrl, {
      maxAnisotropy,
      configureTexture: configureMarbleTexture,
      priority: slotIndexRef.current,
      maxDimension,
      imageWidth: spec.imageWidth,
      imageHeight: spec.imageHeight,
      imageAspect: spec.imageAspect,
      onLoaded: (loadedTex, usedFastPath) => {
        if (!active) {
          disposeMarbleTexture(loadedTex)
          return
        }
        if (usedFastPath && uploadQueue) {
          const item: MarbleUploadQueueItem = {
            priority: slotIndexRef.current,
            texture: loadedTex,
            onCommitted: () => {
              queuedItem = null
              commitTexture(loadedTex)
            },
            onCancel: () => {
              queuedItem = null
            },
          }
          queuedItem = item
          uploadQueue.enqueue(item)
          onTextureQueuedRef.current?.()
        } else {
          commitTexture(loadedTex)
        }
      },
    })

    return () => {
      active = false
      cancelLoad()
      if (queuedItem) {
        uploadQueue?.remove(queuedItem)
        disposeMarbleTexture(queuedItem.texture)
        queuedItem = null
      }
      onTexMountRef.current?.(slotIndexRef.current, null)
      uniforms.uMap.value = null
      uniforms.uHasMap.value = false
      if (localMatRef.current?.uniforms) {
        localMatRef.current.uniforms.uMap.value = null
        localMatRef.current.uniforms.uHasMap.value = false
      }
      disposeMarbleTexture(texRef.current)
      texRef.current = null
    }
  }, [
    spec.imageUrl,
    spec.imageWidth,
    spec.imageHeight,
    spec.imageAspect,
    maxAnisotropy,
    params.marbleTextureQuality,
    uploadQueue,
    uniforms,
  ])

  useEffect(() => {
    const wrapIdx = MARBLE_WRAP_MODE_INDEX[params.marbleWrapMode]
    syncMarbleThemeUniform(uniforms, localMatRef.current, theme.primary)
    uniforms.uImageAspect.value = spec.imageAspect
    uniforms.uSwirlPhase.value = spec.swirlPhase
    uniforms.uWrapMode.value = wrapIdx
    uniforms.uWrapZoom.value = params.marbleWrapZoom
    uniforms.uFisheye.value = params.marbleFisheye
    uniforms.uSwirlIntensity.value = params.marbleSwirlIntensity
    uniforms.uGloss.value = params.marbleGloss

    if (localMatRef.current?.uniforms) {
      localMatRef.current.uniforms.uImageAspect.value = spec.imageAspect
      localMatRef.current.uniforms.uSwirlPhase.value = spec.swirlPhase
      localMatRef.current.uniforms.uWrapMode.value = wrapIdx
      localMatRef.current.uniforms.uWrapZoom.value = params.marbleWrapZoom
      localMatRef.current.uniforms.uFisheye.value = params.marbleFisheye
      localMatRef.current.uniforms.uSwirlIntensity.value = params.marbleSwirlIntensity
      localMatRef.current.uniforms.uGloss.value = params.marbleGloss
    }
  }, [theme.primary, params, spec.imageAspect, spec.swirlPhase, uniforms])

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

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      onSelectSlot?.(slotIndex, e)
    },
    [onSelectSlot, slotIndex]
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
      onClick={handleClick}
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
