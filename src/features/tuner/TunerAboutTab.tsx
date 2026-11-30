import React from 'react'
import {
  AboutSceneParams,
  ABOUT_PARAM_BOUNDS,
  FloorLensMode,
  MarbleWrapMode,
} from '@/features/about/data/aboutTunerConfig'
import { TunerCheckbox, TunerSlider, TunerStyleGrid } from '@/features/tuner/TunerControls'

interface TunerAboutTabProps {
  aboutParams: AboutSceneParams
  onAboutParamChange: <K extends keyof AboutSceneParams>(
    key: K,
    val: AboutSceneParams[K]
  ) => void
  onResetAboutParams: () => void
  onRedropMarbles?: () => void
  isSkateparkActive?: boolean
  isTextDismissed?: boolean
  onToggleSkatepark?: (active: boolean) => void
  onToggleTextDismissed?: (dismissed: boolean) => void
  onRegenerateSkatepark?: () => void
}

const WRAP_MODE_OPTIONS: readonly { id: MarbleWrapMode; label: string }[] = [
  { id: 'reflection', label: 'reflection' },
  { id: 'surface', label: 'surface' },
  { id: 'equirect', label: 'equirect' },
]

const FLOOR_LENS_OPTIONS: readonly { id: FloorLensMode; label: string }[] = [
  { id: 'convex', label: 'convex' },
  { id: 'concave', label: 'concave' },
  { id: 'off', label: 'off' },
]

/**
 * Page-specific About 3D Scene parameter controls for gravitational text swell,
 * ornament marble photo wrapping, and falling/piling physics.
 */
