import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LORENZ_ITEMS } from '@/features/topologies/config/topologySlots'
import type { LorenzParams } from '@/features/topologies/config/geometryConfig'
import { updateExpandCollapse } from '@/features/topologies/math/topologyHelpers'
import { advanceLorenzTrail } from '@/features/topologies/math/lorenzMath'
import {
  TopologyBadgeSlot,
  TopologyMenuProps,
  useTopologyMenuState,
} from '@/features/topologies/menus/topologyMenuPrimitives'

export type LorenzMenuProps = TopologyMenuProps<LorenzParams>

const TRAIL_LENGTH = 70

interface LorenzTrailEntry {
  object: THREE.Points | THREE.Line
  geometry: THREE.BufferGeometry
  material: THREE.PointsMaterial | THREE.LineDashedMaterial | THREE.LineBasicMaterial
}

export const LorenzMenu: React.FC<LorenzMenuProps> = ({
  isExpanded,
  onSelect,
  isGlitching = false,
  isPaused = false,
  theme,
  params,
}) => {
  const {
    rootGroupRef: groupRef,
    itemGroupRefs,
    hoveredIdx,
    setHoveredIdx,
    currentScale,
    currentOpacity,
  } = useTopologyMenuState()

  const stateVectors = useRef<THREE.Vector3[]>(
    LORENZ_ITEMS.map((item) => new THREE.Vector3(item.initial[0], item.initial[1], item.initial[2] + 20))
  )
  const trails = useRef<Float32Array[]>(
    LORENZ_ITEMS.map(() => new Float32Array(TRAIL_LENGTH * 3))
  )
  const scaledScratch = useRef({ x: 0, y: 0, z: 0 }).current

  const primaryColorHex = theme?.primary ?? '#e2f872'
  const initialColorRef = useRef(primaryColorHex)
  initialColorRef.current = primaryColorHex

  const trailEntries = useMemo<LorenzTrailEntry[]>(() => {
    const initialColor = initialColorRef.current
    return LORENZ_ITEMS.map((_, idx) => {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(trails.current[idx], 3))
      if (params.trailStyle === 'points') {
        const material = new THREE.PointsMaterial({
          color: new THREE.Color(initialColor),
          size: 0.055,
          sizeAttenuation: true,
          transparent: true,
          opacity: 0.7,
        })
        return { object: new THREE.Points(geometry, material), geometry, material }
      }
      if (params.trailStyle === 'dashed') {
        const material = new THREE.LineDashedMaterial({
          color: new THREE.Color(initialColor),
          dashSize: 0.09,
          gapSize: 0.06,
          transparent: true,
          opacity: 0.5,
        })
        return { object: new THREE.Line(geometry, material), geometry, material }
      }
      const material = new THREE.LineBasicMaterial({
        color: new THREE.Color(initialColor),
        transparent: true,
        opacity: 0.4,
      })
      return { object: new THREE.Line(geometry, material), geometry, material }
    })
  }, [params.trailStyle])

  // WebGL GPU memory cleanup for lines & materials
  useEffect(() => {
    return () => {
      trailEntries.forEach(({ geometry, material }) => {
        geometry.dispose()
        material.dispose()
      })
    }
  }, [trailEntries])

  useFrame((_, delta) => {
    if (!groupRef.current) return
    if (updateExpandCollapse(groupRef.current, currentScale, currentOpacity, isExpanded, delta)) {
      return
    }

    const dt = hoveredIdx !== null ? params.speed * 0.25 : params.speed
    const glitchJitter = isGlitching ? THREE.MathUtils.randFloatSpread(0.01) : 0

    if (!isPaused) {
      LORENZ_ITEMS.forEach((_, idx) => {
        advanceLorenzTrail(
          stateVectors.current[idx],
          trails.current[idx],
          TRAIL_LENGTH,
          dt + glitchJitter,
          params.rho,
          params.scale,
          scaledScratch
        )
        const itemGroup = itemGroupRefs.current[idx]
        if (itemGroup) {
          itemGroup.position.set(scaledScratch.x, scaledScratch.y, scaledScratch.z)
        }
      })
    }

    trailEntries.forEach(({ object, geometry, material }) => {
      object.visible = isExpanded && params.showParticles
      material.opacity = currentOpacity.current * (params.trailStyle === 'points' ? 0.7 : 0.45)
      material.color.set(primaryColorHex)
      geometry.attributes.position.needsUpdate = true
      if (params.trailStyle === 'dashed' && object instanceof THREE.Line) {
        object.computeLineDistances()
      }
    })
  })

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {LORENZ_ITEMS.map((item, index) => (
        <React.Fragment key={item.label}>
          {params.showParticles && <primitive object={trailEntries[index].object} />}

          <TopologyBadgeSlot
            item={item}
            index={index}
            itemGroupRefs={itemGroupRefs}
            currentOpacity={currentOpacity}
            hoveredIdx={hoveredIdx}
            setHoveredIdx={setHoveredIdx}
            isExpanded={isExpanded}
            isGlitching={isGlitching}
            isPaused={isPaused}
            theme={theme}
            onSelect={onSelect}
          />
        </React.Fragment>
      ))}
    </group>
  )
}
