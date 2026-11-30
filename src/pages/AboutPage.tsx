import React, { useCallback, useMemo, useState } from 'react'
import { useRouter } from '@/routes/Router'
import { useTheme } from '@/context/ThemeContext'
import { usePowerManager } from '@/hooks/usePowerManager'
import { useTuner } from '@/features/tuner/TunerContext'
import { Tuner } from '@/features/tuner/Tuner'
import { useGlitchScheduler } from '@/features/effects/useGlitchScheduler'
import { AboutSceneCanvas } from '@/features/about/scene/AboutSceneCanvas'
import {
  ABOUT_MARBLE_SPECS,
  ABOUT_SOCIAL_LINKS,
  AboutMarbleSpec,
  buildBioParagraphs,
  randomizeMarbleSpecs,
} from '@/features/about/data/aboutData'
import {
  AboutSceneParams,
  DEFAULT_ABOUT_PARAMS,
} from '@/features/about/data/aboutTunerConfig'

export const AboutPage: React.FC = () => {
  const { navigate, queryParams } = useRouter()
  const { isTunerVisible, setIsTunerVisible } = useTuner()
  const {
    currentTheme,
    randomizeTheme,
    setTheme,
    setCustomColor,
    isThemeLocked,
    setIsThemeLocked,
  } = useTheme()
  const {
    isDocumentVisible,
    powerMode,
    setPowerMode,
    targetFps,
    targetDpr,
    isSleeping,
  } = usePowerManager()

  const isPauseParam =
    queryParams?.paused === 'true' ||
    queryParams?.paused === '1' ||
    queryParams?.pause === 'true' ||
    queryParams?.pause === '1'
  const [isAnimationPaused, setIsAnimationPaused] = useState<boolean>(() => isPauseParam)

  const [aboutParams, setAboutParams] = useState<AboutSceneParams>(DEFAULT_ABOUT_PARAMS)
  const [marbleSpecs, setMarbleSpecs] = useState<AboutMarbleSpec[]>(() => {
    if (queryParams?.random === 'false') {
      return ABOUT_MARBLE_SPECS
    }
    return randomizeMarbleSpecs(ABOUT_MARBLE_SPECS)
  })
  const [dropTrigger, setDropTrigger] = useState(0)
  const [isTextDismissed, setIsTextDismissed] = useState(false)
  const [isSkateparkActive, setIsSkateparkActive] = useState(false)
  const [skateparkSeed, setSkateparkSeed] = useState<number>(() =>
    Math.max(1, Math.floor(Math.random() * 100000))
  )

  const {
    isGlitching,
    glitchInterval,
    setGlitchInterval,
    glitchImageRate,
    setGlitchImageRate,
    handleTriggerGlitchBurst,
  } = useGlitchScheduler({
    isDocumentVisible,
    isAnimationPaused,
    isThemeLocked,
    randomizeTheme,
  })

  const handleAboutParamChange = useCallback(
    <K extends keyof AboutSceneParams>(key: K, val: AboutSceneParams[K]) => {
      setAboutParams((prev) => ({ ...prev, [key]: val }))
    },
    []
  )

  const handleResetAboutParams = useCallback(() => {
    setAboutParams(DEFAULT_ABOUT_PARAMS)
    setIsTextDismissed(false)
    setIsSkateparkActive(false)
  }, [])

  const handleRedropMarbles = useCallback(() => {
    setMarbleSpecs(randomizeMarbleSpecs(ABOUT_MARBLE_SPECS))
    setDropTrigger((prev) => prev + 1)
  }, [])

  const handlePinchOut = useCallback(() => {
    setIsTextDismissed(true)
    setIsSkateparkActive(true)
  }, [])

  const handlePinchIn = useCallback(() => {
    setIsTextDismissed(false)
  }, [])

  const handleRegenerateSkatepark = useCallback(() => {
    setIsSkateparkActive(true)
    setSkateparkSeed((prev) => (prev * 1103515245 + 12345) >>> 0 || 1337)
  }, [])

  const bioParagraphs = useMemo(() => buildBioParagraphs(), [])

  return (
    <main
      data-testid="about-page"
      data-effects-paused={isAnimationPaused ? 'true' : undefined}
      className="relative w-full h-dvh min-h-dvh bg-[#1c1b22] text-[var(--theme-primary)] overflow-hidden overscroll-none touch-none select-none"
    >
      {/* Top-Left Minimalist Navigation */}
      <button
        type="button"
        onClick={() => navigate('/?expanded=true')}
        className="fixed top-6 left-6 z-40 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
        aria-label="Return home"
      >
        ← home
      </button>

      {/* 3D WebGL Scene: Gravitational Bio Text, Coplanar Social Icons, Mesh Floor, Ornament Marbles, Background Glitch */}
      <div className="absolute inset-0 w-full h-full">
        <AboutSceneCanvas
          theme={currentTheme}
          marbleSpecs={marbleSpecs}
          dropTrigger={dropTrigger}
          aboutParams={aboutParams}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isSleeping={isSleeping}
          isPaused={isAnimationPaused}
          isGlitching={isGlitching && !isAnimationPaused}
          glitchImageRate={glitchImageRate}
          isTextDismissed={isTextDismissed}
          isSkateparkActive={isSkateparkActive}
          skateparkSeed={skateparkSeed}
          onPinchOut={handlePinchOut}
          onPinchIn={handlePinchIn}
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
          onRedropMarbles={handleRedropMarbles}
          isSkateparkActive={isSkateparkActive}
          isTextDismissed={isTextDismissed}
          onToggleSkatepark={(active) => setIsSkateparkActive(active)}
          onToggleTextDismissed={(dismissed) => setIsTextDismissed(dismissed)}
          onRegenerateSkatepark={handleRegenerateSkatepark}
          onClose={() => setIsTunerVisible(false)}
          currentThemeId={currentTheme.id}
          currentThemePrimary={currentTheme.primary}
          currentThemeHighlight={currentTheme.highlight}
          onThemeChange={setTheme}
          onCustomColorChange={setCustomColor}
          isThemeLocked={isThemeLocked}
          onToggleThemeLock={setIsThemeLocked}
          glitchInterval={glitchInterval}
          onGlitchIntervalChange={setGlitchInterval}
          imageRate={glitchImageRate}
          onImageRateChange={setGlitchImageRate}
          onTriggerGlitch={handleTriggerGlitchBurst}
          powerMode={powerMode}
          onPowerModeChange={setPowerMode}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isPaused={isAnimationPaused}
          onTogglePause={(paused) =>
            setIsAnimationPaused(typeof paused === 'boolean' ? paused : !isAnimationPaused)
          }
        />
      )}
    </main>
  )
}
