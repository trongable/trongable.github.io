import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from '@/routes/Router'
import { useTheme } from '@/context/ThemeContext'
import { usePowerManager } from '@/hooks/usePowerManager'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { ReturnHomeButton } from '@/pages/shared/ReturnHomeButton'
import { CatalogThemesSection } from '@/pages/internal/CatalogThemesSection'
import { CatalogTypographySection } from '@/pages/internal/CatalogTypographySection'
import { CatalogComponentsSection } from '@/pages/internal/CatalogComponentsSection'
import { CatalogEffectsSection } from '@/pages/internal/CatalogEffectsSection'
import { CatalogAnimationsSection } from '@/pages/internal/CatalogAnimationsSection'
import { CatalogGeometrySection } from '@/pages/internal/CatalogGeometrySection'

const JUMP_LINKS = [
  { id: 'section-themes', label: '1 Themes' },
  { id: 'section-typography', label: '2 Typography' },
  { id: 'section-components', label: '3 Components' },
  { id: 'section-effects', label: '4 Effects' },
  { id: 'section-animations', label: '5 Animations' },
  { id: 'section-geometry', label: '6 Geometry' },
] as const

const jumpToSection = (id: string) => {
  const el = document.getElementById(id)
  if (!el) return
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  el.scrollIntoView?.({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
}

/**
 * Internal UI Catalog page (`/ui-catalog`), accessible exclusively via the
 * `ui-catalog` command in CyberTerminalLine.
 */
export const UiCatalogPage: React.FC = () => {
  const { navigate } = useRouter()
  const { currentTheme } = useTheme()
  const { powerMode, setPowerMode, targetFps, targetDpr, isSleeping } = usePowerManager()

  const [isGlitchPreviewActive, setIsGlitchPreviewActive] = useState(false)
  const [imageProbability, setImageProbability] = useState(0)
  const glitchTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (glitchTimerRef.current !== null) {
        window.clearTimeout(glitchTimerRef.current)
      }
    }
  }, [])

  const triggerGlitchPreview = () => {
    setIsGlitchPreviewActive(true)
    if (glitchTimerRef.current !== null) {
      window.clearTimeout(glitchTimerRef.current)
    }
    glitchTimerRef.current = window.setTimeout(() => {
      glitchTimerRef.current = null
      setIsGlitchPreviewActive(false)
    }, 600)
  }

  return (
    <main
      data-testid="ui-catalog-page"
      className="min-h-dvh w-full bg-[#141417] text-neutral-200 px-6 py-16 md:px-12"
    >
      <GpuGlitchOverlay
        isActive={isGlitchPreviewActive}
        duration={600}
        primaryColor={currentTheme.primary}
        imageProbability={imageProbability}
      />

      <ReturnHomeButton
        onClick={() => navigate('/?expanded=true')}
        className="fixed top-6 left-6 z-40 font-mono text-xs text-neutral-400 hover:text-neutral-100 transition-colors cursor-pointer"
      />

      <div className="mx-auto max-w-5xl space-y-12">
        <header className="border-b border-neutral-800 pb-6 space-y-4">
          <div>
            <p className="font-mono text-[11px] text-neutral-500 mb-1">internal / ui-catalog</p>
            <h1 className="text-xl font-medium text-neutral-100">UI Catalog</h1>
          </div>
          <nav aria-label="Catalog sections" className="flex flex-wrap gap-1.5 font-mono text-[11px]">
            {JUMP_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => jumpToSection(link.id)}
                className="rounded border border-neutral-800 bg-[#19191d] px-2.5 py-1 text-neutral-400 hover:border-neutral-600 hover:text-neutral-100 transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </header>

        <CatalogThemesSection />
        <CatalogTypographySection />
        <CatalogComponentsSection />
        <CatalogEffectsSection
          imageProbability={imageProbability}
          onImageProbabilityChange={setImageProbability}
          onTriggerGlitch={triggerGlitchPreview}
          powerMode={powerMode}
          onPowerModeChange={setPowerMode}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isSleeping={isSleeping}
        />
        <CatalogAnimationsSection />
        <CatalogGeometrySection
          currentTheme={currentTheme}
          isGlitching={isGlitchPreviewActive}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isSleeping={isSleeping}
          onNavigate={navigate}
        />
      </div>
    </main>
  )
}
