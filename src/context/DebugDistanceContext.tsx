import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import {
  readStoredBoolean,
  readStoredEnum,
  safeSetStorageItem as writeStoredSetting,
} from '@/utils/storageUtils'

export const DEBUG_DISTANCE_STORAGE_KEY = 'trongngyn_debug_distance'
export const DEBUG_DISTANCE_METRIC_KEY = 'trongngyn_debug_distance_metric'
export const DEBUG_DISTANCE_COORDS_KEY = 'trongngyn_debug_distance_coords'
export const DEBUG_DISTANCE_FRAME_KEY = 'trongngyn_debug_distance_coord_frame'
export const DEBUG_DISTANCE_ELEVATION_KEY = 'trongngyn_camera_elevation'

export type DistanceMetric = 'euclid' | 'depth'
export type CoordFrame = 'view' | 'world'
export type CameraElevation = 'elevated' | 'eye-level'

function isPairValue<T extends string>(pair: readonly [T, T], val: string | null): val is T {
  return val === pair[0] || val === pair[1]
}

export interface DebugDistanceContextValue {
  showDistance: boolean
  setShowDistance: (show: boolean) => void
  toggleDistance: () => void
  distanceMetric: DistanceMetric
  setDistanceMetric: (metric: DistanceMetric) => void
  toggleDistanceMetric: () => void
  showCoordinates: boolean
  setShowCoordinates: (show: boolean) => void
  toggleCoordinates: () => void
  coordFrame: CoordFrame
  setCoordFrame: (frame: CoordFrame) => void
  toggleCoordFrame: () => void
  cameraElevation: CameraElevation
  setCameraElevation: (elevation: CameraElevation) => void
  toggleCameraElevation: () => void
}

const DebugDistanceContext = createContext<DebugDistanceContextValue>({
  showDistance: false,
  setShowDistance: () => {},
  toggleDistance: () => {},
  distanceMetric: 'euclid',
  setDistanceMetric: () => {},
  toggleDistanceMetric: () => {},
  showCoordinates: true,
  setShowCoordinates: () => {},
  toggleCoordinates: () => {},
  coordFrame: 'view',
  setCoordFrame: () => {},
  toggleCoordFrame: () => {},
  cameraElevation: 'elevated',
  setCameraElevation: () => {},
  toggleCameraElevation: () => {},
})

function usePersistedSetting<T>(
  storageKey: string,
  readInitial: () => T,
  serialize: (val: T) => string,
  toggle: (prev: T) => T
): [T, (val: T) => void, () => void, React.Dispatch<React.SetStateAction<T>>] {
  const [value, setState] = useState<T>(readInitial)

  const setValue = useCallback(
    (next: T) => {
      setState(next)
      writeStoredSetting(storageKey, serialize(next))
    },
    [storageKey, serialize]
  )

  const toggleValue = useCallback(() => {
    setState((prev) => {
      const next = toggle(prev)
      writeStoredSetting(storageKey, serialize(next))
      return next
    })
  }, [storageKey, serialize, toggle])

  return [value, setValue, toggleValue, setState]
}

const serializeBoolean = (val: boolean) => String(val)
const toggleBoolean = (prev: boolean) => !prev
const serializeIdentity = <T extends string>(val: T) => val

function usePersistedBooleanSetting(
  initial: boolean | undefined,
  queryKeys: string[],
  storageKey: string,
  fallback: boolean
): [boolean, (val: boolean) => void, () => void, React.Dispatch<React.SetStateAction<boolean>>] {
  return usePersistedSetting(
    storageKey,
    () => readStoredBoolean(initial, queryKeys, storageKey, fallback),
    serializeBoolean,
    toggleBoolean
  )
}

function usePersistedBinaryEnum<T extends string>(
  initial: T | undefined,
  pair: readonly [T, T],
  queryKeys: string[],
  storageKey: string,
  fallback: T
): [T, (val: T) => void, () => void, React.Dispatch<React.SetStateAction<T>>] {
  const togglePair = useCallback((prev: T) => (prev === pair[0] ? pair[1] : pair[0]), [pair])
  return usePersistedSetting(
    storageKey,
    () => readStoredEnum(initial, pair, queryKeys, storageKey, fallback),
    serializeIdentity,
    togglePair
  )
}

