import React, { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ASTROLABE_ITEMS } from '@/features/topologies/config/topologySlots'
import { ProceduralGuide } from '@/features/topologies/ProceduralGuide'
import type { AstrolabeParams } from '@/features/topologies/config/geometryConfig'
import { updateExpandCollapse } from '@/features/topologies/math/topologyHelpers'
import {
  TopologyBadgeSlot,
  TopologyMenuProps,
  useTopologyMenuState,
} from '@/features/topologies/menus/topologyMenuPrimitives'

export type AstrolabeMenuProps = TopologyMenuProps<AstrolabeParams>

const COPLANAR_LOCK_TILT_X = THREE.MathUtils.degToRad(20)

export const AstrolabeMenu: React.FC<AstrolabeMenuProps> = ({
  isExpanded,
  onSelect,
  isGlitching = false,
  isPaused = false,
  theme,
  params,
}) => {
  const {
    rootGroupRef,
    itemGroupRefs,
    hoveredIdx,
    setHoveredIdx,
    currentScale,
    currentOpacity,
  } = useTopologyMenuState()
  const gimbalRefs = useRef<(THREE.Group | null)[]>([])
  const { viewport } = useThree()

  const orbitAngles = useRef<number[]>(ASTROLABE_ITEMS.map(() => 0))
  const currentTilts = useRef<THREE.Euler[]>(
    ASTROLABE_ITEMS.map((item) => new THREE.Euler(
      (item.tilt[0] * Math.PI) / 180,
      (item.tilt[1] * Math.PI) / 180,
      (item.tilt[2] * Math.PI) / 180
    ))
  )

  const responsiveBase = Math.min(viewport.width * 0.42, viewport.height * 0.38, 2.0)
  const primaryColorHex = theme?.primary ?? '#e2f872'

  useFrame((_, delta) => {
    if (!rootGroupRef.current) return
    if (updateExpandCollapse(rootGroupRef.current, currentScale, currentOpacity, isExpanded, delta)) {
      return
    }

    const baseSpeed = hoveredIdx !== null ? params.speed * 0.25 : params.speed
    const glitchJitter = isGlitching ? THREE.MathUtils.randFloatSpread(0.02) : 0
    const isLocked = hoveredIdx !== null

    ASTROLABE_ITEMS.forEach((item, index) => {
      const gimbal = gimbalRefs.current[index]
      if (!gimbal) return

      if (!isPaused) {
        orbitAngles.current[index] += baseSpeed * item.speedMult * delta + glitchJitter
      }

      let targetX = (item.tilt[0] * Math.PI) / 180 * (params.tiltAngle / 45)
      let targetY = (item.tilt[1] * Math.PI) / 180 * (params.tiltAngle / 45)
      let targetZ = (item.tilt[2] * Math.PI) / 180 * (params.tiltAngle / 45)

      if (isLocked) {
        // Coplanar magnetic lock: align all rings toward a shared plane
        targetX = COPLANAR_LOCK_TILT_X
        targetY = 0
        targetZ = 0
      }

      currentTilts.current[index].x = THREE.MathUtils.lerp(currentTilts.current[index].x, targetX, 0.08)
      currentTilts.current[index].y = THREE.MathUtils.lerp(currentTilts.current[index].y, targetY, 0.08)
      currentTilts.current[index].z = THREE.MathUtils.lerp(currentTilts.current[index].z, targetZ, 0.08)

      gimbal.rotation.copy(currentTilts.current[index])

      const radius = (item.baseRadius / 2.1) * responsiveBase * params.ringSpread
      const angle = orbitAngles.current[index]
      const itemGroup = itemGroupRefs.current[index]
      if (itemGroup) {
        itemGroup.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
      }
    })
  })

  return (
    <group ref={rootGroupRef} position={[0, 0, 0]}>
      {ASTROLABE_ITEMS.map((item, index) => {
        const radius = (item.baseRadius / 2.1) * responsiveBase * params.ringSpread
        return (
          <group
            key={item.label}
            ref={(el) => {
              gimbalRefs.current[index] = el
            }}
          >
            {params.showRings && (
              <ProceduralGuide
                style={params.ringStyle ?? 'solid'}
                radius={radius}
                width={params.ringWidth ?? 0.012}
                color={primaryColorHex}
                highlightColor={theme?.highlight ?? '#f5ff9e'}
                opacity={currentOpacity}
                visible={isExpanded}
                rotation={[0, 0, 0]}
              />
            )}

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
          </group>
        )
      })}
    </group>
  )
}
