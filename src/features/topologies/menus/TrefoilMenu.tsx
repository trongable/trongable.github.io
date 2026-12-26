import React, { useCallback, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { TrefoilParams } from '@/features/topologies/config/geometryConfig'
import { createClosedParametricCurve } from '@/features/topologies/math/topologyHelpers'
import { getTrefoilPoint } from '@/features/topologies/math/trefoilMath'
import type { TopologyMenuProps } from '@/features/topologies/menus/topologyMenuPrimitives'
import { ParametricCurveMenu } from '@/features/topologies/menus/ParametricCurveMenu'

export type TrefoilMenuProps = TopologyMenuProps<TrefoilParams>

export const TrefoilMenu: React.FC<TrefoilMenuProps> = ({
  isExpanded,
  onSelect,
  isGlitching = false,
  isPaused = false,
  theme,
  params,
}) => {
  const { viewport } = useThree()
  const responsiveScale = Math.min(viewport.width * 0.45, viewport.height * 0.42, 2.0) * params.scale

  const curvePoints = useMemo(
    () => createClosedParametricCurve(160, (t) => getTrefoilPoint(t, responsiveScale)),
    [responsiveScale]
  )

  const samplePoint = useCallback(
    (t: number, out: THREE.Vector3) => getTrefoilPoint(t, responsiveScale, out),
    [responsiveScale]
  )

  return (
    <ParametricCurveMenu
      isExpanded={isExpanded}
      onSelect={onSelect}
      isGlitching={isGlitching}
      isPaused={isPaused}
      theme={theme}
      speed={params.speed}
      showGuide={Boolean(params.showTrack)}
      guideStyle={params.trackStyle ?? 'wireframe'}
      guideWidth={params.tubeRadius}
      curve={curvePoints}
      samplePoint={samplePoint}
    />
  )
}
