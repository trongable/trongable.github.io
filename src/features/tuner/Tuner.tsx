import React from 'react'
import { DEFAULT_GEOMETRY_PARAMS } from '@/features/topologies/config/geometryConfig'
import { DEFAULT_GALLERY_CHAMBER_PARAMS } from '@/features/gallery/data/galleryTunerConfig'
import { DEFAULT_ABOUT_BIO_PARAMS } from '@/features/about/data/aboutTunerConfig'
import { DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import { TunerProps } from '@/features/tuner/tunerTypes'
import { useTunerBindings } from '@/features/tuner/useTunerBindings'
import { TunerGalleryTab } from '@/features/tuner/TunerGalleryTab'
import { TunerAboutTab } from '@/features/tuner/TunerAboutTab'
import { TunerMarblesTab } from '@/features/tuner/TunerMarblesTab'
import { TunerGeometryTab } from '@/features/tuner/TunerGeometryTab'
import { TunerVfxTab } from '@/features/tuner/TunerVfxTab'
import { CompactInspectDock } from '@/features/tuner/CompactInspectDock'
import { TunerHudPill } from '@/features/tuner/TunerHudPill'

export type { TunerProps }

type TunerDomainKey = 'gallery' | 'about' | 'marbles' | 'home'

const TUNER_DOMAIN_META: Record<
  TunerDomainKey,
  { geoSubtitle: string; vfxSubtitle: string; geoTabLabel: string; vfxTabLabel: string }
> = {
  gallery: {
    geoSubtitle: 'Gallery Chamber 3D Laboratory',
    vfxSubtitle: 'VFX & Theme Controls',
    geoTabLabel: 'Gallery Chamber',
    vfxTabLabel: 'VFX & Theme',
  },
  about: {
    geoSubtitle: 'About 3D Text Laboratory',
    vfxSubtitle: 'VFX & Theme Controls',
    geoTabLabel: 'About Scene',
    vfxTabLabel: 'VFX & Theme',
  },
  marbles: {
    geoSubtitle: 'Marbles 3D Physics Laboratory',
    vfxSubtitle: 'VFX & Theme Controls',
    geoTabLabel: 'Marbles Scene',
    vfxTabLabel: 'VFX & Theme',
  },
  home: {
    geoSubtitle: '',
    vfxSubtitle: 'VFX & Glitch Controls',
    geoTabLabel: '3D Topologies',
    vfxTabLabel: 'VFX & Glitch',
  },
}

function resolveTunerDomainKey(
  isGallery: boolean,
  isAbout: boolean,
  isMarbles: boolean
): TunerDomainKey {
  if (isGallery) return 'gallery'
  if (isAbout) return 'about'
  if (isMarbles) return 'marbles'
  return 'home'
}

export const Tuner: React.FC<TunerProps> = ({
  activeMode = 'halo',
  onModeChange = () => {},
  params = DEFAULT_GEOMETRY_PARAMS,
  onParamChange = () => {},
  onResetParams = () => {},
  onClose,
  currentThemeId = 'yellow',
  currentThemePrimary,
  currentThemeHighlight,
  onThemeChange,
  onCustomColorChange,
  isThemeLocked = false,
  onToggleThemeLock,
  glitchInterval = 8,
  onGlitchIntervalChange,
  imageRate = 1.0,
  onImageRateChange,
  onTriggerGlitch,
  powerMode = 'standard',
  onPowerModeChange,
  targetFps = 60,
  targetDpr = [1, 2],
  angelContainer,
  onAngelContainerChange,
  showDistance,
  onToggleShowDistance,
  distanceMetric,
  onDistanceMetricChange,
  showCoordinates,
  onToggleShowCoordinates,
  coordFrame,
  onCoordFrameChange,
  cameraElevation,
  onCameraElevationChange,
  cameraAngles,
  onCameraAnglesChange,
  onResetCameraAngles,
  isPaused = false,
  onTogglePause,
  isGalleryPage = false,
  videoParams = DEFAULT_GALLERY_CHAMBER_PARAMS,
  onVideoParamChange = () => {},
  onResetVideoParams = () => {},
  isAboutPage = false,
  aboutParams = DEFAULT_ABOUT_BIO_PARAMS,
  onAboutParamChange = () => {},
  onResetAboutParams = () => {},
  isMarblesPage = false,
  marblesParams = DEFAULT_MARBLES_PARAMS,
  onMarblesParamChange = () => {},
  onResetMarblesParams = () => {},
  onRedropMarbles,
  isSkateparkActive,
  isArenaZoomed,
  onToggleSkatepark,
  onToggleArenaZoom,
  onRegenerateSkatepark,
}) => {
  const isEffectiveGallery = Boolean(isGalleryPage)
  const isEffectiveAbout = Boolean(isAboutPage)
  const isEffectiveMarbles = Boolean(isMarblesPage)
  const domainKey = resolveTunerDomainKey(isEffectiveGallery, isEffectiveAbout, isEffectiveMarbles)
  const domainMeta = TUNER_DOMAIN_META[domainKey]
  const {
    isTerminalOpen,
    isOpen,
    setIsOpen,
    activeTab,
    setActiveTab,
    customHexInput,
    handleHexChange,
    activePrimaryHex,
    autoHighlightHex,
    contrastRatio,
    handleCycle,
    currentMeta,
    activeAngelContainer,
    handleContainerChange,
    activeShowDistance,
    handleToggleDistance,
    activeDistanceMetric,
    handleSetMetric,
    activeShowCoords,
    handleToggleCoords,
    activeCoordFrame,
    handleSetCoordFrame,
    activeCameraElevation,
    handleSetCameraElevation,
  } = useTunerBindings({
    activeMode,
    onModeChange,
    currentThemePrimary,
    currentThemeHighlight,
    onCustomColorChange,
    angelContainer,
    onAngelContainerChange,
    showDistance,
    onToggleShowDistance,
    distanceMetric,
    onDistanceMetricChange,
    showCoordinates,
    onToggleShowCoordinates,
    coordFrame,
    onCoordFrameChange,
    cameraElevation,
    onCameraElevationChange,
  })

  return (
    <div
      data-testid="geometry-tuner"
      className={`fixed right-5 z-[60] flex flex-col items-end font-mono select-none transition-[bottom] motion-reduce:transition-none ${
        isTerminalOpen
          ? 'bottom-16 duration-[180ms] delay-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
          : 'bottom-5 duration-150 delay-0 ease-out'
      }`}
    >
      {/* Collapsible Tuning Drawer */}
      {isOpen && (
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
                    ? currentMeta.name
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
                      gallery: onResetVideoParams,
                      about: onResetAboutParams,
                      marbles: onResetMarblesParams,
                      home: activeMode ? () => onResetParams?.(activeMode) : undefined,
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
                onClick={() => setIsOpen(false)}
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

          {activeTab === 'geo' && isEffectiveGallery && videoParams && onVideoParamChange && (
            <TunerGalleryTab
              videoParams={videoParams}
              onVideoParamChange={onVideoParamChange}
              onResetVideoParams={onResetVideoParams}
            />
          )}

          {activeTab === 'geo' && isEffectiveAbout && aboutParams && onAboutParamChange && (
            <TunerAboutTab
              aboutParams={aboutParams}
              onAboutParamChange={onAboutParamChange}
              onResetAboutParams={onResetAboutParams}
            />
          )}

          {activeTab === 'geo' && isEffectiveMarbles && marblesParams && onMarblesParamChange && (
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

          {activeTab === 'geo' &&
            !isEffectiveGallery &&
            !isEffectiveAbout &&
            !isEffectiveMarbles && (
            <TunerGeometryTab
              activeMode={activeMode}
              currentMetaName={currentMeta.name}
              onModeChange={onModeChange}
              params={params}
              onParamChange={onParamChange}
              onResetParams={onResetParams}
              activeAngelContainer={activeAngelContainer}
              onContainerChange={handleContainerChange}
              activeShowDistance={activeShowDistance}
              onToggleDistance={handleToggleDistance}
              activeDistanceMetric={activeDistanceMetric}
              onSetMetric={handleSetMetric}
              activeShowCoords={activeShowCoords}
              onToggleCoords={handleToggleCoords}
              activeCoordFrame={activeCoordFrame}
              onSetCoordFrame={handleSetCoordFrame}
              activeCameraElevation={activeCameraElevation}
              onSetCameraElevation={handleSetCameraElevation}
              isPaused={isPaused}
              cameraAngles={cameraAngles}
              onCameraAnglesChange={onCameraAnglesChange}
              onResetCameraAngles={onResetCameraAngles}
            />
          )}

          {activeTab === 'vfx' && (
            <TunerVfxTab
              currentThemeId={currentThemeId}
              onThemeChange={onThemeChange}
              customHexInput={customHexInput}
              onHexChange={handleHexChange}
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
      )}

      {/* Floating Compact Inspection Dock when Paused */}
      {isPaused && !isOpen && (
        <CompactInspectDock
          cameraAngles={cameraAngles}
          onCameraAnglesChange={onCameraAnglesChange}
          onResetCameraAngles={onResetCameraAngles}
        />
      )}

      <TunerHudPill
        isEffectiveGallery={isEffectiveGallery}
        isEffectiveAbout={isEffectiveAbout}
        isEffectiveMarbles={isEffectiveMarbles}
        currentMetaName={currentMeta.name}
        currentMetaLabel={currentMeta.label}
        isOpen={isOpen}
        isPaused={isPaused}
        onTogglePause={onTogglePause}
        onCycleMode={handleCycle}
        onToggleOpen={() => setIsOpen((prev) => !prev)}
        onClose={onClose}
      />
    </div>
  )
}
