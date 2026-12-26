import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { GeometryMode, AllGeometryParams } from '@/features/topologies/config/geometryConfig'
import {
  resetTrackballState,
  stepTrackballGroup,
} from '@/features/topologies/math/trackballMath'
import { HaloMenuRing } from '@/features/topologies/menus/HaloMenuRing'
import { TrefoilMenu } from '@/features/topologies/menus/TrefoilMenu'
import { TesseractMenu } from '@/features/topologies/menus/TesseractMenu'
import { AstrolabeMenu } from '@/features/topologies/menus/AstrolabeMenu'
import { LorenzMenu } from '@/features/topologies/menus/LorenzMenu'
import { OrigamiMenu } from '@/features/topologies/menus/OrigamiMenu'
import { SlingshotMenu } from '@/features/topologies/menus/SlingshotMenu'
import { HelixMenu } from '@/features/topologies/menus/HelixMenu'
import type { TopologyMenuProps } from '@/features/topologies/menus/topologyMenuPrimitives'

export interface GeometryDispatcherProps {
  mode: GeometryMode
  params: AllGeometryParams
  isExpanded: boolean
  onSelect: (path: string) => void
  isGlitching?: boolean
  isPaused?: boolean
  theme?: ThemeColor
  spinDeltaRef?: React.MutableRefObject<{ yaw: number; pitch: number }>
  spinVelocityRef?: React.MutableRefObject<{ vx: number; vy: number }>
  isDraggingSpinRef?: React.MutableRefObject<boolean>
  zoomScaleRef?: React.MutableRefObject<number>
}

const PARAM_MENU_COMPONENTS: {
  [K in GeometryMode]: React.ComponentType<TopologyMenuProps<AllGeometryParams[K]>>
} = {
  halo: HaloMenuRing,
  trefoil: TrefoilMenu,
  tesseract: TesseractMenu,
  astrolabe: AstrolabeMenu,
  lorenz: LorenzMenu,
  origami: OrigamiMenu,
  slingshot: SlingshotMenu,
  helix: HelixMenu,
}

/**
 * Dispatches the active 3D navigation topology component for the selected `mode`,
 * wrapping it in a trackball spin & pinch-zoom group so any topology can be rotated
 * in any direction or scaled interactively.
 */
export const GeometryDispatcher: React.FC<GeometryDispatcherProps> = ({
  mode,
  params,
  isExpanded,
  onSelect,
  isGlitching = false,
  isPaused = false,
  theme,
  spinDeltaRef,
  spinVelocityRef,
  isDraggingSpinRef,
  zoomScaleRef,
}) => {
  const spinGroupRef = useRef<THREE.Group>(null)
  const currentZoomRef = useRef(1.0)
  const scratch = useRef({
    worldUp: new THREE.Vector3(0, 1, 0),
    camRight: new THREE.Vector3(),
    deltaQuat: new THREE.Quaternion(),
  }).current

  useEffect(() => {
    resetTrackballState(
      spinGroupRef.current?.quaternion,
      spinGroupRef.current?.scale,
      currentZoomRef,
      zoomScaleRef,
      spinDeltaRef,
      spinVelocityRef
    )
  }, [mode, zoomScaleRef, spinDeltaRef, spinVelocityRef])

  useFrame(({ camera }, delta) => {
    const group = spinGroupRef.current
    if (!group?.quaternion || !group?.scale) return
    stepTrackballGroup(
      group,
      camera.quaternion,
      delta,
      isExpanded,
      isPaused,
      currentZoomRef,
      scratch,
      { spinDeltaRef, spinVelocityRef, isDraggingSpinRef, zoomScaleRef }
    )
  })

  const resolvedMode: GeometryMode = mode in PARAM_MENU_COMPONENTS ? mode : 'halo'
  const ActiveMenu = PARAM_MENU_COMPONENTS[resolvedMode] as React.ComponentType<
    TopologyMenuProps<AllGeometryParams[typeof resolvedMode]>
  >

  return (
    <group ref={spinGroupRef} data-testid="home-spin-group">
      <ActiveMenu
        isExpanded={isExpanded}
        onSelect={onSelect}
        isGlitching={isGlitching}
        isPaused={isPaused}
        theme={theme}
        params={params[resolvedMode]}
      />
    </group>
  )
}
