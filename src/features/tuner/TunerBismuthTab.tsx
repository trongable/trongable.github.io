import React from 'react'
import { BismuthParams } from '@/features/bismuth/data/bismuthConfig'
import { TunerSlider } from '@/features/tuner/TunerControls'

interface TunerBismuthTabProps {
  bismuthParams: BismuthParams
  onBismuthParamChange: <K extends keyof BismuthParams>(
    key: K,
    val: BismuthParams[K]
  ) => void
  onResetBismuthParams: () => void
  onRegrowBismuth?: () => void
  onNewBismuthSeed?: () => void
}

/**
 * Page-specific Bismuth 3D Crystal Laboratory parameter controls covering
 * cooling kinetics, purity, pool depth, and Bi2O3 thin-film optical interference.
 */
export const TunerBismuthTab: React.FC<TunerBismuthTabProps> = ({
  bismuthParams,
  onBismuthParamChange,
  onResetBismuthParams,
  onRegrowBismuth,
  onNewBismuthSeed,
}) => {
  return (
    <div data-testid="bismuth-scene-tuner-tab" className="space-y-2.5">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider opacity-70">
        <span>Crystallization &amp; Optics</span>
        <span>#{bismuthParams.seed}</span>
      </div>

      <TunerSlider
        label="Cooling Rate"
        ariaLabel="Cooling Rate"
        labelClassName="opacity-80"
        valueDisplay={bismuthParams.coolingRate.toFixed(2)}
        min={0.15}
        max={1.0}
        step={0.05}
        value={bismuthParams.coolingRate}
        onChange={(v) => onBismuthParamChange('coolingRate', v)}
      />

      <TunerSlider
        label="Pull Temperature"
        ariaLabel="Pull Temperature"
        labelClassName="opacity-80"
        valueDisplay={`${Math.round(bismuthParams.pullTemp)}°C`}
        min={225}
        max={266}
        step={1}
        value={bismuthParams.pullTemp}
        onChange={(v) => onBismuthParamChange('pullTemp', v)}
      />

      <TunerSlider
        label="Purity"
        ariaLabel="Purity"
        labelClassName="opacity-80"
        valueDisplay={`${(bismuthParams.purity * 100).toFixed(2)}%`}
        min={0.95}
        max={0.9999}
        step={0.002}
        value={bismuthParams.purity}
        onChange={(v) => onBismuthParamChange('purity', v)}
      />

      <TunerSlider
        label="Pool Depth"
        ariaLabel="Pool Depth"
        labelClassName="opacity-80"
        valueDisplay={bismuthParams.poolDepth.toFixed(2)}
        min={0.4}
        max={1.5}
        step={0.05}
        value={bismuthParams.poolDepth}
        onChange={(v) => onBismuthParamChange('poolDepth', v)}
      />

      <TunerSlider
        label="Oxide Film Bias"
        ariaLabel="Oxide Film Bias"
        labelClassName="opacity-80"
        valueDisplay={`${bismuthParams.oxideBias >= 0 ? '+' : ''}${Math.round(bismuthParams.oxideBias)} nm`}
        min={-60}
        max={60}
        step={5}
        value={bismuthParams.oxideBias}
        onChange={(v) => onBismuthParamChange('oxideBias', v)}
      />

      <TunerSlider
        label="Iridescence"
        ariaLabel="Iridescence"
        labelClassName="opacity-80"
        valueDisplay={`${Math.round(bismuthParams.iridescenceStrength * 100)}%`}
        min={0}
        max={1.2}
        step={0.05}
        value={bismuthParams.iridescenceStrength}
        onChange={(v) => onBismuthParamChange('iridescenceStrength', v)}
      />

      <TunerSlider
        label="Silver / Gold Base"
        ariaLabel="Silver / Gold Base"
        labelClassName="opacity-80"
        valueDisplay={`${Math.round(bismuthParams.goldSilverBalance * 100)}% gold`}
        min={0}
        max={1}
        step={0.05}
        value={bismuthParams.goldSilverBalance}
        onChange={(v) => onBismuthParamChange('goldSilverBalance', v)}
      />

      <TunerSlider
        label="Growth Speed"
        ariaLabel="Growth Speed"
        labelClassName="opacity-80"
        valueDisplay={`${bismuthParams.growthSpeed.toFixed(2)}x`}
        min={0.25}
        max={2.5}
        step={0.15}
        value={bismuthParams.growthSpeed}
        onChange={(v) => onBismuthParamChange('growthSpeed', v)}
      />

      <TunerSlider
        label="Auto Spin"
        ariaLabel="Auto Spin"
        labelClassName="opacity-80"
        valueDisplay={bismuthParams.autoRotateSpeed.toFixed(2)}
        min={0}
        max={1}
        step={0.04}
        value={bismuthParams.autoRotateSpeed}
        onChange={(v) => onBismuthParamChange('autoRotateSpeed', v)}
      />

      <div className="pt-2 flex flex-col gap-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          {onRegrowBismuth && (
            <button
              type="button"
              onClick={onRegrowBismuth}
              className="py-1.5 px-2 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
            >
              ↻ Re-grow
            </button>
          )}
          {onNewBismuthSeed && (
            <button
              type="button"
              onClick={onNewBismuthSeed}
              className="py-1.5 px-2 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
            >
              ✦ New Seed
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onResetBismuthParams}
          className="w-full py-1.5 px-3 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
        >
          ↺ Reset Bismuth Lab
        </button>
      </div>
    </div>
  )
}
