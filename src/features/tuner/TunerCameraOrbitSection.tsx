import React from 'react'
import type { CameraAngles } from '@/features/scene/cameraMath'
import {
  CAMERA_ORBIT_PRESETS,
  applyCameraOrbitPreset,
  formatSignedDegrees,
  updateCameraOrbitAngle,
} from '@/features/tuner/cameraOrbitPresets'

export const CameraOrbitPresetButtons: React.FC<{
  cameraAngles?: CameraAngles
  onCameraAnglesChange?: (angles: CameraAngles) => void
  compact?: boolean
}> = ({ cameraAngles, onCameraAnglesChange, compact = false }) => (
  <>
    {CAMERA_ORBIT_PRESETS.map((preset) => {
      const testId = compact ? preset.compactTestId : preset.testId
      return (
        <button
          key={testId}
          type="button"
          data-testid={testId}
          onClick={() =>
            onCameraAnglesChange?.(applyCameraOrbitPreset(cameraAngles, preset))
          }
          className="flex-1 py-0.5 rounded border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)] cursor-pointer text-center"
          title={compact ? undefined : preset.title}
        >
          {preset.label}
        </button>
      )
    })}
  </>
)

interface OrbitSliderRowProps {
  label: string
  valueDisplay: string
  testId: string
  min: string
  max: string
  step: string
  value: number
  onChange: (value: number) => void
}

function OrbitSliderRow({
  label,
  valueDisplay,
  testId,
  min,
  max,
  step,
  value,
  onChange,
}: OrbitSliderRowProps) {
  return (
    <div className="mb-2">
      <div className="flex justify-between mb-0.5 text-[10px] font-mono">
        <span className="opacity-70">{label}</span>
        <span className="text-[var(--theme-primary)] font-bold">{valueDisplay}</span>
      </div>
      <input
        type="range"
        data-testid={testId}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[var(--theme-primary)] cursor-pointer h-1 bg-[var(--theme-primary)]/20 rounded-lg appearance-none"
      />
    </div>
  )
}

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

      <OrbitSliderRow
        label="Yaw (Azimuth)"
        valueDisplay={formatSignedDegrees(cameraAngles?.yaw, '0°')}
        testId="slider-yaw"
        min="-180"
        max="180"
        step="1"
        value={cameraAngles?.yaw ?? 0}
        onChange={(yaw) => updateAngle({ yaw })}
      />

      <OrbitSliderRow
        label="Pitch (Elevation)"
        valueDisplay={formatSignedDegrees(cameraAngles?.pitch, '25°')}
        testId="slider-pitch"
        min="-85"
        max="85"
        step="1"
        value={cameraAngles?.pitch ?? 25.07}
        onChange={(pitch) => updateAngle({ pitch })}
      />

      <OrbitSliderRow
        label="Distance (Zoom)"
        valueDisplay={
          cameraAngles?.distance !== undefined ? `${cameraAngles.distance.toFixed(1)}x` : '6.0x'
        }
        testId="slider-distance"
        min="2.5"
        max="12.0"
        step="0.1"
        value={cameraAngles?.distance ?? 6.017}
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
