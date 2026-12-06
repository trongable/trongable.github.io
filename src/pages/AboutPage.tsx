import React, { useCallback, useMemo, useState } from 'react'
import { useRouter } from '@/routes/Router'
import { Tuner } from '@/features/tuner/Tuner'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import type { SkyExcludeRect } from '@/features/effects/glitchGenerators'
import { AboutSceneCanvas } from '@/features/about/scene/AboutSceneCanvas'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import {
  ABOUT_SOCIAL_LINKS,
  buildBioParagraphs,
} from '@/features/about/data/aboutData'
import {
  AboutBioParams,
  DEFAULT_ABOUT_BIO_PARAMS,
} from '@/features/about/data/aboutTunerConfig'

export const AboutPage: React.FC = () => {
  const { navigate, queryParams } = useRouter()
  const {
    currentTheme,
    targetFps,
    targetDpr,
    isSleeping,
    isTunerVisible,
    isAnimationPaused,
    isGlitching,
    glitchDuration,
    glitchImageRate,
    tunerShellProps,
  } = useScenePageShell({ queryParams })

  const [aboutParams, setAboutParams] = useState<AboutBioParams>(DEFAULT_ABOUT_BIO_PARAMS)
  const [bioExcludeRect, setBioExcludeRect] = useState<SkyExcludeRect>({
    top: 20,
    left: 18,
    right: 82,
    bottom: 82,
  })

  const handleAboutParamChange = useCallback(
    <K extends keyof AboutBioParams>(key: K, val: AboutBioParams[K]) => {
      setAboutParams((prev) => ({ ...prev, [key]: val }))
    },
    []
  )

  const handleResetAboutParams = useCallback(() => {
    setAboutParams(DEFAULT_ABOUT_BIO_PARAMS)
  }, [])

  const bioParagraphs = useMemo(() => buildBioParagraphs(), [])

  return (
    <main
      data-testid="about-page"
      data-effects-paused={isAnimationPaused ? 'true' : undefined}
      className="relative w-full h-dvh min-h-dvh bg-[#1c1b22] text-[var(--theme-primary)] overflow-hidden overscroll-none touch-none select-none"
    >
      <GpuGlitchOverlay
        isActive={isGlitching}
        duration={glitchDuration}
        primaryColor={currentTheme.primary}
        imageProbability={glitchImageRate}
        excludeRectPercent={bioExcludeRect}
      />

      {/* Top-Left Minimalist Navigation */}
      <button
        type="button"
        onClick={() => navigate('/?expanded=true')}
        className="fixed top-6 left-6 z-40 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
        aria-label="Return home"
      >
        ← home
      </button>

      {/* 3D WebGL Scene: Gravitational Bio Text, Coplanar Social Icons, Radial Lensing, Starfield */}
      <div className="absolute inset-0 w-full h-full">
        <AboutSceneCanvas
          theme={currentTheme}
          aboutParams={aboutParams}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isSleeping={isSleeping}
          isPaused={isAnimationPaused}
          onContentBoundsChange={setBioExcludeRect}
        />
      </div>

      {/* Screen Reader & Keyboard Accessible Heading, Bio, and Links Mirror */}
      <div className="sr-only">
        <h1>about</h1>
        <article aria-label="Bio">
          {bioParagraphs.map((segments, pIdx) => (
            <p key={pIdx}>
              {segments.map((seg, sIdx) =>
                seg.href ? (
                  <a
                    key={sIdx}
                    href={seg.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {seg.text}
                  </a>
                ) : (
                  <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                )
              )}
            </p>
          ))}
        </article>
        <nav aria-label="Social Links">
          {ABOUT_SOCIAL_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.label}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>

      {/* Global Developer Tuner HUD (z-[60]) */}
      {isTunerVisible && (
        <Tuner
          isAboutPage={true}
          aboutParams={aboutParams}
          onAboutParamChange={handleAboutParamChange}
          onResetAboutParams={handleResetAboutParams}
          {...tunerShellProps}
        />
      )}
    </main>
  )
}
