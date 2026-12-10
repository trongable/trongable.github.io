export {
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
