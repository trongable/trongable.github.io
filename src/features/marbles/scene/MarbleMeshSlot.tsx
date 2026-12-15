import React, { useCallback } from 'react'
import { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import type { MarblesSceneParams } from '@/features/marbles/data/marblesTunerConfig'
import type { MarbleTextureUploadQueue } from '@/features/marbles/loaders/marbleUploadQueue'
import { analyticalMarbleRaycast } from '@/features/marbles/math/marbleRaycast'
import { useMarbleSlotTexture } from '@/features/marbles/hooks/useMarbleSlotTexture'
import {
  ORNAMENT_MARBLE_FRAGMENT_SHADER,
  ORNAMENT_MARBLE_VERTEX_SHADER,
} from '@/features/marbles/shaders/ornamentMarbleShader'
import { useOrnamentMarbleMaterial } from '@/features/marbles/shaders/useOrnamentMarbleMaterial'
import { setDocumentCursor } from '@/utils/domInteraction'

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
  useMarbleSlotTexture({
    slotIndex,
    spec,
    theme,
    params,
    maxAnisotropy,
    uploadQueue,
    uniforms,
    localMatRef,
    onTexMount,
    onTextureQueued,
  })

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
    setDocumentCursor('pointer')
  }, [])

  const handlePointerOut = useCallback(() => {
    setDocumentCursor('default')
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
