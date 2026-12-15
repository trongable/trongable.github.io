import React from 'react'
import {
  FloorLensMode,
  MARBLES_PARAM_BOUNDS,
  MarblesSceneParams,
  MarbleTextureQuality,
  MarbleWrapMode,
} from '@/features/marbles/data/marblesTunerConfig'
import { TunerCheckbox, TunerSlider, TunerStyleGrid } from '@/features/tuner/TunerControls'

interface MarblesSliderDescriptor {
  key: keyof typeof MARBLES_PARAM_BOUNDS & keyof MarblesSceneParams
  label: string
  ariaLabel: string
  formatValue: (val: number) => string
}

const FLOOR_LENS_SLIDERS: readonly MarblesSliderDescriptor[] = [
  { key: 'floorLensStrength', label: 'Lens Strength', ariaLabel: 'Floor Lens Strength', formatValue: (v) => v.toFixed(2) },
  { key: 'floorLensRadius', label: 'Lens Radius', ariaLabel: 'Floor Lens Radius', formatValue: (v) => v.toFixed(1) },
  { key: 'floorGravityWellStrength', label: 'Gravity Well Force', ariaLabel: 'Floor Gravity Well Strength', formatValue: (v) => v.toFixed(1) },
]

const MARBLE_WRAP_SLIDERS: readonly MarblesSliderDescriptor[] = [
  { key: 'marbleWrapZoom', label: 'Photo Wrap Zoom', ariaLabel: 'Photo Wrap Zoom', formatValue: (v) => `${v.toFixed(2)}x` },
  { key: 'marbleFisheye', label: 'Fisheye Curve', ariaLabel: 'Fisheye Curve', formatValue: (v) => v.toFixed(2) },
  { key: 'marbleSwirlIntensity', label: 'Glass Swirl', ariaLabel: 'Glass Swirl', formatValue: (v) => v.toFixed(2) },
  { key: 'marbleGloss', label: 'Ornament Gloss', ariaLabel: 'Ornament Gloss', formatValue: (v) => `${v.toFixed(2)}x` },
  { key: 'marbleChromaticAberration', label: 'Glitch Chromatic Aberration', ariaLabel: 'Glitch Chromatic Aberration', formatValue: (v) => v.toFixed(3) },
]

const MARBLE_PHYSICS_SLIDERS: readonly MarblesSliderDescriptor[] = [
  { key: 'marbleGravity', label: 'Gravity', ariaLabel: 'Gravity', formatValue: (v) => v.toFixed(1) },
  { key: 'marbleRestitution', label: 'Bounce Elasticity', ariaLabel: 'Bounce Elasticity', formatValue: (v) => v.toFixed(2) },
  { key: 'marblePileStopZ', label: 'Front Stop Z', ariaLabel: 'Front Stop Z', formatValue: (v) => v.toFixed(2) },
]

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

function renderSliderGroup(
  sliders: readonly MarblesSliderDescriptor[],
  marblesParams: MarblesSceneParams,
  onMarblesParamChange: TunerMarblesTabProps['onMarblesParamChange']
) {
  return sliders.map(({ key, label, ariaLabel, formatValue }) => {
    const val = marblesParams[key] as number
    const bounds = MARBLES_PARAM_BOUNDS[key]
    return (
      <TunerSlider
        key={key}
        label={label}
        ariaLabel={ariaLabel}
        labelClassName="opacity-80"
        valueDisplay={formatValue(val)}
        min={bounds.min}
        max={bounds.max}
        step={bounds.step}
        value={val}
        onChange={(v) => onMarblesParamChange(key, v)}
      />
    )
  })
}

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

        {renderSliderGroup(FLOOR_LENS_SLIDERS, marblesParams, onMarblesParamChange)}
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

        {renderSliderGroup(MARBLE_WRAP_SLIDERS, marblesParams, onMarblesParamChange)}
      </div>

      <div className="pt-1.5 border-t border-[var(--theme-primary)]/15 space-y-2.5">
        <span className="block text-[10px] uppercase tracking-wider opacity-70">
          Marble Physics
        </span>

        {renderSliderGroup(MARBLE_PHYSICS_SLIDERS, marblesParams, onMarblesParamChange)}
      </div>

      <div className="pt-2 flex flex-col gap-1.5">
        {onToggleSkatepark && (
          <TunerCheckbox
            label="Skatepark Mayhem"
            checked={isSkateparkActive}
            onChange={onToggleSkatepark}
          />
        )}
        {onToggleArenaZoom && (
          <TunerCheckbox
            label="Zoomed Arena View"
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
