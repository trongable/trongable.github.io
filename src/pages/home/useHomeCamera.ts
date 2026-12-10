import { useState, useEffect, useRef, useCallback } from 'react'
import type { CameraElevation } from '@/context/DebugDistanceContext'
import type { CameraAngles } from '@/features/scene/cameraMath'
import {
  getElevationDefaults,
  parseInitialCameraAngles,
} from '@/pages/home/homeCameraMath'

/**
 * Manages home scene camera orbit angles, URL query param hydration,
 * elevation preset synchronization, and camera angle reset.
 */
export function useHomeCamera(
  cameraElevation: CameraElevation,
  queryParams: Record<string, string>
) {
  const [cameraAngles, setCameraAngles] = useState<CameraAngles>(() =>
    parseInitialCameraAngles(cameraElevation, queryParams)
  )

  const cameraAnglesRef = useRef(cameraAngles)
  useEffect(() => {
    cameraAnglesRef.current = cameraAngles
  }, [cameraAngles])

  const prevElevationRef = useRef(cameraElevation)
  useEffect(() => {
    if (prevElevationRef.current !== cameraElevation) {
      prevElevationRef.current = cameraElevation
      const { pitch, distance } = getElevationDefaults(cameraElevation)
      setCameraAngles((prev) => ({ ...prev, pitch, distance }))
    }
  }, [cameraElevation])

  const handleResetCameraAngles = useCallback(() => {
    const { pitch, distance } = getElevationDefaults(cameraElevation)
    setCameraAngles({ yaw: 0, pitch, distance })
  }, [cameraElevation])

  return {
    cameraAngles,
    setCameraAngles,
    cameraAnglesRef,
    handleResetCameraAngles,
  }
}
