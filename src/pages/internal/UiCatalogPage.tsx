import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from '@/routes/Router'
import { useTheme } from '@/context/ThemeContext'
import { usePowerManager } from '@/hooks/usePowerManager'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { ReturnHomeButton } from '@/pages/shared/ReturnHomeButton'
import { CatalogFoundationsSection } from '@/pages/internal/CatalogFoundationsSection'
import { CatalogTunerSection } from '@/pages/internal/CatalogTunerSection'
import { CatalogShellSection } from '@/pages/internal/CatalogShellSection'
import { CatalogEffectsSection } from '@/pages/internal/CatalogEffectsSection'
import { CatalogHomeSection } from '@/pages/internal/CatalogHomeSection'
import { CatalogGallerySection } from '@/pages/internal/CatalogGallerySection'
import { CatalogMarblesSection } from '@/pages/internal/CatalogMarblesSection'
import { CatalogAboutSection } from '@/pages/internal/CatalogAboutSection'
import { CatalogAngelSection } from '@/pages/internal/CatalogAngelSection'

const JUMP_LINKS = [
  { href: '#section-foundations', label: '1 Foundations' },
  { href: '#section-tuner', label: '2 Primitives' },
  { href: '#section-shell', label: '3 Shell' },
  { href: '#section-effects', label: '4 Effects' },
  { href: '#section-home', label: '5 Home' },
  { href: '#section-gallery', label: '6 Gallery' },
  { href: '#section-marbles', label: '7 Marbles' },
  { href: '#section-about', label: '8 About' },
  { href: '#section-angel', label: '9 Angel' },
] as const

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
            <p className="text-xs text-neutral-400 mt-1">
              Complete reference of design tokens, Tuner primitives, global shell chrome, effects,
              and route-specific UI across every page.
            </p>
          </div>
          <nav aria-label="Catalog sections" className="flex flex-wrap gap-1.5 font-mono text-[11px]">
            {JUMP_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded border border-neutral-800 bg-[#19191d] px-2.5 py-1 text-neutral-400 hover:border-neutral-600 hover:text-neutral-100 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </header>

        <CatalogFoundationsSection />
        <CatalogTunerSection
          powerMode={powerMode}
          onPowerModeChange={setPowerMode}
          targetFps={targetFps}
          targetDpr={targetDpr}
          onTriggerGlitch={triggerGlitchPreview}
        />
        <CatalogShellSection />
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
        <CatalogHomeSection
          currentTheme={currentTheme}
          isGlitching={isGlitchPreviewActive}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isSleeping={isSleeping}
          onNavigate={navigate}
        />
        <CatalogGallerySection />
        <CatalogMarblesSection />
        <CatalogAboutSection />
        <CatalogAngelSection />
      </div>
    </main>
  )
}
