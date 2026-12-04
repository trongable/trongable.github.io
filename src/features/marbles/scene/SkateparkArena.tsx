import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { ABOUT_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import {
  AcceleratorPadSpec,
  RampSpec,
  SkateparkLayout,
} from '@/features/marbles/math/marbleSkatepark'
import {
  buildArenaBorderAndHubGeometry,
  buildRampGeometries,
} from '@/features/marbles/math/skateparkGeometry'
import { createPadMaterial } from '@/features/marbles/shaders/skateparkShaders'

export interface SkateparkArenaProps {
  layout: SkateparkLayout
  theme: ThemeColor
  floorY?: number
  isPaused?: boolean
}

const RampMesh: React.FC<{
  ramp: RampSpec
  theme: ThemeColor
  padMat: THREE.ShaderMaterial
  sideWallMat: THREE.MeshBasicMaterial
  backWallMat: THREE.MeshBasicMaterial
}> = ({ ramp, theme, padMat, sideWallMat, backWallMat }) => {
  const { deckGeo, boostStripGeo, sideWallsGeo, backWallGeo, wireGeo, lipGeo } = useMemo(
    () => buildRampGeometries(ramp),
    [ramp]
  )

  useEffect(() => {
    return () => {
      deckGeo.dispose()
      boostStripGeo.dispose()
      sideWallsGeo.dispose()
      backWallGeo.dispose()
      wireGeo.dispose()
      lipGeo.dispose()
    }
  }, [deckGeo, boostStripGeo, sideWallsGeo, backWallGeo, wireGeo, lipGeo])

  return (
    <group position={[ramp.x, 0, ramp.z]} rotation={[0, ramp.angle, 0]} data-testid={ramp.id}>
      <mesh geometry={deckGeo} renderOrder={1}>
        <meshBasicMaterial color="#17161e" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={sideWallsGeo} material={sideWallMat} renderOrder={1} />
      <mesh geometry={backWallGeo} material={backWallMat} renderOrder={1} />
      <mesh geometry={boostStripGeo} material={padMat} renderOrder={2} />
      <lineSegments geometry={wireGeo} renderOrder={3}>
        <lineBasicMaterial color={theme.primary} transparent={true} opacity={0.82} toneMapped={false} />
      </lineSegments>
      <lineSegments geometry={lipGeo} renderOrder={4}>
        <lineBasicMaterial color={theme.highlight} transparent={true} opacity={0.98} toneMapped={false} />
      </lineSegments>
    </group>
  )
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
 * feeder strips, and inward-pointing perimeter border lining).
 */
export const SkateparkArena: React.FC<SkateparkArenaProps> = ({
  layout,
  theme,
  floorY = ABOUT_FLOOR_Y,
  isPaused = false,
}) => {
  const arenaGroupRef = useRef<THREE.Group>(null)
  const scaleYRef = useRef(0.01)

  const padGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1, 1, 1)
    // Rotate -PI/2 around X (upward +Y normal) then PI around Y so vUv.y = 1 points along +Z
    geo.rotateX(-Math.PI / 2)
    geo.rotateY(Math.PI)
    return geo
  }, [])

  const padMat = useMemo(
    () => createPadMaterial(theme, 1.0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const borderPadMat = useMemo(
    () => createPadMaterial(theme, 5.0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const sideWallMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#1c1b22').lerp(new THREE.Color(theme.primary), 0.34),
        side: THREE.DoubleSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const backWallMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#1c1b22').lerp(new THREE.Color(theme.primary), 0.48),
        side: THREE.DoubleSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const borderAndHubGeo = useMemo(
    () => buildArenaBorderAndHubGeometry(layout.centerX, layout.centerZ),
    [layout.centerX, layout.centerZ]
  )

  useEffect(() => {
    padMat.uniforms.uPrimaryColor.value.set(theme.primary)
    padMat.uniforms.uHighlightColor.value.set(theme.highlight)
    borderPadMat.uniforms.uPrimaryColor.value.set(theme.primary)
    borderPadMat.uniforms.uHighlightColor.value.set(theme.highlight)
    sideWallMat.color.set('#1c1b22').lerp(new THREE.Color(theme.primary), 0.34)
    backWallMat.color.set('#1c1b22').lerp(new THREE.Color(theme.primary), 0.48)
  }, [theme.primary, theme.highlight, padMat, borderPadMat, sideWallMat, backWallMat])

  useEffect(() => {
    scaleYRef.current = 0.01
  }, [layout.seed])

  useEffect(() => {
    return () => {
      padGeo.dispose()
      padMat.dispose()
      borderPadMat.dispose()
      sideWallMat.dispose()
      backWallMat.dispose()
      borderAndHubGeo.dispose()
    }
  }, [padGeo, padMat, borderPadMat, sideWallMat, backWallMat, borderAndHubGeo])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    scaleYRef.current = THREE.MathUtils.damp(scaleYRef.current, 1.0, 7.5, dt)
    if (arenaGroupRef.current) {
      arenaGroupRef.current.scale.set(1, scaleYRef.current, 1)
    }
    if (!isPaused) {
      padMat.uniforms.uTime.value += dt
      borderPadMat.uniforms.uTime.value += dt
    }
  })

  return (
    <group
      ref={arenaGroupRef}
      position={[0, floorY, 0]}
      scale={[1, 0.01, 1]}
      data-testid="marbles-skatepark-arena"
    >
      <lineSegments geometry={borderAndHubGeo} renderOrder={2}>
        <lineBasicMaterial color={theme.highlight} transparent={true} opacity={0.62} toneMapped={false} />
      </lineSegments>

      {layout.pads.map((pad) => (
        <AcceleratorPadMesh
          key={pad.id}
          pad={pad}
          padGeo={padGeo}
          mat={pad.isBorderPad ? borderPadMat : padMat}
        />
      ))}

      {layout.ramps.map((ramp) => (
        <RampMesh
          key={ramp.id}
          ramp={ramp}
          theme={theme}
          padMat={padMat}
          sideWallMat={sideWallMat}
          backWallMat={backWallMat}
        />
      ))}
    </group>
  )
}
