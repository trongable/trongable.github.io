import React, { useState } from 'react'
import { useTheme, THEME_PALETTES } from '@/context/ThemeContext'
import type { PowerMode } from '@/hooks/usePowerManager'
import type { DistanceMetric, CoordFrame, CameraElevation } from '@/context/DebugDistanceContext'
import type { CameraAngles } from '@/features/scene/cameraMath'
import { DEFAULT_CAMERA_ANGLES } from '@/features/tuner/cameraOrbitPresets'
import {
  FACET_GUIDE_STYLES,
  GUIDE_STYLES,
  GuideStyle,
  LINE_GUIDE_STYLES,
  LineGuideStyle,
} from '@/features/topologies/config/geometryConfig'
import { TunerCheckbox, TunerSlider, TunerStyleGrid } from '@/features/tuner/TunerControls'
import { TunerHudPill } from '@/features/tuner/TunerHudPill'
import { CompactInspectDock } from '@/features/tuner/CompactInspectDock'
import { TunerTelemetrySection } from '@/features/tuner/TunerTelemetrySection'
import { TunerCameraOrbitSection } from '@/features/tuner/TunerCameraOrbitSection'
import { TunerVfxTab } from '@/features/tuner/TunerVfxTab'
import type { TunerDomainKey } from '@/features/tuner/tunerDomainMeta'
import { getContrastRatio, isValidHex, normalizeHex } from '@/utils/colorUtils'
import {
  CatalogCard,
  CatalogPillSelector,
  CatalogSection,
  CatalogSubLabel,
} from '@/pages/internal/CatalogShared'

const DOMAIN_OPTIONS: readonly { id: TunerDomainKey; label: string }[] = [
  { id: 'home', label: 'home' },
  { id: 'gallery', label: 'gallery' },
  { id: 'marbles', label: 'marbles' },
  { id: 'about', label: 'about' },
]

interface CatalogTunerSectionProps {
  powerMode: PowerMode
  onPowerModeChange: (mode: PowerMode) => void
  targetFps: number | null
  targetDpr: number | [number, number]
  onTriggerGlitch: () => void
}