export const TunerAboutTab: React.FC<TunerAboutTabProps> = ({
  aboutParams,
  onAboutParamChange,
  onResetAboutParams,
  onRedropMarbles,
  isSkateparkActive = false,
  isTextDismissed = false,
  onToggleSkatepark,
  onToggleTextDismissed,
  onRegenerateSkatepark,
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
        min={ABOUT_PARAM_BOUNDS.swellBulge.min}
        max={ABOUT_PARAM_BOUNDS.swellBulge.max}
        step={ABOUT_PARAM_BOUNDS.swellBulge.step}
        value={aboutParams.swellBulge}
        onChange={(v) => onAboutParamChange('swellBulge', v)}
      />

      <TunerSlider
        label="Swell Radius"
        ariaLabel="Swell Radius"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellRadius.toFixed(2)}
        min={ABOUT_PARAM_BOUNDS.swellRadius.min}
        max={ABOUT_PARAM_BOUNDS.swellRadius.max}
        step={ABOUT_PARAM_BOUNDS.swellRadius.step}
        value={aboutParams.swellRadius}
        onChange={(v) => onAboutParamChange('swellRadius', v)}
      />

      <TunerSlider
        label="Radial Lensing"
        ariaLabel="Radial Lensing"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellLensing.toFixed(3)}
        min={ABOUT_PARAM_BOUNDS.swellLensing.min}
        max={ABOUT_PARAM_BOUNDS.swellLensing.max}
        step={ABOUT_PARAM_BOUNDS.swellLensing.step}
        value={aboutParams.swellLensing}
        onChange={(v) => onAboutParamChange('swellLensing', v)}
      />

      <TunerSlider
        label="Swell Ring Glow"
        ariaLabel="Swell Ring Glow"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellRingOpacity.toFixed(2)}
        min={ABOUT_PARAM_BOUNDS.swellRingOpacity.min}
        max={ABOUT_PARAM_BOUNDS.swellRingOpacity.max}
        step={ABOUT_PARAM_BOUNDS.swellRingOpacity.step}
        value={aboutParams.swellRingOpacity}
        onChange={(v) => onAboutParamChange('swellRingOpacity', v)}
      />

      <TunerSlider
        label="Core Backdrop Glow"
        ariaLabel="Core Backdrop Glow"
        labelClassName="opacity-80"
        valueDisplay={aboutParams.swellGlowOpacity.toFixed(2)}
        min={ABOUT_PARAM_BOUNDS.swellGlowOpacity.min}
        max={ABOUT_PARAM_BOUNDS.swellGlowOpacity.max}
        step={ABOUT_PARAM_BOUNDS.swellGlowOpacity.step}
        value={aboutParams.swellGlowOpacity}
        onChange={(v) => onAboutParamChange('swellGlowOpacity', v)}
      />

      <TunerSlider
        label="Text Edge Sharpness"
        ariaLabel="Text Edge Sharpness"
        labelClassName="opacity-80"
        valueDisplay={`${Math.round(aboutParams.textSharpness * 100)}%`}
        min={ABOUT_PARAM_BOUNDS.textSharpness.min}
        max={ABOUT_PARAM_BOUNDS.textSharpness.max}
        step={ABOUT_PARAM_BOUNDS.textSharpness.step}
        value={aboutParams.textSharpness}
        onChange={(v) => onAboutParamChange('textSharpness', v)}
      />

      <div className="pt-1.5 border-t border-[var(--theme-primary)]/15 space-y-2.5">
        <span className="block text-[10px] uppercase tracking-wider opacity-70">
          Floor Lensing
        </span>

        <TunerStyleGrid
          label="Lens Mode"
          options={FLOOR_LENS_OPTIONS}
          activeValue={aboutParams.floorLensMode}
          onSelect={(mode) => onAboutParamChange('floorLensMode', mode)}
          columns={3}
        />

        <TunerSlider
          label="Lens Strength"
          ariaLabel="Floor Lens Strength"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.floorLensStrength.toFixed(2)}
          min={ABOUT_PARAM_BOUNDS.floorLensStrength.min}
          max={ABOUT_PARAM_BOUNDS.floorLensStrength.max}
          step={ABOUT_PARAM_BOUNDS.floorLensStrength.step}
          value={aboutParams.floorLensStrength}
          onChange={(v) => onAboutParamChange('floorLensStrength', v)}
        />

        <TunerSlider
          label="Lens Radius"
          ariaLabel="Floor Lens Radius"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.floorLensRadius.toFixed(1)}
          min={ABOUT_PARAM_BOUNDS.floorLensRadius.min}
          max={ABOUT_PARAM_BOUNDS.floorLensRadius.max}
          step={ABOUT_PARAM_BOUNDS.floorLensRadius.step}
          value={aboutParams.floorLensRadius}
          onChange={(v) => onAboutParamChange('floorLensRadius', v)}
        />

        <TunerSlider
          label="Gravity Well Force"
          ariaLabel="Floor Gravity Well Strength"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.floorGravityWellStrength.toFixed(1)}
          min={ABOUT_PARAM_BOUNDS.floorGravityWellStrength.min}
          max={ABOUT_PARAM_BOUNDS.floorGravityWellStrength.max}
          step={ABOUT_PARAM_BOUNDS.floorGravityWellStrength.step}
          value={aboutParams.floorGravityWellStrength}
          onChange={(v) => onAboutParamChange('floorGravityWellStrength', v)}
        />
      </div>

      <div className="pt-1.5 border-t border-[var(--theme-primary)]/15 space-y-2.5">
        <span className="block text-[10px] uppercase tracking-wider opacity-70">
          Marble Photo Wrap
        </span>

        <TunerStyleGrid
          label="Wrap Mode"
          options={WRAP_MODE_OPTIONS}
          activeValue={aboutParams.marbleWrapMode}
          onSelect={(mode) => onAboutParamChange('marbleWrapMode', mode)}
          columns={3}
        />

        <TunerSlider
          label="Photo Wrap Zoom"
          ariaLabel="Photo Wrap Zoom"
          labelClassName="opacity-80"
          valueDisplay={`${aboutParams.marbleWrapZoom.toFixed(2)}x`}
          min={ABOUT_PARAM_BOUNDS.marbleWrapZoom.min}
          max={ABOUT_PARAM_BOUNDS.marbleWrapZoom.max}
          step={ABOUT_PARAM_BOUNDS.marbleWrapZoom.step}
          value={aboutParams.marbleWrapZoom}
          onChange={(v) => onAboutParamChange('marbleWrapZoom', v)}
        />

        <TunerSlider
          label="Fisheye Curve"
          ariaLabel="Fisheye Curve"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.marbleFisheye.toFixed(2)}
          min={ABOUT_PARAM_BOUNDS.marbleFisheye.min}
          max={ABOUT_PARAM_BOUNDS.marbleFisheye.max}
          step={ABOUT_PARAM_BOUNDS.marbleFisheye.step}
          value={aboutParams.marbleFisheye}
          onChange={(v) => onAboutParamChange('marbleFisheye', v)}
        />

        <TunerSlider
          label="Glass Swirl"
          ariaLabel="Glass Swirl"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.marbleSwirlIntensity.toFixed(2)}
          min={ABOUT_PARAM_BOUNDS.marbleSwirlIntensity.min}
          max={ABOUT_PARAM_BOUNDS.marbleSwirlIntensity.max}
          step={ABOUT_PARAM_BOUNDS.marbleSwirlIntensity.step}
          value={aboutParams.marbleSwirlIntensity}
          onChange={(v) => onAboutParamChange('marbleSwirlIntensity', v)}
        />

        <TunerSlider
          label="Ornament Gloss"
          ariaLabel="Ornament Gloss"
          labelClassName="opacity-80"
          valueDisplay={`${aboutParams.marbleGloss.toFixed(2)}x`}
          min={ABOUT_PARAM_BOUNDS.marbleGloss.min}
          max={ABOUT_PARAM_BOUNDS.marbleGloss.max}
          step={ABOUT_PARAM_BOUNDS.marbleGloss.step}
          value={aboutParams.marbleGloss}
          onChange={(v) => onAboutParamChange('marbleGloss', v)}
        />

        <TunerSlider
          label="Glitch Chromatic Aberration"
          ariaLabel="Glitch Chromatic Aberration"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.marbleChromaticAberration.toFixed(3)}
          min={ABOUT_PARAM_BOUNDS.marbleChromaticAberration.min}
          max={ABOUT_PARAM_BOUNDS.marbleChromaticAberration.max}
          step={ABOUT_PARAM_BOUNDS.marbleChromaticAberration.step}
          value={aboutParams.marbleChromaticAberration}
          onChange={(v) => onAboutParamChange('marbleChromaticAberration', v)}
        />
      </div>

      <div className="pt-1.5 border-t border-[var(--theme-primary)]/15 space-y-2.5">
        <span className="block text-[10px] uppercase tracking-wider opacity-70">
          Marble Physics
        </span>

        <TunerSlider
          label="Gravity"
          ariaLabel="Gravity"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.marbleGravity.toFixed(1)}
          min={ABOUT_PARAM_BOUNDS.marbleGravity.min}
          max={ABOUT_PARAM_BOUNDS.marbleGravity.max}
          step={ABOUT_PARAM_BOUNDS.marbleGravity.step}
          value={aboutParams.marbleGravity}
          onChange={(v) => onAboutParamChange('marbleGravity', v)}
        />

        <TunerSlider
          label="Bounce Elasticity"
          ariaLabel="Bounce Elasticity"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.marbleRestitution.toFixed(2)}
          min={ABOUT_PARAM_BOUNDS.marbleRestitution.min}
          max={ABOUT_PARAM_BOUNDS.marbleRestitution.max}
          step={ABOUT_PARAM_BOUNDS.marbleRestitution.step}
          value={aboutParams.marbleRestitution}
          onChange={(v) => onAboutParamChange('marbleRestitution', v)}
        />

        <TunerSlider
          label="Front Stop Z"
          ariaLabel="Front Stop Z"
          labelClassName="opacity-80"
          valueDisplay={aboutParams.marblePileStopZ.toFixed(2)}
          min={ABOUT_PARAM_BOUNDS.marblePileStopZ.min}
          max={ABOUT_PARAM_BOUNDS.marblePileStopZ.max}
          step={ABOUT_PARAM_BOUNDS.marblePileStopZ.step}
          value={aboutParams.marblePileStopZ}
          onChange={(v) => onAboutParamChange('marblePileStopZ', v)}
        />
      </div>

      <div className="pt-2 flex flex-col gap-1.5">
        {onToggleSkatepark && (
          <TunerCheckbox
            label="Skatepark Mayhem"
            ariaLabel="Skatepark Mayhem"
            checked={isSkateparkActive}
            onChange={onToggleSkatepark}
          />
        )}
        {onToggleTextDismissed && (
          <TunerCheckbox
            label="Hide Bio Text (Zoomed Arena)"
            ariaLabel="Hide Bio Text"
            checked={isTextDismissed}
            onChange={onToggleTextDismissed}
          />
        )}
        {onRegenerateSkatepark && (
          <button
            type="button"
            onClick={onRegenerateSkatepark}
            className="w-full py-1.5 px-3 rounded border border-[var(--theme-primary)]/50 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
          >
            ↻ New Skatepark Layout
          </button>
        )}
        {onRedropMarbles && (
          <button
            type="button"
            onClick={onRedropMarbles}
            className="w-full py-1.5 px-3 rounded border border-[var(--theme-primary)]/50 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
          >
            ↻ Re-drop Randomized Marbles
          </button>
        )}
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
