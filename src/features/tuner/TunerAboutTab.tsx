import React from 'react'
import { AboutBioParams, ABOUT_BIO_PARAM_BOUNDS } from '@/features/about/data/aboutTunerConfig'
import {
  TunerCheckbox,
  TunerSliderDescriptor,
  TunerSliderGroup,
} from '@/features/tuner/TunerControls'

type AboutSliderKey = keyof typeof ABOUT_BIO_PARAM_BOUNDS & keyof AboutBioParams

const ABOUT_BIO_SLIDERS: readonly TunerSliderDescriptor<AboutSliderKey>[] = [
  { key: 'swellBulge', label: 'Swell Bulge', ariaLabel: 'Swell Bulge', formatValue: (v) => v.toFixed(2) },
  { key: 'swellRadius', label: 'Swell Radius', ariaLabel: 'Swell Radius', formatValue: (v) => v.toFixed(2) },
  { key: 'swellLensing', label: 'Radial Lensing', ariaLabel: 'Radial Lensing', formatValue: (v) => v.toFixed(3) },
  { key: 'swellRingOpacity', label: 'Swell Ring Glow', ariaLabel: 'Swell Ring Glow', formatValue: (v) => v.toFixed(2) },
  { key: 'swellGlowOpacity', label: 'Core Backdrop Glow', ariaLabel: 'Core Backdrop Glow', formatValue: (v) => v.toFixed(2) },
  { key: 'textSharpness', label: 'Text Edge Sharpness', ariaLabel: 'Text Edge Sharpness', formatValue: (v) => `${Math.round(v * 100)}%` },
]

interface TunerAboutTabProps {
  aboutParams: AboutBioParams
  onAboutParamChange: <K extends keyof AboutBioParams>(
    key: K,
    val: AboutBioParams[K]
  ) => void
  onResetAboutParams: () => void
}

/**
 * Page-specific About 3D Scene parameter controls for gravitational bio text
 * swell, radial lensing, and edge sharpness.
 */
export const TunerAboutTab: React.FC<TunerAboutTabProps> = ({
  aboutParams,
  onAboutParamChange,
  onResetAboutParams,
}) => {
  return (
    <div data-testid="about-scene-tuner-tab" className="space-y-2.5">
      <span className="block text-[10px] uppercase tracking-wider opacity-70">
        Gravitational Text
      </span>

      <TunerCheckbox
        label="Enable Swell"
        ariaLabel="Enable Swell"
        checked={aboutParams.swellEnabled}
        onChange={(checked) => onAboutParamChange('swellEnabled', checked)}
      />

      <TunerSliderGroup
        sliders={ABOUT_BIO_SLIDERS}
        params={aboutParams}
        bounds={ABOUT_BIO_PARAM_BOUNDS}
        onParamChange={(key, v) => onAboutParamChange(key, v)}
      />

      <div className="pt-2 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onResetAboutParams}
          className="w-full py-1.5 px-3 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
        >
          ↺ Reset About Scene
        </button>
      </div>
    </div>
  )
}
