import React from 'react'
import {
  FloorLensMode,
  MARBLES_PARAM_BOUNDS,
  MarblesSceneParams,
  MarbleTextureQuality,
  MarbleWrapMode,
} from '@/features/marbles/data/marblesTunerConfig'
import { TunerCheckbox, TunerSlider, TunerStyleGrid } from '@/features/tuner/TunerControls'

interface TunerMarblesTabProps {
  marblesParams: MarblesSceneParams
  onMarblesParamChange: <K extends keyof MarblesSceneParams>(
    key: K,
    val: MarblesSceneParams[K]
  ) => void
  onResetMarblesParams: () => void
  onRedropMarbles?: () => void
  isSkateparkActive?: boolean
  isArenaZoomed?: boolean
  onToggleSkatepark?: (active: boolean) => void
  onToggleArenaZoom?: (zoomed: boolean) => void
  onRegenerateSkatepark?: () => void
}

const WRAP_MODE_OPTIONS: readonly { id: MarbleWrapMode; label: string }[] = [
  { id: 'reflection', label: 'reflection' },
  { id: 'surface', label: 'surface' },
  { id: 'equirect', label: 'equirect' },
]

const TEXTURE_QUALITY_OPTIONS: readonly { id: MarbleTextureQuality; label: string }[] = [
  { id: '512', label: '512px' },
  { id: 'full', label: 'full' },
]

const FLOOR_LENS_OPTIONS: readonly { id: FloorLensMode; label: string }[] = [
  { id: 'convex', label: 'convex' },
  { id: 'concave', label: 'concave' },
  { id: 'off', label: 'off' },
]

/**
 * Page-specific Marbles 3D Scene parameter controls for floor lensing,
 * ornament marble photo wrapping, falling/piling physics, and skatepark mayhem.
 */
