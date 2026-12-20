import React, { useState } from 'react'
import type { ThemeColor } from '@/context/ThemeContext'
import { SceneContainer } from '@/features/scene/SceneContainer'
import { GeometryDispatcher } from '@/features/topologies/GeometryDispatcher'
import {
  AllGeometryParams,
  DEFAULT_GEOMETRY_PARAMS,
  GEOMETRY_MODES,
  GeometryMode,
} from '@/features/topologies/config/geometryConfig'
import { TopologyParamControls } from '@/features/tuner/TopologyParamControls'
import { HomeHudOverlay } from '@/pages/home/HomeHudOverlay'
import { scrambleGlyphs } from '@/utils/glyphUtils'
import {
  CatalogCard,
  CatalogPillSelector,
  CatalogSection,
  CatalogSubLabel,
} from '@/pages/internal/CatalogShared'

const SR_LANDMARKS = [
  { label: 'about', target: '/about' },
  { label: 'marbles', target: '/marbles' },
  { label: 'gallery', target: '/gallery' },
  { label: 'angel', target: '/angel' },
  { label: 'dchc', target: 'https://dc-hardcore.com (external)' },
] as const

interface CatalogHomeSectionProps {
  currentTheme: ThemeColor
  isGlitching: boolean
  targetFps: number | null
  targetDpr: number | [number, number]
  isSleeping: boolean
  onNavigate: (path: string) => void
}

export const CatalogHomeSection: React.FC<CatalogHomeSectionProps> = ({
  currentTheme,
  isGlitching,
  targetFps,
  targetDpr,
  isSleeping,
  onNavigate,
}) => {
  const [previewMode, setPreviewMode] = useState<GeometryMode>('halo')
  const [isPreviewPaused, setIsPreviewPaused] = useState(false)
  const [params, setParams] = useState<AllGeometryParams>(DEFAULT_GEOMETRY_PARAMS)

  const [hudExpanded, setHudExpanded] = useState(false)
  const [hudTouchHovered, setHudTouchHovered] = useState(false)
  const [hudGlitching, setHudGlitching] = useState(false)
  const [welcomeDisplay, setWelcomeDisplay] = useState('welcome')

  const activeMeta = GEOMETRY_MODES.find((m) => m.id === previewMode) ?? GEOMETRY_MODES[0]

  const handleParamChange = <M extends GeometryMode, K extends keyof AllGeometryParams[M]>(
    mode: M,
    key: K,
    val: AllGeometryParams[M][K]
  ) => {
    setParams((prev) => ({
      ...prev,
      [mode]: {
        ...prev[mode],
        [key]: val,
      },
    }))
  }

  return (
    <CatalogSection
      id="section-home"
      title="5. Home (/)"
      subtitle="Welcome trigger overlay, screen-reader landmark map, live 3D topology viewport, and per-mode TopologyParamControls."
    >
      <CatalogCard className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded border border-neutral-800 bg-[#1c1b22] p-4 space-y-3">
            <CatalogSubLabel>HomeHudOverlay (welcome trigger)</CatalogSubLabel>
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
            <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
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
                {hudExpanded ? 'restore trigger' : 'collapse (expanded)'}
              </button>
            </div>
          </div>

          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3 font-mono text-xs">
            <CatalogSubLabel>HomeScreenReaderNav (sr-only landmarks)</CatalogSubLabel>
            <ul className="grid grid-cols-2 gap-2 text-[11px]">
              {SR_LANDMARKS.map((item) => (
                <li
                  key={item.label}
                  className="rounded border border-neutral-800 bg-[#19191d] px-2.5 py-1.5 flex items-center justify-between gap-2"
                >
                  <span className="text-[var(--theme-primary)]">{item.label}</span>
                  <span className="text-[9px] text-neutral-500 truncate">{item.target}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <CatalogPillSelector
              options={GEOMETRY_MODES}
              activeId={previewMode}
              onSelect={setPreviewMode}
              className="flex flex-wrap gap-1.5"
              buttonPadding="px-2.5 py-1"
            />
            <button
              type="button"
              onClick={() => setIsPreviewPaused((p) => !p)}
              className="rounded border border-neutral-700 px-2.5 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
            >
              {isPreviewPaused ? 'Resume' : 'Pause'}
            </button>
          </div>

          <p className="font-mono text-[11px] text-neutral-400">
            <span className="text-[var(--theme-primary)]">{activeMeta.name}</span> —{' '}
            {activeMeta.description}
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-start">
            <div className="relative h-72 w-full overflow-hidden rounded border border-neutral-800 bg-[#111114]">
              <SceneContainer
                isGlitching={isGlitching}
                isPaused={isPreviewPaused}
                theme={currentTheme}
                targetFps={targetFps}
                targetDpr={targetDpr}
                isSleeping={isSleeping}
              >
                <GeometryDispatcher
                  mode={previewMode}
                  params={params}
                  isExpanded={true}
                  onSelect={onNavigate}
                  isGlitching={isGlitching}
                  isPaused={isPreviewPaused}
                  theme={currentTheme}
                />
              </SceneContainer>
            </div>

            <div className="rounded-xl border border-[var(--theme-primary)]/25 bg-[#1c1b22] p-3.5 text-xs font-mono text-[var(--theme-primary)] space-y-2">
              <div className="flex items-center justify-between">
                <CatalogSubLabel>TopologyParamControls</CatalogSubLabel>
                <button
                  type="button"
                  onClick={() => setParams(DEFAULT_GEOMETRY_PARAMS)}
                  className="text-[9px] uppercase tracking-wider opacity-60 hover:opacity-100 cursor-pointer"
                >
                  ↺ reset
                </button>
              </div>
              <TopologyParamControls
                activeMode={previewMode}
                params={params}
                onParamChange={handleParamChange}
              />
            </div>
          </div>
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