export const CatalogTunerSection: React.FC<CatalogTunerSectionProps> = ({
  powerMode,
  onPowerModeChange,
  targetFps,
  targetDpr,
  onTriggerGlitch,
}) => {
  const { currentTheme, setTheme, setCustomColor, isThemeLocked, setIsThemeLocked } = useTheme()

  const [sliderValue, setSliderValue] = useState(0.5)
  const [checkboxValue, setCheckboxValue] = useState(true)
  const [guideStyle, setGuideStyle] = useState<GuideStyle>('solid')
  const [lineStyle, setLineStyle] = useState<LineGuideStyle>('solid')
  const [facetStyle, setFacetStyle] = useState<GuideStyle>('wireframe')

  const [pillDomain, setPillDomain] = useState<TunerDomainKey>('home')
  const [pillOpen, setPillOpen] = useState(false)
  const [pillPaused, setPillPaused] = useState(false)

  const [showDistance, setShowDistance] = useState(true)
  const [distanceMetric, setDistanceMetric] = useState<DistanceMetric>('euclid')
  const [showCoords, setShowCoords] = useState(true)
  const [coordFrame, setCoordFrame] = useState<CoordFrame>('view')
  const [cameraElevation, setCameraElevation] = useState<CameraElevation>('elevated')
  const [cameraAngles, setCameraAngles] = useState<CameraAngles>(DEFAULT_CAMERA_ANGLES)

  const [vfxHex, setVfxHex] = useState(currentTheme.primary)
  const [glitchInterval, setGlitchInterval] = useState(8)
  const [imageRate, setImageRate] = useState(0.6)

  const handleVfxHex = (val: string) => {
    setVfxHex(val)
    if (isValidHex(val)) {
      const normalized = normalizeHex(val)
      if (normalized) setCustomColor(normalized)
    }
  }

  return (
    <CatalogSection
      id="section-tuner"
      title="2. Primitives & Tuner Shell"
      subtitle="Reusable Tuner controls, HUD pill, compact orbit dock, telemetry, camera orbit, and VFX & Theme tab. Page-specific Tuner tabs live inside sections 5–8."
    >
      <CatalogCard className="space-y-6 font-mono text-xs">
        <div className="space-y-4">
          <CatalogSubLabel>TunerControls Primitives</CatalogSubLabel>
          <TunerSlider
            label="TunerSlider"
            ariaLabel="Catalog sample slider"
            valueDisplay={sliderValue.toFixed(2)}
            min={0}
            max={1}
            step={0.05}
            value={sliderValue}
            onChange={setSliderValue}
          />
          <TunerCheckbox
            label="TunerCheckbox"
            checked={checkboxValue}
            onChange={setCheckboxValue}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <TunerStyleGrid
              label="GUIDE_STYLES (4-col)"
              options={GUIDE_STYLES}
              activeValue={guideStyle}
              onSelect={setGuideStyle}
            />
            <TunerStyleGrid
              label="LINE_GUIDE_STYLES (3-col)"
              options={LINE_GUIDE_STYLES}
              activeValue={lineStyle}
              onSelect={setLineStyle}
              columns={3}
            />
            <TunerStyleGrid
              label="FACET_GUIDE_STYLES (3-col)"
              options={FACET_GUIDE_STYLES}
              activeValue={facetStyle}
              onSelect={setFacetStyle}
              columns={3}
            />
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-3">
          <CatalogSubLabel>TunerHudPill</CatalogSubLabel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CatalogPillSelector
              options={DOMAIN_OPTIONS}
              activeId={pillDomain}
              onSelect={setPillDomain}
              className="flex flex-wrap gap-1.5"
              buttonPadding="px-2.5 py-1 text-[11px]"
            />
            <div className="rounded-lg border border-neutral-800 bg-[#111114] px-4 py-3">
              <TunerHudPill
                domainKey={pillDomain}
                currentMetaName="Halo Ring"
                currentMetaLabel="halo"
                isOpen={pillOpen}
                isPaused={pillPaused}
                onTogglePause={(next) => setPillPaused(next ?? !pillPaused)}
                onCycleMode={() =>
                  setPillDomain((prev) => {
                    const idx = DOMAIN_OPTIONS.findIndex((d) => d.id === prev)
                    return DOMAIN_OPTIONS[(idx + 1) % DOMAIN_OPTIONS.length].id
                  })
                }
                onToggleOpen={() => setPillOpen((prev) => !prev)}
                onClose={() => setPillOpen(false)}
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-4">
            <CatalogSubLabel>TunerTelemetrySection</CatalogSubLabel>
            <div className="rounded-xl border border-[var(--theme-primary)]/25 bg-[#1c1b22] p-4 text-[var(--theme-primary)]">
              <TunerTelemetrySection
                activeShowDistance={showDistance}
                onToggleDistance={() => setShowDistance((prev) => !prev)}
                activeDistanceMetric={distanceMetric}
                onSetMetric={setDistanceMetric}
                activeShowCoords={showCoords}
                onToggleCoords={() => setShowCoords((prev) => !prev)}
                activeCoordFrame={coordFrame}
                onSetCoordFrame={setCoordFrame}
                activeCameraElevation={cameraElevation}
                onSetCameraElevation={setCameraElevation}
              />
            </div>

            <CatalogSubLabel>CompactInspectDock (paused state)</CatalogSubLabel>
            <div className="rounded-lg border border-neutral-800 bg-[#111114] p-4 flex justify-center">
              <CompactInspectDock
                cameraAngles={cameraAngles}
                onCameraAnglesChange={setCameraAngles}
                onResetCameraAngles={() => setCameraAngles(DEFAULT_CAMERA_ANGLES)}
              />
            </div>
          </div>

          <div className="space-y-4">
            <CatalogSubLabel>TunerCameraOrbitSection</CatalogSubLabel>
            <div className="rounded-xl border border-[var(--theme-primary)]/25 bg-[#1c1b22] p-4 text-[var(--theme-primary)]">
              <TunerCameraOrbitSection
                isPaused={pillPaused}
                cameraAngles={cameraAngles}
                onCameraAnglesChange={setCameraAngles}
                onResetCameraAngles={() => setCameraAngles(DEFAULT_CAMERA_ANGLES)}
              />
            </div>

            <CatalogSubLabel>TunerVfxTab & TunerThemeSection</CatalogSubLabel>
            <div className="rounded-xl border border-[var(--theme-primary)]/25 bg-[#1c1b22] p-4 text-[var(--theme-primary)]">
              <TunerVfxTab
                currentThemeId={currentTheme.id}
                onThemeChange={(id) => {
                  setTheme(id)
                  if (id !== 'custom' && THEME_PALETTES[id]) {
                    setVfxHex(THEME_PALETTES[id].primary)
                  }
                }}
                customHexInput={vfxHex}
                onHexChange={handleVfxHex}
                activePrimaryHex={currentTheme.primary}
                autoHighlightHex={currentTheme.highlight}
                contrastRatio={getContrastRatio(currentTheme.highlight, '#1c1b22')}
                isThemeLocked={isThemeLocked}
                onToggleThemeLock={setIsThemeLocked}
                glitchInterval={glitchInterval}
                onGlitchIntervalChange={setGlitchInterval}
                imageRate={imageRate}
                onImageRateChange={setImageRate}
                powerMode={powerMode}
                onPowerModeChange={onPowerModeChange}
                targetFps={targetFps}
                targetDpr={targetDpr}
                isPaused={pillPaused}
                onTogglePause={(next) => setPillPaused(next ?? !pillPaused)}
                onTriggerGlitch={onTriggerGlitch}
              />
            </div>
          </div>
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
