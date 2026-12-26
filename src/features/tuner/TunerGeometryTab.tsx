import React from 'react'
import {
  GeometryMode,
  GEOMETRY_MODES,
  AllGeometryParams,
} from '@/features/topologies/config/geometryConfig'
import { AngelContainerStyle, ANGEL_CONTAINER_STYLES } from '@/features/angel/data/angelContainerMeta'
import type { DistanceMetric, CoordFrame, CameraElevation } from '@/context/DebugDistanceContext'
import type { CameraAngles } from '@/features/scene/cameraMath'
import { TopologyParamControls } from '@/features/tuner/TopologyParamControls'
import { TunerTelemetrySection } from '@/features/tuner/TunerTelemetrySection'
import { TunerCameraOrbitSection } from '@/features/tuner/TunerCameraOrbitSection'
import { TunerStyleGrid } from '@/features/tuner/TunerControls'

interface TunerGeometryTabProps {
  activeMode: GeometryMode
  currentMetaName: string
  onModeChange: (mode: GeometryMode) => void
  params: AllGeometryParams
  onParamChange: <M extends GeometryMode, K extends keyof AllGeometryParams[M]>(
    mode: M,
    key: K,
    val: AllGeometryParams[M][K]
  ) => void
  onResetParams: (mode: GeometryMode) => void
  activeAngelContainer: AngelContainerStyle
  onContainerChange: (style: AngelContainerStyle) => void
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
  isPaused: boolean
  cameraAngles?: CameraAngles
  onCameraAnglesChange?: (angles: CameraAngles) => void
  onResetCameraAngles?: () => void
}

const GEOMETRY_MODE_OPTIONS = GEOMETRY_MODES.map((mode) => ({
  id: mode.id,
  label: mode.label,
  title: mode.name,
}))

const ANGEL_CONTAINER_OPTIONS = ANGEL_CONTAINER_STYLES.map((style) => ({
  id: style.id,
  label: style.label,
  title: style.description,
  testId: `angel-container-${style.id}`,
}))

/**
 * 3D Topologies tab: mode selector, Angel container style, telemetry HUD toggles,
 * 360° camera orbit inspection, and per-topology parameter controls.
 */
export const TunerGeometryTab: React.FC<TunerGeometryTabProps> = ({
  activeMode,
  currentMetaName,
  onModeChange,
  params,
  onParamChange,
  onResetParams,
  activeAngelContainer,
  onContainerChange,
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
  isPaused,
  cameraAngles,
  onCameraAnglesChange,
  onResetCameraAngles,
}) => (
  <div>
    {/* Direct Mode Selector Grid */}
    <TunerStyleGrid
      options={GEOMETRY_MODE_OPTIONS}
      activeValue={activeMode}
      onSelect={onModeChange}
      gridClassName="grid grid-cols-4 gap-1.5 mb-3"
      buttonClassName="px-1.5 py-1 text-[10px] rounded transition-colors cursor-pointer text-center truncate"
    />

    {/* Angel 3D Container Selector */}
    <div className="mb-3 pt-2.5 border-t border-[var(--theme-primary)]/20">
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-semibold uppercase tracking-wider text-[10px]">
          Angel 3D Container
        </span>
        <span className="text-[10px] opacity-70 lowercase">{activeAngelContainer}</span>
      </div>
      <TunerStyleGrid
        options={ANGEL_CONTAINER_OPTIONS}
        activeValue={activeAngelContainer}
        onSelect={onContainerChange}
        gridClassName="grid grid-cols-3 gap-1 text-[10px]"
        buttonClassName="px-1 py-1 rounded transition-colors cursor-pointer text-center truncate capitalize"
      />
    </div>

    <TunerTelemetrySection
      activeShowDistance={activeShowDistance}
      onToggleDistance={onToggleDistance}
      activeDistanceMetric={activeDistanceMetric}
      onSetMetric={onSetMetric}
      activeShowCoords={activeShowCoords}
      onToggleCoords={onToggleCoords}
      activeCoordFrame={activeCoordFrame}
      onSetCoordFrame={onSetCoordFrame}
      activeCameraElevation={activeCameraElevation}
      onSetCameraElevation={onSetCameraElevation}
    />

    <TunerCameraOrbitSection
      isPaused={isPaused}
      cameraAngles={cameraAngles}
      onCameraAnglesChange={onCameraAnglesChange}
      onResetCameraAngles={onResetCameraAngles}
    />

    <TopologyParamControls
      activeMode={activeMode}
      params={params}
      onParamChange={onParamChange}
    />

    {/* Dedicated Reset Button for Active Geometry */}
    <div className="pt-2.5 border-t border-[var(--theme-primary)]/20 mt-3">
      <button
        type="button"
        onClick={() => onResetParams(activeMode)}
        className="w-full py-1.5 px-3 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)]/15 text-[11px] font-semibold cursor-pointer transition-colors text-center"
      >
        ↺ Reset {currentMetaName} to Defaults
      </button>
    </div>
  </div>
)