const METRIC_PAIR: readonly [DistanceMetric, DistanceMetric] = ['euclid', 'depth']
const FRAME_PAIR: readonly [CoordFrame, CoordFrame] = ['view', 'world']
const ELEVATION_PAIR: readonly [CameraElevation, CameraElevation] = ['elevated', 'eye-level']

export const DebugDistanceProvider: React.FC<{
  children: React.ReactNode
  initialShow?: boolean
  initialMetric?: DistanceMetric
  initialShowCoords?: boolean
  initialFrame?: CoordFrame
  initialElevation?: CameraElevation
}> = ({
  children,
  initialShow,
  initialMetric,
  initialShowCoords,
  initialFrame,
  initialElevation,
}) => {
  const [showDistance, setShowDistance, toggleDistance, setShowDistanceState] =
    usePersistedBooleanSetting(initialShow, ['dist', 'debugDistance'], DEBUG_DISTANCE_STORAGE_KEY, false)

  const [distanceMetric, setDistanceMetric, toggleDistanceMetric, setDistanceMetricState] =
    usePersistedBinaryEnum(initialMetric, METRIC_PAIR, ['metric', 'distMetric'], DEBUG_DISTANCE_METRIC_KEY, 'euclid')

  const [showCoordinates, setShowCoordinates, toggleCoordinates, setShowCoordinatesState] =
    usePersistedBooleanSetting(initialShowCoords, ['coords', 'xyz'], DEBUG_DISTANCE_COORDS_KEY, true)

  const [coordFrame, setCoordFrame, toggleCoordFrame, setCoordFrameState] =
    usePersistedBinaryEnum(initialFrame, FRAME_PAIR, ['frame', 'coordFrame'], DEBUG_DISTANCE_FRAME_KEY, 'view')

  const [cameraElevation, setCameraElevation, toggleCameraElevation, setCameraElevationState] =
    usePersistedBinaryEnum(
      initialElevation,
      ELEVATION_PAIR,
      ['elevation', 'camera'],
      DEBUG_DISTANCE_ELEVATION_KEY,
      'elevated'
    )

  // Keep in sync with storage across tabs/windows
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEBUG_DISTANCE_STORAGE_KEY && e.newValue !== null) {
        setShowDistanceState(e.newValue === 'true')
      }
      if (e.key === DEBUG_DISTANCE_METRIC_KEY && isPairValue(METRIC_PAIR, e.newValue)) {
        setDistanceMetricState(e.newValue)
      }
      if (e.key === DEBUG_DISTANCE_COORDS_KEY && e.newValue !== null) {
        setShowCoordinatesState(e.newValue === 'true')
      }
      if (e.key === DEBUG_DISTANCE_FRAME_KEY && isPairValue(FRAME_PAIR, e.newValue)) {
        setCoordFrameState(e.newValue)
      }
      if (e.key === DEBUG_DISTANCE_ELEVATION_KEY && isPairValue(ELEVATION_PAIR, e.newValue)) {
        setCameraElevationState(e.newValue)
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [
    setShowDistanceState,
    setDistanceMetricState,
    setShowCoordinatesState,
    setCoordFrameState,
    setCameraElevationState,
  ])

  const value = useMemo(
    () => ({
      showDistance,
      setShowDistance,
      toggleDistance,
      distanceMetric,
      setDistanceMetric,
      toggleDistanceMetric,
      showCoordinates,
      setShowCoordinates,
      toggleCoordinates,
      coordFrame,
      setCoordFrame,
      toggleCoordFrame,
      cameraElevation,
      setCameraElevation,
      toggleCameraElevation,
    }),
    [
      showDistance,
      setShowDistance,
      toggleDistance,
      distanceMetric,
      setDistanceMetric,
      toggleDistanceMetric,
      showCoordinates,
      setShowCoordinates,
      toggleCoordinates,
      coordFrame,
      setCoordFrame,
      toggleCoordFrame,
      cameraElevation,
      setCameraElevation,
      toggleCameraElevation,
    ]
  )

  return (
    <DebugDistanceContext.Provider value={value}>
      {children}
    </DebugDistanceContext.Provider>
  )
}

export const useDebugDistance = (): DebugDistanceContextValue => {
  return useContext(DebugDistanceContext)
}
