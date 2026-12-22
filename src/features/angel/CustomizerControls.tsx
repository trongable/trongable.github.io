import React from 'react'
import {
  EYE_COLOR_PRESETS,
  EYE_STYLES,
  MOUTH_STYLES,
  SKIN_TONE_PRESETS,
  SWATCH_PALETTE,
  WING_COLOR_PRESETS,
} from '@/features/angel/angelCatalog'
import type { AngelAvatarConfig, ColorPreset } from '@/features/angel/angelCatalog'
import type { CameraFocusPreset } from '@/features/angel/AngelStudioCanvas'
import { CyberButton } from '@/components/CyberButton'
import { TunerSlider } from '@/features/tuner/TunerControls'

interface ColorRowProps {
  label: string
  value: string
  onChange: (hex: string) => void
  palette?: readonly (string | ColorPreset)[]
}

/**
 * Palette swatch row with a custom native color input picker.
 */
export const ColorRow: React.FC<ColorRowProps> = ({
  label,
  value,
  onChange,
  palette = SWATCH_PALETTE,
}) => (
  <div className="pt-2 border-t border-[var(--theme-primary)]/15">
    <div className="flex items-center justify-between mb-1.5 font-mono">
      <span className="text-[11px] font-semibold opacity-90">{label}</span>
      <span className="text-[10px] opacity-80">{value}</span>
    </div>
    <div className="flex flex-wrap items-center gap-1.5">
      {palette.map((entry) => {
        const hex = typeof entry === 'string' ? entry : entry.hex
        const title = typeof entry === 'string' ? undefined : entry.label
        const active = value.toLowerCase() === hex.toLowerCase()
        return (
          <button
            key={hex}
            type="button"
            title={title}
            onClick={() => onChange(hex)}
            className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
              active
                ? 'border-[var(--theme-highlight)] scale-110 ring-1 ring-[var(--theme-highlight)]'
                : 'border-white/20 hover:scale-105'
            }`}
            style={{ backgroundColor: hex }}
            aria-label={`Select color ${hex}`}
          />
        )
      })}
      <label className="relative w-5 h-5 rounded-full border border-[var(--theme-primary)]/40 overflow-hidden cursor-pointer flex items-center justify-center text-[9px] font-mono">
        +
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 opacity-0 cursor-pointer"
          aria-label={`Custom ${label}`}
        />
      </label>
    </div>
  </div>
)

interface BodyCustomizerTabProps {
  config: AngelAvatarConfig
  onUpdate: <K extends keyof AngelAvatarConfig>(key: K, val: AngelAvatarConfig[K]) => void
  onFocusRegion?: (preset: CameraFocusPreset) => void
}

/**
 * Body tab controls: skin tone, eye style/color, expression, blush, freckles, and wings.
 */
export const BodyCustomizerTab: React.FC<BodyCustomizerTabProps> = ({
  config,
  onUpdate,
  onFocusRegion,
}) => (
  <>
    <div>
      <span className="block text-[11px] font-semibold opacity-90 mb-1.5">skin tone</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {SKIN_TONE_PRESETS.map((tone) => {
          const active = config.skinTone.toLowerCase() === tone.hex.toLowerCase()
          return (
            <button
              key={tone.id}
              type="button"
              onClick={() => {
                onUpdate('skinTone', tone.hex)
                onFocusRegion?.('full')
              }}
              title={tone.label}
              aria-label={`Skin tone ${tone.label}`}
              className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                active
                  ? 'border-[var(--theme-highlight)] scale-110 ring-1 ring-[var(--theme-highlight)]'
                  : 'border-white/25 hover:scale-105'
              }`}
              style={{ backgroundColor: tone.hex }}
            />
          )
        })}
        <label className="relative w-6 h-6 rounded-full border border-[var(--theme-primary)]/40 overflow-hidden cursor-pointer flex items-center justify-center text-[10px]">
          +
          <input
            type="color"
            value={config.skinTone}
            onChange={(e) => {
              onUpdate('skinTone', e.target.value)
              onFocusRegion?.('full')
            }}
            className="absolute inset-0 opacity-0 cursor-pointer"
            aria-label="Custom skin tone"
          />
        </label>
      </div>
    </div>

    <div className="pt-2 border-t border-[var(--theme-primary)]/15">
      <span className="block text-[11px] font-semibold opacity-90 mb-1.5">eyes</span>
      <div className="grid grid-cols-3 gap-1.5">
        {EYE_STYLES.map((style) => (
          <CyberButton
            key={style.id}
            variant={config.eyeStyle === style.id ? 'solid' : 'outline'}
            size="sm"
            onClick={() => {
              onUpdate('eyeStyle', style.id)
              onFocusRegion?.('face')
            }}
            className="!px-1.5 truncate"
          >
            {style.label}
          </CyberButton>
        ))}
      </div>
    </div>

    <ColorRow
      label="eye color"
      value={config.eyeColor}
      palette={EYE_COLOR_PRESETS}
      onChange={(hex) => {
        onUpdate('eyeColor', hex)
        onFocusRegion?.('face')
      }}
    />

    <div className="pt-2 border-t border-[var(--theme-primary)]/15">
      <span className="block text-[11px] font-semibold opacity-90 mb-1.5">expression</span>
      <div className="grid grid-cols-3 gap-1.5">
        {MOUTH_STYLES.map((style) => (
          <CyberButton
            key={style.id}
            variant={config.mouthStyle === style.id ? 'solid' : 'outline'}
            size="sm"
            onClick={() => {
              onUpdate('mouthStyle', style.id)
              onFocusRegion?.('face')
            }}
            className="!px-1.5 truncate"
          >
            {style.label}
          </CyberButton>
        ))}
      </div>
    </div>

    <div className="pt-2 border-t border-[var(--theme-primary)]/15 space-y-2">
      <TunerSlider
        label="cheek blush"
        valueDisplay={`${Math.round(config.blushIntensity * 100)}%`}
        min="0"
        max="1"
        step="0.05"
        value={config.blushIntensity}
        onChange={(v) => {
          onUpdate('blushIntensity', v)
          onFocusRegion?.('face')
        }}
        ariaLabel="Cheek blush intensity"
        headerClassName="flex items-center justify-between text-[11px]"
        labelClassName="font-semibold opacity-90"
        valueClassName="text-[10px] opacity-80"
        inputClassName="w-full accent-[var(--theme-primary)] cursor-pointer h-1 bg-[var(--theme-primary)]/20 rounded-lg appearance-none"
      />
      <div className="flex items-center justify-between gap-2 pt-1">
        <CyberButton
          variant={config.freckles ? 'solid' : 'outline'}
          size="sm"
          onClick={() => {
            onUpdate('freckles', !config.freckles)
            onFocusRegion?.('face')
          }}
        >
          {`freckles: ${config.freckles ? 'on' : 'off'}`}
        </CyberButton>
        <CyberButton
          variant={config.wingsEnabled ? 'solid' : 'outline'}
          size="sm"
          onClick={() => {
            onUpdate('wingsEnabled', !config.wingsEnabled)
            onFocusRegion?.('wings')
          }}
        >
          {`wings: ${config.wingsEnabled ? 'on' : 'off'}`}
        </CyberButton>
      </div>
    </div>

    {config.wingsEnabled && (
      <ColorRow
        label="wing color"
        value={config.wingColor}
        palette={WING_COLOR_PRESETS}
        onChange={(hex) => {
          onUpdate('wingColor', hex)
          onFocusRegion?.('wings')
        }}
      />
    )}
  </>
)