export const TunerMarblesTab: React.FC<TunerMarblesTabProps> = ({
  marblesParams,
  onMarblesParamChange,
  onResetMarblesParams,
  onRedropMarbles,
  isSkateparkActive = false,
  isArenaZoomed = false,
  onToggleSkatepark,
  onToggleArenaZoom,
  onRegenerateSkatepark,
}) => {
  return (
    <div data-testid="marbles-scene-tuner-tab" className="space-y-2.5">
      <div className="space-y-2.5">
        <span className="block text-[10px] uppercase tracking-wider opacity-70">
          Floor Lensing
        </span>

        <TunerStyleGrid
          label="Lens Mode"
          options={FLOOR_LENS_OPTIONS}
          activeValue={marblesParams.floorLensMode}
          onSelect={(mode) => onMarblesParamChange('floorLensMode', mode)}
          columns={3}
        />

        <TunerSlider
          label="Lens Strength"
          ariaLabel="Floor Lens Strength"
          labelClassName="opacity-80"
          valueDisplay={marblesParams.floorLensStrength.toFixed(2)}
          min={MARBLES_PARAM_BOUNDS.floorLensStrength.min}
          max={MARBLES_PARAM_BOUNDS.floorLensStrength.max}
          step={MARBLES_PARAM_BOUNDS.floorLensStrength.step}
          value={marblesParams.floorLensStrength}
          onChange={(v) => onMarblesParamChange('floorLensStrength', v)}
        />

        <TunerSlider
          label="Lens Radius"
          ariaLabel="Floor Lens Radius"
          labelClassName="opacity-80"
          valueDisplay={marblesParams.floorLensRadius.toFixed(1)}
          min={MARBLES_PARAM_BOUNDS.floorLensRadius.min}
          max={MARBLES_PARAM_BOUNDS.floorLensRadius.max}
          step={MARBLES_PARAM_BOUNDS.floorLensRadius.step}
          value={marblesParams.floorLensRadius}
          onChange={(v) => onMarblesParamChange('floorLensRadius', v)}
        />

        <TunerSlider
          label="Gravity Well Force"
          ariaLabel="Floor Gravity Well Strength"
          labelClassName="opacity-80"
          valueDisplay={marblesParams.floorGravityWellStrength.toFixed(1)}
          min={MARBLES_PARAM_BOUNDS.floorGravityWellStrength.min}
          max={MARBLES_PARAM_BOUNDS.floorGravityWellStrength.max}
          step={MARBLES_PARAM_BOUNDS.floorGravityWellStrength.step}
          value={marblesParams.floorGravityWellStrength}
          onChange={(v) => onMarblesParamChange('floorGravityWellStrength', v)}
        />
      </div>

      <div className="pt-1.5 border-t border-[var(--theme-primary)]/15 space-y-2.5">
        <span className="block text-[10px] uppercase tracking-wider opacity-70">
          Marble Photo Wrap
        </span>

        <TunerStyleGrid
          label="Wrap Mode"
          options={WRAP_MODE_OPTIONS}
          activeValue={marblesParams.marbleWrapMode}
          onSelect={(mode) => onMarblesParamChange('marbleWrapMode', mode)}
          columns={3}
        />

        <TunerStyleGrid
          label="Texture Quality"
          options={TEXTURE_QUALITY_OPTIONS}
          activeValue={marblesParams.marbleTextureQuality}
          onSelect={(quality) => onMarblesParamChange('marbleTextureQuality', quality)}
          columns={2}
        />

        <TunerSlider
          label="Photo Wrap Zoom"
          ariaLabel="Photo Wrap Zoom"
          labelClassName="opacity-80"
          valueDisplay={`${marblesParams.marbleWrapZoom.toFixed(2)}x`}
          min={MARBLES_PARAM_BOUNDS.marbleWrapZoom.min}
          max={MARBLES_PARAM_BOUNDS.marbleWrapZoom.max}
          step={MARBLES_PARAM_BOUNDS.marbleWrapZoom.step}
          value={marblesParams.marbleWrapZoom}
          onChange={(v) => onMarblesParamChange('marbleWrapZoom', v)}
        />

        <TunerSlider
          label="Fisheye Curve"
          ariaLabel="Fisheye Curve"
          labelClassName="opacity-80"
          valueDisplay={marblesParams.marbleFisheye.toFixed(2)}
          min={MARBLES_PARAM_BOUNDS.marbleFisheye.min}
          max={MARBLES_PARAM_BOUNDS.marbleFisheye.max}
          step={MARBLES_PARAM_BOUNDS.marbleFisheye.step}
          value={marblesParams.marbleFisheye}
          onChange={(v) => onMarblesParamChange('marbleFisheye', v)}
        />

        <TunerSlider
          label="Glass Swirl"
          ariaLabel="Glass Swirl"
          labelClassName="opacity-80"
          valueDisplay={marblesParams.marbleSwirlIntensity.toFixed(2)}
          min={MARBLES_PARAM_BOUNDS.marbleSwirlIntensity.min}
          max={MARBLES_PARAM_BOUNDS.marbleSwirlIntensity.max}
          step={MARBLES_PARAM_BOUNDS.marbleSwirlIntensity.step}
          value={marblesParams.marbleSwirlIntensity}
          onChange={(v) => onMarblesParamChange('marbleSwirlIntensity', v)}
        />

        <TunerSlider
          label="Ornament Gloss"
          ariaLabel="Ornament Gloss"
          labelClassName="opacity-80"
          valueDisplay={`${marblesParams.marbleGloss.toFixed(2)}x`}
          min={MARBLES_PARAM_BOUNDS.marbleGloss.min}
          max={MARBLES_PARAM_BOUNDS.marbleGloss.max}
          step={MARBLES_PARAM_BOUNDS.marbleGloss.step}
          value={marblesParams.marbleGloss}
          onChange={(v) => onMarblesParamChange('marbleGloss', v)}
        />

        <TunerSlider
          label="Glitch Chromatic Aberration"
          ariaLabel="Glitch Chromatic Aberration"
          labelClassName="opacity-80"
          valueDisplay={marblesParams.marbleChromaticAberration.toFixed(3)}
          min={MARBLES_PARAM_BOUNDS.marbleChromaticAberration.min}
          max={MARBLES_PARAM_BOUNDS.marbleChromaticAberration.max}
          step={MARBLES_PARAM_BOUNDS.marbleChromaticAberration.step}
          value={marblesParams.marbleChromaticAberration}
          onChange={(v) => onMarblesParamChange('marbleChromaticAberration', v)}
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
          valueDisplay={marblesParams.marbleGravity.toFixed(1)}
          min={MARBLES_PARAM_BOUNDS.marbleGravity.min}
          max={MARBLES_PARAM_BOUNDS.marbleGravity.max}
          step={MARBLES_PARAM_BOUNDS.marbleGravity.step}
          value={marblesParams.marbleGravity}
          onChange={(v) => onMarblesParamChange('marbleGravity', v)}
        />

        <TunerSlider
          label="Bounce Elasticity"
          ariaLabel="Bounce Elasticity"
          labelClassName="opacity-80"
          valueDisplay={marblesParams.marbleRestitution.toFixed(2)}
          min={MARBLES_PARAM_BOUNDS.marbleRestitution.min}
          max={MARBLES_PARAM_BOUNDS.marbleRestitution.max}
          step={MARBLES_PARAM_BOUNDS.marbleRestitution.step}
          value={marblesParams.marbleRestitution}
          onChange={(v) => onMarblesParamChange('marbleRestitution', v)}
        />

        <TunerSlider
          label="Front Stop Z"
          ariaLabel="Front Stop Z"
          labelClassName="opacity-80"
          valueDisplay={marblesParams.marblePileStopZ.toFixed(2)}
          min={MARBLES_PARAM_BOUNDS.marblePileStopZ.min}
          max={MARBLES_PARAM_BOUNDS.marblePileStopZ.max}
          step={MARBLES_PARAM_BOUNDS.marblePileStopZ.step}
          value={marblesParams.marblePileStopZ}
          onChange={(v) => onMarblesParamChange('marblePileStopZ', v)}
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
        {onToggleArenaZoom && (
          <TunerCheckbox
            label="Zoomed Arena View"
            ariaLabel="Zoomed Arena View"
            checked={isArenaZoomed}
            onChange={onToggleArenaZoom}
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
          onClick={onResetMarblesParams}
          className="w-full py-1.5 px-3 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
        >
          ↺ Reset Marbles Scene
        </button>
      </div>
    </div>
  )
}
