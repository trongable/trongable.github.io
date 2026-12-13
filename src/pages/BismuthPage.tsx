import React, { useCallback, useState } from 'react'
import { useRouter } from '@/routes/Router'
import { Tuner } from '@/features/tuner/Tuner'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import { ReturnHomeButton } from '@/pages/shared/ReturnHomeButton'
import {
  BismuthParams,
  BismuthTelemetry,
  computeCoolingTelemetry,
  DEFAULT_BISMUTH_PARAMS,
  generateRandomBismuthSeed,
  parseSeedQueryParam,
} from '@/features/bismuth/data/bismuthConfig'
import type { HopperClusterStats } from '@/features/bismuth/math/bismuthCrystalMath'
import { BismuthSceneCanvas } from '@/features/bismuth/scene/BismuthSceneCanvas'
import { BismuthHudOverlay } from '@/pages/bismuth/BismuthHudOverlay'

export const BismuthPage: React.FC = () => {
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

  const initialPaused = isAnimationPaused
  const initialProgress = initialPaused ? 1 : 0

  const [bismuthParams, setBismuthParams] = useState<BismuthParams>(() => ({
    ...DEFAULT_BISMUTH_PARAMS,
    seed: parseSeedQueryParam(queryParams?.seed, DEFAULT_BISMUTH_PARAMS.seed),
  }))

  const [growthNonce, setGrowthNonce] = useState(0)
  const [stats, setStats] = useState<HopperClusterStats | null>(null)
  const [telemetry, setTelemetry] = useState<BismuthTelemetry>(() =>
    computeCoolingTelemetry(initialProgress, DEFAULT_BISMUTH_PARAMS)
  )

  const initialYaw = queryParams?.yaw !== undefined ? Number(queryParams.yaw) : undefined
  const initialPitch = queryParams?.pitch !== undefined ? Number(queryParams.pitch) : undefined

  const handleParamChange = useCallback(
    <K extends keyof BismuthParams>(key: K, val: BismuthParams[K]) => {
      setBismuthParams((prev) => ({ ...prev, [key]: val }))
    },
    []
  )

  const handleResetParams = useCallback(() => {
    setBismuthParams(DEFAULT_BISMUTH_PARAMS)
    setGrowthNonce((n) => n + 1)
  }, [])

  const handleRegrow = useCallback(() => {
    setGrowthNonce((n) => n + 1)
  }, [])

  const handleNewPiece = useCallback(() => {
    setBismuthParams((prev) => ({
      ...prev,
      seed: generateRandomBismuthSeed(),
    }))
    setGrowthNonce((n) => n + 1)
  }, [])

  return (
    <main
      data-testid="bismuth-page"
      data-effects-paused={isAnimationPaused ? 'true' : undefined}
      className="relative w-full h-dvh min-h-dvh bg-[#1c1b22] text-[var(--theme-primary)] overflow-hidden overscroll-none touch-none select-none"
    >
      <GpuGlitchOverlay
        isActive={isGlitching}
        duration={glitchDuration}
        primaryColor={currentTheme.primary}
        imageProbability={glitchImageRate}
      />

      {/* Top-Left Minimalist Navigation */}
      <ReturnHomeButton onClick={() => navigate('/?expanded=true')} />

      {/* Screen Reader Accessible Heading */}
      <h1 className="sr-only">bismuth</h1>

      {/* 3D WebGL Scene: Mid-Air Hopper Crystallization & Thin-Film Interference */}
      <div className="absolute inset-0 w-full h-full">
        <BismuthSceneCanvas
          theme={currentTheme}
          params={bismuthParams}
          growthNonce={growthNonce}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isSleeping={isSleeping}
          isPaused={isAnimationPaused}
          initialProgress={initialProgress}
          initialYaw={Number.isFinite(initialYaw) ? initialYaw : undefined}
          initialPitch={Number.isFinite(initialPitch) ? initialPitch : undefined}
          onStatsChange={setStats}
          onTelemetryChange={setTelemetry}
        />
      </div>

      <BismuthHudOverlay
        params={bismuthParams}
        telemetry={telemetry}
        stats={stats}
        onParamChange={handleParamChange}
        onRegrow={handleRegrow}
        onNewPiece={handleNewPiece}
      />

      {/* Global Developer Tuner HUD (z-[60]) */}
      {isTunerVisible && (
        <Tuner
          isBismuthPage={true}
          bismuthParams={bismuthParams}
          onBismuthParamChange={handleParamChange}
          onResetBismuthParams={handleResetParams}
          onRegrowBismuth={handleRegrow}
          onNewBismuthSeed={handleNewPiece}
          {...tunerShellProps}
        />
      )}
    </main>
  )
}
