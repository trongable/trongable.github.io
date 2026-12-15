import React, { useRef, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SLINGSHOT_ITEMS, SLINGSHOT_TILT_EULERS } from '@/features/topologies/config/topologySlots'
import { ProceduralGuide } from '@/features/topologies/ProceduralGuide'
import type { SlingshotParams } from '@/features/topologies/config/geometryConfig'
import { updateExpandCollapse } from '@/features/topologies/math/topologyHelpers'
import {
  KeplerCoord,
  KeplerCurve,
  computeKeplerPosition,
} from '@/features/topologies/math/keplerMath'
import {
  TopologyBadgeSlot,
  TopologyMenuProps,
  useTopologyMenuState,
} from '@/features/topologies/menus/topologyMenuPrimitives'

export type SlingshotMenuProps = TopologyMenuProps<SlingshotParams>

export const SlingshotMenu: React.FC<SlingshotMenuProps> = ({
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
  const { viewport } = useThree()
  const meanAnomalies = useRef<number[]>(SLINGSHOT_ITEMS.map((item) => item.phaseOffset))

  const responsiveBase = Math.min(viewport.width * 0.44, viewport.height * 0.40, 2.0)
  const semiMajorAxis = params.axis * 0.75 * responsiveBase
  const e = THREE.MathUtils.clamp(params.eccentricity, 0.1, 0.88)

  const primaryColorHex = theme?.primary ?? '#e2f872'
  const highlightColorHex = theme?.highlight ?? '#ffffff'

  const coordCache = useRef<KeplerCoord[]>(SLINGSHOT_ITEMS.map(() => ({ x: 0, y: 0, r: 0 })))
  const keplerCurve = useMemo(() => new KeplerCurve(semiMajorAxis, e), [semiMajorAxis, e])

  useFrame((_, delta) => {
    if (!rootGroupRef.current) return
    if (updateExpandCollapse(rootGroupRef.current, currentScale, currentOpacity, isExpanded, delta)) {
      return
    }

    // Advance orbital angle using Kepler velocity: dTheta/dt ~ 1 / r^2
    SLINGSHOT_ITEMS.forEach((_, idx) => {
      const isThisHovered = hoveredIdx === idx
      const speedMult = isThisHovered ? 0.2 : 1.0

      const currentTheta = meanAnomalies.current[idx]
      const cached = coordCache.current[idx]
      computeKeplerPosition(currentTheta, semiMajorAxis, e, cached)

      const normalizedR = Math.max(0.3, cached.r / semiMajorAxis)
      const angularSpeed = (0.28 * params.acceleration * speedMult) / (normalizedR * normalizedR)
      const glitchJitter = isGlitching ? THREE.MathUtils.randFloatSpread(0.04) : 0

      if (!isPaused) {
        meanAnomalies.current[idx] += angularSpeed * delta + glitchJitter
      }

      computeKeplerPosition(meanAnomalies.current[idx], semiMajorAxis, e, cached)
      const itemGroup = itemGroupRefs.current[idx]
      if (itemGroup) {
        itemGroup.position.set(cached.x, cached.y, 0)
      }
    })
  })

  return (
    <group ref={rootGroupRef} position={[0, 0, 0]}>
      {SLINGSHOT_ITEMS.map((item, index) => (
        <group key={item.label} rotation={SLINGSHOT_TILT_EULERS[index]}>
          {params.showOrbits && (
            <ProceduralGuide
              curve={keplerCurve}
              style={params.orbitStyle}
              width={params.orbitWidth}
              color={primaryColorHex}
              highlightColor={highlightColorHex}
              opacity={currentOpacity}
              visible={isExpanded}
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
      ))}
    </group>
  )
}
