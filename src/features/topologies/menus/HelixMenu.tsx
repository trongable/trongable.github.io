import React, { useRef, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ProceduralGuide } from '@/features/topologies/ProceduralGuide'
import type { HelixParams } from '@/features/topologies/config/geometryConfig'
import { MENU_ITEMS } from '@/features/topologies/config/menuItems'
import {
  createClosedParametricCurve,
  updateExpandCollapse,
} from '@/features/topologies/math/topologyHelpers'
import { computeToroidalHelixPoint } from '@/features/topologies/math/helixMath'
import {
  TopologyBadgeSlot,
  TopologyMenuProps,
  useTopologyMenuState,
} from '@/features/topologies/menus/topologyMenuPrimitives'

export type HelixMenuProps = TopologyMenuProps<HelixParams>

const ITEMS = MENU_ITEMS

export const HelixMenu: React.FC<HelixMenuProps> = ({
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
  const { viewport } = useThree()
  const currentTheta = useRef(0)

  const responsiveBase = Math.min(viewport.width * 0.42, viewport.height * 0.40, 2.0)
  const R = params.radius * 0.85 * responsiveBase
  const r = R * 0.32
  const n = Math.round(params.coils)

  const primaryColorHex = theme?.primary ?? '#e2f872'

  const itemPositions = useRef<THREE.Vector3[]>(ITEMS.map(() => new THREE.Vector3()))

  const helixCurve = useMemo(
    () => createClosedParametricCurve(240, (th) => computeToroidalHelixPoint(th, R, r, n)),
    [R, r, n]
  )

  useFrame((_, delta) => {
    if (!groupRef.current) return
    if (updateExpandCollapse(groupRef.current, currentScale, currentOpacity, isExpanded, delta)) {
      return
    }

    const isAnyHovered = hoveredIdx !== null
    const speed = isAnyHovered ? params.speed * 0.25 : params.speed
    const glitchJitter = isGlitching ? THREE.MathUtils.randFloatSpread(0.02) : 0

    if (!isPaused) {
      currentTheta.current += speed * delta + glitchJitter
    }

    ITEMS.forEach((_, index) => {
      const offset = (index / ITEMS.length) * Math.PI * 2
      const theta = currentTheta.current + offset
      computeToroidalHelixPoint(theta, R, r, n, itemPositions.current[index])
      const itemGroup = itemGroupRefs.current[index]
      if (itemGroup) {
        itemGroup.position.copy(itemPositions.current[index])
      }
    })
  })

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {params.showCoil && (
        <ProceduralGuide
          style={params.coilStyle ?? 'solid'}
          curve={helixCurve}
          width={params.coilWidth ?? 0.012}
          color={primaryColorHex}
          highlightColor={theme?.highlight ?? '#f5ff9e'}
          opacity={currentOpacity}
          visible={isExpanded}
        />
      )}

      {ITEMS.map((item, index) => (
        <TopologyBadgeSlot
          key={item.label}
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
      ))}
    </group>
  )
}
