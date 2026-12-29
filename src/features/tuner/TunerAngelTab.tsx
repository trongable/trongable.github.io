import React from 'react'
import {
  ANGEL_CONTAINER_STYLES,
  type AngelContainerStyle,
} from '@/features/angel/data/angelContainerMeta'
import {
  ANGEL_SCENE_PARAM_BOUNDS,
  type AngelBackdropMode,
  type AngelHudSurfaceMode,
  type AngelSceneParams,
} from '@/features/angel/data/angelTunerConfig'
import {
  TunerCheckbox,
  TunerSliderDescriptor,
  TunerSliderGroup,
  TunerStyleGrid,
} from '@/features/tuner/TunerControls'

type AngelNumericSliderKey = keyof typeof ANGEL_SCENE_PARAM_BOUNDS & keyof AngelSceneParams

const LIGHT_POSITION_SLIDERS: readonly TunerSliderDescriptor<AngelNumericSliderKey>[] = [
  {
    key: 'lightAzimuthDeg',
    label: 'Light Azimuth',
    ariaLabel: 'Light Azimuth',
    formatValue: (v) => `${v > 0 ? '+' : ''}${Math.round(v)}°`,
  },
  {
    key: 'lightElevationDeg',
    label: 'Light Elevation',
    ariaLabel: 'Light Elevation',
    formatValue: (v) => `${Math.round(v)}°`,
  },
]

const LIGHT_INTENSITY_SLIDERS: readonly TunerSliderDescriptor<AngelNumericSliderKey>[] = [
  {
    key: 'keyLightIntensity',
    label: 'Key Light',
    ariaLabel: 'Key Light Intensity',
    formatValue: (v) => v.toFixed(1),
  },
  {
    key: 'rimLightIntensity',
    label: 'Rim Light',
    ariaLabel: 'Rim Light Intensity',
    formatValue: (v) => v.toFixed(1),
  },
  {
    key: 'ambientIntensity',
    label: 'Ambient Fill',
    ariaLabel: 'Ambient Fill Intensity',
    formatValue: (v) => v.toFixed(1),
  },
]

export const ANGEL_BACKDROP_OPTIONS: readonly {
  id: AngelBackdropMode
  label: string
  ariaLabel: string
}[] = [
  { id: 'pastel', label: 'pastel sky', ariaLabel: 'Backdrop mode: pastel sky' },
  { id: 'twilight', label: 'deep dusk', ariaLabel: 'Backdrop mode: deep dusk' },
]

export const ANGEL_HUD_SURFACE_OPTIONS: readonly {
  id: AngelHudSurfaceMode
  label: string
  ariaLabel: string
}[] = [
  { id: 'themed', label: 'landscape', ariaLabel: 'HUD surface: landscape' },
  { id: 'dark', label: 'dark', ariaLabel: 'HUD surface: dark' },
]

const STAGE_ENCLOSURE_OPTIONS = ANGEL_CONTAINER_STYLES.map((style) => ({
  id: style.id,
  label: style.label,
  title: style.description,
  ariaLabel: `Stage enclosure: ${style.label}`,
}))

interface TunerAngelTabProps {
  angelParams: AngelSceneParams
  onAngelParamChange: <K extends keyof AngelSceneParams>(
    key: K,
    val: AngelSceneParams[K]
  ) => void
  onResetAngelParams: () => void
  activeAngelContainer: AngelContainerStyle
  onContainerChange: (style: AngelContainerStyle) => void
}

/**
 * Page-specific Angel Studio Tuner controls for spherical key/rim light
 * placement, intensities, backdrop mode, and stage enclosure.
 */
export const TunerAngelTab: React.FC<TunerAngelTabProps> = ({
  angelParams,
  onAngelParamChange,
  onResetAngelParams,
  activeAngelContainer,
  onContainerChange,
}) => {
  return (
    <div data-testid="angel-studio-tuner-tab" className="space-y-2.5">
      <div className="space-y-2.5">
        <span className="block text-[10px] uppercase tracking-wider opacity-70">
          Light Position
        </span>

        <TunerSliderGroup
          sliders={LIGHT_POSITION_SLIDERS}
          params={angelParams}
          bounds={ANGEL_SCENE_PARAM_BOUNDS}
          onParamChange={(key, v) => onAngelParamChange(key, v)}
        />

        <TunerCheckbox
          label="Follow Camera Orbit"
          ariaLabel="Follow Camera Orbit"
          checked={angelParams.lightFollowCamera}
          onChange={(checked) => onAngelParamChange('lightFollowCamera', checked)}
        />
      </div>

      <div className="pt-2 border-t border-[var(--theme-primary)]/15 space-y-2.5">
        <span className="block text-[10px] uppercase tracking-wider opacity-70">
          Light Intensity
        </span>

        <TunerSliderGroup
          sliders={LIGHT_INTENSITY_SLIDERS}
          params={angelParams}
          bounds={ANGEL_SCENE_PARAM_BOUNDS}
          onParamChange={(key, v) => onAngelParamChange(key, v)}
        />
      </div>

      <div className="pt-2 border-t border-[var(--theme-primary)]/15 space-y-2">
        <TunerStyleGrid
          label="Backdrop Style"
          options={ANGEL_BACKDROP_OPTIONS}
          activeValue={angelParams.backdropMode}
          onSelect={(mode) => onAngelParamChange('backdropMode', mode)}
          columns={2}
        />
      </div>

      <div className="pt-2 border-t border-[var(--theme-primary)]/15 space-y-2">
        <TunerStyleGrid
          label="HUD Surface"
          options={ANGEL_HUD_SURFACE_OPTIONS}
          activeValue={angelParams.hudSurfaceMode}
          onSelect={(mode) => onAngelParamChange('hudSurfaceMode', mode)}
          columns={2}
        />
      </div>

      <div className="pt-2 border-t border-[var(--theme-primary)]/15 space-y-2">
        <TunerStyleGrid
          label="Stage Enclosure"
          options={STAGE_ENCLOSURE_OPTIONS}
          activeValue={activeAngelContainer}
          onSelect={onContainerChange}
          columns={3}
        />
      </div>

      <div className="pt-2 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onResetAngelParams}
          className="w-full py-1.5 px-3 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
        >
          ↺ Reset Angel Studio
        </button>
      </div>
    </div>
  )
}
