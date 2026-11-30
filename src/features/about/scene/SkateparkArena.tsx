import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { ABOUT_FLOOR_Y } from '@/features/about/math/marblePhysics'
import {
  AcceleratorPadSpec,
  RampSpec,
  SKATEPARK_ARENA_HALF_X,
  SKATEPARK_ARENA_MAX_Z,
  SKATEPARK_ARENA_MIN_Z,
  SkateparkLayout,
  evaluateRampHeight,
} from '@/features/about/math/marbleSkatepark'

export interface SkateparkArenaProps {
  layout: SkateparkLayout
  theme: ThemeColor
  floorY?: number
  isPaused?: boolean
}

const PAD_VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const PAD_FRAGMENT_SHADER = `
uniform vec3 uPrimaryColor;
uniform vec3 uHighlightColor;
uniform float uTime;
uniform float uRepeatX;
varying vec2 vUv;

void main() {
  // vUv.y runs 0 (tail) -> 1 (boost arrow tip). +centeredX shifts sides backward so ^ points +vUv.y
  float localX = fract(vUv.x * max(1.0, uRepeatX));
  float centeredX = abs(localX - 0.5) * 2.0;
  float borderDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float border = 1.0 - smoothstep(0.025, 0.065, borderDist);

  float chevronCoord = vUv.y * 3.0 + centeredX * 1.15 - uTime * 3.6;
  float chevronBand = abs(fract(chevronCoord) - 0.5) * 2.0;
  float chevron =
    (1.0 - smoothstep(0.22, 0.40, chevronBand)) *
    (1.0 - smoothstep(0.68, 0.94, centeredX));

  vec3 baseCol = mix(uPrimaryColor, uHighlightColor, chevron * 0.85 + border * 0.55);
  float alpha = clamp(0.22 + border * 0.65 + chevron * 0.78, 0.0, 0.96);

  gl_FragColor = vec4(baseCol, alpha);
  #include <colorspace_fragment>
}
`

function buildRampGeometries(ramp: RampSpec): {
  deckGeo: THREE.BufferGeometry
  boostStripGeo: THREE.BufferGeometry
  sideWallsGeo: THREE.BufferGeometry
  backWallGeo: THREE.BufferGeometry
  wireGeo: THREE.BufferGeometry
  lipGeo: THREE.BufferGeometry
} {
  const segs = 12
  const hw = ramp.width * 0.5
  const hl = ramp.length * 0.5

  const deckPositions: number[] = []
  const deckIndices: number[] = []
  const stripPositions: number[] = []
  const stripUvs: number[] = []
  const stripIndices: number[] = []
  const sidePositions: number[] = []
  const wirePoints: THREE.Vector3[] = []

  const stripHalfW = hw * 0.64

  for (let i = 0; i <= segs; i++) {
    const u = i / segs
    const z = -hl + u * ramp.length
    const y = evaluateRampHeight(ramp, u)
    deckPositions.push(-hw, y, z, hw, y, z)

    const stripY = y + 0.012
    const stripV = Math.max(0, Math.min(1, (u - 0.04) / 0.92))
    stripPositions.push(-stripHalfW, stripY, z, stripHalfW, stripY, z)
    stripUvs.push(0, stripV, 1, stripV)
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2
    const b = i * 2 + 1
    const c = (i + 1) * 2
    const d = (i + 1) * 2 + 1
    deckIndices.push(a, c, b, b, c, d)
    stripIndices.push(a, c, b, b, c, d)

    const u0 = i / segs
    const u1 = (i + 1) / segs
    const z0 = -hl + u0 * ramp.length
    const z1 = -hl + u1 * ramp.length
    const y0 = evaluateRampHeight(ramp, u0)
    const y1 = evaluateRampHeight(ramp, u1)

    // Left solid side wall quad (-hw)
    sidePositions.push(
      -hw, 0, z0,
      -hw, y0, z0,
      -hw, y1, z1,
      -hw, 0, z0,
      -hw, y1, z1,
      -hw, 0, z1
    )

    // Right solid side wall quad (+hw)
    sidePositions.push(
      hw, 0, z0,
      hw, y1, z1,
      hw, y0, z0,
      hw, 0, z0,
      hw, 0, z1,
      hw, y1, z1
    )

    // Structural wire edges along ramp curve
    wirePoints.push(
      new THREE.Vector3(-hw, y0, z0),
      new THREE.Vector3(-hw, y1, z1),
      new THREE.Vector3(hw, y0, z0),
      new THREE.Vector3(hw, y1, z1)
    )
    if (i % 3 === 0) {
      wirePoints.push(new THREE.Vector3(-hw, y0, z0), new THREE.Vector3(hw, y0, z0))
    }
  }

  // Solid opaque back wall at z = +hl
  const backPositions = new Float32Array([
    -hw, 0, hl,
    -hw, ramp.height, hl,
    hw, ramp.height, hl,
    -hw, 0, hl,
    hw, ramp.height, hl,
    hw, 0, hl,
  ])

  // Bottom and vertical back outline wires
  wirePoints.push(
    new THREE.Vector3(-hw, 0, -hl),
    new THREE.Vector3(-hw, 0, hl),
    new THREE.Vector3(hw, 0, -hl),
    new THREE.Vector3(hw, 0, hl),
    new THREE.Vector3(-hw, 0, hl),
    new THREE.Vector3(hw, 0, hl),
    new THREE.Vector3(-hw, 0, hl),
    new THREE.Vector3(-hw, ramp.height, hl),
    new THREE.Vector3(hw, 0, hl),
    new THREE.Vector3(hw, ramp.height, hl),
    new THREE.Vector3(-hw, 0, -hl),
    new THREE.Vector3(hw, 0, -hl)
  )

  const deckGeo = new THREE.BufferGeometry()
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPositions, 3))
  deckGeo.setIndex(deckIndices)
  deckGeo.computeVertexNormals()

  const boostStripGeo = new THREE.BufferGeometry()
  boostStripGeo.setAttribute('position', new THREE.Float32BufferAttribute(stripPositions, 3))
  boostStripGeo.setAttribute('uv', new THREE.Float32BufferAttribute(stripUvs, 2))
  boostStripGeo.setIndex(stripIndices)

  const sideWallsGeo = new THREE.BufferGeometry()
  sideWallsGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePositions, 3))
  sideWallsGeo.computeVertexNormals()

  const backWallGeo = new THREE.BufferGeometry()
  backWallGeo.setAttribute('position', new THREE.BufferAttribute(backPositions, 3))
  backWallGeo.computeVertexNormals()

  const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePoints)
  const lipGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-hw, ramp.height, hl),
    new THREE.Vector3(hw, ramp.height, hl),
  ])

  return { deckGeo, boostStripGeo, sideWallsGeo, backWallGeo, wireGeo, lipGeo }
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

