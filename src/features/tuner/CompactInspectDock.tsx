import React from 'react'
import type { CameraAngles } from '@/features/scene/cameraMath'
import {
  DEFAULT_CAMERA_ANGLES,
  formatSignedDegrees,
  updateCameraOrbitAngle,
} from '@/features/tuner/cameraOrbitPresets'
import { CameraOrbitPresetButtons } from '@/features/tuner/CameraOrbitPresetButtons'
import { TunerSlider } from '@/features/tuner/TunerControls'

interface CompactInspectDockProps {
  cameraAngles?: CameraAngles
  onCameraAnglesChange?: (angles: CameraAngles) => void
  onResetCameraAngles?: () => void
}

const COMPACT_HEADER_CLS = 'flex justify-between text-[9px] font-mono mb-0.5'
const COMPACT_VALUE_CLS = 'text-[var(--theme-primary)] font-bold'
const COMPACT_INPUT_CLS =
  'w-full accent-[var(--theme-primary)] cursor-pointer h-1 bg-[var(--theme-primary)]/20 rounded-lg appearance-none'

/**
 * Floating compact orbit inspection dock shown above the HUD pill when paused
 * and the main Tuner drawer is collapsed.
 */
export const CompactInspectDock: React.FC<CompactInspectDockProps> = ({
  cameraAngles,
  onCameraAnglesChange,
  onResetCameraAngles,
}) => (
  <div
    data-testid="compact-inspection-dock"
    className="mb-2 p-2.5 rounded-xl border border-[#10b981]/40 bg-[#1c1b22]/95 backdrop-blur-md shadow-2xl w-64 text-left pointer-events-auto"
  >
    <div className="flex items-center justify-between mb-2 pb-1 border-b border-[#10b981]/20">
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-bold text-[#10b981] uppercase tracking-wider">
          Inspect Orbit
        </span>
        <span className="text-[9px] font-mono opacity-60">Paused</span>
      </div>
      <button
        type="button"
        data-testid="compact-reset-btn"
        onClick={onResetCameraAngles}
        className="text-[9px] uppercase tracking-wider text-[var(--theme-primary)] opacity-70 hover:opacity-100 cursor-pointer"
        title="Reset camera angles"
      >
        ↺ reset
      </button>
    </div>

    <TunerSlider
      label="Yaw"
      valueDisplay={formatSignedDegrees(cameraAngles?.yaw, '0°')}
      dataTestId="compact-slider-yaw"
      containerClassName="mb-1.5"
      headerClassName={COMPACT_HEADER_CLS}
      labelClassName="opacity-70"
      valueClassName={COMPACT_VALUE_CLS}
      inputClassName={COMPACT_INPUT_CLS}
      min="-180"
      max="180"
      step="1"
      value={cameraAngles?.yaw ?? DEFAULT_CAMERA_ANGLES.yaw}
      onChange={(yaw) => onCameraAnglesChange?.(updateCameraOrbitAngle(cameraAngles, { yaw }))}
    />

    <TunerSlider
      label="Pitch"
      valueDisplay={formatSignedDegrees(cameraAngles?.pitch, '25°')}
      dataTestId="compact-slider-pitch"
      containerClassName="mb-1.5"
      headerClassName={COMPACT_HEADER_CLS}
      labelClassName="opacity-70"
      valueClassName={COMPACT_VALUE_CLS}
      inputClassName={COMPACT_INPUT_CLS}
      min="-85"
      max="85"
      step="1"
      value={cameraAngles?.pitch ?? DEFAULT_CAMERA_ANGLES.pitch}
      onChange={(pitch) => onCameraAnglesChange?.(updateCameraOrbitAngle(cameraAngles, { pitch }))}
    />

    <div className="flex gap-1 pt-1 text-[8px] font-mono">
      <CameraOrbitPresetButtons
        compact={true}
        cameraAngles={cameraAngles}
        onCameraAnglesChange={onCameraAnglesChange}
      />
    </div>
  </div>
)
