import React, { useState } from 'react'
import ArrowLeft from '~icons/lucide/arrow-left'
import ArrowRight from '~icons/lucide/arrow-right'
import Volume2 from '~icons/lucide/volume-2'
import VolumeX from '~icons/lucide/volume-x'
import { CyberButton } from '@/components/CyberButton'
import type { GalleryCategory, GalleryItem } from '@/features/gallery/data/galleryData'
import { GalleryTheaterOverlay } from '@/features/gallery/theater/GalleryTheaterOverlay'
import type { CameraAngles } from '@/features/scene/cameraMath'
import {
  FACET_GUIDE_STYLES,
  GUIDE_STYLES,
  GuideStyle,
  LINE_GUIDE_STYLES,
  LineGuideStyle,
} from '@/features/topologies/config/geometryConfig'
import { DEFAULT_CAMERA_ANGLES } from '@/features/tuner/cameraOrbitPresets'
import { CompactInspectDock } from '@/features/tuner/CompactInspectDock'
import { TunerCheckbox, TunerSlider, TunerStyleGrid } from '@/features/tuner/TunerControls'
import type { TunerDomainKey } from '@/features/tuner/tunerDomainMeta'
import { TunerHudPill } from '@/features/tuner/TunerHudPill'
import { GalleryFilterChips } from '@/pages/gallery/GalleryFilterChips'
import { HomeHudOverlay } from '@/pages/home/HomeHudOverlay'
import { MarblesHudOverlay } from '@/pages/marbles/MarblesHudOverlay'
import { scrambleGlyphs } from '@/utils/glyphUtils'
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

const TERMINAL_COMMANDS = [
  { cmd: 'tuner / tuner toggle', desc: 'Toggle System Tuner HUD' },
  { cmd: 'tuner enable / tuner on', desc: 'Enable System Tuner HUD' },
  { cmd: 'tuner disable / tuner off', desc: 'Disable System Tuner HUD' },
  { cmd: 'ui-catalog', desc: 'Navigate to /ui-catalog' },
] as const

const MOCK_SVG_ONE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#14131a"/><rect x="80" y="70" width="640" height="360" fill="none" stroke="#e2f872" stroke-width="2"/><text x="400" y="255" text-anchor="middle" fill="#e2f872" font-family="monospace" font-size="22">sample frame 01</text></svg>'
  )

const MOCK_SVG_TWO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#0c0b10"/><rect x="100" y="90" width="600" height="320" fill="none" stroke="#83d4d4" stroke-width="2"/><text x="400" y="255" text-anchor="middle" fill="#83d4d4" font-family="monospace" font-size="22">sample frame 02</text></svg>'
  )

const MOCK_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'catalog-photo-1',
    type: 'photo',
    category: 'photography',
    title: 'sample frame 01',
    author: 'UI Catalog',
    imageUrl: MOCK_SVG_ONE,
    thumbnailUrl: MOCK_SVG_ONE,
    hqImageUrl: MOCK_SVG_ONE,
    aspectRatio: 16 / 10,
    azimuthDeg: 0,
    elevationDeg: 0,
    tier: 'middle',
    index: 0,
    indexInTier: 0,
    totalInTier: 2,
  },
  {
    id: 'catalog-photo-2',
    type: 'photo',
    category: 'photography',
    title: 'sample frame 02',
    author: 'UI Catalog',
    imageUrl: MOCK_SVG_TWO,
    thumbnailUrl: MOCK_SVG_TWO,
    hqImageUrl: MOCK_SVG_TWO,
    aspectRatio: 16 / 10,
    azimuthDeg: 18,
    elevationDeg: 0,
    tier: 'middle',
    index: 1,
    indexInTier: 1,
    totalInTier: 2,
  },
]

