import React from 'react'
import type { CameraAngles } from '@/features/scene/cameraMath'
import {
  DEFAULT_CAMERA_ANGLES,
  formatSignedDegrees,
  updateCameraOrbitAngle,
} from '@/features/tuner/cameraOrbitPresets'
import { CameraOrbitPresetButtons } from '@/features/tuner/CameraOrbitPresetButtons'
import { TunerSlider } from '@/features/tuner/TunerControls'

const ORBIT_HEADER_CLS = 'flex justify-between mb-0.5 text-[10px] font-mono'
const ORBIT_VALUE_CLS = 'text-[var(--theme-primary)] font-bold'
const ORBIT_INPUT_CLS =
  'w-full accent-[var(--theme-primary)] cursor-pointer h-1 bg-[var(--theme-primary)]/20 rounded-lg appearance-none'

interface TunerCameraOrbitSectionProps {
  isPaused: boolean
  cameraAngles?: CameraAngles
  onCameraAnglesChange?: (angles: CameraAngles) => void
  onResetCameraAngles?: () => void
}

/**
 * 360° Camera Orbit Inspection drawer inside the Tuner Geometry tab.
 */
export const TunerCameraOrbitSection: React.FC<TunerCameraOrbitSectionProps> = ({
  isPaused,
  cameraAngles,
  onCameraAnglesChange,
  onResetCameraAngles,
}) => {
  const updateAngle = (patch: Partial<CameraAngles>) => {
    onCameraAnglesChange?.(updateCameraOrbitAngle(cameraAngles, patch))
  }

  return (
    <div
      data-testid="camera-orbit-inspection-drawer"
      className={`p-2.5 rounded border mb-3 transition-colors ${
        isPaused
          ? 'border-[#10b981]/50 bg-[#10b981]/5 shadow-sm'
          : 'border-[var(--theme-primary)]/20 bg-[var(--theme-primary)]/5'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold opacity-90">Camera Orbit Inspection</span>
          {isPaused && (
            <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-[#10b981] text-white">
              PAUSED
            </span>
          )}
        </div>
        <button
          type="button"
          data-testid="reset-camera-angles"
          onClick={onResetCameraAngles}
          className="text-[9px] uppercase tracking-wider opacity-60 hover:opacity-100 hover:text-[var(--theme-highlight)] cursor-pointer"
          title="Reset camera angles to default view"
        >
          ↺ reset
        </button>
      </div>

      <TunerSlider
        label="Yaw (Azimuth)"
        valueDisplay={formatSignedDegrees(cameraAngles?.yaw, '0°')}
        dataTestId="slider-yaw"
        containerClassName="mb-2"
        headerClassName={ORBIT_HEADER_CLS}
        labelClassName="opacity-70"
        valueClassName={ORBIT_VALUE_CLS}
        inputClassName={ORBIT_INPUT_CLS}
        min="-180"
        max="180"
        step="1"
        value={cameraAngles?.yaw ?? DEFAULT_CAMERA_ANGLES.yaw}
        onChange={(yaw) => updateAngle({ yaw })}
      />

      <TunerSlider
        label="Pitch (Elevation)"
        valueDisplay={formatSignedDegrees(cameraAngles?.pitch, '25°')}
        dataTestId="slider-pitch"
        containerClassName="mb-2"
        headerClassName={ORBIT_HEADER_CLS}
        labelClassName="opacity-70"
        valueClassName={ORBIT_VALUE_CLS}
        inputClassName={ORBIT_INPUT_CLS}
        min="-85"
        max="85"
        step="1"
        value={cameraAngles?.pitch ?? DEFAULT_CAMERA_ANGLES.pitch}
        onChange={(pitch) => updateAngle({ pitch })}
      />

      <TunerSlider
        label="Distance (Zoom)"
        valueDisplay={
          cameraAngles?.distance !== undefined ? `${cameraAngles.distance.toFixed(1)}x` : '6.0x'
        }
        dataTestId="slider-distance"
        containerClassName="mb-2"
        headerClassName={ORBIT_HEADER_CLS}
        labelClassName="opacity-70"
        valueClassName={ORBIT_VALUE_CLS}
        inputClassName={ORBIT_INPUT_CLS}
        min="2.5"
        max="12.0"
        step="0.1"
        value={cameraAngles?.distance ?? DEFAULT_CAMERA_ANGLES.distance}
        onChange={(distance) => updateAngle({ distance })}
      />

      <div className="flex gap-1 pt-1 border-t border-[var(--theme-primary)]/10 text-[9px] font-mono">
        <CameraOrbitPresetButtons
          cameraAngles={cameraAngles}
          onCameraAnglesChange={onCameraAnglesChange}
        />
      </div>
    </div>
  )
}
