import React from 'react'
import type { CameraAngles } from '@/features/scene/cameraMath'
import { CAMERA_ORBIT_PRESETS, applyCameraOrbitPreset } from '@/features/tuner/cameraOrbitPresets'

interface CameraOrbitPresetButtonsProps {
  cameraAngles?: CameraAngles
  onCameraAnglesChange?: (angles: CameraAngles) => void
  compact?: boolean
}

/**
 * Quick camera orbit preset buttons (Front / Side / Top) shared between
 * `TunerCameraOrbitSection` and `CompactInspectDock`.
 */
export const CameraOrbitPresetButtons: React.FC<CameraOrbitPresetButtonsProps> = ({
  cameraAngles,
  onCameraAnglesChange,
  compact = false,
}) => (
  <>
    {CAMERA_ORBIT_PRESETS.map((preset) => {
      const testId = compact ? preset.compactTestId : preset.testId
      return (
        <button
          key={testId}
          type="button"
          data-testid={testId}
          onClick={() => onCameraAnglesChange?.(applyCameraOrbitPreset(cameraAngles, preset))}
          className="flex-1 py-0.5 rounded border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)] cursor-pointer text-center"
          title={compact ? undefined : preset.title}
        >
          {preset.label}
        </button>
      )
    })}
  </>
)