function createPadMaterial(theme: ThemeColor, repeatX: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: PAD_VERTEX_SHADER,
    fragmentShader: PAD_FRAGMENT_SHADER,
    uniforms: {
      uPrimaryColor: { value: new THREE.Color(theme.primary) },
      uHighlightColor: { value: new THREE.Color(theme.highlight) },
      uTime: { value: 0 },
      uRepeatX: { value: repeatX },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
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

  const borderAndHubGeo = useMemo(() => {
    const cx = layout.centerX
    const cz = layout.centerZ
    const s = 1.82
    const hx = SKATEPARK_ARENA_HALF_X
    const minZ = SKATEPARK_ARENA_MIN_Z
    const maxZ = SKATEPARK_ARENA_MAX_Z

    return new THREE.BufferGeometry().setFromPoints([
      // Center cardinal hub square frame
      new THREE.Vector3(cx - s, 0.025, cz - s),
      new THREE.Vector3(cx + s, 0.025, cz - s),
      new THREE.Vector3(cx + s, 0.025, cz - s),
      new THREE.Vector3(cx + s, 0.025, cz + s),
      new THREE.Vector3(cx + s, 0.025, cz + s),
      new THREE.Vector3(cx - s, 0.025, cz + s),
      new THREE.Vector3(cx - s, 0.025, cz + s),
      new THREE.Vector3(cx - s, 0.025, cz - s),
      // Outer physical arena boundary rails
      new THREE.Vector3(-hx, 0.03, minZ),
      new THREE.Vector3(hx, 0.03, minZ),
      new THREE.Vector3(hx, 0.03, minZ),
      new THREE.Vector3(hx, 0.03, maxZ),
      new THREE.Vector3(hx, 0.03, maxZ),
      new THREE.Vector3(-hx, 0.03, maxZ),
      new THREE.Vector3(-hx, 0.03, maxZ),
      new THREE.Vector3(-hx, 0.03, minZ),
    ])
  }, [layout.centerX, layout.centerZ])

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
      data-testid="about-skatepark-arena"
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
