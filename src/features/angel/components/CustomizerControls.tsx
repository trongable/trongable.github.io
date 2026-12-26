import React from 'react'
import {
  EYE_COLOR_PRESETS,
  EYE_STYLES,
  MOUTH_STYLES,
  SKIN_TONE_PRESETS,
  SWATCH_PALETTE,
  WING_COLOR_PRESETS,
} from '@/features/angel/data/angelCatalog'
import type { AngelAvatarConfig, ColorPreset } from '@/features/angel/data/angelCatalog'
import type { CameraFocusPreset } from '@/features/angel/scene/AngelStudioCanvas'
import { CyberButton } from '@/components/CyberButton'
import { TunerSlider } from '@/features/tuner/TunerControls'

interface ColorRowProps {
  label: string
  value: string
  onChange: (hex: string) => void
  palette?: readonly (string | ColorPreset)[]
  containerClassName?: string
  showHeaderValue?: boolean
  swatchSizeClassName?: string
  inactiveBorderClassName?: string
  pickerTextClassName?: string
  formatAriaLabel?: (entry: string | ColorPreset, hex: string) => string
  customAriaLabel?: string
}

/**
 * Palette swatch row with a custom native color input picker.
 */
export const ColorRow: React.FC<ColorRowProps> = ({
  label,
  value,
  onChange,
  palette = SWATCH_PALETTE,
  containerClassName = 'pt-2 border-t border-[var(--theme-primary)]/15',
  showHeaderValue = true,
  swatchSizeClassName = 'w-5 h-5',
  inactiveBorderClassName = 'border-white/20 hover:scale-105',
  pickerTextClassName = 'text-[9px] font-mono',
  formatAriaLabel = (_entry, hex) => `Select color ${hex}`,
  customAriaLabel,
}) => (
  <div className={containerClassName}>
    {showHeaderValue ? (
      <div className="flex items-center justify-between mb-1.5 font-mono">
        <span className="text-[11px] font-semibold opacity-90">{label}</span>
        <span className="text-[10px] opacity-80">{value}</span>
      </div>
    ) : (
      <span className="block text-[11px] font-semibold opacity-90 mb-1.5">{label}</span>
    )}
    <div className="flex flex-wrap items-center gap-1.5">
      {palette.map((entry) => {
        const hex = typeof entry === 'string' ? entry : entry.hex
        const key = typeof entry === 'string' ? hex : entry.id
        const title = typeof entry === 'string' ? undefined : entry.label
        const active = value.toLowerCase() === hex.toLowerCase()
        return (
          <button
            key={key}
            type="button"
            title={title}
            onClick={() => onChange(hex)}
            className={`${swatchSizeClassName} rounded-full border transition-transform cursor-pointer ${
              active
                ? 'border-[var(--theme-highlight)] scale-110 ring-1 ring-[var(--theme-highlight)]'
                : inactiveBorderClassName
            }`}
            style={{ backgroundColor: hex }}
            aria-label={formatAriaLabel(entry, hex)}
          />
        )
      })}
      <label
        className={`relative ${swatchSizeClassName} rounded-full border border-[var(--theme-primary)]/40 overflow-hidden cursor-pointer flex items-center justify-center ${pickerTextClassName}`}
      >
        +
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 opacity-0 cursor-pointer"
          aria-label={customAriaLabel ?? `Custom ${label}`}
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
    <ColorRow
      label="skin tone"
      value={config.skinTone}
      palette={SKIN_TONE_PRESETS}
      containerClassName=""
      showHeaderValue={false}
      swatchSizeClassName="w-6 h-6"
      inactiveBorderClassName="border-white/25 hover:scale-105"
      pickerTextClassName="text-[10px]"
      formatAriaLabel={(entry, hex) =>
        `Skin tone ${typeof entry === 'string' ? hex : entry.label}`
      }
      customAriaLabel="Custom skin tone"
      onChange={(hex) => {
        onUpdate('skinTone', hex)
        onFocusRegion?.('full')
      }}
    />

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
