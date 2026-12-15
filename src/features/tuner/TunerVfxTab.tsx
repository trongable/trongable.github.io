import React from 'react'
import type { ThemeId } from '@/context/ThemeContext'
import type { PowerMode } from '@/hooks/usePowerManager'
import { TunerSlider, TunerStyleGrid } from '@/features/tuner/TunerControls'
import { TunerThemeSection } from '@/features/tuner/TunerThemeSection'

const POWER_MODE_OPTIONS: ReadonlyArray<{ id: PowerMode; label: string; ariaLabel: string }> = [
  { id: 'standard', label: 'standard', ariaLabel: 'Power mode: standard' },
  { id: 'eco', label: 'eco', ariaLabel: 'Power mode: eco' },
]

interface TunerVfxTabProps {
  currentThemeId: ThemeId
  onThemeChange?: (id: ThemeId) => void
  customHexInput: string
  onHexChange: (val: string) => void
  activePrimaryHex: string
  autoHighlightHex: string
  contrastRatio: number
  isThemeLocked: boolean
  onToggleThemeLock?: (locked: boolean) => void
  glitchInterval: number
  onGlitchIntervalChange?: (seconds: number) => void
  imageRate: number
  onImageRateChange?: (rate: number) => void
  powerMode: PowerMode
  onPowerModeChange?: (mode: PowerMode) => void
  targetFps: number | null
  targetDpr: number | [number, number]
  isPaused: boolean
  onTogglePause?: (paused?: boolean) => void
  onTriggerGlitch?: () => void
}

/**
 * VFX & Glitch tab: theme presets, custom hex + WCAG contrast readout,
 * glitch timing, power mode governor, and animation engine pause/resume.
 */
export const TunerVfxTab: React.FC<TunerVfxTabProps> = ({
  currentThemeId,
  onThemeChange,
  customHexInput,
  onHexChange,
  activePrimaryHex,
  autoHighlightHex,
  contrastRatio,
  isThemeLocked,
  onToggleThemeLock,
  glitchInterval,
  onGlitchIntervalChange,
  imageRate,
  onImageRateChange,
  powerMode,
  onPowerModeChange,
  targetFps,
  targetDpr,
  isPaused,
  onTogglePause,
  onTriggerGlitch,
}) => {
  return (
    <div className="space-y-4 pt-1">
      <TunerThemeSection
        currentThemeId={currentThemeId}
        onThemeChange={onThemeChange}
        customHexInput={customHexInput}
        onHexChange={onHexChange}
        activePrimaryHex={activePrimaryHex}
        autoHighlightHex={autoHighlightHex}
        contrastRatio={contrastRatio}
        isThemeLocked={isThemeLocked}
        onToggleThemeLock={onToggleThemeLock}
      />

      <TunerSlider
        label="Glitch Interval"
        ariaLabel="Glitch Interval"
        valueDisplay={`${glitchInterval}s`}
        valueClassName=""
        min="2"
        max="20"
        step="1"
        value={glitchInterval}
        onChange={(v) => onGlitchIntervalChange?.(v)}
        integer
        description="Interval between periodic glitches (2s–20s)"
      />

      <TunerSlider
        label="Memory Picture Rate"
        ariaLabel="Memory Picture Rate"
        valueDisplay={`${Math.round(imageRate * 100)}%`}
        valueClassName=""
        min="0"
        max="100"
        step="5"
        value={Math.round(imageRate * 100)}
        onChange={(v) => onImageRateChange?.(v / 100)}
        integer
        description="Chance of distorted memory photo during glitches"
      />

      {/* Power & Performance Manager */}
      <div className="pt-2 border-t border-[var(--theme-primary)]/20">
        <span className="block text-[11px] font-semibold mb-1.5 opacity-90">
          Power & Performance
        </span>
        <TunerStyleGrid
          options={POWER_MODE_OPTIONS}
          activeValue={powerMode || 'standard'}
          onSelect={(mode) => onPowerModeChange?.(mode)}
          gridClassName="grid grid-cols-2 gap-1.5 mb-2"
          buttonClassName="py-1 px-1.5 rounded text-[10px] uppercase font-semibold transition-colors cursor-pointer text-center"
          activeClassName="bg-[var(--theme-primary)] text-[#1c1b22] font-bold shadow"
          inactiveClassName="border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)]"
        />
        <div className="flex items-center justify-between text-[10px] opacity-75 font-mono px-1">
          <span>Target: {targetFps ? `${targetFps} FPS` : 'Uncapped'}</span>
          <span>DPR: {Array.isArray(targetDpr) ? `${targetDpr[1]}x` : `${targetDpr}x`}</span>
        </div>
      </div>

      {/* Animation Engine Pause/Resume */}
      <div className="pt-2 border-t border-[var(--theme-primary)]/20">
        <div className="flex items-center justify-between mb-1.5">
          <div>
            <span className="text-[11px] font-semibold opacity-90">Animation Engine</span>
            <span className="block text-[9px] opacity-60">Freeze 3D canvas & all visual effects</span>
          </div>
          <button
            type="button"
            data-testid="toggle-pause-drawer"
            onClick={() => onTogglePause?.(!isPaused)}
            className={`px-2.5 py-1 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
              isPaused
                ? 'bg-[#10b981] text-white font-bold shadow'
                : 'bg-[var(--theme-primary)] text-[#1c1b22] font-bold shadow'
            }`}
            title={isPaused ? 'Resume animations & visual effects' : 'Pause animations & visual effects'}
          >
            {isPaused ? 'PAUSED (FROZEN)' : 'RUNNING (LIVE)'}
          </button>
        </div>
      </div>

      {/* Instant Trigger Glitch Burst */}
      {onTriggerGlitch && (
        <button
          type="button"
          onClick={onTriggerGlitch}
          className="w-full py-2 px-3 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
        >
          ⚡ Trigger Glitch Burst
        </button>
      )}
    </div>
  )
}
