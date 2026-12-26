import React, { useCallback, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { HelixParams } from '@/features/topologies/config/geometryConfig'
import { createClosedParametricCurve } from '@/features/topologies/math/topologyHelpers'
import { computeToroidalHelixPoint } from '@/features/topologies/math/helixMath'
import type { TopologyMenuProps } from '@/features/topologies/menus/topologyMenuPrimitives'
import { ParametricCurveMenu } from '@/features/topologies/menus/ParametricCurveMenu'

export type HelixMenuProps = TopologyMenuProps<HelixParams>

export const HelixMenu: React.FC<HelixMenuProps> = ({
  isExpanded,
  onSelect,
  isGlitching = false,
  isPaused = false,
  theme,
  params,
}) => {
  const { viewport } = useThree()
  const responsiveBase = Math.min(viewport.width * 0.42, viewport.height * 0.40, 2.0)
  const R = params.radius * 0.85 * responsiveBase
  const r = R * 0.32
  const n = Math.round(params.coils)

  const helixCurve = useMemo(
    () => createClosedParametricCurve(240, (th) => computeToroidalHelixPoint(th, R, r, n)),
    [R, r, n]
  )

  const samplePoint = useCallback(
    (theta: number, out: THREE.Vector3) => computeToroidalHelixPoint(theta, R, r, n, out),
    [R, r, n]
  )

  return (
    <ParametricCurveMenu
      isExpanded={isExpanded}
      onSelect={onSelect}
      isGlitching={isGlitching}
      isPaused={isPaused}
      theme={theme}
      speed={params.speed}
      showGuide={Boolean(params.showCoil)}
      guideStyle={params.coilStyle ?? 'solid'}
      guideWidth={params.coilWidth ?? 0.012}
      curve={helixCurve}
      samplePoint={samplePoint}
    />
  )
}
