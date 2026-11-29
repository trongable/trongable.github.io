import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { GeometryMode, AllGeometryParams } from '@/features/topologies/config/geometryConfig'
import { HaloMenuRing } from '@/features/topologies/menus/HaloMenuRing'
import { TrefoilMenu } from '@/features/topologies/menus/TrefoilMenu'
import { TesseractMenu } from '@/features/topologies/menus/TesseractMenu'
import { AstrolabeMenu } from '@/features/topologies/menus/AstrolabeMenu'
import { LorenzMenu } from '@/features/topologies/menus/LorenzMenu'
import { OrigamiMenu } from '@/features/topologies/menus/OrigamiMenu'
import { SlingshotMenu } from '@/features/topologies/menus/SlingshotMenu'
import { HelixMenu } from '@/features/topologies/menus/HelixMenu'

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

interface TopologyMenuSharedProps<M extends GeometryMode> {
  isExpanded: boolean
  onSelect: (path: string) => void
  isGlitching: boolean
  isPaused: boolean
  theme?: ThemeColor
  params: AllGeometryParams[M]
}

const PARAM_MENU_COMPONENTS: {
  [K in Exclude<GeometryMode, 'halo'>]: React.ComponentType<TopologyMenuSharedProps<K>>
} = {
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
  const scratchWorldUp = useRef(new THREE.Vector3(0, 1, 0)).current
  const scratchCamRight = useRef(new THREE.Vector3()).current
  const scratchDeltaQuat = useRef(new THREE.Quaternion()).current

  useEffect(() => {
    if (spinGroupRef.current?.quaternion && spinGroupRef.current?.scale) {
      spinGroupRef.current.quaternion.identity()
      spinGroupRef.current.scale.setScalar(1)
    }
    currentZoomRef.current = 1.0
    if (zoomScaleRef) zoomScaleRef.current = 1.0
    if (spinDeltaRef) {
      spinDeltaRef.current.yaw = 0
      spinDeltaRef.current.pitch = 0
    }
    if (spinVelocityRef) {
      spinVelocityRef.current.vx = 0
      spinVelocityRef.current.vy = 0
    }
  }, [mode, zoomScaleRef, spinDeltaRef, spinVelocityRef])

  useFrame(({ camera }, delta) => {
    const group = spinGroupRef.current
    if (!group?.quaternion || !group?.scale) return

    if (!isExpanded) {
      if (
        Math.abs(group.quaternion.x) > 0.0001 ||
        Math.abs(group.quaternion.y) > 0.0001 ||
        Math.abs(group.quaternion.z) > 0.0001
      ) {
        group.quaternion.identity()
      }
      if (Math.abs(currentZoomRef.current - 1.0) > 0.0005) {
        currentZoomRef.current = 1.0
        group.scale.setScalar(1)
      }
      return
    }

    let dYaw = 0
    let dPitch = 0
    if (spinDeltaRef) {
      dYaw += spinDeltaRef.current.yaw
      dPitch += spinDeltaRef.current.pitch
      spinDeltaRef.current.yaw = 0
      spinDeltaRef.current.pitch = 0
    }

    if (spinVelocityRef) {
      if (isPaused) {
        spinVelocityRef.current.vx = 0
        spinVelocityRef.current.vy = 0
      } else if (!isDraggingSpinRef?.current) {
        dYaw += spinVelocityRef.current.vx * delta
        dPitch += spinVelocityRef.current.vy * delta
        const decay = Math.pow(0.92, delta * 60)
        spinVelocityRef.current.vx *= decay
        spinVelocityRef.current.vy *= decay
        if (Math.abs(spinVelocityRef.current.vx) < 0.0005) spinVelocityRef.current.vx = 0
        if (Math.abs(spinVelocityRef.current.vy) < 0.0005) spinVelocityRef.current.vy = 0
      }
    }

    if (Math.abs(dYaw) > 1e-6) {
      scratchDeltaQuat.setFromAxisAngle(scratchWorldUp, dYaw)
      group.quaternion.premultiply(scratchDeltaQuat)
    }

    if (Math.abs(dPitch) > 1e-6) {
      scratchCamRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize()
      scratchDeltaQuat.setFromAxisAngle(scratchCamRight, dPitch)
      group.quaternion.premultiply(scratchDeltaQuat)
    }

    const targetZoom = zoomScaleRef ? zoomScaleRef.current : 1.0
    if (Math.abs(currentZoomRef.current - targetZoom) > 0.0005) {
      currentZoomRef.current = THREE.MathUtils.damp(currentZoomRef.current, targetZoom, 18, delta)
      if (Math.abs(currentZoomRef.current - targetZoom) <= 0.0005) {
        currentZoomRef.current = targetZoom
      }
      group.scale.setScalar(currentZoomRef.current)
    }
  })

  const renderMenu = () => {
    if (mode !== 'halo' && mode in PARAM_MENU_COMPONENTS) {
      const ActiveMenu = PARAM_MENU_COMPONENTS[mode] as React.ComponentType<
        TopologyMenuSharedProps<typeof mode>
      >
      return (
        <ActiveMenu
          isExpanded={isExpanded}
          onSelect={onSelect}
          isGlitching={isGlitching}
          isPaused={isPaused}
          theme={theme}
          params={params[mode]}
        />
      )
    }

    return (
      <HaloMenuRing
        isExpanded={isExpanded}
        onSelect={onSelect}
        isGlitching={isGlitching}
        isPaused={isPaused}
        theme={theme}
        speed={params.halo.speed}
        radiusScale={params.halo.radius}
        debugRing={params.halo.showGuide}
        tilt={params.halo.tilt}
        yaw={params.halo.yaw}
        guideWidth={params.halo.guideWidth}
        guideStyle={params.halo.guideStyle}
        params={params.halo}
      />
    )
  }

  return (
    <group ref={spinGroupRef} data-testid="home-spin-group">
      {renderMenu()}
    </group>
  )
}
