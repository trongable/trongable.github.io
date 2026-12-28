import React, { useEffect } from 'react'
import { DEFAULT_GEOMETRY_PARAMS } from '@/features/topologies/config/geometryConfig'
import { DEFAULT_GALLERY_CHAMBER_PARAMS } from '@/features/gallery/data/galleryTunerConfig'
import { DEFAULT_ABOUT_BIO_PARAMS } from '@/features/about/data/aboutTunerConfig'
import { DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import { DEFAULT_ANGEL_SCENE_PARAMS } from '@/features/angel/data/angelTunerConfig'
import { TunerProps } from '@/features/tuner/tunerTypes'
import { useTunerBindings } from '@/features/tuner/useTunerBindings'
import { TunerDrawer } from '@/features/tuner/TunerDrawer'
import { CompactInspectDock } from '@/features/tuner/CompactInspectDock'
import { TunerHudPill } from '@/features/tuner/TunerHudPill'
import { resolveTunerDomainKey } from '@/features/tuner/tunerDomainMeta'

const noop = () => {}

export const Tuner: React.FC<TunerProps> = ({
  activeMode = 'halo',
  onModeChange = noop,
  params = DEFAULT_GEOMETRY_PARAMS,
  onParamChange = noop,
  onResetParams = noop,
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
  galleryParams = DEFAULT_GALLERY_CHAMBER_PARAMS,
  onGalleryParamChange = noop,
  onResetGalleryParams = noop,
  isAboutPage = false,
  aboutParams = DEFAULT_ABOUT_BIO_PARAMS,
  onAboutParamChange = noop,
  onResetAboutParams = noop,
  isMarblesPage = false,
  marblesParams = DEFAULT_MARBLES_PARAMS,
  onMarblesParamChange = noop,
  onResetMarblesParams = noop,
  onRedropMarbles,
  isSkateparkActive,
  isArenaZoomed,
  onToggleSkatepark,
  onToggleArenaZoom,
  onRegenerateSkatepark,
  isAngelPage = false,
  angelParams = DEFAULT_ANGEL_SCENE_PARAMS,
  onAngelParamChange = noop,
  onResetAngelParams = noop,
  angelThemeId,
  onAngelThemeChange,
  onAngelCustomColorChange,
  onDrawerOpenChange,
}) => {
  const domainKey = resolveTunerDomainKey(
    Boolean(isGalleryPage),
    Boolean(isAboutPage),
    Boolean(isMarblesPage),
    Boolean(isAngelPage)
  )
  const effectiveCustomColorChange =
    domainKey === 'angel' && onAngelCustomColorChange
      ? onAngelCustomColorChange
      : onCustomColorChange
  const bindings = useTunerBindings({
    activeMode,
    onModeChange,
    currentThemePrimary,
    currentThemeHighlight,
    onCustomColorChange: effectiveCustomColorChange,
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

  useEffect(() => {
    onDrawerOpenChange?.(bindings.isOpen)
    return () => {
      onDrawerOpenChange?.(false)
    }
  }, [bindings.isOpen, onDrawerOpenChange])

  return (
    <div
      data-testid="geometry-tuner"
      className={`fixed right-5 z-[60] flex flex-col items-end font-mono select-none transition-[bottom] motion-reduce:transition-none ${
        bindings.isTerminalOpen
          ? 'bottom-16 duration-[180ms] delay-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
          : 'bottom-5 duration-150 delay-0 ease-out'
      }`}
    >
      {/* Collapsible Tuning Drawer */}
      {bindings.isOpen && (
        <TunerDrawer
          domainKey={domainKey}
          activeTab={bindings.activeTab}
          setActiveTab={bindings.setActiveTab}
          onCloseDrawer={() => bindings.setIsOpen(false)}
          isTerminalOpen={bindings.isTerminalOpen}
          activeMode={activeMode}
          currentMetaName={bindings.currentMeta.name}
          onModeChange={onModeChange}
          params={params}
          onParamChange={onParamChange}
          onResetParams={onResetParams}
          galleryParams={galleryParams}
          onGalleryParamChange={onGalleryParamChange}
          onResetGalleryParams={onResetGalleryParams}
          aboutParams={aboutParams}
          onAboutParamChange={onAboutParamChange}
          onResetAboutParams={onResetAboutParams}
          marblesParams={marblesParams}
          onMarblesParamChange={onMarblesParamChange}
          onResetMarblesParams={onResetMarblesParams}
          onRedropMarbles={onRedropMarbles}
          isSkateparkActive={isSkateparkActive}
          isArenaZoomed={isArenaZoomed}
          onToggleSkatepark={onToggleSkatepark}
          onToggleArenaZoom={onToggleArenaZoom}
          onRegenerateSkatepark={onRegenerateSkatepark}
          angelParams={angelParams}
          onAngelParamChange={onAngelParamChange}
          onResetAngelParams={onResetAngelParams}
          angelThemeId={angelThemeId}
          onAngelThemeChange={onAngelThemeChange}
          activeAngelContainer={bindings.activeAngelContainer}
          onContainerChange={bindings.handleContainerChange}
          activeShowDistance={bindings.activeShowDistance}
          onToggleDistance={bindings.handleToggleDistance}
          activeDistanceMetric={bindings.activeDistanceMetric}
          onSetMetric={bindings.handleSetMetric}
          activeShowCoords={bindings.activeShowCoords}
          onToggleCoords={bindings.handleToggleCoords}
          activeCoordFrame={bindings.activeCoordFrame}
          onSetCoordFrame={bindings.handleSetCoordFrame}
          activeCameraElevation={bindings.activeCameraElevation}
          onSetCameraElevation={bindings.handleSetCameraElevation}
          cameraAngles={cameraAngles}
          onCameraAnglesChange={onCameraAnglesChange}
          onResetCameraAngles={onResetCameraAngles}
          currentThemeId={currentThemeId}
          onThemeChange={onThemeChange}
          customHexInput={bindings.customHexInput}
          onHexChange={bindings.handleHexChange}
          activePrimaryHex={bindings.activePrimaryHex}
          autoHighlightHex={bindings.autoHighlightHex}
          contrastRatio={bindings.contrastRatio}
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

      {/* Floating Compact Inspection Dock when Paused (omitted on Angel Studio) */}
      {isPaused && !bindings.isOpen && domainKey !== 'angel' && (
        <CompactInspectDock
          cameraAngles={cameraAngles}
          onCameraAnglesChange={onCameraAnglesChange}
          onResetCameraAngles={onResetCameraAngles}
        />
      )}

      <TunerHudPill
        domainKey={domainKey}
        currentMetaName={bindings.currentMeta.name}
        currentMetaLabel={bindings.currentMeta.label}
        isOpen={bindings.isOpen}
        isPaused={isPaused}
        onTogglePause={onTogglePause}
        onCycleMode={bindings.handleCycle}
        onToggleOpen={() => bindings.setIsOpen((prev) => !prev)}
        onClose={onClose}
      />
    </div>
  )
}