export const CatalogComponentsSection: React.FC = () => {
  const [sliderValue, setSliderValue] = useState(0.5)
  const [checkboxValue, setCheckboxValue] = useState(true)
  const [guideStyle, setGuideStyle] = useState<GuideStyle>('solid')
  const [lineStyle, setLineStyle] = useState<LineGuideStyle>('solid')
  const [facetStyle, setFacetStyle] = useState<GuideStyle>('wireframe')

  const [pillDomain, setPillDomain] = useState<TunerDomainKey>('home')
  const [pillOpen, setPillOpen] = useState(false)
  const [pillPaused, setPillPaused] = useState(false)
  const [cameraAngles, setCameraAngles] = useState<CameraAngles>(DEFAULT_CAMERA_ANGLES)
  const [specimenMuted, setSpecimenMuted] = useState(false)

  const [hudExpanded, setHudExpanded] = useState(false)
  const [hudTouchHovered, setHudTouchHovered] = useState(false)
  const [hudGlitching, setHudGlitching] = useState(false)
  const [welcomeDisplay, setWelcomeDisplay] = useState('welcome')

  const [activeCategory, setActiveCategory] = useState<GalleryCategory | null>(null)
  const [chipsHidden, setChipsHidden] = useState(false)
  const [activeTheaterItem, setActiveTheaterItem] = useState<GalleryItem | null>(null)

  const [isPovActive, setIsPovActive] = useState(true)
  const [isBulletTime, setIsBulletTime] = useState(true)
  const [isMachinimaMode, setIsMachinimaMode] = useState(false)
  const [lastAction, setLastAction] = useState('none')

  return (
    <CatalogSection id="section-components" title="3. Core Components">
      <CatalogCard className="space-y-6 font-mono text-xs">
        <div className="space-y-3">
          <CatalogSubLabel>CyberButton</CatalogSubLabel>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-2.5">
              <span className="text-[10px] text-neutral-500 block">variant="hud"</span>
              <div className="flex flex-wrap items-center gap-2">
                <CyberButton variant="hud" size="md" className="gap-1.5">
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  return
                </CyberButton>
                <CyberButton variant="hud" size="sm" className="gap-1">
                  next
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </CyberButton>
              </div>
            </div>
            <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-2.5">
              <span className="text-[10px] text-neutral-500 block">variant="outline"</span>
              <div className="flex flex-wrap items-center gap-2">
                <CyberButton variant="outline" size="xs">
                  random
                </CyberButton>
                <CyberButton variant="outline" size="xs">
                  reset
                </CyberButton>
                <CyberButton variant="outline" size="xs" disabled>
                  disabled
                </CyberButton>
              </div>
            </div>
            <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-2.5">
              <span className="text-[10px] text-neutral-500 block">variant="solid"</span>
              <div className="flex flex-wrap items-center gap-2">
                <CyberButton variant="solid" size="xs">
                  save png
                </CyberButton>
                <CyberButton variant="solid" size="sm">
                  active
                </CyberButton>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-4">
          <CatalogSubLabel>Control Primitives</CatalogSubLabel>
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

        <div className="pt-4 border-t border-neutral-800 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <div className="space-y-3">
            <CatalogSubLabel>TunerHudPill</CatalogSubLabel>
            <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3">
              <CatalogPillSelector
                options={DOMAIN_OPTIONS}
                activeId={pillDomain}
                onSelect={setPillDomain}
                className="flex flex-wrap gap-1.5"
                buttonPadding="px-2.5 py-1 text-[11px]"
              />
              <div className="rounded-lg border border-neutral-800 bg-[#111114] px-4 py-3 flex justify-center">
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

          <div className="space-y-3">
            <CatalogSubLabel>CompactInspectDock</CatalogSubLabel>
            <div className="rounded border border-neutral-800 bg-[#111114] p-4 flex justify-center">
              <CompactInspectDock
                cameraAngles={cameraAngles}
                onCameraAnglesChange={setCameraAngles}
                onResetCameraAngles={() => setCameraAngles(DEFAULT_CAMERA_ANGLES)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded border border-neutral-800 bg-[#141417] p-3 space-y-2">
                <CatalogSubLabel>SoundToggle</CatalogSubLabel>
                <button
                  type="button"
                  aria-label="Toggle SoundToggle specimen state"
                  onClick={() => setSpecimenMuted((m) => !m)}
                  className="flex items-center gap-1.5 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
                >
                  {specimenMuted ? (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{specimenMuted ? 'muted' : 'sound'}</span>
                </button>
              </div>

              <div className="rounded border border-neutral-800 bg-[#141417] p-3 space-y-2">
                <CatalogSubLabel>ReturnHomeButton</CatalogSubLabel>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)]">
                    ← home
                  </span>
                  <span className="font-mono text-xs text-neutral-400">← home</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-3">
          <CatalogSubLabel>CyberTerminalLine & Error Card</CatalogSubLabel>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-start">
            <div className="space-y-2">
              <div className="flex items-center justify-between px-3.5 py-2 rounded-lg border border-[var(--theme-primary)]/40 bg-[#0c0b10]/95 text-[var(--theme-primary)]">
                <div className="flex items-center gap-2">
                  <span className="text-[var(--theme-highlight)] font-bold">&gt;</span>
                  <span className="tracking-wide">
                    ui-cat
                    <span className="inline-block w-2 text-[var(--theme-highlight)] animate-pulse">
                      █
                    </span>
                  </span>
                </div>
                <span className="text-[10px] text-[var(--theme-primary)]/40 tracking-widest hidden sm:inline">
                  [esc to close]
                </span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-neutral-300">
                {TERMINAL_COMMANDS.map((entry) => (
                  <li key={entry.cmd} className="rounded border border-neutral-800 bg-[#141417] px-3 py-2">
                    <span className="text-[var(--theme-primary)] block">{entry.cmd}</span>
                    <span className="text-[10px] text-neutral-500">{entry.desc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#ff0055]/40 bg-[#131217] p-4 space-y-2">
              <span className="text-[10px] uppercase tracking-widest block font-bold text-[#ff0055]">
                ⚠️ Diagnostic Recovery Error
              </span>
              <p className="text-[10px] text-[var(--theme-primary)]/80">
                RootErrorBoundary fallback card (App.tsx).
              </p>
              <span className="inline-block px-2.5 py-1 rounded border border-[#ff0055]/50 text-[10px] font-semibold text-[#ff0055]">
                ↺ Reload Application
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-4">
          <CatalogSubLabel>HUD Overlays</CatalogSubLabel>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded border border-neutral-800 bg-[#1c1b22] p-4 space-y-3">
              <CatalogSubLabel>HomeHudOverlay</CatalogSubLabel>
              <div className="h-24 flex items-center justify-center rounded border border-neutral-800/70 bg-[#14131a]">
                <HomeHudOverlay
                  isExpanded={hudExpanded}
                  isTouchHovered={hudTouchHovered}
                  isGlitching={hudGlitching}
                  welcomeDisplay={welcomeDisplay}
                  onExpand={() => {}}
                  onToggleExpand={() => setHudExpanded((e) => !e)}
                  onTouchStart={() => {
                    setHudTouchHovered(true)
                    setWelcomeDisplay(scrambleGlyphs('welcome', 3))
                  }}
                  onTouchEnd={() => {
                    setHudTouchHovered(false)
                    setWelcomeDisplay('welcome')
                  }}
                  onTouchCancel={() => {
                    setHudTouchHovered(false)
                    setWelcomeDisplay('welcome')
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setHudTouchHovered((v) => !v)}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  touch hover: {hudTouchHovered ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  onClick={() => setHudGlitching((v) => !v)}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  glitch shear: {hudGlitching ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  onClick={() => setHudExpanded((v) => !v)}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  {hudExpanded ? 'restore trigger' : 'collapse'}
                </button>
              </div>
            </div>

            <div className="rounded border border-neutral-800 bg-[#1c1b22] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <CatalogSubLabel>GalleryFilterChips</CatalogSubLabel>
                <button
                  type="button"
                  onClick={() => setChipsHidden((h) => !h)}
                  className="rounded border border-neutral-700 px-2 py-1 text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  isHidden: {chipsHidden ? 'true' : 'false'}
                </button>
              </div>
              <div className="relative h-24 rounded border border-neutral-800 bg-[#0c0b10] overflow-hidden [transform:translateZ(0)]">
                <GalleryFilterChips
                  activeCategory={activeCategory}
                  isHidden={chipsHidden}
                  onSelectCategory={setActiveCategory}
                  onClearCategory={() => setActiveCategory(null)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded border border-neutral-800 bg-[#1c1b22] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <CatalogSubLabel>GalleryTheaterOverlay</CatalogSubLabel>
                <CyberButton
                  variant="outline"
                  size="xs"
                  data-testid="catalog-launch-theater"
                  onClick={() => setActiveTheaterItem(MOCK_GALLERY_ITEMS[0])}
                >
                  launch live overlay
                </CyberButton>
              </div>
              <div className="rounded border border-neutral-800 bg-[#0a090e] p-3 flex flex-col justify-between gap-3 min-h-48">
                <div className="flex items-center justify-between">
                  <CyberButton variant="hud" size="sm" className="gap-1.5">
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    return
                  </CyberButton>
                  <span className="text-[10px] text-neutral-500">z-50 · swipe / esc</span>
                </div>
                <div className="mx-auto w-full max-w-[220px] rounded-sm overflow-hidden border border-[var(--theme-primary)]/40 bg-[#0c0b10]">
                  <img
                    src={MOCK_SVG_ONE}
                    alt="Theater stage preview frame"
                    className="w-full h-auto block"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-serif italic text-sm text-[var(--theme-highlight)] lowercase">
                    sample frame 01
                  </span>
                  <div className="flex gap-1.5">
                    <CyberButton variant="hud" size="xs" className="gap-1">
                      <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                      prev
                    </CyberButton>
                    <CyberButton variant="hud" size="xs" className="gap-1">
                      next
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </CyberButton>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded border border-neutral-800 bg-[#1c1b22] p-4 space-y-3">
              <CatalogSubLabel>MarblesHudOverlay</CatalogSubLabel>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setIsPovActive((v) => !v)}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  POV: {isPovActive ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  data-testid="catalog-toggle-bullet-time"
                  onClick={() => setIsBulletTime((v) => !v)}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  Bullet Time: {isBulletTime ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsMachinimaMode((v) => !v)}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  Machinima: {isMachinimaMode ? 'on' : 'off'}
                </button>
              </div>
              <div className="relative h-48 rounded border border-neutral-800 bg-[#14131a] overflow-hidden [transform:translateZ(0)]">
                <MarblesHudOverlay
                  isPovActive={isPovActive}
                  isBulletTime={isBulletTime}
                  isMachinimaMode={isMachinimaMode}
                  onCyclePovMarble={(delta) =>
                    setLastAction(delta === -1 ? 'cycle prev (-1)' : 'cycle next (+1)')
                  }
                  onEnterMachinima={() => {
                    setLastAction('enter machinima')
                    setIsMachinimaMode(true)
                  }}
                />
              </div>
              <p className="text-[10px] text-neutral-500">last callback: {lastAction}</p>
            </div>
          </div>
        </div>
      </CatalogCard>

      <GalleryTheaterOverlay
        items={MOCK_GALLERY_ITEMS}
        activeItem={activeTheaterItem}
        onClose={() => setActiveTheaterItem(null)}
        onSelectItem={setActiveTheaterItem}
      />
    </CatalogSection>
  )
}
