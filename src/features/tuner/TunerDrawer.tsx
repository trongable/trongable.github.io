import React from 'react'
import type { AllGeometryParams, GeometryMode } from '@/features/topologies/config/geometryConfig'
import type { AngelContainerStyle } from '@/features/angel/data/angelContainerMeta'
import type { DistanceMetric, CoordFrame, CameraElevation } from '@/context/DebugDistanceContext'
import type { CameraAngles } from '@/features/scene/cameraMath'
import type { ThemeId } from '@/context/ThemeContext'
import type { PowerMode } from '@/hooks/usePowerManager'
import type { GalleryChamberParams } from '@/features/gallery/data/galleryTunerConfig'
import type { AboutBioParams } from '@/features/about/data/aboutTunerConfig'
import type { MarblesSceneParams } from '@/features/marbles/data/marblesTunerConfig'
import type { AngelSceneParams, AngelThemeId } from '@/features/angel/data/angelTunerConfig'
import type { TunerTabId } from '@/features/tuner/tunerTypes'
import { TUNER_DOMAIN_META, TunerDomainKey } from '@/features/tuner/tunerDomainMeta'
import { TunerGalleryTab } from '@/features/tuner/TunerGalleryTab'
import { TunerAboutTab } from '@/features/tuner/TunerAboutTab'
import { TunerMarblesTab } from '@/features/tuner/TunerMarblesTab'
import { TunerAngelTab } from '@/features/tuner/TunerAngelTab'
import { TunerGeometryTab } from '@/features/tuner/TunerGeometryTab'
import { TunerVfxTab } from '@/features/tuner/TunerVfxTab'

interface TunerDrawerProps {
  domainKey: TunerDomainKey
  activeTab: TunerTabId
  setActiveTab: (tab: TunerTabId) => void
  onCloseDrawer: () => void
  isTerminalOpen: boolean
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
  galleryParams: GalleryChamberParams
  onGalleryParamChange: <K extends keyof GalleryChamberParams>(
    key: K,
    val: GalleryChamberParams[K]
  ) => void
  onResetGalleryParams: () => void
  aboutParams: AboutBioParams
  onAboutParamChange: <K extends keyof AboutBioParams>(key: K, val: AboutBioParams[K]) => void
  onResetAboutParams: () => void
  marblesParams: MarblesSceneParams
  onMarblesParamChange: <K extends keyof MarblesSceneParams>(
    key: K,
    val: MarblesSceneParams[K]
  ) => void
  onResetMarblesParams: () => void
  onRedropMarbles?: () => void
  isSkateparkActive?: boolean
  isArenaZoomed?: boolean
  onToggleSkatepark?: (active: boolean) => void
  onToggleArenaZoom?: (zoomed: boolean) => void
  onRegenerateSkatepark?: () => void
  angelParams: AngelSceneParams
  onAngelParamChange: <K extends keyof AngelSceneParams>(
    key: K,
    val: AngelSceneParams[K]
  ) => void
  onResetAngelParams: () => void
  angelThemeId?: AngelThemeId
  onAngelThemeChange?: (id: AngelThemeId) => void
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
  cameraAngles?: CameraAngles
  onCameraAnglesChange?: (angles: CameraAngles) => void
  onResetCameraAngles?: () => void
  currentThemeId: ThemeId
  onThemeChange?: (id: ThemeId) => void
  customHexInput: string
  onHexChange: (val: string) => void
  activePrimaryHex: string
  autoHighlightHex: string
  contrastRatio: number
  isThemeLocked: boolean
  onToggleThemeLock?: (locked: boolean) => void
  glitchInterval: number
  onGlitchIntervalChange?: (seconds: number) => void
  imageRate: number
  onImageRateChange?: (rate: number) => void
  powerMode: PowerMode
  onPowerModeChange?: (mode: PowerMode) => void
  targetFps: number | null
  targetDpr: number | [number, number]
  isPaused: boolean
  onTogglePause?: (paused?: boolean) => void
  onTriggerGlitch?: () => void
}

/**
 * Expanded floating parameter drawer for `Tuner`, rendering header, tab bar,
 * active scene/topology parameter controls, and global VFX settings.
 */
