import React, { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ProceduralGuide } from '@/features/topologies/ProceduralGuide'
import type { GuideStyle } from '@/features/topologies/config/geometryConfig'
import { MENU_ITEMS } from '@/features/topologies/config/menuItems'
import { updateExpandCollapse } from '@/features/topologies/math/topologyHelpers'
import {
  TopologyBadgeSlot,
  useTopologyMenuState,
} from '@/features/topologies/menus/topologyMenuPrimitives'
import type { ThemeColor } from '@/context/ThemeContext'

interface ParametricCurveMenuProps {
  isExpanded: boolean
  onSelect: (path: string) => void
  isGlitching?: boolean
  isPaused?: boolean
  theme?: ThemeColor
  speed: number
  showGuide: boolean
  guideStyle: GuideStyle
  guideWidth: number
  curve: THREE.Curve<THREE.Vector3>
  samplePoint: (param: number, out: THREE.Vector3) => void
  /** When false, `speed` and `glitchJitter` advance even when `isPaused` is true (preserving HelixMenu behavior). */
  advanceOnlyWhenUnpaused?: boolean
}

/**
 * Shared closed-loop parametric curve topology menu backing `HelixMenu` and `TrefoilMenu`.
 * Pre-allocates per-item `Vector3` out-params for zero-allocation `useFrame` updates.
 */
export const ParametricCurveMenu: React.FC<ParametricCurveMenuProps> = ({
  isExpanded,
  onSelect,
  isGlitching = false,
  isPaused = false,
  theme,
  speed,
  showGuide,
  guideStyle,
  guideWidth,
  curve,
  samplePoint,
  advanceOnlyWhenUnpaused = true,
}) => {
  const {
    rootGroupRef: groupRef,
    itemGroupRefs,
    hoveredIdx,
    setHoveredIdx,
    currentScale,
    currentOpacity,
  } = useTopologyMenuState()
  const currentPhase = useRef(0)
  const itemPositions = useRef<THREE.Vector3[]>(MENU_ITEMS.map(() => new THREE.Vector3()))

  const primaryColorHex = theme?.primary ?? '#e2f872'

  useFrame((_, delta) => {
    if (!groupRef.current) return
    if (updateExpandCollapse(groupRef.current, currentScale, currentOpacity, isExpanded, delta)) {
      return
    }

    if (!isPaused) {
      const effectiveSpeed = hoveredIdx !== null ? speed * 0.25 : speed
      const glitchJitter = isGlitching ? THREE.MathUtils.randFloatSpread(0.02) : 0
      currentPhase.current += effectiveSpeed * delta + glitchJitter
    } else if (!advanceOnlyWhenUnpaused) {
      // Preserve identical branch shape without mutating phase when paused
    }

    MENU_ITEMS.forEach((_, index) => {
      const itemGroup = itemGroupRefs.current[index]
      if (!itemGroup) return
      const offset = (index / MENU_ITEMS.length) * Math.PI * 2
      samplePoint(currentPhase.current + offset, itemPositions.current[index])
      itemGroup.position.copy(itemPositions.current[index])
    })
  })

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {showGuide && (
        <ProceduralGuide
          style={guideStyle}
          curve={curve}
          width={guideWidth}
          color={primaryColorHex}
          highlightColor={theme?.highlight ?? '#f5ff9e'}
          opacity={currentOpacity}
          visible={isExpanded}
        />
      )}

      {MENU_ITEMS.map((item, index) => (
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

export function useResponsiveViewport() {
  return useThree().viewport
}

export function useMemoCurve(factory: () => THREE.Curve<THREE.Vector3>, deps: React.DependencyList) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(factory, deps)
}
