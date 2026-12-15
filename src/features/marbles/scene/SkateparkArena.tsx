import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { MARBLE_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import { POV_BULLET_TIME_SCALE } from '@/features/marbles/math/marblePovMath'
import {
  DEFAULT_MARBLES_PARAMS,
  MarblesSceneParams,
} from '@/features/marbles/data/marblesTunerConfig'
import type { FloorCursorState } from '@/features/marbles/scene/MeshFloor'
import type {
  AcceleratorPadSpec,
  SkateparkLayout,
} from '@/features/marbles/math/marbleSkateparkTypes'
import {
  buildArenaBorderAndHubGeometry,
  buildMergedSkateparkBatches,
  disposeMergedSkateparkBatches,
} from '@/features/marbles/scene/skateparkGeometry'
import {
  createSkateparkMaterials,
  disposeSkateparkMaterials,
  syncSkateparkMaterialTheme,
} from '@/features/marbles/shaders/skateparkShaders'
import {
  syncFloorLensConfigUniforms,
  syncFloorLensFrameUniforms,
} from '@/features/marbles/shaders/floorLensShader'

export interface SkateparkArenaProps {
  layout: SkateparkLayout
  theme: ThemeColor
  floorY?: number
  isPaused?: boolean
  isBulletTime?: boolean
  floorCursorRef?: React.RefObject<FloorCursorState>
  params?: MarblesSceneParams
}

const AcceleratorPadMesh: React.FC<{
  pad: AcceleratorPadSpec
  padGeo: THREE.PlaneGeometry
  mat: THREE.ShaderMaterial
}> = ({ pad, padGeo, mat }) => {
  return (
    <mesh
      position={[pad.x, 0.015, pad.z]}
      rotation={[0, pad.angle, 0]}
      scale={[pad.width, 1, pad.length]}
      geometry={padGeo}
      material={mat}
      renderOrder={2}
      data-testid={pad.id}
    />
  )
}

/**
 * Renders the spacious orthogonal procedural skatepark ramps (solid themed side/back walls
 * + integrated curved deck booster chevrons) and accelerator pads (center 4-cardinal hub,
 * feeder strips, and inward-pointing perimeter border lining), conforming to curved floor lensing.
 */
export const SkateparkArena: React.FC<SkateparkArenaProps> = React.memo(({
  layout,
  theme,
  floorY = MARBLE_FLOOR_Y,
  isPaused = false,
  isBulletTime = false,
  floorCursorRef,
  params = DEFAULT_MARBLES_PARAMS,
}) => {
  const arenaGroupRef = useRef<THREE.Group>(null)
  const scaleYRef = useRef(0.01)
  const timeScaleRef = useRef(1.0)

  const padGeo = useMemo(() => {
    // Subdivided quad so booster pads curve cleanly across floor gravity wells
    const geo = new THREE.PlaneGeometry(1, 1, 6, 6)
    // Rotate -PI/2 around X (upward +Y normal) then PI around Y so vUv.y = 1 points along +Z
    geo.rotateX(-Math.PI / 2)
    geo.rotateY(Math.PI)
    return geo
  }, [])

  const [materials] = useState(() => createSkateparkMaterials(theme, params))
  const {
    padMat,
    borderPadMat,
    sideWallMat,
    backWallMat,
    deckMat,
    wireMat,
    lipMat,
    borderLineMat,
    allMaterials,
  } = materials

  const borderAndHubGeo = useMemo(
    () => buildArenaBorderAndHubGeometry(layout.centerX, layout.centerZ),
    [layout.centerX, layout.centerZ]
  )

  const mergedBatches = useMemo(
    () => buildMergedSkateparkBatches(layout, padGeo),
    [layout, padGeo]
  )

  const centerCardinalPads = useMemo(
    () => layout.pads.filter((p) => p.isCenterCardinal),
    [layout.pads]
  )

  useEffect(() => {
    syncSkateparkMaterialTheme(materials, theme)
  }, [theme, materials])

  useEffect(() => {
    for (let i = 0; i < allMaterials.length; i++) {
      syncFloorLensConfigUniforms(allMaterials[i].uniforms, params)
    }
  }, [
    allMaterials,
    params,
    params.floorLensMode,
    params.floorLensStrength,
    params.floorLensRadius,
    params.floorGravityWellStrength,
  ])

  useEffect(() => {
    scaleYRef.current = 0.01
  }, [layout.seed])

  useEffect(() => {
    return () => {
      padGeo.dispose()
      disposeSkateparkMaterials(materials)
      borderAndHubGeo.dispose()
    }
  }, [padGeo, materials, borderAndHubGeo])

  useEffect(() => {
    return () => {
      disposeMergedSkateparkBatches(mergedBatches)
    }
  }, [mergedBatches])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (scaleYRef.current < 0.9995) {
      scaleYRef.current = THREE.MathUtils.damp(scaleYRef.current, 1.0, 7.5, dt)
      if (scaleYRef.current >= 0.9995) {
        scaleYRef.current = 1.0
      }
      if (arenaGroupRef.current) {
        arenaGroupRef.current.scale.set(1, scaleYRef.current, 1)
      }
    }
    if (!isPaused) {
      const targetScale = isBulletTime ? POV_BULLET_TIME_SCALE : 1.0
      timeScaleRef.current = THREE.MathUtils.damp(timeScaleRef.current, targetScale, 8, dt)
      const simDt = dt * timeScaleRef.current
      padMat.uniforms.uTime.value += simDt
      borderPadMat.uniforms.uTime.value += simDt
    }

    const cursor = floorCursorRef?.current
    const isActive = Boolean(cursor?.active) && params.floorLensMode !== 'off'
    const intensity = cursor?.intensity ?? (isActive ? 1 : 0)
    const cx = cursor?.x ?? 0
    const cz = cursor?.z ?? 0
    for (let i = 0; i < allMaterials.length; i++) {
      syncFloorLensFrameUniforms(allMaterials[i].uniforms, intensity, cx, cz, Boolean(cursor && isActive))
    }
  })

  return (
    <group
      ref={arenaGroupRef}
      position={[0, floorY, 0]}
      scale={[1, 0.01, 1]}
      data-testid="marbles-skatepark-arena"
    >
      <lineSegments geometry={borderAndHubGeo} material={borderLineMat} renderOrder={2} />

      {centerCardinalPads.map((pad) => (
        <AcceleratorPadMesh key={pad.id} pad={pad} padGeo={padGeo} mat={padMat} />
      ))}

      <mesh geometry={mergedBatches.borderPadsGeo} material={borderPadMat} renderOrder={2} />
      <mesh geometry={mergedBatches.boostAndFeederPadsGeo} material={padMat} renderOrder={2} />
      <mesh geometry={mergedBatches.rampsDeckGeo} material={deckMat} renderOrder={1} />
      <mesh geometry={mergedBatches.rampsSideWallsGeo} material={sideWallMat} renderOrder={1} />
      <mesh geometry={mergedBatches.rampsBackWallsGeo} material={backWallMat} renderOrder={1} />
      <lineSegments geometry={mergedBatches.rampsWireGeo} material={wireMat} renderOrder={3} />
      <lineSegments geometry={mergedBatches.rampsLipGeo} material={lipMat} renderOrder={4} />
    </group>
  )
})
