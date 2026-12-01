import React from 'react'
import {
  GeometryMode,
  GEOMETRY_MODES,
  AllGeometryParams,
} from '@/features/topologies/config/geometryConfig'
import { AngelContainerStyle, ANGEL_CONTAINER_STYLES } from '@/features/angel/AngelContainerContext'
import type { DistanceMetric, CoordFrame, CameraElevation } from '@/context/DebugDistanceContext'
import type { CameraAngles } from '@/features/scene/SceneContainer'
import { TopologyParamControls } from '@/features/tuner/TopologyParamControls'
import { TunerTelemetrySection } from '@/features/tuner/TunerTelemetrySection'
import { TunerCameraOrbitSection } from '@/features/tuner/TunerCameraOrbitSection'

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
    <div className="grid grid-cols-4 gap-1.5 mb-3">
      {GEOMETRY_MODES.map((mode) => {
        const isActive = mode.id === activeMode
        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => onModeChange(mode.id)}
            className={`px-1.5 py-1 text-[10px] rounded transition-colors cursor-pointer text-center truncate ${
              isActive
                ? 'bg-[var(--theme-primary)] text-[#1c1b22] font-semibold'
                : 'border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)]'
            }`}
            title={mode.name}
          >
            {mode.label}
          </button>
        )
      })}
    </div>

    {/* Angel 3D Container Selector */}
    <div className="mb-3 pt-2.5 border-t border-[var(--theme-primary)]/20">
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-semibold uppercase tracking-wider text-[10px]">
          Angel 3D Container
        </span>
        <span className="text-[10px] opacity-70 lowercase">{activeAngelContainer}</span>
      </div>
      <div className="grid grid-cols-3 gap-1 text-[10px]">
        {ANGEL_CONTAINER_STYLES.map((style) => {
          const isContainerActive = activeAngelContainer === style.id
          return (
            <button
              key={style.id}
              type="button"
              data-testid={`angel-container-${style.id}`}
              onClick={() => onContainerChange(style.id)}
              className={`px-1 py-1 rounded transition-colors cursor-pointer text-center truncate capitalize ${
                isContainerActive
                  ? 'bg-[var(--theme-primary)] text-[#1c1b22] font-semibold'
                  : 'border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)]'
              }`}
              title={style.description}
            >
              {style.label}
            </button>
          )
        })}
      </div>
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
