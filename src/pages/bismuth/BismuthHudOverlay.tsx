import React, { useState } from 'react'
import { ChevronDown, ChevronUp, RefreshCw, Sparkles } from 'lucide-react'
import type { BismuthParams, BismuthTelemetry } from '@/features/bismuth/data/bismuthConfig'
import type { HopperClusterStats } from '@/features/bismuth/math/bismuthCrystalMath'

export interface BismuthHudOverlayProps {
  params: BismuthParams
  telemetry: BismuthTelemetry
  stats: HopperClusterStats | null
  onParamChange: <K extends keyof BismuthParams>(key: K, val: BismuthParams[K]) => void
  onRegrow: () => void
  onNewPiece: () => void
}

interface CompactVarSliderProps {
  label: string
  valueDisplay: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
}

const CompactVarSlider: React.FC<CompactVarSliderProps> = ({
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
}) => (
  <div>
    <div className="flex justify-between text-[10px] tracking-wider mb-0.5">
      <span className="opacity-75">{label}</span>
      <span className="font-semibold text-[var(--theme-highlight)]">{valueDisplay}</span>
    </div>
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full accent-[var(--theme-primary)] cursor-pointer"
    />
  </div>
)

/**
 * Minimalist laboratory HUD for `/bismuth`: live cooling/oxidation telemetry pill
 * and compact bottom-left growth action & physical parameter controls.
 */
export const BismuthHudOverlay: React.FC<BismuthHudOverlayProps> = ({
  params,
  telemetry,
  stats,
  onParamChange,
  onRegrow,
  onNewPiece,
}) => {
  const [isVarsOpen, setIsVarsOpen] = useState(false)

  return (
    <>
      {/* Top-center cooling & oxidation readout */}
      <div
        data-testid="bismuth-telemetry-pill"
        className="pointer-events-none fixed top-14 sm:top-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-[var(--theme-primary)]/30 bg-[#14131a]/80 backdrop-blur-md font-mono text-[10px] sm:text-[11px] tracking-widest lowercase text-[var(--theme-primary)] whitespace-nowrap"
      >
        <span className="font-semibold text-[var(--theme-highlight)]">
          {telemetry.tempC.toFixed(1)}°c
        </span>
        <span className="opacity-35">·</span>
        <span data-testid="bismuth-stage-label">{telemetry.stage}</span>
        <span className="opacity-35">·</span>
        <span className="opacity-80">{Math.round(telemetry.meanOxideNm)} nm</span>
        <span className="hidden sm:inline opacity-35">·</span>
        <span className="hidden sm:inline opacity-70" data-testid="bismuth-seed-readout">
          #{params.seed}
        </span>
      </div>

      {/* Bottom-left growth dock (kept clear of bottom-right Tuner) */}
      <div
        data-testid="bismuth-hud-dock"
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed bottom-5 left-4 right-4 sm:left-6 sm:right-auto sm:w-72 z-40 flex flex-col gap-2 font-mono text-xs lowercase text-[var(--theme-primary)]"
      >
        {isVarsOpen && (
          <div
            data-testid="bismuth-vars-drawer"
            className="rounded-xl border border-[var(--theme-primary)]/30 bg-[#14131a]/90 backdrop-blur-md p-3.5 shadow-2xl space-y-2.5"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-primary)]/15 pb-1.5 text-[10px] tracking-widest opacity-80">
              <span>growth kinetics</span>
              <span>
                #{params.seed}
                {stats ? ` · ${stats.unitCount} spires` : ''}
              </span>
            </div>

            <CompactVarSlider
              label="cooling rate"
              min={0.15}
              max={1.0}
              step={0.05}
              value={params.coolingRate}
              valueDisplay={params.coolingRate.toFixed(2)}
              onChange={(v) => onParamChange('coolingRate', v)}
            />

            <CompactVarSlider
              label="pull temp"
              min={225}
              max={266}
              step={1}
              value={params.pullTemp}
              valueDisplay={`${Math.round(params.pullTemp)}°c`}
              onChange={(v) => onParamChange('pullTemp', v)}
            />

            <CompactVarSlider
              label="purity"
              min={0.95}
              max={0.9999}
              step={0.002}
              value={params.purity}
              valueDisplay={`${(params.purity * 100).toFixed(2)}%`}
              onChange={(v) => onParamChange('purity', v)}
            />

            <CompactVarSlider
              label="pool depth"
              min={0.4}
              max={1.5}
              step={0.05}
              value={params.poolDepth}
              valueDisplay={params.poolDepth.toFixed(2)}
              onChange={(v) => onParamChange('poolDepth', v)}
            />
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            data-testid="bismuth-regrow-button"
            onClick={onRegrow}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--theme-primary)]/35 bg-[#14131a]/85 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md tracking-wider text-[11px]"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>re-grow</span>
          </button>

          <button
            type="button"
            data-testid="bismuth-new-piece-button"
            onClick={onNewPiece}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--theme-primary)]/35 bg-[#14131a]/85 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md tracking-wider text-[11px]"
          >
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>new piece</span>
          </button>

          <button
            type="button"
            data-testid="bismuth-vars-toggle"
            aria-expanded={isVarsOpen}
            onClick={() => setIsVarsOpen((prev) => !prev)}
            className={`ml-auto sm:ml-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer backdrop-blur-md tracking-wider text-[11px] ${
              isVarsOpen
                ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)] text-[#1c1b22] font-semibold'
                : 'border-[var(--theme-primary)]/35 bg-[#14131a]/85 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)]'
            }`}
          >
            <span>vars</span>
            {isVarsOpen ? (
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </>
  )
}
