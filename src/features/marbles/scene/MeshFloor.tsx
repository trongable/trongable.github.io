import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { MARBLE_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import {
  createFloorMaterials,
  syncFloorLensConfigUniforms,
  syncFloorLensFrameUniforms,
  syncFloorThemeUniform,
} from '@/features/marbles/shaders/floorLensShader'
import { buildMeshFloorGeometries } from '@/features/marbles/scene/floorGeometry'

export interface FloorCursorState {
  x: number
  z: number
  active: boolean
  intensity?: number
}

export interface MeshFloorProps {
  theme: ThemeColor
  floorY?: number
  floorCursorRef?: React.RefObject<FloorCursorState>
  params?: MarblesSceneParams
  skateparkActive?: boolean
}

export const MeshFloor: React.FC<MeshFloorProps> = React.memo(({
  theme,
  floorY = MARBLE_FLOOR_Y,
  floorCursorRef,
  params = DEFAULT_MARBLES_PARAMS,
  skateparkActive = false,
}) => {
  const cursorActiveRef = useRef(0)

  const [{ gridMat, backingMat }] = useState(() =>
    createFloorMaterials(theme.primary, params, skateparkActive)
  )

  const { gridGeo, backingGeo } = useMemo(() => buildMeshFloorGeometries(), [])

  useEffect(() => {
    syncFloorThemeUniform(gridMat, theme.primary)
  }, [theme.primary, gridMat])

  useEffect(() => {
    syncFloorLensConfigUniforms(gridMat.uniforms, params)
    syncFloorLensConfigUniforms(backingMat.uniforms, params)
  }, [
    params,
    params.floorLensMode,
    params.floorLensStrength,
    params.floorLensRadius,
    params.floorGravityWellStrength,
    gridMat,
    backingMat,
  ])

  useEffect(() => {
    return () => {
      gridGeo.dispose()
      backingGeo.dispose()
      gridMat.dispose()
      backingMat.dispose()
    }
  }, [gridGeo, backingGeo, gridMat, backingMat])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const cursor = floorCursorRef?.current
    const isActive = Boolean(cursor?.active) && params.floorLensMode !== 'off'
    const targetCursor = isActive ? 1 : 0
    if (Math.abs(targetCursor - cursorActiveRef.current) > 0.0005) {
      cursorActiveRef.current = THREE.MathUtils.damp(
        cursorActiveRef.current,
        targetCursor,
        isActive ? 10 : 5.5,
        dt
      )
    } else {
      cursorActiveRef.current = targetCursor
    }

    if (cursor) {
      cursor.intensity = cursorActiveRef.current
    }

    const targetFade = skateparkActive ? 1.0 : 0.0
    const curFade = gridMat.uniforms.uFadeExpansion.value as number
    if (Math.abs(targetFade - curFade) > 0.0005) {
      gridMat.uniforms.uFadeExpansion.value = THREE.MathUtils.damp(curFade, targetFade, 5, dt)
    } else {
      gridMat.uniforms.uFadeExpansion.value = targetFade
    }

    const updateXZ = Boolean(cursor && isActive)
    syncFloorLensFrameUniforms(
      gridMat.uniforms,
      cursorActiveRef.current,
      cursor?.x ?? 0,
      cursor?.z ?? 0,
      updateXZ
    )
    syncFloorLensFrameUniforms(
      backingMat.uniforms,
      cursorActiveRef.current,
      cursor?.x ?? 0,
      cursor?.z ?? 0,
      updateXZ
    )
  })

  return (
    <group position={[0, floorY, 0]} data-testid="marbles-mesh-floor">
      <mesh
        geometry={backingGeo}
        material={backingMat}
        position={[0, -0.005, -3]}
        renderOrder={0}
      />
      <lineSegments geometry={gridGeo} material={gridMat} renderOrder={1} />
    </group>
  )
})
