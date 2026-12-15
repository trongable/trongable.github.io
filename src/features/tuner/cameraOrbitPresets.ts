import type { CameraAngles } from '@/features/scene/cameraMath'

export const DEFAULT_CAMERA_ANGLES: CameraAngles = {
  yaw: 0,
  pitch: 25.07,
  distance: 6.017,
}

export interface CameraOrbitPreset {
  label: string
  testId: string
  compactTestId: string
  title: string
  yaw: number
  pitch: number
}

export const CAMERA_ORBIT_PRESETS: readonly CameraOrbitPreset[] = [
  {
    label: 'Front',
    testId: 'preset-front',
    compactTestId: 'compact-preset-front',
    title: 'Front Eye-Level (Yaw 0°, Pitch 0°)',
    yaw: 0,
    pitch: 0,
  },
  {
    label: 'Side',
    testId: 'preset-side',
    compactTestId: 'compact-preset-side',
    title: 'Side Profile (Yaw 90°, Pitch 0°)',
    yaw: 90,
    pitch: 0,
  },
  {
    label: 'Top',
    testId: 'preset-top',
    compactTestId: 'compact-preset-top',
    title: 'Top Birds-Eye (Pitch 85°)',
    yaw: 0,
    pitch: 85,
  },
]

export function formatSignedDegrees(value: number | undefined, fallback: string): string {
  if (value === undefined) return fallback
  return `${value > 0 ? '+' : ''}${value.toFixed(0)}°`
}

export function updateCameraOrbitAngle(
  current: CameraAngles | undefined,
  patch: Partial<CameraAngles>
): CameraAngles {
  return {
    ...(current ?? DEFAULT_CAMERA_ANGLES),
    ...patch,
  }
}

export function applyCameraOrbitPreset(
  current: CameraAngles | undefined,
  preset: Pick<CameraOrbitPreset, 'yaw' | 'pitch'>
): CameraAngles {
  return {
    yaw: preset.yaw,
    pitch: preset.pitch,
    distance: current?.distance ?? 6.0,
  }
}
