import React from 'react'
import type { DistanceMetric, CoordFrame, CameraElevation } from '@/context/DebugDistanceContext'

interface TelemetryOption<T extends string> {
  id: T
  label: string
  testId: string
  title: string
}

const METRIC_OPTIONS: readonly TelemetryOption<DistanceMetric>[] = [
  {
    id: 'euclid',
    label: 'Euclid (d:)',
    testId: 'metric-euclid',
    title: 'Radial 3D Euclidean distance (d: X.XX)',
  },
  {
    id: 'depth',
    label: 'View Depth (z:)',
    testId: 'metric-depth',
    title: 'Camera view-plane perpendicular depth (z: X.XX)',
  },
]

const COORD_FRAME_OPTIONS: readonly TelemetryOption<CoordFrame>[] = [
  {
    id: 'view',
    label: 'View (Screen)',
    testId: 'frame-view',
    title: 'Screen View Space: Screen-relative coordinates (x: right, y: up, z: front)',
  },
  {
    id: 'world',
    label: 'World (Global)',
    testId: 'frame-world',
    title: 'World Space: Global manifold coordinates (x, y, z)',
  },
]

const CAMERA_ELEVATION_OPTIONS: readonly TelemetryOption<CameraElevation>[] = [
  {
    id: 'elevated',
    label: 'Elevated (25°)',
    testId: 'elevation-elevated',
    title: 'Elevated (25° downward pitch): [0, 2.55, 5.45] looking down at scene origin',
  },
  {
    id: 'eye-level',
    label: 'Eye-Level (0°)',
    testId: 'elevation-eye-level',
    title: 'Eye-Level (0° pitch): Pure horizontal perspective [0, 0, 6.0] eliminating vertical elevation skew',
  },
]

function TelemetryOptionRow<T extends string>({
  label,
  options,
  activeValue,
  onSelect,
  rowClassName = 'mt-1.5 pt-1.5',
}: {
  label: string
  options: readonly TelemetryOption<T>[]
  activeValue: T
  onSelect: (value: T) => void
  rowClassName?: string
}) {
  return (
    <div
      className={`flex items-center justify-between ${rowClassName} border-t border-[var(--theme-primary)]/10 text-[9px]`}
    >
      <span className="opacity-70">{label}</span>
      <div className="flex gap-1">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            data-testid={opt.testId}
            onClick={() => onSelect(opt.id)}
            className={`px-2 py-0.5 rounded text-[9px] font-mono transition-colors cursor-pointer ${
              activeValue === opt.id
                ? 'bg-[var(--theme-primary)] text-[#1c1b22] font-bold'
                : 'border border-[var(--theme-primary)]/30 opacity-60 hover:opacity-100'
            }`}
            title={opt.title}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

interface TunerTelemetrySectionProps {
  activeShowDistance: boolean
  onToggleDistance: () => void
  activeDistanceMetric: DistanceMetric
  onSetMetric: (metric: DistanceMetric) => void
  activeShowCoords: boolean
  onToggleCoords: () => void
  activeCoordFrame: CoordFrame
  onSetCoordFrame: (frame: CoordFrame) => void
  activeCameraElevation: CameraElevation
  onSetCameraElevation: (elevation: CameraElevation) => void
}

/**
 * Debug Telemetry HUD controls: distance labels toggle, metric, XYZ coordinates,
 * coordinate frame, and camera elevation presets.
 */
export const TunerTelemetrySection: React.FC<TunerTelemetrySectionProps> = ({
  activeShowDistance,
  onToggleDistance,
  activeDistanceMetric,
  onSetMetric,
  activeShowCoords,
  onToggleCoords,
  activeCoordFrame,
  onSetCoordFrame,
  activeCameraElevation,
  onSetCameraElevation,
}) => (
  <div className="mb-3 pt-2.5 border-t border-[var(--theme-primary)]/20">
    <div className="flex items-center justify-between">
      <div>
        <span className="font-semibold uppercase tracking-wider text-[10px] block">
          Distance Labels (HUD)
        </span>
        <span className="text-[9px] opacity-60">Show camera distance above objects</span>
      </div>
      <button
        type="button"
        data-testid="toggle-distance-labels"
        onClick={onToggleDistance}
        className={`px-2.5 py-1 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
          activeShowDistance
            ? 'bg-[var(--theme-primary)] text-[#1c1b22]'
            : 'border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)]'
        }`}
      >
        {activeShowDistance ? 'ON' : 'OFF'}
      </button>
    </div>

    {activeShowDistance && (
      <>
        <TelemetryOptionRow
          label="Metric:"
          options={METRIC_OPTIONS}
          activeValue={activeDistanceMetric}
          onSelect={onSetMetric}
          rowClassName="mt-2 pt-1.5"
        />

        <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-[var(--theme-primary)]/10 text-[9px]">
          <span className="opacity-70">Coords (XYZ):</span>
          <button
            type="button"
            data-testid="toggle-coords"
            onClick={onToggleCoords}
            className={`px-2 py-0.5 rounded text-[9px] font-mono transition-colors cursor-pointer ${
              activeShowCoords
                ? 'bg-[var(--theme-primary)] text-[#1c1b22] font-bold'
                : 'border border-[var(--theme-primary)]/30 opacity-60 hover:opacity-100'
            }`}
            title="Display real-time 3D (x, y, z) coordinates"
          >
            {activeShowCoords ? 'ON' : 'OFF'}
          </button>
        </div>

        {activeShowCoords && (
          <TelemetryOptionRow
            label="Coord Frame:"
            options={COORD_FRAME_OPTIONS}
            activeValue={activeCoordFrame}
            onSelect={onSetCoordFrame}
          />
        )}

        <TelemetryOptionRow
          label="Camera Angle:"
          options={CAMERA_ELEVATION_OPTIONS}
          activeValue={activeCameraElevation}
          onSelect={onSetCameraElevation}
        />
      </>
    )}
  </div>
)