export const TunerDrawer: React.FC<TunerDrawerProps> = ({
  domainKey,
  activeTab,
  setActiveTab,
  onCloseDrawer,
  isTerminalOpen,
  activeMode,
  currentMetaName,
  onModeChange,
  params,
  onParamChange,
  onResetParams,
  galleryParams,
  onGalleryParamChange,
  onResetGalleryParams,
  aboutParams,
  onAboutParamChange,
  onResetAboutParams,
  marblesParams,
  onMarblesParamChange,
  onResetMarblesParams,
  onRedropMarbles,
  isSkateparkActive,
  isArenaZoomed,
  onToggleSkatepark,
  onToggleArenaZoom,
  onRegenerateSkatepark,
  angelParams,
  onAngelParamChange,
  onResetAngelParams,
  angelThemeId,
  onAngelThemeChange,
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
  cameraAngles,
  onCameraAnglesChange,
  onResetCameraAngles,
  currentThemeId,
  onThemeChange,
  customHexInput,
  onHexChange,
  activePrimaryHex,
  autoHighlightHex,
  contrastRatio,
  isThemeLocked,
  onToggleThemeLock,
  glitchInterval,
  onGlitchIntervalChange,
  imageRate,
  onImageRateChange,
  powerMode,
  onPowerModeChange,
  targetFps,
  targetDpr,
  isPaused,
  onTogglePause,
  onTriggerGlitch,
}) => {
  const domainMeta = TUNER_DOMAIN_META[domainKey]

  return (
    <div
      data-testid="geometry-tuner-drawer"
      className={`mb-3 w-84 max-w-[calc(100vw-2.5rem)] rounded-xl border border-[var(--theme-primary)]/30 bg-[#1c1b22]/95 p-4 text-xs text-[var(--theme-primary)] shadow-2xl backdrop-blur-md transition-all overflow-y-auto ${
        isTerminalOpen ? 'max-h-[calc(100dvh-9rem)]' : 'max-h-[82vh]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--theme-primary)]/20 pb-2 mb-2.5">
        <div>
          <span className="font-bold tracking-wider uppercase text-[11px]">System Tuner</span>
          <p className="text-[10px] opacity-70 mt-0.5">
            {activeTab === 'geo'
              ? domainKey === 'home'
                ? currentMetaName
                : domainMeta.geoSubtitle
              : domainMeta.vfxSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'geo' && (
            <button
              type="button"
              onClick={() => {
                const resetHandlers: Record<TunerDomainKey, (() => void) | undefined> = {
                  gallery: onResetGalleryParams,
                  about: onResetAboutParams,
                  marbles: onResetMarblesParams,
                  angel: onResetAngelParams,
                  home: activeMode ? () => onResetParams(activeMode) : undefined,
                }
                resetHandlers[domainKey]?.()
              }}
              className="text-[10px] uppercase tracking-wider opacity-60 hover:opacity-100 hover:text-[var(--theme-highlight)] cursor-pointer"
              title="Reset to default parameters"
            >
              reset
            </button>
          )}
          <button
            type="button"
            onClick={onCloseDrawer}
            className="cursor-pointer text-sm font-bold opacity-70 hover:opacity-100 px-1"
            aria-label="Close tuner"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Navigation Tab Bar */}
      <div className="flex border-b border-[var(--theme-primary)]/20 mb-3 text-[11px]">
        <button
          type="button"
          onClick={() => setActiveTab('geo')}
          className={`flex-1 py-1.5 text-center font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'geo'
              ? 'border-[var(--theme-primary)] text-[var(--theme-primary)]'
              : 'border-transparent opacity-60 hover:opacity-100'
          }`}
        >
          {domainMeta.geoTabLabel}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('vfx')}
          className={`flex-1 py-1.5 text-center font-semibold transition-colors cursor-pointer border-b-2 ${
            activeTab === 'vfx'
              ? 'border-[var(--theme-primary)] text-[var(--theme-primary)]'
              : 'border-transparent opacity-60 hover:opacity-100'
          }`}
        >
          {domainMeta.vfxTabLabel}
        </button>
      </div>

      {activeTab === 'geo' && domainKey === 'gallery' && (
        <TunerGalleryTab
          galleryParams={galleryParams}
          onGalleryParamChange={onGalleryParamChange}
          onResetGalleryParams={onResetGalleryParams}
        />
      )}

      {activeTab === 'geo' && domainKey === 'about' && (
        <TunerAboutTab
          aboutParams={aboutParams}
          onAboutParamChange={onAboutParamChange}
          onResetAboutParams={onResetAboutParams}
        />
      )}

      {activeTab === 'geo' && domainKey === 'marbles' && (
        <TunerMarblesTab
          marblesParams={marblesParams}
          onMarblesParamChange={onMarblesParamChange}
          onResetMarblesParams={onResetMarblesParams}
          onRedropMarbles={onRedropMarbles}
          isSkateparkActive={isSkateparkActive}
          isArenaZoomed={isArenaZoomed}
          onToggleSkatepark={onToggleSkatepark}
          onToggleArenaZoom={onToggleArenaZoom}
          onRegenerateSkatepark={onRegenerateSkatepark}
        />
      )}

      {activeTab === 'geo' && domainKey === 'angel' && (
        <TunerAngelTab
          angelParams={angelParams}
          onAngelParamChange={onAngelParamChange}
          onResetAngelParams={onResetAngelParams}
          activeAngelContainer={activeAngelContainer}
          onContainerChange={onContainerChange}
        />
      )}

      {activeTab === 'geo' && domainKey === 'home' && (
        <TunerGeometryTab
          activeMode={activeMode}
          currentMetaName={currentMetaName}
          onModeChange={onModeChange}
          params={params}
          onParamChange={onParamChange}
          onResetParams={onResetParams}
          activeAngelContainer={activeAngelContainer}
          onContainerChange={onContainerChange}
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
          isPaused={isPaused}
          cameraAngles={cameraAngles}
          onCameraAnglesChange={onCameraAnglesChange}
          onResetCameraAngles={onResetCameraAngles}
        />
      )}

      {activeTab === 'vfx' && (
        <TunerVfxTab
          domainKey={domainKey}
          currentThemeId={currentThemeId}
          onThemeChange={onThemeChange}
          angelThemeId={angelThemeId}
          onAngelThemeChange={onAngelThemeChange}
          angelParams={angelParams}
          onAngelParamChange={onAngelParamChange}
          customHexInput={customHexInput}
          onHexChange={onHexChange}
          activePrimaryHex={activePrimaryHex}
          autoHighlightHex={autoHighlightHex}
          contrastRatio={contrastRatio}
          isThemeLocked={isThemeLocked}
          onToggleThemeLock={onToggleThemeLock}
          glitchInterval={glitchInterval}
          onGlitchIntervalChange={onGlitchIntervalChange}
          imageRate={imageRate}
          onImageRateChange={onImageRateChange}
          powerMode={powerMode}
          onPowerModeChange={onPowerModeChange}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isPaused={isPaused}
          onTogglePause={onTogglePause}
          onTriggerGlitch={onTriggerGlitch}
        />
      )}
    </div>
  )
}
