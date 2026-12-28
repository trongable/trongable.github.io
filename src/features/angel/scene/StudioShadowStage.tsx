import React, { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { AngelBackdropMode } from '@/features/angel/data/angelTunerConfig'

export interface StudioShadowStageProps {
  backgroundGradient: readonly [string, string, string]
  backdropMode: AngelBackdropMode
}

export const STUDIO_FLOOR_Y = -0.752

/**
 * Generates a flat horizontal shadow-catching studio floor plane positioned
 * just beneath the Angel's stage enclosures (`pedestal`, `capsule`, `wirebox`,
 * `crystal`, `diorama`) with +Y upward normals so shadows never cast onto the
 * sky/landscape backdrop.
 */
export function buildFloorShadowGeometry(): THREE.BufferGeometry {
  const halfSize = 7
  const y = STUDIO_FLOOR_Y
  const positions = new Float32Array([
    -halfSize, y, halfSize,
    halfSize, y, halfSize,
    -halfSize, y, -halfSize,
    halfSize, y, -halfSize,
  ])
  const uvs = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])
  const indices = [0, 1, 2, 1, 3, 2]

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

/**
 * Creates a vertical 3-stop landscape gradient `CanvasTexture` for `scene.background`.
 * Returns `null` when canvas 2D context is unavailable (e.g. headless jsdom tests).
 */
export function createLandscapeGradientTexture(
  gradientStops: readonly [string, string, string]
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 4
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, gradientStops[0])
  grad.addColorStop(0.52, gradientStops[1])
  grad.addColorStop(1, gradientStops[2])
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 4, 256)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

/**
 * Renders the multi-color landscape gradient onto `scene.background` and places
 * a flat shadow-catching studio floor beneath the Angel and stage enclosure.
 * All GPU resources are explicitly disposed on change/unmount.
 */
export const StudioShadowStage: React.FC<StudioShadowStageProps> = ({
  backgroundGradient,
  backdropMode,
}) => {
  const { scene, invalidate } = useThree()
  const [stop0, stop1, stop2] = backgroundGradient

  const gradientTexture = useMemo(
    () => createLandscapeGradientTexture([stop0, stop1, stop2]),
    [stop0, stop1, stop2]
  )

  useEffect(() => {
    const prevBg = scene.background
    if (gradientTexture) {
      scene.background = gradientTexture
    } else {
      scene.background = new THREE.Color(stop1)
    }
    invalidate()
    return () => {
      scene.background = prevBg
      gradientTexture?.dispose()
    }
  }, [scene, gradientTexture, stop1, invalidate])

  const floorGeometry = useMemo(() => buildFloorShadowGeometry(), [])

  useEffect(() => {
    return () => {
      floorGeometry.dispose()
    }
  }, [floorGeometry])

  const shadowOpacity = backdropMode === 'pastel' ? 0.2 : 0.36
  const shadowColor = backdropMode === 'pastel' ? '#2c2738' : '#08070d'

  return (
    <mesh
      name="studio-shadow-floor"
      geometry={floorGeometry}
      receiveShadow
    >
      <shadowMaterial transparent opacity={shadowOpacity} color={shadowColor} />
    </mesh>
  )
}
