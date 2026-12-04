import React from 'react'
import {
  AboutBioParams,
  ABOUT_BIO_PARAM_BOUNDS,
} from '@/features/about/data/aboutTunerConfig'
import { TunerCheckbox, TunerSlider } from '@/features/tuner/TunerControls'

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

      <TunerSlider
        label="Swell Bulge"
        ariaLabel="Swell Bulge"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellBulge.toFixed(2)}
        min={ABOUT_BIO_PARAM_BOUNDS.swellBulge.min}
        max={ABOUT_BIO_PARAM_BOUNDS.swellBulge.max}
        step={ABOUT_BIO_PARAM_BOUNDS.swellBulge.step}
        value={aboutParams.swellBulge}
        onChange={(v) => onAboutParamChange('swellBulge', v)}
      />

      <TunerSlider
        label="Swell Radius"
        ariaLabel="Swell Radius"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellRadius.toFixed(2)}
        min={ABOUT_BIO_PARAM_BOUNDS.swellRadius.min}
        max={ABOUT_BIO_PARAM_BOUNDS.swellRadius.max}
        step={ABOUT_BIO_PARAM_BOUNDS.swellRadius.step}
        value={aboutParams.swellRadius}
        onChange={(v) => onAboutParamChange('swellRadius', v)}
      />

      <TunerSlider
        label="Radial Lensing"
        ariaLabel="Radial Lensing"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellLensing.toFixed(3)}
        min={ABOUT_BIO_PARAM_BOUNDS.swellLensing.min}
        max={ABOUT_BIO_PARAM_BOUNDS.swellLensing.max}
        step={ABOUT_BIO_PARAM_BOUNDS.swellLensing.step}
        value={aboutParams.swellLensing}
        onChange={(v) => onAboutParamChange('swellLensing', v)}
      />

      <TunerSlider
        label="Swell Ring Glow"
        ariaLabel="Swell Ring Glow"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellRingOpacity.toFixed(2)}
        min={ABOUT_BIO_PARAM_BOUNDS.swellRingOpacity.min}
        max={ABOUT_BIO_PARAM_BOUNDS.swellRingOpacity.max}
        step={ABOUT_BIO_PARAM_BOUNDS.swellRingOpacity.step}
        value={aboutParams.swellRingOpacity}
        onChange={(v) => onAboutParamChange('swellRingOpacity', v)}
      />

      <TunerSlider
        label="Core Backdrop Glow"
        ariaLabel="Core Backdrop Glow"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellGlowOpacity.toFixed(2)}
        min={ABOUT_BIO_PARAM_BOUNDS.swellGlowOpacity.min}
        max={ABOUT_BIO_PARAM_BOUNDS.swellGlowOpacity.max}
        step={ABOUT_BIO_PARAM_BOUNDS.swellGlowOpacity.step}
        value={aboutParams.swellGlowOpacity}
        onChange={(v) => onAboutParamChange('swellGlowOpacity', v)}
      />

      <TunerSlider
        label="Text Edge Sharpness"
        ariaLabel="Text Edge Sharpness"
        labelClassName="opacity-80"
        valueDisplay={`${Math.round(aboutParams.textSharpness * 100)}%`}
        min={ABOUT_BIO_PARAM_BOUNDS.textSharpness.min}
        max={ABOUT_BIO_PARAM_BOUNDS.textSharpness.max}
        step={ABOUT_BIO_PARAM_BOUNDS.textSharpness.step}
        value={aboutParams.textSharpness}
        onChange={(v) => onAboutParamChange('textSharpness', v)}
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
