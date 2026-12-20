import React, { useState } from 'react'
import { useSound } from '@/context/SoundContext'
import type { PowerMode } from '@/hooks/usePowerManager'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'
import { TunerSlider } from '@/features/tuner/TunerControls'
import { scrambleGlyphs } from '@/utils/glyphUtils'
import {
  CatalogCard,
  CatalogPillSelector,
  CatalogSection,
  CatalogSubLabel,
} from '@/pages/internal/CatalogShared'

const POWER_OPTIONS: readonly { id: PowerMode; label: string }[] = [
  { id: 'standard', label: 'standard' },
  { id: 'eco', label: 'eco' },
]

interface CatalogEffectsSectionProps {
  imageProbability: number
  onImageProbabilityChange: (prob: number) => void
  onTriggerGlitch: () => void
  powerMode: PowerMode
  onPowerModeChange: (mode: PowerMode) => void
  targetFps: number | null
  targetDpr: number | [number, number]
  isSleeping: boolean
}

export const CatalogEffectsSection: React.FC<CatalogEffectsSectionProps> = ({
  imageProbability,
  onImageProbabilityChange,
  onTriggerGlitch,
  powerMode,
  onPowerModeChange,
  targetFps,
  targetDpr,
  isSleeping,
}) => {
  const { isMuted } = useSound()
  const { play: playHi75 } = useWrappedButtonSounds('hi75-medium')
  const { play: playTonalOn } = useWrappedButtonSounds('tonal-on')
  const { play: playKnob } = useWrappedButtonSounds('hi75-knob')

  const [sampleText, setSampleText] = useState('ui catalog')
  const [glitchTextKey, setGlitchTextKey] = useState(0)
  const [shearActive, setShearActive] = useState(false)
  const [scanlineKey, setScanlineKey] = useState(0)

  const dprLabel = Array.isArray(targetDpr) ? `[${targetDpr[0]}, ${targetDpr[1]}]` : `${targetDpr}`

  return (
    <CatalogSection
      id="section-effects"
      title="4. Effects, Power & Audio"
      subtitle="Glitch VFX overlay, glyph scrambling, CSS keyframe classes, dynamic DPR power governor, and button-sounds sprites."
    >
      <CatalogCard className="space-y-5 font-mono text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3">
            <CatalogSubLabel>scrambleGlyphs</CatalogSubLabel>
            <div className="flex items-center justify-between gap-3">
              <span className="text-neutral-200 min-w-28">{sampleText}</span>
              <button
                type="button"
                onClick={() =>
                  setSampleText((prev) =>
                    prev === 'ui catalog' ? scrambleGlyphs('ui catalog', 4) : 'ui catalog'
                  )
                }
                className="rounded border border-neutral-700 px-3 py-1.5 text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                scrambleGlyphs
              </button>
            </div>
          </div>

          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3">
            <CatalogSubLabel>GpuGlitchOverlay</CatalogSubLabel>
            <TunerSlider
              label="Memory Photo Rate"
              ariaLabel="Catalog glitch image probability"
              valueDisplay={`${Math.round(imageProbability * 100)}%`}
              min={0}
              max={100}
              step={10}
              value={Math.round(imageProbability * 100)}
              onChange={(v) => onImageProbabilityChange(v / 100)}
              integer
            />
            <button
              type="button"
              onClick={onTriggerGlitch}
              className="w-full rounded border border-neutral-700 px-3 py-1.5 text-neutral-200 hover:border-[var(--theme-primary)] cursor-pointer"
            >
              Trigger GpuGlitchOverlay
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-3">
          <CatalogSubLabel>CSS Glitch & Motion Classes (respects prefers-reduced-motion)</CatalogSubLabel>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded border border-neutral-800 bg-[#141417] p-3 flex flex-col justify-between gap-2">
              <span
                key={glitchTextKey}
                className={`text-sm text-[var(--theme-primary)] ${glitchTextKey > 0 ? 'glitch-active' : ''}`}
              >
                .glitch-active
              </span>
              <button
                type="button"
                onClick={() => setGlitchTextKey((k) => k + 1)}
                className="self-start rounded border border-neutral-700 px-2 py-1 text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                Play slice
              </button>
            </div>
            <div className="rounded border border-neutral-800 bg-[#141417] p-3 flex flex-col justify-between gap-2">
              <span
                className={`text-sm text-[var(--theme-highlight)] inline-block ${
                  shearActive ? 'glitch-shear-active' : ''
                }`}
              >
                .glitch-shear-active
              </span>
              <button
                type="button"
                onClick={() => setShearActive((a) => !a)}
                className="self-start rounded border border-neutral-700 px-2 py-1 text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                {shearActive ? 'Stop shear' : 'Toggle shear'}
              </button>
            </div>
            <div className="relative overflow-hidden rounded border border-neutral-800 bg-[#141417] p-3 flex flex-col justify-between gap-2">
              {scanlineKey > 0 && <div key={scanlineKey} className="glitch-scanline" />}
              <span className="text-sm text-neutral-300">.glitch-scanline</span>
              <button
                type="button"
                onClick={() => setScanlineKey((k) => k + 1)}
                className="self-start rounded border border-neutral-700 px-2 py-1 text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                Play scanline
              </button>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            data-testid="catalog-power-readout"
            className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3"
          >
            <CatalogSubLabel>usePowerManager Readout</CatalogSubLabel>
            <div className="flex items-center justify-between gap-2">
              <CatalogPillSelector
                options={POWER_OPTIONS}
                activeId={powerMode}
                onSelect={onPowerModeChange}
                className="flex gap-1.5"
                buttonPadding="px-2.5 py-1 text-[11px]"
              />
              <span className="text-[11px] text-neutral-300">
                {isSleeping ? 'sleeping' : 'active'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[10px] text-neutral-400">
              <span>mode: {powerMode}</span>
              <span>fps: {targetFps ?? 'native'}</span>
              <span>dpr: {dprLabel}</span>
            </div>
          </div>

          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3">
            <CatalogSubLabel>
              UI Sound Sprites ({isMuted ? 'globally muted' : 'audio active'})
            </CatalogSubLabel>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => playHi75()}
                className="rounded border border-neutral-700 px-2.5 py-1.5 text-[11px] text-neutral-300 hover:border-[var(--theme-primary)] cursor-pointer"
              >
                hi75-medium
              </button>
              <button
                type="button"
                onClick={() => playTonalOn()}
                className="rounded border border-neutral-700 px-2.5 py-1.5 text-[11px] text-neutral-300 hover:border-[var(--theme-primary)] cursor-pointer"
              >
                tonal-on
              </button>
              <button
                type="button"
                onClick={() => playKnob()}
                className="rounded border border-neutral-700 px-2.5 py-1.5 text-[11px] text-neutral-300 hover:border-[var(--theme-primary)] cursor-pointer"
              >
                hi75-knob
              </button>
            </div>
          </div>
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
