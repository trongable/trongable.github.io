import React, { useState } from 'react'
import type { ThemeColor } from '@/context/ThemeContext'
import { useAngelContainer } from '@/features/angel/AngelContainerContext'
import { ANGEL_CONTAINER_STYLES } from '@/features/angel/data/angelContainerMeta'
import { SceneContainer } from '@/features/scene/SceneContainer'
import { GeometryDispatcher } from '@/features/topologies/GeometryDispatcher'
import {
  DEFAULT_GEOMETRY_PARAMS,
  GEOMETRY_MODES,
  GeometryMode,
} from '@/features/topologies/config/geometryConfig'
import {
  CatalogCard,
  CatalogPillSelector,
  CatalogSection,
  CatalogSubLabel,
} from '@/pages/internal/CatalogShared'

interface CatalogGeometrySectionProps {
  currentTheme: ThemeColor
  isGlitching: boolean
  targetFps: number | null
  targetDpr: number | [number, number]
  isSleeping: boolean
  onNavigate: (path: string) => void
}

export const CatalogGeometrySection: React.FC<CatalogGeometrySectionProps> = ({
  currentTheme,
  isGlitching,
  targetFps,
  targetDpr,
  isSleeping,
  onNavigate,
}) => {
  const { containerStyle, setContainerStyle } = useAngelContainer()
  const [previewMode, setPreviewMode] = useState<GeometryMode>('halo')
  const [isPreviewPaused, setIsPreviewPaused] = useState(false)

  const activeMeta = GEOMETRY_MODES.find((m) => m.id === previewMode) ?? GEOMETRY_MODES[0]
  const activeContainerMeta =
    ANGEL_CONTAINER_STYLES.find((st) => st.id === containerStyle) ?? ANGEL_CONTAINER_STYLES[0]

  return (
    <CatalogSection id="section-geometry" title="6. Geometry & Angel Container">
      <CatalogCard className="space-y-4 font-mono text-xs">
        <div className="space-y-2">
          <CatalogSubLabel>ANGEL_CONTAINER_STYLES</CatalogSubLabel>
          <CatalogPillSelector
            options={ANGEL_CONTAINER_STYLES}
            activeId={containerStyle}
            onSelect={setContainerStyle}
            className="flex flex-wrap gap-1.5 text-[11px]"
            buttonPadding="px-2.5 py-1"
          />
          <p className="text-[11px] text-neutral-400">
            <span className="text-[var(--theme-primary)]">{activeContainerMeta.name}</span> —{' '}
            {activeContainerMeta.description}
          </p>
        </div>

        <div className="pt-3 border-t border-neutral-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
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

          <p className="text-[11px] text-neutral-400">
            <span className="text-[var(--theme-primary)]">{activeMeta.name}</span> —{' '}
            {activeMeta.description}
          </p>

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
                params={DEFAULT_GEOMETRY_PARAMS}
                isExpanded={true}
                onSelect={onNavigate}
                isGlitching={isGlitching}
                isPaused={isPreviewPaused}
                theme={currentTheme}
              />
            </SceneContainer>
          </div>
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
